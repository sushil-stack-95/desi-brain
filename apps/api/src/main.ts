import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

function resolveCorsOrigins(): string[] | boolean {
  const raw = process.env.CORS_ORIGIN?.trim();
  if (!raw) {
    if (process.env.NODE_ENV === 'production') {
      console.warn(
        '[Security] CORS_ORIGIN is not set in production; defaulting to wildcard. Set CORS_ORIGIN to a comma-separated allowlist.',
      );
    }
    return true;
  }
  const origins = raw
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  for (const capOrigin of ['capacitor://localhost', 'https://localhost']) {
    if (!origins.includes(capOrigin)) origins.push(capOrigin);
  }
  return origins;
}

async function bootstrap() {
  if (process.env.NODE_ENV === 'production') {
    if (!process.env.ADMIN_KEY) {
      console.warn('[Security] ADMIN_KEY is not set in production; admin routes will be locked.');
    }
    if (!process.env.AUTH_SECRET) {
      console.warn('[Security] AUTH_SECRET is not set in production; set a strong random secret.');
    }
  }

  const app = await NestFactory.create(AppModule);
  app.enableCors({
    origin: resolveCorsOrigins(),
    credentials: true,
  });
  const port = Number(process.env.PORT ?? 4000);
  await app.listen(port);
  console.log(`Desi Brain API listening on http://localhost:${port}`);
}

bootstrap();
