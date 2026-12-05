import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { slotsOverlap, type SessionShape } from '@fundacion/shared';
import { prisma } from '../src/db/client';
import { HttpError } from '../src/lib/errors';
import { writeTransaction } from '../src/lib/transaction';
import { assertSessionRules, sessionShapeSelect, toShape } from '../src/modules/sessions/sessions.rules';

/** Ejecuta la validación y devuelve el error HTTP (o null si pasa). */
async function check(draft: SessionShape) {
  try {
    await writeTransaction((tx) => assertSessionRules(tx, draft));
    return null;
  } catch (err) {
    if (err instanceof HttpError) return err;
    throw err;
  }
}
const violationCodes = (err: HttpError | null) =>
  ((err?.details as { violations?: { code: string }[] })?.violations ?? []).map((v) => v.code);

let existing: SessionShape;
/** Domingo: el seed no programa nada ese día, así que está libre para todos. */
const sunday = [{ weekday: 7, startTime: '10:00', endTime: '11:00' }];

beforeAll(async () => {
  const row = await prisma.therapySession.findFirstOrThrow({ where: { active: true }, select: sessionShapeSelect });
  existing = toShape(row);
});
afterAll(() => prisma.$disconnect());

describe('assertSessionRules (servidor, contra la base)', () => {
  it('una sesión existente, al editarla sin cambios, no choca consigo misma', async () => {
    expect(await check(existing)).toBeNull();
  });

  it('acepta una sesión grupal nueva en un horario libre', async () => {
    const others = await prisma.client.findMany({ take: 5, select: { id: true } });
    const ids = [...new Set([...existing.participantIds, ...others.map((c) => c.id)])];
    expect(await check({ ...existing, id: undefined, capacity: 10, participantIds: ids, schedules: sunday })).toBeNull();
  });

  it('rechaza (409) duplicar el horario: profesional y paciente ocupados', async () => {
    const err = await check({ ...existing, id: undefined });
    expect(err?.status).toBe(409);
    expect(violationCodes(err)).toEqual(expect.arrayContaining(['PROFESSIONAL_BUSY', 'CLIENT_BUSY']));
  });

  it('rechaza (409) a un paciente ocupado aunque el profesional sea otro', async () => {
    // Una sola franja en la que el paciente ya está ocupado, y otro profesional
    // (con su propia terapia) que esté LIBRE en ella.
    const slot = [existing.schedules[0]];
    const candidates = await prisma.professional.findMany({
      where: { id: { not: existing.professionalId } },
      select: { id: true, therapies: true, sessions: { where: { active: true }, select: { schedules: true } } },
    });
    const freePro = candidates.find((p) =>
      p.sessions.every((s) => !s.schedules.some((a) => slotsOverlap(a, slot[0]))),
    );
    expect(freePro).toBeDefined();
    const err = await check({
      ...existing, id: undefined, schedules: slot, professionalId: freePro!.id, therapyId: freePro!.therapies[0].therapyId,
    });
    expect(violationCodes(err)).toEqual(['CLIENT_BUSY']);
  });

  it('rechaza (422) más participantes que la capacidad', async () => {
    const two = await prisma.client.findMany({ take: 2, select: { id: true } });
    const err = await check({ ...existing, id: undefined, capacity: 1, participantIds: two.map((c) => c.id), schedules: sunday });
    expect(err?.status).toBe(422);
    expect(violationCodes(err)).toEqual(['OVER_CAPACITY']);
  });

  it('rechaza (422) una terapia que el profesional no brinda', async () => {
    const otherTherapy = await prisma.therapy.findFirstOrThrow({ where: { id: { not: existing.therapyId } } });
    const err = await check({ ...existing, id: undefined, therapyId: otherTherapy.id, schedules: sunday });
    expect(violationCodes(err)).toEqual(['THERAPY_NOT_OFFERED']);
  });

  it('responde 404 si un paciente no existe', async () => {
    const err = await check({ ...existing, id: undefined, participantIds: ['no-existe'], schedules: sunday });
    expect(err?.status).toBe(404);
  });
});

describe('writeTransaction', () => {
  it('si algo falla dentro, no queda nada escrito', async () => {
    const before = await prisma.therapySession.count();
    await expect(
      writeTransaction(async (tx) => {
        await tx.therapySession.create({
          data: {
            therapyId: existing.therapyId, professionalId: existing.professionalId, capacity: 1,
            schedules: { create: sunday }, participants: { create: { clientId: existing.participantIds[0] } },
          },
        });
        await assertSessionRules(tx, { ...existing, id: undefined }); // choca → lanza
      }),
    ).rejects.toBeInstanceOf(HttpError);
    expect(await prisma.therapySession.count()).toBe(before);
  });
});
