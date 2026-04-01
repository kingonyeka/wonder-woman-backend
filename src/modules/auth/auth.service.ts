// import {
//   Injectable,
//   BadRequestException,
//   UnauthorizedException,
//   ForbiddenException,
//   ConflictException,
// } from '@nestjs/common';
// import { InjectRepository } from '@nestjs/typeorm';
// import { DataSource, Repository } from 'typeorm';
// import { JwtService } from '@nestjs/jwt';
// import { ConfigService } from '@nestjs/config';
// import * as crypto from 'crypto';

// import {
//   RegisterInput,
//   LoginInput,
//   ForgotPasswordInput,
//   ResetPasswordInput,
//   CreateAdminInput,
//   AuthResponse,
 
// } from './dto/auth.dto';

// import { AuthProvider, User, UserRole } from '../users/entities/user.entity';
// import { UserProfile } from '../users/entities/user-profile.entity';
// import { GoogleProfile } from './strategies/google.strategy';
// import { PasswordResetMail } from 'src/infrastructure/mail/templates/password-reset.mail';
// import { VerificationMail } from 'src/infrastructure/mail/templates/verification.mail';
// import { MessageResponse } from 'src/common/dto/message-response.dto';

// @Injectable()
// export class AuthService {
//   constructor(
//     @InjectRepository(User)
//     private userRepo: Repository<User>,
//     @InjectRepository(UserProfile)
//     private profileRepo: Repository<UserProfile>,
//     private dataSource: DataSource,
//     private jwtService: JwtService,
//     private config: ConfigService,
//     private verificationMail: VerificationMail,
//     private passwordResetMail: PasswordResetMail,
//   ) {}

//   // ─── Helpers ──────────────────────────────────────────────────────────────────

//   private signAccessToken(user: User): string {
//     return this.jwtService.sign(
//       { sub: user.id, email: user.email, role: user.role },
//       { expiresIn: this.config.get('JWT_EXPIRES_IN', '15m') },
//     );
//   }

//   private generateSecureToken(): string {
//     return crypto.randomBytes(32).toString('hex');
//   }

//   private async findByEmail(email: string): Promise<User | null> {
//     return this.userRepo.findOne({ where: { email: email.toLowerCase() } });
//   }

//   // ─── User / Creator Registration ──────────────────────────────────────────────

//   async register(input: RegisterInput, role: UserRole): Promise<MessageResponse> {
//     const existing = await this.findByEmail(input.email);
//     if (existing) {
//       throw new ConflictException('An account with this email already exists');
//     }

//     const verificationToken = this.generateSecureToken();
//     const expires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

//     await this.dataSource.transaction(async (manager) => {
//       const user = manager.create(User, {
//         email: input.email.toLowerCase(),
//         password: input.password,
//         role,
//         provider: AuthProvider.LOCAL,
//         isEmailVerified: false,
//         emailVerificationToken: verificationToken,
//         emailVerificationExpires: expires,
//       });

//       const savedUser = await manager.save(User, user);

//       const profile = manager.create(UserProfile, {
//         firstName: input.firstName,
//         lastName: input.lastName,
//         user: savedUser,
//       });

//       await manager.save(UserProfile, profile);
//     });

//     await this.verificationMail.send(
//       input.email.toLowerCase(),
//       input.firstName,
//       verificationToken,
//     );

//     return {
//       success: true,
//       message: 'Account created! Please check your email to verify your account.',
//     };
//   }

//   // ─── Email Verification ───────────────────────────────────────────────────────

//   async verifyEmail(token: string): Promise<{ redirectUrl: string }> {
//     const user = await this.userRepo.findOne({
//       where: { emailVerificationToken: token },
//     });

//     if (!user) {
//       throw new BadRequestException('Invalid verification token');
//     }

//     if (!user.emailVerificationExpires || new Date() > user.emailVerificationExpires) {
//       throw new BadRequestException(
//         'Verification token has expired. Please request a new one.',
//       );
//     }

//     user.isEmailVerified = true;
//     user.emailVerificationToken = null;
//     user.emailVerificationExpires = null;
//     await this.userRepo.save(user);

//     const loginPath = user.role === UserRole.CREATOR ? '/creator/login' : '/login';
//     return {
//       redirectUrl: `${this.config.get('FRONTEND_URL')}${loginPath}?verified=true`,
//     };
//   }

//   // ─── Login ────────────────────────────────────────────────────────────────────

//   async login(input: LoginInput, expectedRole?: UserRole): Promise<AuthResponse> {
//     const user = await this.findByEmail(input.email);

//     if (!user || !(await user.comparePassword(input.password))) {
//       throw new UnauthorizedException('Invalid email or password');
//     }

