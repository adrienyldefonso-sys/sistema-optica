import { defineConfig } from 'vitest/config';

const baseDePruebas =
  process.env.TEST_DATABASE_URL ??
  'postgresql://aresvision:aresvision@localhost:5432/aresvision_test';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    globalSetup: './test/preparar-base.ts',
    // Los archivos comparten la base de datos.
    fileParallelism: false,
    env: {
      DATABASE_URL: baseDePruebas,
      JWT_SECRET: 'solo-para-pruebas-0123456789-0123456789',
    },
  },
});
