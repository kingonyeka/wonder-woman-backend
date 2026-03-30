import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
  NotFoundException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';

import {
  RegisterInput,
  LoginInput,
  ForgotPasswordInput,
  ResetPasswordInput,
  CreateAdminInput,
  AuthResponse,
  MessageResponse,
} from '../../dto/auth.dto';



import { AuthProvider, User, UserRole } from '../users/entities/user.entity';
import { GoogleProfile } from './strategies/google.strategy';
import { MailService } from 'src/infrastructure/mail/mail.service';
import { from } from 'rxjs';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private userRepo: Repository<User>,
    private jwtService: JwtService,
    private config: ConfigService,
    private mailService: MailService,
  ) {}

  // ─── Helpers ──────────────────────────────────────────────────────────────────

  /**
   * Signs a short-lived JWT access token.
   * sub = user id, role is embedded so guards don't need a DB hit.
   */
  private signAccessToken(user: User): string {
    return this.jwtService.sign(
      { sub: user.id, email: user.email, role: user.role },
      { expiresIn: this.config.get('JWT_EXPIRES_IN', '15m') },
    );
  }

  /**
   * Generate a cryptographically random hex token (for email verification
   * and password reset). We store the raw token in DB and send it in the URL.
   * In a higher-security setup you'd store the hash — fine to upgrade later.
   */
  private generateSecureToken(): string {
    return crypto.randomBytes(32).toString('hex');
  }

  private async findByEmail(email: string): Promise<User | null> {
    return this.userRepo.findOne({ where: { email: email.toLowerCase() } });
  }

  // ─── User / Creator Registration ──────────────────────────────────────────────

  /**
   * Shared registration logic for both users and creators.
   * Role is passed in so the same method handles both flows.
   */
  async register(
    input: RegisterInput,
    role: UserRole,
  ): Promise<MessageResponse> {
    const existing = await this.findByEmail(input.email);
    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }

    const verificationToken = this.generateSecureToken();
    const expires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    const user = this.userRepo.create({
      firstName: input.firstName,
      lastName: input.lastName,
      email: input.email.toLowerCase(),
      password: input.password, // hashed by @BeforeInsert hook on the entity
      role,
      provider: AuthProvider.LOCAL,
      isEmailVerified: false,
      emailVerificationToken: verificationToken,
      emailVerificationExpires: expires,
    });

    await this.userRepo.save(user);

    // Send verification email via your Resend mail service
    await this.mailService.sendVerificationEmail(
      user.email,
      user.firstName,
      verificationToken,
    );

    return {
      success: true,
      message:
        'Account created! Please check your email to verify your account.',
    };
  }

  // ─── Email Verification ───────────────────────────────────────────────────────

  /**
   * Called when user clicks the link in their email.
   * This is a REST GET endpoint, not GraphQL, because the email client
   * just needs to follow a URL.
   */
  async verifyEmail(token: string): Promise<{ redirectUrl: string }> {
    const user = await this.userRepo.findOne({
      where: { emailVerificationToken: token },
    });

    if (!user) {
      throw new BadRequestException('Invalid verification token');
    }

    if (!user.emailVerificationExpires || new Date() > user.emailVerificationExpires) {
      throw new BadRequestException(
        'Verification token has expired. Please request a new one.',
      );
    }

    user.isEmailVerified = true;
    user.emailVerificationToken = null;
    user.emailVerificationExpires = null;
    await this.userRepo.save(user);

    // Return the URL to redirect to — the controller handles the actual redirect
    const loginPath =
      user.role === UserRole.CREATOR ? '/creator/login' : '/login';
    return { redirectUrl: `${this.config.get('FRONTEND_URL')}${loginPath}?verified=true` };
  }

  // ─── Login ────────────────────────────────────────────────────────────────────

  /**
   * Shared login for users, creators, and admins.
   * Role check is optional — pass expectedRole to enforce role-specific login pages.
   */
  async login(input: LoginInput, expectedRole?: UserRole): Promise<AuthResponse> {
    const user = await this.findByEmail(input.email);

    if (!user || !(await user.comparePassword(input.password))) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (!user.isActive) {
      throw new ForbiddenException('Your account has been deactivated');
    }

    // Enforce role if login is from a role-specific page (creator-login, admin-login)
    if (expectedRole && user.role !== expectedRole) {
      throw new UnauthorizedException(
        `No ${expectedRole} account found with this email`,
      );
    }

    if (!user.isEmailVerified) {
      throw new ForbiddenException(
        'Please verify your email before logging in. Check your inbox.',
      );
    }

    return {
      accessToken: this.signAccessToken(user),
      user,
    };
  }

  // ─── Google SSO ───────────────────────────────────────────────────────────────

  /**
   * Called after Google OAuth callback.
   * Handles both "sign up via Google" (new user) and "log in via Google" (existing).
   *
   * For creators: role is passed as a query param from the frontend's "Sign up with Google"
   * button, which hits /auth/google?role=creator
   *
   * For users: role defaults to USER
   */
//   async handleGoogleAuth(
//     profile: GoogleProfile,
//     role: UserRole = UserRole.USER,
//   ): Promise<AuthResponse> {
//     let user = await this.userRepo.findOne({
//       where: [
//         { googleId: profile.googleId },
//         { email: profile.email },
//       ],
//     });

