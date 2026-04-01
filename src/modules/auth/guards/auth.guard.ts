import {
  Injectable,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { GqlExecutionContext } from '@nestjs/graphql';

/**
 * JwtAuthGuard — works for both REST (HTTP) and GraphQL contexts.
 *
 * By default, NestJS AuthGuard pulls the request from the HTTP context.
 * GraphQL uses its own execution context, so we override getRequest()
 * to detect which type we are in and pull from the right place.
 *
 * This fix ensures that REST endpoints like POST /users/avatar are not
 * broken by a guard that only knows about GraphQL.
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  getRequest(context: ExecutionContext) {
    // If this is a plain HTTP request (REST), use the standard Express request.
    if (context.getType() === 'http') {
      return context.switchToHttp().getRequest();
    }

    // Otherwise treat it as a GraphQL context.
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