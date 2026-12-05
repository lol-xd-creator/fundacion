import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env';
import { authenticate, requireRole } from './middleware/auth';
import { errorHandler, notFoundHandler } from './middleware/error';
import { authRouter } from './modules/auth/auth.routes';
import { boardRouter } from './modules/board/board.routes';
import { clientsRouter } from './modules/clients/clients.routes';
import { dashboardRouter } from './modules/dashboard/dashboard.routes';
import { professionalsRouter } from './modules/professionals/professionals.routes';
import { sessionsRouter } from './modules/sessions/sessions.routes';
import { therapiesRouter } from './modules/therapies/therapies.routes';

export function createApp() {
  const app = express();
  app.use(helmet());
  app.use(cors({ origin: env.WEB_ORIGIN }));
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => res.json({ ok: true }));
  app.use('/api/auth', authRouter);

  // Todo lo demás exige sesión. Hoy solo el directivo accede a estos recursos;
  // al sumar profesionales/clientes se agregan routers propios (p. ej. /api/me/...)
  // o se amplían los roles permitidos con filtros por propietario.
  const board = [authenticate, requireRole('BOARD')];
  app.use('/api/dashboard', board, dashboardRouter);
  app.use('/api/board-members', board, boardRouter);
  app.use('/api/therapies', board, therapiesRouter);
  app.use('/api/professionals', board, professionalsRouter);
  app.use('/api/sessions', board, sessionsRouter);
  app.use('/api/clients', board, clientsRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
