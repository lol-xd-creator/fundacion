import type { ApiErrorBody, RuleViolation } from '@fundacion/shared';

export class HttpError extends Error {
  constructor(
    public status: number,
    public code: ApiErrorBody['error']['code'],
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

export const notFound = (what = 'Recurso') => new HttpError(404, 'NOT_FOUND', `${what} no encontrado`);
export const unauthorized = (msg = 'No autenticado') => new HttpError(401, 'UNAUTHORIZED', msg);
export const forbidden = (msg = 'No tienes permiso para esta acción') => new HttpError(403, 'FORBIDDEN', msg);
export const conflict = (msg: string) => new HttpError(409, 'CONFLICT', msg);

/**
 * Una escritura no cumple las reglas del dominio. 409 si choca con datos
 * existentes (p. ej. superposición de horarios), 422 si la entidad es inválida.
 * `details.violations` lista cada problema para que el front pueda señalarlo.
 */
export const ruleViolation = (violations: RuleViolation[]) => {
  const conflict = violations.some((v) => v.kind === 'conflict');
  return new HttpError(
    conflict ? 409 : 422,
    conflict ? 'CONFLICT' : 'VALIDATION',
    violations.length === 1 ? violations[0].message : `Hay ${violations.length} problemas con los datos.`,
    { violations },
  );
};
