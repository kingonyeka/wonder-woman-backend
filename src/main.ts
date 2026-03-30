import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // CORS — allows your Next.js frontend to talk to this API
  app.enableCors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
  });

  // global validation — enforces all DTOs automatically
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // health check endpoint — used by Docker to monitor the container
  app.getHttpAdapter().get('/health', (req, res) => {
    res.status(200).json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV,
    });
  });

  const port = process.env.PORT || 4000;
  await app.listen(port);

  console.log(`🚀 WWS API running on http://localhost:${port}`);
  console.log(`📊 GraphQL playground: http://localhost:${port}/graphql`);
  console.log(`❤️  Health check: http://localhost:${port}/health`);
}

bootstrap();
