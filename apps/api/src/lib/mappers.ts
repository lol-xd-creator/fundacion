import type { Prisma } from '@prisma/client';
import { scheduleMinutes } from '@fundacion/shared';
import type { ProfessionalStats } from '@fundacion/shared';

/**
 * Includes reutilizables. Cada consulta decide qué relaciones trae
 * (la forma de la vista), pero todas devuelven los mismos objetos del dominio.
 */
export const proInclude = {
  person: true,
  therapies: { include: { therapy: true } },
} satisfies Prisma.ProfessionalInclude;

export const schedulesOrdered = {
  orderBy: [{ weekday: 'asc' }, { startTime: 'asc' }],
} satisfies Prisma.TherapySession$schedulesArgs;

/** Participantes con sus datos personales, ordenados por apellido. */
export const participantsFull = {
  orderBy: { client: { person: { lastName: 'asc' } } },
  include: { client: { include: { person: true } } },
} satisfies Prisma.TherapySession$participantsArgs;

/** Cantidad de participantes (siempre se pide, aunque no se listen). */
export const participantCount = { _count: { select: { participants: true } } } as const;

/** La tabla puente `ProfessionalTherapy` se aplana a `therapies: Therapy[]`. */
export function flattenTherapies<T extends { therapies: Array<{ therapy: unknown }> }>(row: T) {
  const { therapies, ...rest } = row;
  return { ...rest, therapies: therapies.map((t) => t.therapy as T['therapies'][number]['therapy']) };
}

/**
 * Sesión → forma del dominio: `_count.participants` pasa a `participantCount` y la
 * tabla puente `participants` (si se incluyó) se aplana a `participants: Client[]`.
 */
export function toSession<T extends { _count: { participants: number } }>(row: T) {
  const { _count, ...rest } = row;
  const withParticipants = rest as typeof rest & { participants?: Array<{ client: unknown }> };
  const participants = withParticipants.participants?.map((p) => p.client);
  return {
    ...rest,
    participantCount: _count.participants,
    ...(participants ? { participants } : {}),
  } as Omit<T, '_count' | 'participants'> & {
    participantCount: number;
    participants?: T extends { participants: Array<{ client: infer C }> } ? C[] : never;
  };
}

interface SessionLike {
  participants: Array<{ clientId: string }>;
  schedules: Array<{ startTime: string; endTime: string }>;
}

/** Totales de un conjunto de sesiones (de un profesional, una terapia, etc.). */
export function sessionTotals(sessions: SessionLike[]) {
  const clients = new Set<string>();
  let weeklyMinutes = 0;
  for (const s of sessions) {
    s.participants.forEach((p) => clients.add(p.clientId));
    weeklyMinutes += s.schedules.reduce((sum, sc) => sum + scheduleMinutes(sc), 0);
  }
  return { sessionCount: sessions.length, clientCount: clients.size, weeklyMinutes };
}

export const professionalStats = (sessions: SessionLike[]): ProfessionalStats => sessionTotals(sessions);

/** Para estadísticas sólo hace falta saber quién participa y cuándo. */
export const statsSelect = {
  participants: { select: { clientId: true } },
  schedules: { select: { startTime: true, endTime: true } },
} as const;
