import { execSync } from 'node:child_process';
import { rmSync } from 'node:fs';

/** Recrea prisma/test.db: migraciones + seed determinista. */
export default function setup() {
  const env = { ...process.env, DATABASE_URL: 'file:./test.db' };
  rmSync('prisma/test.db', { force: true });
  rmSync('prisma/test.db-journal', { force: true });
  execSync('npx prisma migrate deploy', { env, stdio: 'ignore' });
  execSync('npx tsx prisma/seed.ts', { env, stdio: 'ignore' });
}
