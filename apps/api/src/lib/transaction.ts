import { Prisma } from '@prisma/client';
import { prisma } from '../db/client';

const MAX_ATTEMPTS = 3;

/**
 * Toda escritura que dependa de reglas de negocio pasa por aquí.
 *
 * Corre en aislamiento SERIALIZABLE: lo que se valida (p. ej. "este horario está
 * libre") y lo que se escribe forman una unidad, aunque otra persona esté
 * escribiendo a la vez. Si la base detecta un choque entre transacciones
 * concurrentes (P2034), se reintenta desde cero, re-validando con datos frescos.
 *
 *   await writeTransaction(async (tx) => {
 *     await assertSessionRules(tx, draft);   // valida contra el estado actual
 *     return tx.therapySession.create(...);  // escribe sólo si todo cumple
 *   });
 *
 * En SQLite (desarrollo) las escrituras ya están serializadas por el motor; en
 * PostgreSQL esto evita que dos usuarios ocupen el mismo horario a la vez.
 */
export async function writeTransaction<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await prisma.$transaction(fn, {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        maxWait: 5_000,
        timeout: 10_000,
      });
    } catch (err) {
      const retryable = err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2034';
      if (!retryable || attempt >= MAX_ATTEMPTS) throw err;
    }
  }
}
