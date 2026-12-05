import { conflict } from './errors';

/**
 * Concurrencia, en dos niveles:
 *
 * 1. Reglas entre registros (p. ej. "nadie en dos sesiones a la vez"): se validan
 *    y escriben dentro de `writeTransaction` (aislamiento serializable), ver
 *    lib/transaction.ts y modules/sessions/sessions.rules.ts.
 *
 * 2. Ediciones simultáneas del MISMO registro (concurrencia optimista): toda
 *    entidad editable tiene `version`. Quien edita envía la versión que leyó; si
 *    otra persona guardó antes, `updateMany` no encuentra filas y se responde 409.
 *
 *   const r = await tx.therapySession.updateMany({
 *     where: { id, version: input.version },
 *     data: { ...changes, version: { increment: 1 } },
 *   });
 *   assertUpdated(r.count);
 */
export function assertUpdated(count: number) {
  if (count === 0) {
    throw conflict('El registro fue modificado por otra persona. Recarga e intenta de nuevo.');
  }
}
