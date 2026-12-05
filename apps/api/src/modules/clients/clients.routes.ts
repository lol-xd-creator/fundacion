import { Router } from 'express';
import type { Prisma } from '@prisma/client';
import { listQuerySchema } from '@fundacion/shared';
import { prisma } from '../../db/client';
import { wrap } from '../../lib/async';
import { notFound } from '../../lib/errors';
import { participantCount, schedulesOrdered, toSession } from '../../lib/mappers';
import { pageArgs } from '../../lib/paging';

export const clientsRouter = Router();

const byTherapyOrder = { session: { therapy: { position: 'asc' } } } satisfies Prisma.SessionParticipantOrderByWithRelationInput;

/** La tabla puente `participations` se aplana a `sessions: TherapySession[]`. */
function withSessions<T extends { participations: Array<{ session: { _count: { participants: number } } }> }>(row: T) {
  const { participations, ...rest } = row;
  return { ...rest, sessions: participations.map((p) => toSession(p.session)) };
}

/** Listado: paciente + terapias a las que asiste. */
clientsRouter.get(
  '/',
  wrap(async (req, res) => {
    const query = listQuerySchema.parse(req.query);
    const filters: Prisma.ClientWhereInput[] = [];
    if (query.therapy) {
      filters.push({ participations: { some: { session: { therapy: { slug: query.therapy } } } } });
    }
    if (query.q) {
      filters.push({
        OR: [
          { person: { firstName: { contains: query.q } } },
          { person: { lastName: { contains: query.q } } },
          { person: { documentId: { contains: query.q } } },
        ],
      });
    }
    const where: Prisma.ClientWhereInput = { AND: filters };

    const [rows, total] = await Promise.all([
      prisma.client.findMany({
        where,
        ...pageArgs(query),
        orderBy: [{ person: { lastName: 'asc' } }, { person: { firstName: 'asc' } }],
        include: {
          person: true,
          participations: {
            where: { session: { active: true } },
            orderBy: byTherapyOrder,
            include: { session: { include: { therapy: true, ...participantCount } } },
          },
        },
      }),
      prisma.client.count({ where }),
    ]);
    res.json({ items: rows.map(withSessions), total, page: query.page, pageSize: query.pageSize });
  }),
);

/** Detalle: datos personales + sesiones → terapia, profesional y franjas. */
clientsRouter.get(
  '/:id',
  wrap(async (req, res) => {
    const row = await prisma.client.findUnique({
      where: { id: req.params.id },
      include: {
        person: true,
        participations: {
          orderBy: byTherapyOrder,
          include: {
            session: {
              include: {
                therapy: true,
                schedules: schedulesOrdered,
                professional: { include: { person: true } },
                ...participantCount,
              },
            },
          },
        },
      },
    });
    if (!row) throw notFound('Paciente');
    res.json(withSessions(row));
  }),
);
