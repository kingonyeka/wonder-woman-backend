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
  MessageResponse,
} from "../../dto/auth.dto"




import { User, UserRole } from '../users/entities/user.entity';
import { JwtAuthGuard } from './guards/auth.guard';
import { CurrentUser } from './decorators/auth.decorators';

@Resolver()
export class AuthResolver {
  constructor(private readonly authService: AuthService) {}

  // ─── User Mutations ────────────────────────────────────────────────────────────

  /**
   * Standard user registration.
   * After this, user gets an email and must verify before they can log in.
   */
  @Mutation(() => MessageResponse)
  async userRegister(@Args('input') input: RegisterInput): Promise<MessageResponse> {
    return this.authService.register(input, UserRole.USER);
  }

  @Mutation(() => AuthResponse)
  async userLogin(@Args('input') input: LoginInput): Promise<AuthResponse> {
    return this.authService.login(input, UserRole.USER);
  }

  // ─── Creator Mutations ─────────────────────────────────────────────────────────

  /**
   * Creator registration — same flow as user but role = CREATOR.
   * Google SSO for creators is handled via REST (see auth.controller.ts).
   */
  @Mutation(() => MessageResponse)
  async creatorRegister(@Args('input') input: RegisterInput): Promise<MessageResponse> {
    return this.authService.register(input, UserRole.CREATOR);
  }

  @Mutation(() => AuthResponse)
  async creatorLogin(@Args('input') input: LoginInput): Promise<AuthResponse> {
    return this.authService.login(input, UserRole.CREATOR);
  }

  // ─── Admin Mutations ───────────────────────────────────────────────────────────

  /**
   * Create an admin. Requires the ADMIN_CREATION_SECRET env variable.
   * Typically called from a seed script or internal dashboard.
   */
  @Mutation(() => MessageResponse)
  async createAdmin(@Args('input') input: CreateAdminInput): Promise<MessageResponse> {
    return this.authService.createAdmin(input);
  }

  @Mutation(() => AuthResponse)
  async adminLogin(@Args('input') input: LoginInput): Promise<AuthResponse> {
    return this.authService.login(input, UserRole.ADMIN);
  }

  // ─── Password Flow ─────────────────────────────────────────────────────────────

  @Mutation(() => MessageResponse)
  async forgotPassword(
    @Args('input') input: ForgotPasswordInput,
  ): Promise<MessageResponse> {
    return this.authService.forgotPassword(input);
  }

  @Mutation(() => MessageResponse)
  async resetPassword(
    @Args('input') input: ResetPasswordInput,
  ): Promise<MessageResponse> {
    return this.authService.resetPassword(input);
  }

  @Mutation(() => MessageResponse)
  async resendVerificationEmail(
    @Args('email') email: string,
  ): Promise<MessageResponse> {
    return this.authService.resendVerificationEmail(email);
  }

  // ─── Current User Query ────────────────────────────────────────────────────────

  /**
   * Useful for "me" queries from the frontend to check auth state.
   * Returns the currently logged-in user from the JWT.
   */
  @UseGuards(JwtAuthGuard)
  @Query(() => User)
  async me(@CurrentUser() user: User): Promise<User> {
    return user;
  }
}