import {
  Injectable,
  UnauthorizedException,
  ForbiddenException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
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
} from './dto/auth.dto';

import { AuthProvider, User, UserRole } from '../users/entities/user.entity';
import { UserProfile } from '../users/entities/user-profile.entity';
import { UserStreak } from '../users/entities/user-streak.entity';
import { NotificationSettings } from '../notifications/entities/notification.settings.entity';
import { GoogleProfile } from './strategies/google.strategy';
import { VerificationMail } from '../../infrastructure/mail/templates/verification.mail';
import { PasswordResetMail } from '../../infrastructure/mail/templates/password-reset.mail';
import { PasswordResetSuccessMail } from '../../infrastructure/mail/templates/password-reset-success.mail';
import { WelcomeMail } from '../../infrastructure/mail/templates/welcome.mail';
import { MessageResponse } from '../../common/dto/message-response.dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private userRepo: Repository<User>,
    @InjectRepository(UserProfile)
    private profileRepo: Repository<UserProfile>,
    @InjectRepository(UserStreak)
    private streakRepo: Repository<UserStreak>,
    private dataSource: DataSource,
    private jwtService: JwtService,
    private config: ConfigService,
    private verificationMail: VerificationMail,
    private passwordResetMail: PasswordResetMail,
    private passwordResetSuccessMail: PasswordResetSuccessMail,
    private welcomeMail: WelcomeMail,
  ) {}

  // ─── Helpers ──────────────────────────────────────────────────────────────────

  private signAccessToken(user: User): string {
    return this.jwtService.sign(
      { sub: user.id, email: user.email, role: user.role, tokenVersion: user.tokenVersion },
      { expiresIn: this.config.get('JWT_EXPIRES_IN', '15m') },
    );
  }

  private generateSecureToken(): string {
    return crypto.randomBytes(32).toString('hex');
  }

  private async findByEmail(email: string): Promise<User | null> {
    return this.userRepo.findOne({ where: { email: email.toLowerCase() } });
  }

  // ─── User / Creator Registration ──────────────────────────────────────────────

  async register(input: RegisterInput, role: UserRole): Promise<MessageResponse> {
    const email = input.email.toLowerCase();

    const existing = await this.findByEmail(email);
    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }

    const verificationToken = this.generateSecureToken();
    const expires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    await this.dataSource.transaction(async (manager) => {
      const user = manager.create(User, {
        email,
        password: input.password,
        role,
        provider: AuthProvider.LOCAL,
        isEmailVerified: false,
        emailVerificationToken: verificationToken,
        emailVerificationExpires: expires,
      });

      const savedUser = await manager.save(User, user);

      const profile = manager.create(UserProfile, {
        firstName: input.firstName,
        lastName: input.lastName,
        user: savedUser,
      });

      await manager.save(UserProfile, profile);

      const notificationSettings = manager.create(NotificationSettings, {
        user: savedUser,
      });

      await manager.save(NotificationSettings, notificationSettings);

      await manager.save(UserStreak, manager.create(UserStreak, { user: savedUser }));
    });

    // Only send verification email on registration.
    // Welcome email is sent after the user clicks the verification link.
    await this.verificationMail.send(email, input.firstName, verificationToken);

    return {
      success: true,
      message: 'Account created! Please check your email to verify your account.',
    };
  }

  // ─── Email Verification ───────────────────────────────────────────────────────

  async verifyEmail(token: string): Promise<{ redirectUrl: string }> {
    const user = await this.userRepo.findOne({
      where: { emailVerificationToken: token },
      relations: ['profile'],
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

    // Welcome email — fire-and-forget so it doesn't block the redirect
    this.welcomeMail
      .send(user.email, user.profile?.firstName || '')
      .catch(() => null);

    const loginPath = user.role === UserRole.CREATOR ? '/creator-login' : '/creator-login';
    return {
      redirectUrl: `${this.config.get('FRONTEND_URL')}${loginPath}?verified=true`,
    };
  }

  // ─── Login ────────────────────────────────────────────────────────────────────

  async login(input: LoginInput, expectedRole?: UserRole): Promise<AuthResponse> {
    const user = await this.findByEmail(input.email);

    if (!user || !(await user.comparePassword(input.password))) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (!user.isActive) {
      throw new ForbiddenException('Your account has been deactivated');
    }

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

    const token = this.signAccessToken(user);
    this.updateLoginStreak(user.id).catch(() => null);
    return { accessToken: token, user };
  }

  // ─── Google SSO ───────────────────────────────────────────────────────────────

  async handleGoogleAuth(
    profile: GoogleProfile,
    role: UserRole = UserRole.USER,
  ): Promise<AuthResponse> {
    let user: User | null = await this.userRepo.findOne({
      where: [{ googleId: profile.googleId }, { email: profile.email }],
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

      if (!user.profile) {
        const newProfile = this.profileRepo.create({
          firstName: profile.firstName,
          lastName: profile.lastName,
          avatar: profile.avatar,
          user,
        });
        await this.profileRepo.save(newProfile);
      }
    } else {
      user = await this.dataSource.transaction(async (manager) => {
        const newUser = manager.create(User, {
          email: profile.email,
          googleId: profile.googleId,
          role,
          provider: AuthProvider.GOOGLE,
          isEmailVerified: true,
        });

        const savedUser = await manager.save(User, newUser);

        const newProfile = manager.create(UserProfile, {
          firstName: profile.firstName,
          lastName: profile.lastName,
          avatar: profile.avatar,
          user: savedUser,
        });

        await manager.save(UserProfile, newProfile);

        const notificationSettings = manager.create(NotificationSettings, {
          user: savedUser,
        });

        await manager.save(NotificationSettings, notificationSettings);

        // Google users are auto-verified — send welcome email immediately
        this.welcomeMail
          .send(savedUser.email, profile.firstName)
          .catch(() => null);

        return savedUser;
      });
    }

    return {
      accessToken: this.signAccessToken(user),
      user,
    };
  }

  // ─── Login Streak Tracking ────────────────────────────────────────────────────

  private async updateLoginStreak(userId: string): Promise<void> {
    try {
      let streak = await this.streakRepo.findOne({ where: { userId } });
      if (!streak) {
        streak = this.streakRepo.create({ userId });
      }

      const today = new Date().toISOString().split('T')[0];
      const lastDate = streak.lastLoginDate
        ? new Date(streak.lastLoginDate).toISOString().split('T')[0]
        : null;

      if (lastDate === today) return;

      const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
      if (lastDate === yesterday) {
        streak.currentStreak += 1;
      } else {
        streak.currentStreak = 1;
      }

      if (streak.currentStreak > streak.longestStreak) {
        streak.longestStreak = streak.currentStreak;
      }

      streak.lastLoginDate = new Date(today);
      await this.streakRepo.save(streak);
    } catch {
      // Non-critical — don't fail login on streak errors
    }
  }

  // ─── Forgot Password ──────────────────────────────────────────────────────────

  async forgotPassword(input: ForgotPasswordInput): Promise<MessageResponse> {
    const safeResponse: MessageResponse = {
      success: true,
      message: 'If an account with that email exists, you will receive a reset link shortly.',
    };

    const user = await this.findByEmail(input.email);

    if (!user || user.provider !== AuthProvider.LOCAL) {
      return safeResponse;
    }

    const resetToken = this.generateSecureToken();
    user.passwordResetToken = resetToken;
    user.passwordResetExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
    await this.userRepo.save(user);

    await this.passwordResetMail.send(
      user.email,
      user.profile?.firstName || '',
      resetToken,
    );

    return safeResponse;
  }

  // ─── Reset Password ───────────────────────────────────────────────────────────

  async resetPassword(input: ResetPasswordInput): Promise<MessageResponse> {
    const user = await this.userRepo.findOne({
      where: { passwordResetToken: input.token },
      relations: ['profile'],
    });

    if (!user) {
      throw new BadRequestException('Invalid or expired password reset token');
    }

    if (!user.passwordResetExpires || new Date() > user.passwordResetExpires) {
      throw new BadRequestException(
        'Password reset token has expired. Please request a new one.',
      );
    }

    user.password = input.newPassword;
    user.passwordResetToken = null;
    user.passwordResetExpires = null;
    await this.userRepo.save(user);

    // Fire-and-forget — don't block the response on email delivery
    this.passwordResetSuccessMail
      .send(user.email, user.profile?.firstName || '')
      .catch(() => null);

    return {
      success: true,
      message: 'Password reset successfully. You can now log in with your new password.',
    };
  }

  // ─── Admin Creation ───────────────────────────────────────────────────────────

  async createAdmin(input: CreateAdminInput): Promise<MessageResponse> {
    const secret = this.config.get<string>('ADMIN_CREATION_SECRET');
    if (input.adminSecret !== secret) {
      throw new ForbiddenException('Invalid admin creation secret');
    }

    const email = input.email.toLowerCase();

    const existing = await this.findByEmail(email);
    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }

    await this.dataSource.transaction(async (manager) => {
      const admin = manager.create(User, {
        email,
        password: input.password,
        role: UserRole.ADMIN,
        provider: AuthProvider.LOCAL,
        isEmailVerified: true,
      });

      const savedAdmin = await manager.save(User, admin);

      const profile = manager.create(UserProfile, {
        firstName: input.firstName,
        lastName: input.lastName,
        user: savedAdmin,
      });

      await manager.save(UserProfile, profile);

      const notificationSettings = manager.create(NotificationSettings, {
        user: savedAdmin,
      });

      await manager.save(NotificationSettings, notificationSettings);
    });

    return { success: true, message: 'Admin account created successfully' };
  }

  // ─── Resend Verification Email ────────────────────────────────────────────────

  async resendVerificationEmail(email: string): Promise<MessageResponse> {
    const safeResponse: MessageResponse = {
      success: true,
      message: 'If that email is registered and unverified, you will receive a new link.',
    };

    const user = await this.findByEmail(email);

    if (!user || user.isEmailVerified || user.provider !== AuthProvider.LOCAL) {
      return safeResponse;
    }

    const verificationToken = this.generateSecureToken();
    user.emailVerificationToken = verificationToken;
    user.emailVerificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await this.userRepo.save(user);

    await this.verificationMail.send(
      user.email,
      user.profile?.firstName || '',
      verificationToken,
    );

    return safeResponse;
  }

  // ─── Logout from all devices ──────────────────────────────────────────────────

  async logoutFromAllDevices(userId: string): Promise<MessageResponse> {
    await this.userRepo.increment({ id: userId }, 'tokenVersion', 1);
    return { success: true, message: 'Logged out from all devices successfully' };
  }
}