import type { RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import type { Role } from '@fundacion/shared';
import { env } from '../config/env';
import { forbidden, unauthorized } from '../lib/errors';

export interface TokenPayload {
  sub: string;
  role: Role;
}

declare module 'express-serve-static-core' {
  interface Request {
    auth?: TokenPayload;
  }
}

export const signToken = (payload: TokenPayload) =>
  jwt.sign(payload, env.JWT_SECRET, { expiresIn: '8h' });

/** Exige un token válido y deja el usuario en `req.auth`. */
export const authenticate: RequestHandler = (req, _res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return next(unauthorized());
  try {
    req.auth = jwt.verify(header.slice(7), env.JWT_SECRET) as unknown as TokenPayload;
    next();
  } catch {
    next(unauthorized('Sesión inválida o expirada'));
  }
};

/**
 * Restringe una ruta a ciertos roles. Hoy todo el API es de lectura para el
 * directivo; cuando existan vistas de profesional/cliente se abrirán rutas
 * con `requireRole('PROFESSIONAL')` y filtros por propietario.
 */
export const requireRole =
  (...roles: Role[]): RequestHandler =>
  (req, _res, next) =>
    req.auth && roles.includes(req.auth.role) ? next() : next(forbidden());
