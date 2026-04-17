import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import cookieParser from 'cookie-parser';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { rawBody: true });

  // Cookie parser — must come before everything else
  // This lets us read req.cookies in the JWT strategy and auth resolver
  app.use(cookieParser());

  // CORS — credentials: true is required for cookies to be sent cross-origin
  // The origin must be an exact match (no wildcards when credentials are used)
  app.enableCors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
  });

  // Global validation — enforces all DTOs automatically
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Health check endpoint — used by Docker to monitor the container
  app.getHttpAdapter().get('/health', (req, res) => {
    res.status(200).json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV,
    });
  });

  const port = process.env.PORT || 4000;
  await app.listen(port, '0.0.0.0');

  console.log(`🚀 WWS API running on https://wonder-woman-backend.onrender.com`);
  console.log(`📊 GraphQL playground: https://wonder-woman-backend.onrender.com/graphql`);
  console.log(`❤️  Health check: https://wonder-woman-backend.onrender.com/health`);
}

bootstrap();