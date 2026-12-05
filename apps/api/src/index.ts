import { createApp } from './app';
import { env } from './config/env';
import { prisma } from './db/client';

const server = createApp().listen(env.API_PORT, () => {
  console.log(`API escuchando en http://localhost:${env.API_PORT}`);
});

const shutdown = async () => {
  server.close();
  await prisma.$disconnect();
  process.exit(0);
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
