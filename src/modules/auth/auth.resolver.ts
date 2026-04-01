import { Resolver, Mutation, Args, Query } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import {
  RegisterInput,
  LoginInput,
  ForgotPasswordInput,
  ResetPasswordInput,
  CreateAdminInput,
  AuthResponse,
  
} from './dto/auth.dto';

import { User, UserRole } from '../users/entities/user.entity';
import { JwtAuthGuard } from './guards/auth.guard';
import { CurrentUser } from './decorators/auth.decorators';
import { MessageResponse } from '../../common/dto/message-response.dto';


@Resolver()
export class AuthResolver {
  constructor(private readonly authService: AuthService) {}

  // ─── User Mutations ────────────────────────────────────────────────────────────

  @Mutation(() => MessageResponse, { description: 'Register a new student account' })
  async userRegister(
    @Args('input') input: RegisterInput,
  ): Promise<MessageResponse> {
    return this.authService.register(input, UserRole.USER);
  }

  @Mutation(() => AuthResponse, { description: 'Login as a student' })
  async userLogin(
    @Args('input') input: LoginInput,
  ): Promise<AuthResponse> {
    return this.authService.login(input, UserRole.USER);
  }

  // ─── Creator Mutations ─────────────────────────────────────────────────────────

  @Mutation(() => MessageResponse, { description: 'Register a new Creator account' })
  async creatorRegister(
    @Args('input') input: RegisterInput,
  ): Promise<MessageResponse> {
    return this.authService.register(input, UserRole.CREATOR);
  }

  @Mutation(() => AuthResponse, { description: 'Login as an Creator' })
  async creatorLogin(
    @Args('input') input: LoginInput,
  ): Promise<AuthResponse> {
    return this.authService.login(input, UserRole.CREATOR);
  }

  // ─── Admin Mutations ───────────────────────────────────────────────────────────

  @Mutation(() => MessageResponse, { description: 'Create an admin account — requires ADMIN_CREATION_SECRET' })
  async createAdmin(
    @Args('input') input: CreateAdminInput,
  ): Promise<MessageResponse> {
    return this.authService.createAdmin(input);
  }

  @Mutation(() => AuthResponse, { description: 'Login as an admin' })
  async adminLogin(
    @Args('input') input: LoginInput,
  ): Promise<AuthResponse> {
    return this.authService.login(input, UserRole.ADMIN);
  }

  // ─── Password Flow ─────────────────────────────────────────────────────────────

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

  // ─── Current User Query ────────────────────────────────────────────────────────

  @Query(() => User, { description: 'Get the currently authenticated user' })
  @UseGuards(JwtAuthGuard)
  async me(@CurrentUser() user: User): Promise<User> {
    return user;
  }
}