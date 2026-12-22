import { execSync } from 'node:child_process';
import type { TestProject } from 'vitest/node';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

/** Deja la base de pruebas vacía y con todas las migraciones. */
export default async function preparar(project: TestProject) {
  const url = project.config.env.DATABASE_URL ?? '';
  const nombre = new URL(url).pathname.slice(1);
  if (!nombre.endsWith('_test')) {
    throw new Error(
      `Las pruebas borran la base: "${nombre}" debe terminar en _test`,
    );
  }

  // `migrate deploy` crea la base si no existe.
  const env = { ...process.env, DATABASE_URL: url };
  const migrar = () =>
    execSync('pnpm exec prisma migrate deploy', { env, stdio: 'pipe' });
  migrar();
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: url }),
  });
  await prisma.$executeRaw`DROP SCHEMA public CASCADE`;
  await prisma.$executeRaw`CREATE SCHEMA public`;
  await prisma.$disconnect();
  migrar();
}
