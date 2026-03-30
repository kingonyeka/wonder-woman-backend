import {
  Injectable,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { GqlExecutionContext } from '@nestjs/graphql';

/**
 * JwtAuthGuard — works for both REST and GraphQL.
 *
 * GraphQL doesn't use the standard Express req/res cycle,
 * so we override getRequest() to pull from the GQL context instead.
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  getRequest(context: ExecutionContext) {
    const ctx = GqlExecutionContext.create(context);
    return ctx.getContext().req;
  }

  handleRequest(err: any, user: any) {
    if (err || !user) {
      throw new UnauthorizedException('You must be logged in to do that');
    }
    return user;
  }
}

/**
 * GoogleAuthGuard — triggers the Google OAuth redirect.
 * Used on REST endpoints only (not GraphQL).
 */
@Injectable()
export class GoogleAuthGuard extends AuthGuard('google') {}