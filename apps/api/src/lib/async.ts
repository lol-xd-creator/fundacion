import type { NextFunction, Request, RequestHandler, Response } from 'express';

/** Permite handlers async sin try/catch: los errores llegan al middleware de errores. */
export const wrap =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler =>
  (req, res, next) => {
    fn(req, res, next).catch(next);
  };
