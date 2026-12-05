import { prisma } from '../../db/client';
import { sessionTotals, statsSelect } from '../../lib/mappers';

/** Terapias activas con sus estadísticas (profesionales, pacientes, horas semanales). */
export async function therapiesWithStats() {
  const [therapies, sessions] = await Promise.all([
    prisma.therapy.findMany({
      where: { active: true },
      orderBy: { position: 'asc' },
      include: { _count: { select: { professionals: true } } },
    }),
    prisma.therapySession.findMany({
      where: { active: true },
      select: { therapyId: true, ...statsSelect },
    }),
  ]);

  const byTherapy = new Map<string, typeof sessions>();
  for (const s of sessions) byTherapy.set(s.therapyId, [...(byTherapy.get(s.therapyId) ?? []), s]);

  return therapies.map(({ _count, ...t }) => ({
    ...t,
    stats: { professionalCount: _count.professionals, ...sessionTotals(byTherapy.get(t.id) ?? []) },
  }));
}
