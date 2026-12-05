import { PrismaClient } from '@prisma/client';

/** Cliente único compartido por toda la API. */
export const prisma = new PrismaClient();
