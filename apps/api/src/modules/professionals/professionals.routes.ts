import { Router } from 'express';
import type { Prisma } from '@prisma/client';
import { listQuerySchema } from '@fundacion/shared';
import { prisma } from '../../db/client';
import { wrap } from '../../lib/async';
import { notFound } from '../../lib/errors';
import {
  flattenTherapies, participantCount, participantsFull, proInclude, professionalStats, schedulesOrdered, statsSelect, toSession,
} from '../../lib/mappers';
import { pageArgs } from '../../lib/paging';

export const professionalsRouter = Router();

/** Listado: profesional + terapia + estadísticas (sin detalle de sesiones). */
professionalsRouter.get(
  '/',
  wrap(async (req, res) => {
    const query = listQuerySchema.parse(req.query);
    const filters: Prisma.ProfessionalWhereInput[] = [];
    if (query.therapy) filters.push({ therapies: { some: { therapy: { slug: query.therapy } } } });
    if (query.q) {
      filters.push({
        OR: [
          { person: { firstName: { contains: query.q } } },
          { person: { lastName: { contains: query.q } } },
          { therapies: { some: { therapy: { name: { contains: query.q } } } } },
        ],
      });
    }
    const where: Prisma.ProfessionalWhereInput = { AND: filters };

    const [rows, total] = await Promise.all([
      prisma.professional.findMany({
        where,
        ...pageArgs(query),
        orderBy: [{ person: { lastName: 'asc' } }, { person: { firstName: 'asc' } }],
        include: {
          ...proInclude,
          sessions: {
            where: { active: true },
            select: statsSelect,
          },
        },
      }),
      prisma.professional.count({ where }),
    ]);

    const items = rows.map(({ sessions, ...p }) => ({ ...flattenTherapies(p), stats: professionalStats(sessions) }));
    res.json({ items, total, page: query.page, pageSize: query.pageSize });
  }),
);

/** Detalle: profesional → sus sesiones (terapia, participantes y franjas semanales). */
professionalsRouter.get(
  '/:id',
  wrap(async (req, res) => {
    const row = await prisma.professional.findUnique({
      where: { id: req.params.id },
      include: {
        ...proInclude,
        sessions: {
          orderBy: { therapy: { position: 'asc' } },
          include: { therapy: true, schedules: schedulesOrdered, participants: participantsFull, ...participantCount },
        },
      },
    });
    if (!row) throw notFound('Profesional');
    const stats = professionalStats(row.sessions.filter((s) => s.active));
    res.json({ ...flattenTherapies(row), sessions: row.sessions.map(toSession), stats });
  }),
);
