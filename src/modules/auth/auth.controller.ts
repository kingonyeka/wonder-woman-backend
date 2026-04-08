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

/**
 * REST controller for flows that can't be done over GraphQL:
 *   1. Google OAuth (must follow redirects — browser-based flow)
 *   2. Email verification (user clicks a link in their email)
 *
 * Everything else (login, register, forgot password, etc.) lives in auth.resolver.ts
 */
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly config: ConfigService,
  ) {}

  // ─── Google OAuth — User Flow ──────────────────────────────────────────────────

  /**
   * Step 1: Frontend redirects here → Passport redirects to Google.
   *
   * The optional ?role=creator query param is stored in the OAuth state
   * so we know after the callback whether this is a user or creator signup.
   *
   * Your Next.js frontend should have two buttons:
   *   "Sign up with Google" → hits /auth/google (role=user by default)
   *   "Sign up as Creator with Google" → hits /auth/google?role=creator
   */
  @Get('google')
  @UseGuards(GoogleAuthGuard)
  googleAuth() {
    // Passport handles the redirect — this body never executes
  }

  /**
   * Step 2: Google redirects back here with the auth code.
   * Passport validates it, calls GoogleStrategy.validate(), and attaches
   * the GoogleProfile to req.user.
   *
   * We then find-or-create the user in our DB, sign a JWT,
   * and redirect to the frontend with the token in the URL fragment.
   *
   * Why a fragment (#)? Fragments never leave the browser, so the token
   * isn't logged by intermediate servers. The frontend JS reads it and stores
   * it in memory (or a secure httpOnly cookie if you upgrade later).
   */
  @Get('google/callback')
  @UseGuards(GoogleAuthGuard)
  async googleCallback(
    @Req() req: Request & { user: GoogleProfile },
    @Query('state') state: string,
    @Res() res: Response,
  ) {
    // Parse role from OAuth state (if passed)
    let role: UserRole = UserRole.USER;
    try {
      const parsed = JSON.parse(decodeURIComponent(state || '{}'));
      if (parsed.role === 'creator') role = UserRole.CREATOR;
    } catch {
      // state is optional — default to USER
    }

    try {
      const { accessToken, user } = await this.authService.handleGoogleAuth(
        req.user,
        role,
      );

      if (!user) {
        throw new Error('Google auth returned no user');
      }

      const frontendUrl = this.config.get<string>('FRONTEND_URL');

      // Redirect to home with token in fragment — frontend extracts it
      // e.g. https://yourapp.com/#access_token=xxx&role=user
      return res.redirect(
        `${frontendUrl}/#access_token=${accessToken}&role=${user.role}`,
      );
    } catch (err) {
      const frontendUrl = this.config.get<string>('FRONTEND_URL');
      const message = err instanceof Error ? err.message : 'Unknown error';
      return res.redirect(
        `${frontendUrl}/auth/error?message=${encodeURIComponent(message)}`,
      );
    }
  }

//   @Get('google/callback')
//   @UseGuards(GoogleAuthGuard)
//   async googleCallback(
//   @Req() req: Request & { user: GoogleProfile },
//   @Query('state') state: string,
//   @Res() res: Response,
// ) {
//   let role: UserRole = UserRole.USER;

//   try {
//     const parsed = JSON.parse(decodeURIComponent(state || '{}'));
//     if (parsed.role === 'creator') role = UserRole.CREATOR;
//   } catch {
//     // ignore — default USER
//   }

//   try {
//     const { accessToken, user } = await this.authService.handleGoogleAuth(
//       req.user,
//       role,
//     );

//     if (!user) {
//       throw new Error('Google auth returned no user');
//     }

//     const frontendUrl = this.config.get<string>('FRONTEND_URL');

//     // ✅ Set secure HTTP-only cookie
//     res.cookie('accessToken', accessToken, {
//       httpOnly: true,
//       secure: false, // ⚠️ set to true in production (HTTPS)
//       sameSite: 'lax',
//       // optional:
//       // maxAge: 1000 * 60 * 60 * 24, // 1 day
//     });

//     // ✅ Clean redirect — NO token in URL
//     return res.redirect(`${frontendUrl}/dashboard`);
//   } catch (err) {
//     const frontendUrl = this.config.get<string>('FRONTEND_URL');
//     const message = err instanceof Error ? err.message : 'Unknown error';

//     return res.redirect(
//       `${frontendUrl}/auth/error?message=${encodeURIComponent(message)}`,
//     );
//   }
// }

  // ─── Email Verification ────────────────────────────────────────────────────────

  /**
   * User clicks the link in their inbox:
   * https://yourapi.com/auth/verify-email?token=abc123
   *
   * We verify the token, mark the email as verified,
   * and redirect them to the login page on the frontend.
   */
  @Get('verify-email')
  @HttpCode(HttpStatus.FOUND)
  async verifyEmail(@Query('token') token: string, @Res() res: Response) {
    if (!token) {
      const frontendUrl = this.config.get<string>('FRONTEND_URL');
      return res.redirect(`${frontendUrl}/auth/error?message=Missing+verification+token`);
    }

    try {
      const { redirectUrl } = await this.authService.verifyEmail(token);
      return res.redirect(redirectUrl);
    } catch (err) {
      const frontendUrl = this.config.get<string>('FRONTEND_URL');
      const message = err instanceof Error ? err.message : 'Unknown error';
      return res.redirect(
        `${frontendUrl}/auth/error?message=${encodeURIComponent(message)}`,
      );
    }
  }

  // ─── Health / Debug ────────────────────────────────────────────────────────────

  @Get('ping')
  ping() {
    return { status: 'auth module alive' };
  }
}