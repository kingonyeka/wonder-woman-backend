// // ─── roles.decorator.ts ────────────────────────────────────────────────────────
// import { SetMetadata } from '@nestjs/common';


// export const ROLES_KEY = 'roles';
// export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);

// // ─── current-user.decorator.ts ────────────────────────────────────────────────
// import { createParamDecorator, ExecutionContext } from '@nestjs/common';
// import { GqlExecutionContext } from '@nestjs/graphql';
// import { UserRole } from '../../users/entities/user.entity';

// /**
//  * @CurrentUser() — extracts the authenticated user from GQL or REST context.
//  * Usage: someResolver(@CurrentUser() user: User)
//  */
// export const CurrentUser = createParamDecorator(
//   (_data: unknown, context: ExecutionContext) => {
//     const ctx = GqlExecutionContext.create(context);
//     return ctx.getContext().req.user;
//   },
// );

// ─── roles.decorator.ts ────────────────────────────────────────────────────────
import { SetMetadata } from '@nestjs/common';


export const ROLES_KEY = 'roles';
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);

// ─── public.decorator.ts ──────────────────────────────────────────────────────
// Mark a resolver method as publicly accessible — skips JwtAuthGuard.
// Usage: @Public() above a @Query or @Mutation
export const IS_PUBLIC_KEY = 'isPublic';
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

// ─── current-user.decorator.ts ────────────────────────────────────────────────
import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import { UserRole } from '../../users/entities/user.entity';

/**
 * @CurrentUser() — extracts the authenticated user from GQL or REST context.
 * Usage: someResolver(@CurrentUser() user: User)
 */
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext) => {
    const ctx = GqlExecutionContext.create(context);
    return ctx.getContext().req.user;
  },
);