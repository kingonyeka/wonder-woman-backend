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
import { JwtService } from '@nestjs/jwt';

import { AuthService } from './auth.service';
import { GoogleAuthGuard, JwtAuthGuard } from './guards/auth.guard';
import { User, UserRole } from '../users/entities/user.entity';
import { GoogleProfile } from './strategies/google.strategy';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly config: ConfigService,
    private readonly jwtService: JwtService,
  ) {}

  // ─── Cookie config ────────────────────────────────────────────────────────────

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

  // ─── Google OAuth — Step 1 ───────────────────────────────────────────────────

  @Get('google')
  @UseGuards(GoogleAuthGuard)
  googleAuth() {
    // Passport handles the redirect
  }

  // ─── Google OAuth — Step 2 ───────────────────────────────────────────────────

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

      // NOTE: still passing token in URL for now — tracked as C-03 in the audit.
      // Cookie is already set, so FE can drop the token from the URL in a follow-up PR.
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

  // ─── Email Verification ───────────────────────────────────────────────────────

  @Get('verify-email')
  @HttpCode(HttpStatus.FOUND)
  async verifyEmail(@Query('token') token: string, @Res() res: Response) {
    if (!token) {
      const frontendUrl = this.config.get<string>('FRONTEND_URL');
      return res.redirect(
        `${frontendUrl}/login?error=Missing+verification+token`,
      );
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

  // ─── Socket Token ─────────────────────────────────────────────────────────────
  // Mints a short-lived JWT the frontend hands to the Socket.IO server during
  // its handshake. The real access_token is httpOnly and cannot be read by
  // socket.io-client, so we ask for this scoped token over a normal fetch
  // (which sends the httpOnly cookie) and use it only for the socket connection.
  //
  // The `type: 'socket'` claim lets the gateway reject tokens that weren't
  // minted here (e.g. a leaked regular access token).

  @Get('socket-token')
  @UseGuards(JwtAuthGuard)
  getSocketToken(@Req() req: Request) {
    const user = req.user as User;

    const token = this.jwtService.sign(
      {
        sub: user.id,
        email: user.email,
        role: user.role,
        tokenVersion: user.tokenVersion,
        type: 'socket',
      },
      { expiresIn: '2h' },
    );

    return { token, expiresIn: 2 * 60 * 60 };
  }

  // ─── Health ───────────────────────────────────────────────────────────────────

  @Get('ping')
  ping() {
    return { status: 'auth module alive' };
  }
}