//     if (!user.isActive) {
//       throw new ForbiddenException('Your account has been deactivated');
//     }

//     if (expectedRole && user.role !== expectedRole) {
//       throw new UnauthorizedException(
//         `No ${expectedRole} account found with this email`,
//       );
//     }

//     if (!user.isEmailVerified) {
//       throw new ForbiddenException(
//         'Please verify your email before logging in. Check your inbox.',
//       );
//     }

//     return {
//       accessToken: this.signAccessToken(user),
//       user,
//     };
//   }

//   // ─── Google SSO ───────────────────────────────────────────────────────────────

//   async handleGoogleAuth(
//     profile: GoogleProfile,
//     role: UserRole = UserRole.USER,
//   ): Promise<AuthResponse> {
//     let user: User | null = await this.userRepo.findOne({
//       where: [{ googleId: profile.googleId }, { email: profile.email }],
//     });

//     if (user) {
//       if (!user.googleId) {
//         user.googleId = profile.googleId;
//         user.provider = AuthProvider.GOOGLE;
//         await this.userRepo.save(user);
//       }

//       if (!user.isActive) {
//         throw new ForbiddenException('Your account has been deactivated');
//       }

//       // Defensive — create profile if missing (e.g. migrated data)
//       if (!user.profile) {
//         const newProfile = this.profileRepo.create({
//           firstName: profile.firstName,
//           lastName: profile.lastName,
//           avatar: profile.avatar,
//           user,
//         });
//         await this.profileRepo.save(newProfile);
//       }
//     } else {
//       user = await this.dataSource.transaction(async (manager) => {
//         const newUser = manager.create(User, {
//           email: profile.email,
//           googleId: profile.googleId,
//           role,
//           provider: AuthProvider.GOOGLE,
//           isEmailVerified: true,
//         });

//         const savedUser = await manager.save(User, newUser);

//         const newProfile = manager.create(UserProfile, {
//           firstName: profile.firstName,
//           lastName: profile.lastName,
//           avatar: profile.avatar,
//           user: savedUser,
//         });

//         await manager.save(UserProfile, newProfile);

//         return savedUser;
//       });
//     }

//     return {
//       accessToken: this.signAccessToken(user),
//       user,
//     };
//   }

//   // ─── Forgot Password ──────────────────────────────────────────────────────────

//   async forgotPassword(input: ForgotPasswordInput): Promise<MessageResponse> {
//     const user = await this.findByEmail(input.email);

//     if (!user || user.provider !== AuthProvider.LOCAL) {
//       return {
//         success: true,
//         message: 'If an account with that email exists, you will receive a reset link shortly.',
//       };
//     }

//     const resetToken = this.generateSecureToken();
//     user.passwordResetToken = resetToken;
//     user.passwordResetExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
//     await this.userRepo.save(user);

//     await this.passwordResetMail.send(
//       user.email,
//       user.profile?.firstName || '',
//       resetToken,
//     );

//     return {
//       success: true,
//       message: 'If an account with that email exists, you will receive a reset link shortly.',
//     };
//   }

//   // ─── Reset Password ───────────────────────────────────────────────────────────

//   async resetPassword(input: ResetPasswordInput): Promise<MessageResponse> {
//     const user = await this.userRepo.findOne({
//       where: { passwordResetToken: input.token },
//     });

//     if (!user) {
//       throw new BadRequestException('Invalid or expired password reset token');
//     }

//     if (!user.passwordResetExpires || new Date() > user.passwordResetExpires) {
//       throw new BadRequestException(
//         'Password reset token has expired. Please request a new one.',
//       );
//     }

//     user.password = input.newPassword;
//     user.passwordResetToken = null;
//     user.passwordResetExpires = null;
//     await this.userRepo.save(user);

//     return {
//       success: true,
//       message: 'Password reset successfully. You can now log in with your new password.',
//     };
//   }

//   // ─── Admin Creation ───────────────────────────────────────────────────────────

//   async createAdmin(input: CreateAdminInput): Promise<MessageResponse> {
//     const secret = this.config.get<string>('ADMIN_CREATION_SECRET');
//     if (input.adminSecret !== secret) {
//       throw new ForbiddenException('Invalid admin creation secret');
//     }

//     const existing = await this.findByEmail(input.email);
//     if (existing) {
//       throw new ConflictException('An account with this email already exists');
//     }

//     await this.dataSource.transaction(async (manager) => {
//       const admin = manager.create(User, {
//         email: input.email.toLowerCase(),
//         password: input.password,
//         role: UserRole.ADMIN,
//         provider: AuthProvider.LOCAL,
//         isEmailVerified: true,
//       });

