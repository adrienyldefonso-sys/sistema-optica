import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  // `prisma generate` no necesita base de datos; migrate sí usa DATABASE_URL.
  datasource: { url: process.env.DATABASE_URL ?? '' },
});
