/**
 * Auditoría de los datos cargados:
 *   npx tsx prisma/verify.ts
 *
 * 1. Reglas de negocio: usa `validateSession`, la MISMA función que aplica el
 *    servidor antes de escribir, sobre cada sesión activa.
 * 2. Propiedades de los datos de ejemplo (no son reglas de escritura): 5 terapias,
 *    cada paciente con 3–5 terapias distintas, misma hora todos los días.
 */
import { PrismaClient } from '@prisma/client';
import {
  MAX_THERAPIES_PER_CLIENT,
  MAX_THERAPIES_PER_PROFESSIONAL,
  MIN_THERAPIES_PER_CLIENT,
  validateSession,
  type SessionShape,
} from '@fundacion/shared';
import { sessionShapeSelect, toShape } from '../src/modules/sessions/sessions.rules';

const prisma = new PrismaClient();

async function main() {
  const [professionals, clients, rows, therapies] = await Promise.all([
    prisma.professional.findMany({ include: { therapies: true } }),
    prisma.client.findMany({ select: { id: true } }),
    prisma.therapySession.findMany({ where: { active: true }, select: sessionShapeSelect }),
    prisma.therapy.count(),
  ]);
  const sessions = rows.map(toShape);
  const problems: string[] = [];

  // ── 1. Reglas de negocio ────────────────────────────────────────────
  const offered = new Map(professionals.map((p) => [p.id, p.therapies.map((t) => t.therapyId)]));
  const byPerson = new Map<string, SessionShape[]>();
  for (const s of sessions) {
    for (const key of [`p:${s.professionalId}`, ...s.participantIds.map((c) => `c:${c}`)]) {
      byPerson.set(key, [...(byPerson.get(key) ?? []), s]);
    }
  }
  for (const s of sessions) {
    const others = new Set([
      ...(byPerson.get(`p:${s.professionalId}`) ?? []),
      ...s.participantIds.flatMap((c) => byPerson.get(`c:${c}`) ?? []),
    ]);
    for (const v of validateSession(s, { offeredTherapyIds: offered.get(s.professionalId) ?? [], others: [...others] })) {
      problems.push(`sesión ${s.id}: [${v.code}] ${v.message}`);
    }
  }
  for (const p of professionals) {
    if (p.therapies.length === 0 || p.therapies.length > MAX_THERAPIES_PER_PROFESSIONAL) {
      problems.push(`profesional ${p.id} con ${p.therapies.length} terapias`);
    }
  }

  // ── 2. Propiedades de los datos de ejemplo ──────────────────────────
  if (therapies !== 5) problems.push(`terapias: ${therapies} (se esperaban 5)`);
  const therapiesOf = new Map<string, string[]>();
  for (const s of sessions) {
    for (const c of s.participantIds) therapiesOf.set(c, [...(therapiesOf.get(c) ?? []), s.therapyId]);
    if (new Set(s.schedules.map((x) => `${x.startTime}-${x.endTime}`)).size > 1) {
      problems.push(`sesión ${s.id}: horas distintas según el día`);
    }
  }
  for (const c of clients) {
    const list = therapiesOf.get(c.id) ?? [];
    if (new Set(list).size !== list.length) problems.push(`paciente ${c.id} repite una terapia`);
    if (list.length < MIN_THERAPIES_PER_CLIENT || list.length > MAX_THERAPIES_PER_CLIENT) {
      problems.push(`paciente ${c.id} con ${list.length} terapias`);
    }
  }

  const groups = sessions.filter((s) => s.participantIds.length > 1).length;
  console.log(`${professionals.length} profesionales, ${clients.length} pacientes, ${sessions.length} sesiones activas (${groups} grupales).`);
  console.log(problems.length ? `PROBLEMAS (${problems.length}):\n${problems.slice(0, 15).join('\n')}` : 'Todas las reglas se cumplen.');
  process.exitCode = problems.length ? 1 : 0;
}

main().finally(() => prisma.$disconnect());
