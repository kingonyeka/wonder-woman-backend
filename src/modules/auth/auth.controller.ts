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

  // ─── Cookie config ────────────────────────────────────────────────────────────
  // Must match the cookie name the JWT strategy reads and the middleware checks.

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
  // Frontend redirects to this URL → Passport redirects to Google.
  // Pass ?role=user (default) or ?role=creator so we know which account type
  // to create after the callback.

  @Get('google')
  @UseGuards(GoogleAuthGuard)
  googleAuth() {
    // Passport handles the redirect — this body never executes
  }

  // ─── Google OAuth — Step 2 ───────────────────────────────────────────────────
  // Google redirects back here with the auth code.
  // We find-or-create the user, set an httpOnly cookie, and redirect cleanly
  // to /dashboard — NO token ever appears in the URL bar.

  // @Get('google/callback')
  // @UseGuards(GoogleAuthGuard)
  // async googleCallback(
  //   @Req() req: Request & { user: GoogleProfile },
  //   @Query('state') state: string,
  //   @Res() res: Response,
  // ) {
  //   const frontendUrl = this.config.get<string>('FRONTEND_URL');

  //   // Parse role from OAuth state (passed as ?role=user or ?role=creator)
  //   let role: UserRole = UserRole.USER;
  //   try {
  //     const parsed = JSON.parse(decodeURIComponent(state || '{}'));
  //     if (parsed.role === 'creator') role = UserRole.CREATOR;
  //   } catch {
  //     // state is optional — default to USER
  //   }

  //   try {
  //     const { accessToken, user } = await this.authService.handleGoogleAuth(
  //       req.user,
  //       role,
  //     );

  //     if (!user) throw new Error('Google auth returned no user');

  //     // Set the token in an httpOnly cookie — identical to what the GraphQL
  //     // login mutations do. The token NEVER appears in the URL bar.
  //     this.setCookie(res, accessToken);

  //     // Redirect to the right dashboard based on role.
  //     // The FE middleware and auth context will pick up the cookie automatically.
  //     const destination = user.role === UserRole.CREATOR
  //       ? `${frontendUrl}/creator-dashboard`
  //       : `${frontendUrl}/dashboard`;

  //     return res.redirect(destination);
  //   } catch (err) {
  //     const message = err instanceof Error ? err.message : 'Unknown error';
  //     return res.redirect(
  //       `${frontendUrl}/login?error=${encodeURIComponent(message)}`,
  //     );
  //   }
  // }

  @Get('google/callback')
@UseGuards(GoogleAuthGuard)
async googleCallback(
  @Req() req: Request & { user: GoogleProfile },
  @Query('state') state: string,
  @Res() res: Response,
) {
  const frontendUrl = this.config.get<string>('FRONTEND_URL');

  let role: UserRole = UserRole.USER;
  try {
    const parsed = JSON.parse(decodeURIComponent(state || '{}'));
    if (parsed.role === 'creator') role = UserRole.CREATOR;
  } catch {
    // default to USER
  }

  try {
    const { accessToken, user } = await this.authService.handleGoogleAuth(
      req.user,
      role,
    );

    if (!user) throw new Error('Google auth returned no user');

    // Set cookie (for browsers that allow it)
    this.setCookie(res, accessToken);

    // Also pass token in URL (fallback for browsers that block cross-origin cookies)
    const destination = user.role === UserRole.CREATOR
      ? `${frontendUrl}/creator-dashboard?token=${accessToken}`
      : `${frontendUrl}/dashboard?token=${accessToken}`;

    return res.redirect(destination);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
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

  // ─── Health ───────────────────────────────────────────────────────────────────

  @Get('ping')
  ping() {
    return { status: 'auth module alive' };
  }
}