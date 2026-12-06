import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/all-exceptions.filter';
import { corsOptions } from './common/cors';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Standard security headers (no sniffing, no framing, and so on).
  app.use(helmet());

  // whitelist: true strips any property that is not declared on the DTO.
  app.useGlobalPipes(new ValidationPipe({ whitelist: true }));

  // One error shape for everything, and no internal details in a 500.
  app.useGlobalFilters(new AllExceptionsFilter());

  // CORS_ORIGINS lists the websites allowed to call the API. Not set = everyone (local development).
  app.enableCors(corsOptions(process.env.CORS_ORIGINS));

  // Behind a hosting proxy (Render, Railway) the real visitor address arrives in a header. Trusting one proxy
  // makes the login rate limit count each visitor separately instead of counting the proxy as one visitor.
  if (process.env.TRUST_PROXY !== 'false') {
    (app.getHttpAdapter().getInstance() as { set: (key: string, value: unknown) => void }).set('trust proxy', 1);
  }

  // Lets the database connection close cleanly when the host stops or redeploys the API.
  app.enableShutdownHooks();

  // Interactive API documentation at /docs. "Authorize" takes the JWT from POST /auth/login.
  const swaggerConfig = new DocumentBuilder()
    .setTitle('Library Management System API')
    .setDescription(
      'Patrons browse books, review them, request loans and book spaces. ' +
        'Librarians manage the catalog, loans and bookings.',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, swaggerConfig));

  await app.listen(process.env.PORT ?? 3000, '0.0.0.0');
}
void bootstrap();
