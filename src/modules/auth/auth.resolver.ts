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

const COOKIE_NAME = 'access_token';

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'none' as const, // ✅ changed from 'lax' to 'none' for cross-origin
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: '/',
};

@ObjectType()
class LoginResponse {
  @Field(() => User)
  user!: User;

  @Field()
  accessToken!: string; // ✅ added
}

@Resolver()
export class AuthResolver {
  constructor(private readonly authService: AuthService) {}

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
    return { user, accessToken }; // ✅ return token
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
    return { user, accessToken }; // ✅ return token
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
    return { user, accessToken };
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

  @Query(() => User, { description: 'Get the currently authenticated user', nullable: true })
  @UseGuards(JwtAuthGuard)
  async me(@CurrentUser() user: User): Promise<User> {
    return user;
  }
}