import {
  type INestApplication,
  StandardSchemaValidationPipe,
} from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { z } from 'zod';
import { PrismaErrorFilter } from './prisma-error.filter.js';

z.config(z.locales.es());

/** Lo que comparten el servidor real y las pruebas e2e. */
export function configurarApp(app: INestApplication) {
  app.setGlobalPrefix('api');
  app.useGlobalPipes(new StandardSchemaValidationPipe());
  app.useGlobalFilters(
    new PrismaErrorFilter(app.get(HttpAdapterHost).httpAdapter),
  );
}
