import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, ILike } from 'typeorm';
import { User, UserRole } from './entities/user.entity';
import { UserProfile } from './entities/user-profile.entity';
import { UserStreak } from './entities/user-streak.entity';

import { UpdateProfileInput } from './dto/user-profile.dto';
import {
  ChangePasswordInput,
  PaginationInput,
  PaginatedUsersResponse,
} from './dto/user.dto';
import { CloudinaryService } from '../../infrastructure/cloudinary/cloudinary.service';
import { MessageResponse } from '../../common/dto/message-response.dto';


@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private userRepo: Repository<User>,
    @InjectRepository(UserProfile)
    private profileRepo: Repository<UserProfile>,
    @InjectRepository(UserStreak)
    private streakRepo: Repository<UserStreak>,
    private cloudinaryService: CloudinaryService,
  ) {}

  // ─── Helpers ──────────────────────────────────────────────────────────────────

  private async findUserOrFail(id: string, withDeleted = false): Promise<User> {
    const user = await this.userRepo.findOne({ where: { id }, withDeleted });
    if (!user) throw new NotFoundException(`User not found`);
    return user;
  }

  private async findProfileOrFail(userId: string): Promise<UserProfile> {
    const profile = await this.profileRepo.findOne({
      where: { user: { id: userId } },
    });
    if (!profile) throw new NotFoundException(`Profile not found`);
    return profile;
  }

  // ─── Self-Service ─────────────────────────────────────────────────────────────

  async getMe(userId: string): Promise<User> {
    return this.findUserOrFail(userId);
  }

  async updateProfile(userId: string, input: UpdateProfileInput): Promise<UserProfile> {
    const profile = await this.findProfileOrFail(userId);

    if (input.firstName !== undefined) profile.firstName = input.firstName;
    if (input.lastName !== undefined) profile.lastName = input.lastName;
    if (input.bio !== undefined) profile.bio = input.bio;
    if (input.country !== undefined) profile.country = input.country;

    return this.profileRepo.save(profile);
  }

  async uploadAvatar(userId: string, file: Express.Multer.File): Promise<UserProfile> {
    const profile = await this.findProfileOrFail(userId);

    if (profile.avatarPublicId) {
      await this.cloudinaryService.deleteFile(profile.avatarPublicId, 'image');
    }

    const result = await this.cloudinaryService.uploadAvatar(file);

    profile.avatar = result.secure_url;
    profile.avatarPublicId = result.public_id;

    return this.profileRepo.save(profile);
  }

async changePassword(
  userId: string,
  input: ChangePasswordInput,
): Promise<MessageResponse> {
  const user = await this.findUserOrFail(userId);
 
  if (!user.password) {
    throw new ForbiddenException(
      'Your account uses Google Sign-In. Password change is not available.',
    );
  }
 
  // Server-side confirm password check
  if (input.newPassword !== input.confirmPassword) {
    throw new BadRequestException(
      'New password and confirm password do not match',
    );
  }
 
  const isMatch = await user.comparePassword(input.currentPassword);
  if (!isMatch) {
    throw new BadRequestException('Current password is incorrect');
  }
 
  if (input.currentPassword === input.newPassword) {
    throw new BadRequestException(
      'New password must be different from your current password',
    );
  }
 
  // @BeforeUpdate hook handles hashing
  user.password = input.newPassword;
  await this.userRepo.save(user);
 
  return { success: true, message: 'Password changed successfully' };
}

  async deleteAccount(userId: string): Promise<MessageResponse> {
    const user = await this.findUserOrFail(userId);

    user.isActive = false;
    await this.userRepo.save(user);
    await this.userRepo.softDelete({ id: userId });

    return {
      success: true,
      message: 'Your account has been deleted. We are sorry to see you go.',
    };
  }

  async logoutFromAllDevices(userId: string): Promise<MessageResponse> {
  const user = await this.findUserOrFail(userId);
 
  user.tokenVersion = (user.tokenVersion ?? 0) + 1;
  await this.userRepo.save(user);
 
  return {
    success: true,
    message: 'Logged out from all devices successfully',
  };
}

  // ─── Admin Operations ─────────────────────────────────────────────────────────

  async getAllUsers(input: PaginationInput): Promise<PaginatedUsersResponse> {
    const { page, limit, search, role } = input;
    const skip = (page - 1) * limit;

    const whereClause: any[] = [];

    if (search) {
      const pattern = `%${search}%`;
      const roleFilter = role ? { role } : {};

      whereClause.push(
        { ...roleFilter, email: ILike(pattern) },
        { ...roleFilter, profile: { firstName: ILike(pattern) } },
        { ...roleFilter, profile: { lastName: ILike(pattern) } },
      );
    } else if (role) {
      whereClause.push({ role });
    }

    const [users, total] = await this.userRepo.findAndCount({
      where: whereClause.length > 0 ? whereClause : undefined,
      order: { createdAt: 'DESC' },
      skip,
      take: limit,
    });

    const totalPages = Math.ceil(total / limit);

    return {
      users,
      total,
      page,
      limit,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    };
  }

  async getUserById(id: string): Promise<User> {
    return this.findUserOrFail(id);
  }

  async deactivateUser(targetUserId: string): Promise<MessageResponse> {
    const user = await this.findUserOrFail(targetUserId);

    if (user.role === UserRole.ADMIN) {
      throw new ForbiddenException('Admin accounts cannot be deactivated this way');
    }

    if (!user.isActive) {
      throw new ConflictException('User is already deactivated');
    }

    user.isActive = false;
    await this.userRepo.save(user);

    return { success: true, message: 'User has been deactivated' };
  }

  async activateUser(targetUserId: string): Promise<MessageResponse> {
    const user = await this.findUserOrFail(targetUserId, true);

    if (user.isActive && !user.deletedAt) {
      throw new ConflictException('User is already active');
    }

    user.isActive = true;
    user.deletedAt = null as any;
    await this.userRepo.save(user);

    return { success: true, message: 'User has been activated' };
  }

  async getMyStreak(userId: string): Promise<UserStreak | null> {
    return this.streakRepo.findOne({ where: { userId } });
  }
}