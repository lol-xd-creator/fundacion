import { defineConfig } from 'vitest/config';

/**
 * Los tests usan su propia base (prisma/test.db), recreada desde cero en cada
 * ejecución con las migraciones y el seed: nunca tocan la base de desarrollo.
 */
export default defineConfig({
  test: {
    env: { DATABASE_URL: 'file:./test.db', JWT_SECRET: 'test-secret-1234' },
    globalSetup: './test/global-setup.ts',
    fileParallelism: false,
    testTimeout: 20_000,
  },
});
