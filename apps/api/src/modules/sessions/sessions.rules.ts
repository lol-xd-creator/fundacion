import type { Prisma } from '@prisma/client';
import { validateSession, type SessionShape } from '@fundacion/shared';
import { notFound, ruleViolation } from '../../lib/errors';

/** Lo que hace falta leer de una sesión existente para evaluar choques. */
export const sessionShapeSelect = {
  id: true,
  therapyId: true,
  professionalId: true,
  capacity: true,
  participants: { select: { clientId: true } },
  schedules: { select: { weekday: true, startTime: true, endTime: true } },
} satisfies Prisma.TherapySessionSelect;

type ShapeRow = Prisma.TherapySessionGetPayload<{ select: typeof sessionShapeSelect }>;

export const toShape = (row: ShapeRow): SessionShape => ({
  id: row.id,
  therapyId: row.therapyId,
  professionalId: row.professionalId,
  capacity: row.capacity,
  participantIds: row.participants.map((p) => p.clientId),
  schedules: row.schedules,
});

/**
 * Punto ÚNICO donde el servidor hace cumplir las reglas de una sesión:
 * capacidad (1–10), participantes, horarios válidos, terapia del profesional y
 * que ni el profesional ni los pacientes queden en dos sesiones a la vez.
 *
 * Llamar SIEMPRE dentro de `writeTransaction`, justo antes de crear o editar la
 * sesión (con `draft.id` al editar). Lanza 404 si algo referenciado no existe y
 * 409/422 con la lista de violaciones si no se cumplen las reglas.
 */
export async function assertSessionRules(tx: Prisma.TransactionClient, draft: SessionShape): Promise<void> {
  const weekdays = [...new Set(draft.schedules.map((s) => s.weekday))];
  const participantIds = [...new Set(draft.participantIds)];

  const [professional, therapy, knownClients, others] = await Promise.all([
    tx.professional.findUnique({
      where: { id: draft.professionalId },
      select: { therapies: { select: { therapyId: true } } },
    }),
    tx.therapy.findUnique({ where: { id: draft.therapyId }, select: { id: true } }),
    tx.client.count({ where: { id: { in: participantIds } } }),
    // Sólo pueden chocar las sesiones activas del mismo profesional o de algún
    // paciente, y en los mismos días de la semana.
    tx.therapySession.findMany({
      where: {
        active: true,
        ...(draft.id ? { id: { not: draft.id } } : {}),
        schedules: { some: { weekday: { in: weekdays } } },
        OR: [
          { professionalId: draft.professionalId },
          { participants: { some: { clientId: { in: participantIds } } } },
        ],
      },
      select: sessionShapeSelect,
    }),
  ]);

  if (!professional) throw notFound('Profesional');
  if (!therapy) throw notFound('Terapia');
  if (knownClients !== participantIds.length) throw notFound('Paciente');

  const violations = validateSession(draft, {
    offeredTherapyIds: professional.therapies.map((t) => t.therapyId),
    others: others.map(toShape),
  });
  if (violations.length > 0) throw ruleViolation(violations);
}

