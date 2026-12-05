import { Router } from 'express';
import { scheduleMinutes } from '@fundacion/shared';
import type { Weekday } from '@fundacion/shared';
import { prisma } from '../../db/client';
import { wrap } from '../../lib/async';
import { participantCount, participantsFull, schedulesOrdered, toSession } from '../../lib/mappers';
import { therapiesWithStats } from '../therapies/therapies.service';

export const dashboardRouter = Router();

const hhmm = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

dashboardRouter.get(
  '/',
  wrap(async (_req, res) => {
    const now = new Date();
    const today = now.getDay() || 7; // ISO: 1 = lunes … 7 = domingo

    const [professionals, clients, sessions, therapies, allSchedules, upcoming] = await Promise.all([
      prisma.professional.count({ where: { active: true } }),
      prisma.client.count({ where: { active: true } }),
      prisma.therapySession.count({ where: { active: true } }),
      therapiesWithStats(),
      prisma.schedule.findMany({
        where: { session: { active: true } },
        select: { weekday: true, startTime: true, endTime: true },
      }),
      prisma.schedule.findMany({
        where: { weekday: today, endTime: { gt: hhmm(now) }, session: { active: true } },
        orderBy: { startTime: 'asc' },
        take: 8,
        include: {
          session: {
            include: {
              therapy: true,
              schedules: schedulesOrdered,
              professional: { include: { person: true } },
              participants: participantsFull,
              ...participantCount,
            },
          },
        },
      }),
    ]);

    const load = new Map<number, number>();
    for (const s of allSchedules) load.set(s.weekday, (load.get(s.weekday) ?? 0) + scheduleMinutes(s));

    res.json({
      counts: { professionals, clients, therapies: therapies.length, sessions },
      therapies,
      todayCount: allSchedules.filter((s) => s.weekday === today).length,
      upcomingToday: upcoming.map(({ session, ...schedule }) => ({ schedule, session: toSession(session) })),
      weeklyLoad: [1, 2, 3, 4, 5, 6, 7].map((w) => ({ weekday: w as Weekday, minutes: load.get(w) ?? 0 })),
    });
  }),
);
