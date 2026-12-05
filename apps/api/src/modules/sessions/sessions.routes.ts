import { Router } from 'express';
import { prisma } from '../../db/client';
import { wrap } from '../../lib/async';
import { notFound } from '../../lib/errors';
import { participantCount, participantsFull, schedulesOrdered, toSession } from '../../lib/mappers';

export const sessionsRouter = Router();

/** Detalle de sesión: terapia, profesional, participantes y franjas semanales. */
sessionsRouter.get(
  '/:id',
  wrap(async (req, res) => {
    const row = await prisma.therapySession.findUnique({
      where: { id: req.params.id },
      include: {
        therapy: true,
        schedules: schedulesOrdered,
        professional: { include: { person: true } },
        participants: participantsFull,
        ...participantCount,
      },
    });
    if (!row) throw notFound('Sesión');
    res.json(toSession(row));
  }),
);