//       const savedAdmin = await manager.save(User, admin);

//       const profile = manager.create(UserProfile, {
//         firstName: input.firstName,
//         lastName: input.lastName,
//         user: savedAdmin,
//       });

//       await manager.save(UserProfile, profile);
//     });

//     return { success: true, message: 'Admin account created successfully' };
//   }

//   // ─── Resend Verification Email ────────────────────────────────────────────────

//   async resendVerificationEmail(email: string): Promise<MessageResponse> {
//     const user = await this.findByEmail(email);

//     if (!user || user.isEmailVerified) {
//       return {
//         success: true,
//         message: 'If that email is registered and unverified, you will receive a new link.',
//       };
//     }

//     const verificationToken = this.generateSecureToken();
//     user.emailVerificationToken = verificationToken;
//     user.emailVerificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
//     await this.userRepo.save(user);

//     await this.verificationMail.send(
//       user.email,
//       user.profile?.firstName || '',
//       verificationToken,
//     );

//     return {
//       success: true,
//       message: 'If that email is registered and unverified, you will receive a new link.',
//     };
//   }
// }

import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
  ForbiddenException,
  ConflictException,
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
import { NotificationSettings } from '../notifications/entities/notification.settings.entity';
import { GoogleProfile } from './strategies/google.strategy';
import { PasswordResetMail } from 'src/infrastructure/mail/templates/password-reset.mail';
import { VerificationMail } from 'src/infrastructure/mail/templates/verification.mail';
import { MessageResponse } from 'src/common/dto/message-response.dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private userRepo: Repository<User>,
    @InjectRepository(UserProfile)
    private profileRepo: Repository<UserProfile>,
    private dataSource: DataSource,
    private jwtService: JwtService,
    private config: ConfigService,
    private verificationMail: VerificationMail,
    private passwordResetMail: PasswordResetMail,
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
    const existing = await this.findByEmail(input.email);
    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }

    const verificationToken = this.generateSecureToken();
    const expires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    await this.dataSource.transaction(async (manager) => {
      const user = manager.create(User, {
        email: input.email.toLowerCase(),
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

      // Create notification settings with defaults in the same transaction
      const notificationSettings = manager.create(NotificationSettings, {
        user: savedUser,
      });

      await manager.save(NotificationSettings, notificationSettings);
    });

    await this.verificationMail.send(
      input.email.toLowerCase(),
      input.firstName,
      verificationToken,
    );

    return {
      success: true,
      message: 'Account created! Please check your email to verify your account.',
    };
  }

  // ─── Email Verification ───────────────────────────────────────────────────────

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

    const loginPath = user.role === UserRole.CREATOR ? '/creator/login' : '/login';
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

    return {
      accessToken: this.signAccessToken(user),
      user,
    };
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

      // Defensive — create profile if missing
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

        // Create notification settings with defaults in the same transaction
        const notificationSettings = manager.create(NotificationSettings, {
          user: savedUser,
        });

        await manager.save(NotificationSettings, notificationSettings);

        return savedUser;
      });
    }

    return {
      accessToken: this.signAccessToken(user),
      user,
    };
  }

  // ─── Forgot Password ──────────────────────────────────────────────────────────

  async forgotPassword(input: ForgotPasswordInput): Promise<MessageResponse> {
    const user = await this.findByEmail(input.email);

    if (!user || user.provider !== AuthProvider.LOCAL) {
      return {
        success: true,
        message: 'If an account with that email exists, you will receive a reset link shortly.',
      };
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

    return {
      success: true,
      message: 'If an account with that email exists, you will receive a reset link shortly.',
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

    user.password = input.newPassword;
    user.passwordResetToken = null;
    user.passwordResetExpires = null;
    await this.userRepo.save(user);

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

    const existing = await this.findByEmail(input.email);
    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }

    await this.dataSource.transaction(async (manager) => {
      const admin = manager.create(User, {
        email: input.email.toLowerCase(),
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

      // Create notification settings with defaults in the same transaction
      const notificationSettings = manager.create(NotificationSettings, {
        user: savedAdmin,
      });

      await manager.save(NotificationSettings, notificationSettings);
    });

    return { success: true, message: 'Admin account created successfully' };
  }

  // ─── Resend Verification Email ────────────────────────────────────────────────

  async resendVerificationEmail(email: string): Promise<MessageResponse> {
    const user = await this.findByEmail(email);

    if (!user || user.isEmailVerified) {
      return {
        success: true,
        message: 'If that email is registered and unverified, you will receive a new link.',
      };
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

    return {
      success: true,
      message: 'If that email is registered and unverified, you will receive a new link.',
    };
  }
}