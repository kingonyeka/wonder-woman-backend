
import {
  Controller,
  Get,
  Query,
  Res,
  UseGuards,
  Req,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import type { Response, Request } from 'express';
import { ConfigService } from '@nestjs/config';
import { AuthService } from './auth.service';

import { GoogleAuthGuard } from './guards/auth.guard';
import { UserRole } from '../users/entities/user.entity';
import { GoogleProfile } from './strategies/google.strategy';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly config: ConfigService,
  ) {}

  private readonly COOKIE_NAME = 'access_token';

  private setCookie(res: Response, token: string): void {
    res.cookie(this.COOKIE_NAME, token, {
      httpOnly: true,
      secure: true,
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: '/',
    });
  }

  @Get('google')
  @UseGuards(GoogleAuthGuard)
  googleAuth() {}

  @Get('google/callback')
  @UseGuards(GoogleAuthGuard)
  async googleCallback(
    @Req() req: Request & { user: GoogleProfile },
    @Query('state') state: string,
    @Res() res: Response,
  ) {
    const frontendUrl = this.config.get<string>('FRONTEND_URL');

    let role: UserRole = UserRole.USER;
    let platform: 'web' | 'mobile' = 'web';

    try {
      const parsed = JSON.parse(decodeURIComponent(state || '{}'));
      if (parsed.role === 'creator') role = UserRole.CREATOR;
      if (parsed.platform === 'mobile') platform = 'mobile';
    } catch {
      // state is optional
    }

    try {
      const { accessToken, user } = await this.authService.handleGoogleAuth(
        req.user,
        role,
      );

      if (!user) throw new Error('Google auth returned no user');

      if (platform === 'mobile') {
        return res.redirect(
          `wonder-woman-app://auth/google-callback#access_token=${accessToken}&role=${user.role}`,
        );
      }

      this.setCookie(res, accessToken);
      return res.redirect(
        `${frontendUrl}/auth-callback?token=${accessToken}&role=${user.role}`,
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';

      if (platform === 'mobile') {
        return res.redirect(
          `wonder-woman-app://auth/google-callback#error=${encodeURIComponent(message)}`,
        );
      }
      return res.redirect(
        `${frontendUrl}/login?error=${encodeURIComponent(message)}`,
      );
    }
  }

  @Get('verify-email')
  @HttpCode(HttpStatus.FOUND)
  async verifyEmail(@Query('token') token: string, @Res() res: Response) {
    if (!token) {
      const frontendUrl = this.config.get<string>('FRONTEND_URL');
      return res.redirect(`${frontendUrl}/login?error=Missing+verification+token`);
    }

    try {
      const { redirectUrl } = await this.authService.verifyEmail(token);
      return res.redirect(redirectUrl);
    } catch (err) {
      const frontendUrl = this.config.get<string>('FRONTEND_URL');
      const message = err instanceof Error ? err.message : 'Unknown error';
      return res.redirect(
        `${frontendUrl}/login?error=${encodeURIComponent(message)}`,
      );
    }
  }

  @Get('ping')
  ping() {
    return { status: 'auth module alive' };
  }
}