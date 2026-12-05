import type { ErrorRequestHandler, RequestHandler } from 'express';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
import type { ApiErrorBody } from '@fundacion/shared';
import { HttpError } from '../lib/errors';

export const notFoundHandler: RequestHandler = (_req, res) => {
  const body: ApiErrorBody = { error: { code: 'NOT_FOUND', message: 'Ruta no encontrada' } };
  res.status(404).json(body);
};

/** Errores conocidos de la base → respuesta HTTP comprensible (sin filtrar detalles internos). */
const PRISMA_ERRORS: Record<string, [number, ApiErrorBody['error']['code'], string]> = {
  P2002: [409, 'CONFLICT', 'Ya existe un registro con esos datos.'],
  P2003: [409, 'CONFLICT', 'El registro hace referencia a datos inexistentes o está en uso.'],
  P2025: [404, 'NOT_FOUND', 'Registro no encontrado.'],
  P2034: [409, 'CONFLICT', 'Otra operación modificó los mismos datos. Intenta de nuevo.'],
};

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  let status = 500;
  let body: ApiErrorBody = { error: { code: 'INTERNAL', message: 'Error interno' } };

  if (err instanceof HttpError) {
    status = err.status;
    body = { error: { code: err.code, message: err.message, details: err.details } };
  } else if (err instanceof ZodError) {
    status = 400;
    body = { error: { code: 'VALIDATION', message: 'Datos inválidos', details: err.flatten() } };
  } else if (err instanceof Prisma.PrismaClientKnownRequestError && PRISMA_ERRORS[err.code]) {
    const [s, code, message] = PRISMA_ERRORS[err.code];
    status = s;
    body = { error: { code, message } };
  } else {
    console.error(err);
  }
  res.status(status).json(body);
};