//     if (user) {
//       // Existing user — link Google ID if they previously registered locally
//       if (!user.googleId) {
//         user.googleId = profile.googleId;
//         user.provider = AuthProvider.GOOGLE;
//         await this.userRepo.save(user);
//       }

//       if (!user.isActive) {
//         throw new ForbiddenException('Your account has been deactivated');
//       }
//     } else {
//       // New user — create account (Google emails are pre-verified)
//       user = this.userRepo.create({
//         email: profile.email,
//         firstName: profile.firstName,
//         lastName: profile.lastName,
//         avatar: profile.avatar,
//         role,
//         provider: AuthProvider.GOOGLE,
//         isEmailVerified: true, // Google guarantees email ownership
//       });
//       user.googleId = profile.googleId;
//       await this.userRepo.save(user);
//     }

//     return {
//       accessToken: this.signAccessToken(user),
//       user,
//     };
//   }

  // ─── Forgot Password ──────────────────────────────────────────────────────────

  async handleGoogleAuth(
  profile: GoogleProfile,
  role: UserRole = UserRole.USER,
): Promise<AuthResponse> {
  let user: User | null = await this.userRepo.findOne({
    where: [
      { googleId: profile.googleId },
      { email: profile.email },
    ],
  });

  if (user) {
    if (!user.googleId) {
      user.googleId = profile.googleId;
      user.provider = AuthProvider.GOOGLE;
      await this.userRepo.save(user);
    }

    if (!user.isActive) {
      throw new ForbiddenException('Your account has been deactivated');
    }
  } else {
    user = this.userRepo.create({
      email: profile.email,
      firstName: profile.firstName,
      lastName: profile.lastName,
      avatar: profile.avatar,
      role,
      provider: AuthProvider.GOOGLE,
      isEmailVerified: true,
    });
    user.googleId = profile.googleId;
    await this.userRepo.save(user);
  }

  return {
    accessToken: this.signAccessToken(user),
    user,
  };
}
  async forgotPassword(input: ForgotPasswordInput): Promise<MessageResponse> {
    const user = await this.findByEmail(input.email);

    // Always return success — never reveal whether an email exists
    if (!user || user.provider !== AuthProvider.LOCAL) {
      return {
        success: true,
        message:
          'If an account with that email exists, you will receive a reset link shortly.',
      };
    }

    const resetToken = this.generateSecureToken();
    user.passwordResetToken = resetToken;
    user.passwordResetExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
    await this.userRepo.save(user);

    await this.mailService.sendPasswordReset(
      user.email,
      user.firstName,
      resetToken,
    );

    return {
      success: true,
      message:
        'If an account with that email exists, you will receive a reset link shortly.',
    };
  }

  // ─── Reset Password ───────────────────────────────────────────────────────────

  async resetPassword(input: ResetPasswordInput): Promise<MessageResponse> {
    const user = await this.userRepo.findOne({
      where: { passwordResetToken: input.token },
    });

    if (!user) {
      throw new BadRequestException('Invalid or expired password reset token');
    }

    if (!user.passwordResetExpires || new Date() > user.passwordResetExpires) {
      throw new BadRequestException(
        'Password reset token has expired. Please request a new one.',
      );
    }

    // Update password — @BeforeUpdate hook will hash it
    user.password = input.newPassword;
    user.passwordResetToken = null;
    user.passwordResetExpires = null;
    await this.userRepo.save(user);

    return {
      success: true,
      message:
        'Password reset successfully. You can now log in with your new password.',
    };
  }

  // ─── Admin Creation ───────────────────────────────────────────────────────────

  /**
   * Creating admins is intentionally NOT a public endpoint.
   * It requires a secret key set in .env (ADMIN_CREATION_SECRET).
   * This endpoint should only be called by you or a CI script — not exposed to the public.
   */
  async createAdmin(input: CreateAdminInput): Promise<MessageResponse> {
    const secret = this.config.get<string>('ADMIN_CREATION_SECRET');
    if (input.adminSecret !== secret) {
      throw new ForbiddenException('Invalid admin creation secret');
    }

    const existing = await this.findByEmail(input.email);
    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }

    const admin = this.userRepo.create({
      firstName: input.firstName,
      lastName: input.lastName,
      email: input.email.toLowerCase(),
      password: input.password,
      role: UserRole.ADMIN,
      provider: AuthProvider.LOCAL,
      isEmailVerified: true, // Admins are created directly, no email verification
    });

    await this.userRepo.save(admin);

    return { success: true, message: 'Admin account created successfully' };
  }

  // ─── Resend Verification Email ────────────────────────────────────────────────

  async resendVerificationEmail(email: string): Promise<MessageResponse> {
    const user = await this.findByEmail(email);

    if (!user || user.isEmailVerified) {
      return {
        success: true,
        message:
          'If that email is registered and unverified, you will receive a new link.',
      };
    }

    const verificationToken = this.generateSecureToken();
    user.emailVerificationToken = verificationToken;
    user.emailVerificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await this.userRepo.save(user);

    await this.mailService.sendVerificationEmail(
      user.email,
      user.firstName,
      verificationToken,
    );

    return {
      success: true,
      message:
        'If that email is registered and unverified, you will receive a new link.',
    };
  }
}