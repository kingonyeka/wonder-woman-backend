import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { GqlExecutionContext } from '@nestjs/graphql';
import { ROLES_KEY } from '../decorators/auth.decorators';
import { UserRole } from '../../users/entities/user.entity';


/**
 * RolesGuard — works for both REST (HTTP) and GraphQL contexts.
 *
 * Previously this only extracted `req.user` from the GraphQL context,
 * which would fail silently on REST endpoints (user would be undefined
 * and any @Roles-protected REST route would always throw ForbiddenException).
 *
 * Now it checks context.getType() first and falls back to HTTP when needed.
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    // No @Roles() decorator = public/any-authenticated endpoint
    if (!requiredRoles || requiredRoles.length === 0) return true;

    // Pull user from the correct context type
    let user: any;

    if (context.getType() === 'http') {
      // REST endpoint — user is attached by JwtAuthGuard via Passport
      const request = context.switchToHttp().getRequest();
      user = request.user;
    } else {
      // GraphQL endpoint — user lives inside the GQL context
      const ctx = GqlExecutionContext.create(context);
      user = ctx.getContext().req.user;
    }

    if (!user) {
      throw new ForbiddenException('Not authenticated');
    }

    const hasRole = requiredRoles.includes(user.role);
    if (!hasRole) {
      throw new ForbiddenException(
        `Access denied. Required roles: ${requiredRoles.join(', ')}`,
      );
    }

    return true;
  }
}