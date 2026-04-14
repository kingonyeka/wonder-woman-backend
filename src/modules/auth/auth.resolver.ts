import { Resolver, Mutation, Args, Query, Context, ObjectType, Field } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { Response } from 'express';
import { AuthService } from './auth.service';
import {
  RegisterInput,
  LoginInput,
  ForgotPasswordInput,
  ResetPasswordInput,
  CreateAdminInput,
} from './dto/auth.dto';

import { User, UserRole } from '../users/entities/user.entity';
import { JwtAuthGuard } from './guards/auth.guard';
import { CurrentUser } from './decorators/auth.decorators';
import { MessageResponse } from '../../common/dto/message-response.dto';

// ─── Cookie config ────────────────────────────────────────────────────────────
// Centralised here so it's consistent across all login mutations and easy
// to change in one place when moving to production.

const COOKIE_NAME = 'access_token';

const cookieOptions = {
  httpOnly: true,       // JS cannot read this cookie — blocks XSS token theft
  secure: process.env.NODE_ENV === 'production',  // HTTPS only in production
  sameSite: 'lax' as const, // 'lax' allows the cookie on top-level navigations
                            // (e.g. clicking a link). Use 'strict' if you never
                            // need cross-site requests.
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days in milliseconds — matches JWT_EXPIRES_IN
  path: '/',            // Cookie is sent on every request to the domain
};

// ─── Login response type ──────────────────────────────────────────────────────
// We no longer return the raw accessToken in the body.
// The token lives only in the HttpOnly cookie.
// We return the user object so the frontend can populate its auth context.

@ObjectType()
class LoginResponse {
  @Field(() => User)
  user!: User;
}

// ─── Resolver ─────────────────────────────────────────────────────────────────

@Resolver()
export class AuthResolver {
  constructor(private readonly authService: AuthService) {}

  // ─── Helpers ──────────────────────────────────────────────────────────────────

  // Pulls the Express Response object out of the GraphQL context so we can
  // set/clear cookies. NestJS passes { req, res } into the context automatically
  // because of context: ({ req }) => ({ req }) in app.module.ts — we need to
  // also expose res. See the note in auth.module.ts about updating app.module.ts.
  private getRes(ctx: { res: Response }): Response {
    return ctx.res;
  }

  private setAuthCookie(res: Response, token: string): void {
    res.cookie(COOKIE_NAME, token, cookieOptions);
  }

  private clearAuthCookie(res: Response): void {
    res.clearCookie(COOKIE_NAME, { path: '/' });
  }

  // ─── User mutations ───────────────────────────────────────────────────────────

  @Mutation(() => MessageResponse, { description: 'Register a new student account' })
  async userRegister(
    @Args('input') input: RegisterInput,
  ): Promise<MessageResponse> {
    return this.authService.register(input, UserRole.USER);
  }

  @Mutation(() => LoginResponse, { description: 'Login as a student' })
  async userLogin(
    @Args('input') input: LoginInput,
    @Context() ctx: { res: Response },
  ): Promise<LoginResponse> {
    const { accessToken, user } = await this.authService.login(input, UserRole.USER);
    this.setAuthCookie(this.getRes(ctx), accessToken);
    return { user };
  }

  // ─── Creator mutations ────────────────────────────────────────────────────────

  @Mutation(() => MessageResponse, { description: 'Register a new Creator account' })
  async creatorRegister(
    @Args('input') input: RegisterInput,
  ): Promise<MessageResponse> {
    return this.authService.register(input, UserRole.CREATOR);
  }

  @Mutation(() => LoginResponse, { description: 'Login as a creator' })
  async creatorLogin(
    @Args('input') input: LoginInput,
    @Context() ctx: { res: Response },
  ): Promise<LoginResponse> {
    const { accessToken, user } = await this.authService.login(input, UserRole.CREATOR);
    this.setAuthCookie(this.getRes(ctx), accessToken);
    return { user };
  }

  // ─── Admin mutations ──────────────────────────────────────────────────────────

  @Mutation(() => MessageResponse, { description: 'Create an admin account — requires ADMIN_CREATION_SECRET' })
  async createAdmin(
    @Args('input') input: CreateAdminInput,
  ): Promise<MessageResponse> {
    return this.authService.createAdmin(input);
  }

  @Mutation(() => LoginResponse, { description: 'Login as an admin' })
  async adminLogin(
    @Args('input') input: LoginInput,
    @Context() ctx: { res: Response },
  ): Promise<LoginResponse> {
    const { accessToken, user } = await this.authService.login(input, UserRole.ADMIN);
    this.setAuthCookie(this.getRes(ctx), accessToken);
    return { user };
  }

  // ─── Logout ───────────────────────────────────────────────────────────────────

  @Mutation(() => MessageResponse, { description: 'Log out — clears the auth cookie' })
  async logout(
    @Context() ctx: { res: Response },
  ): Promise<MessageResponse> {
    this.clearAuthCookie(this.getRes(ctx));
    return { success: true, message: 'Logged out successfully' };
  }

  // ─── Password flow ────────────────────────────────────────────────────────────

  @Mutation(() => MessageResponse, { description: 'Send a password reset email' })
  async forgotPassword(
    @Args('input') input: ForgotPasswordInput,
  ): Promise<MessageResponse> {
    return this.authService.forgotPassword(input);
  }

  @Mutation(() => MessageResponse, { description: 'Reset password using token from email' })
  async resetPassword(
    @Args('input') input: ResetPasswordInput,
  ): Promise<MessageResponse> {
    return this.authService.resetPassword(input);
  }

  @Mutation(() => MessageResponse, { description: 'Resend email verification link' })
  async resendVerificationEmail(
    @Args('email') email: string,
  ): Promise<MessageResponse> {
    return this.authService.resendVerificationEmail(email);
  }

  // ─── Current user ─────────────────────────────────────────────────────────────

  // The frontend calls this on every page load to check if the user is
  // still logged in. The cookie is sent automatically by the browser.
  // Returns null if no valid cookie exists (user is not logged in).
  @Query(() => User, { description: 'Get the currently authenticated user', nullable: true })
  @UseGuards(JwtAuthGuard)
  async me(@CurrentUser() user: User): Promise<User> {
    return user;
  }
}