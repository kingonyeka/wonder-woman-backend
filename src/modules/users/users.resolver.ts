import { Resolver, Query, Mutation, Args } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { UsersService } from './users.service';
import { User, UserRole } from './entities/user.entity';
import { UserProfile } from './entities/user-profile.entity';
import { UserStreak } from './entities/user-streak.entity';
import { UpdateProfileInput } from './dto/user-profile.dto';
import {
  ChangePasswordInput,
  PaginationInput,
  PaginatedUsersResponse,
} from './dto/user.dto';
import { JwtAuthGuard } from '../auth/guards/auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CurrentUser, Roles } from '../auth/decorators/auth.decorators';
import { MessageResponse } from '../../common/dto/message-response.dto';

@Resolver(() => User)
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersResolver {
  constructor(private readonly usersService: UsersService) {}

  // ─── Self-Service ─────────────────────────────────────────────────────────────

  @Query(() => User, { name: 'me' })
  async getMe(@CurrentUser() currentUser: User): Promise<User> {
    return this.usersService.getMe(currentUser.id);
  }

  @Mutation(() => UserProfile)
  async updateProfile(
    @CurrentUser() currentUser: User,
    @Args('input') input: UpdateProfileInput,
  ): Promise<UserProfile> {
    return this.usersService.updateProfile(currentUser.id, input);
  }

  /**
   * uploadAvatar is intentionally NOT here.
   * Multipart file uploads can't go through GraphQL cleanly.
   * Use POST /users/avatar with multipart/form-data instead.
   * See users.controller.ts.
   */

  @Mutation(() => MessageResponse)
  async changePassword(
    @CurrentUser() currentUser: User,
    @Args('input') input: ChangePasswordInput,
  ): Promise<MessageResponse> {
    return this.usersService.changePassword(currentUser.id, input);
  }

  @Mutation(() => MessageResponse)
  async deleteAccount(@CurrentUser() currentUser: User): Promise<MessageResponse> {
    return this.usersService.deleteAccount(currentUser.id);
  }

  @Mutation(() => MessageResponse)
  async logoutFromAllDevices(
    @CurrentUser() currentUser: User,
  ): Promise<MessageResponse> {
    return this.usersService.logoutFromAllDevices(currentUser.id);
  }

  // ─── Admin Only ───────────────────────────────────────────────────────────────

  @Roles(UserRole.ADMIN)
  @Query(() => PaginatedUsersResponse, { name: 'users' })
  async getAllUsers(
    @Args('input', { defaultValue: {} }) input: PaginationInput,
  ): Promise<PaginatedUsersResponse> {
    return this.usersService.getAllUsers(input);
  }

  @Roles(UserRole.ADMIN)
  @Query(() => User, { name: 'user' })
  async getUserById(@Args('id') id: string): Promise<User> {
    return this.usersService.getUserById(id);
  }

  @Roles(UserRole.ADMIN)
  @Mutation(() => MessageResponse)
  async deactivateUser(@Args('userId') userId: string): Promise<MessageResponse> {
    return this.usersService.deactivateUser(userId);
  }

  @Roles(UserRole.ADMIN)
  @Mutation(() => MessageResponse)
  async activateUser(@Args('userId') userId: string): Promise<MessageResponse> {
    return this.usersService.activateUser(userId);
  }

  // ─── Streak ───────────────────────────────────────────────────────────────────

  @Query(() => UserStreak, { name: 'myStreak', nullable: true })
  async getMyStreak(@CurrentUser() user: User): Promise<UserStreak | null> {
    return this.usersService.getMyStreak(user.id);
  }
}