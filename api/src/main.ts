import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/all-exceptions.filter';
import { corsOptions } from './common/cors';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.use(helmet());

  app.useGlobalPipes(new ValidationPipe({ whitelist: true }));

  app.useGlobalFilters(new AllExceptionsFilter());

  app.enableCors(corsOptions(process.env.CORS_ORIGINS));

  if (process.env.TRUST_PROXY !== 'false') {
    (
      app.getHttpAdapter().getInstance() as {
        set: (key: string, value: unknown) => void;
      }
    ).set('trust proxy', 1);
  }

  app.enableShutdownHooks();

  // Interactive API documentation at /docs. "Authorize" takes the JWT from POST /auth/login.
  const swaggerConfig = new DocumentBuilder()
    .setTitle('Library Management System API')
    .setDescription(
      'API documentation for the Library Management System. ' +
        'Patrons can browse books, submit borrow requests and manage bookings. ' +
        'Librarians manage books, genres, borrow requests and bookings.',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const swaggerDocument = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, swaggerDocument);

  await app.listen(process.env.PORT ?? 3000, '0.0.0.0');
}

void bootstrap();