/**
 * Reglas de negocio de las sesiones, como funciones puras.
 *
 * Es la ÚNICA implementación de estas reglas: la usan el servidor (antes de
 * escribir, dentro de una transacción), la auditoría de datos (verify.ts) y, a
 * futuro, los formularios del front para avisar antes de enviar.
 */
import { MAX_CLIENTS_PER_SESSION } from './constants';
import { weekdayLabel } from './format';

export interface SlotInput {
  weekday: number;
  startTime: string;
  endTime: string;
}

/** Lo mínimo de una sesión (nueva o existente) para evaluar las reglas. */
export interface SessionShape {
  /** Presente al editar una sesión existente; así no choca consigo misma. */
  id?: string;
  therapyId: string;
  professionalId: string;
  capacity: number;
  participantIds: string[];
  schedules: SlotInput[];
}

export type RuleCode =
  | 'SCHEDULE_REQUIRED'
  | 'SCHEDULE_INVALID'
  | 'SCHEDULE_SELF_OVERLAP'
  | 'CAPACITY_RANGE'
  | 'PARTICIPANTS_REQUIRED'
  | 'PARTICIPANT_DUPLICATED'
  | 'OVER_CAPACITY'
  | 'THERAPY_NOT_OFFERED'
  | 'PROFESSIONAL_BUSY'
  | 'CLIENT_BUSY';

export interface RuleViolation {
  code: RuleCode;
  /** `invalid`: la sesión en sí está mal. `conflict`: choca con otra sesión existente. */
  kind: 'invalid' | 'conflict';
  message: string;
  /** Datos para que la interfaz pueda señalar el problema. */
  meta?: { weekday?: number; scheduleIndex?: number; clientId?: string; sessionId?: string };
}

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

/** Dos franjas se superponen si comparten día y sus intervalos se cruzan (tocarse no cuenta). */
export const slotsOverlap = (a: SlotInput, b: SlotInput) =>
  a.weekday === b.weekday &&
  toMinutes(a.startTime) < toMinutes(b.endTime) &&
  toMinutes(b.startTime) < toMinutes(a.endTime);

const slotLabel = (s: SlotInput) => `${weekdayLabel(s.weekday)} ${s.startTime}–${s.endTime}`;

/** Reglas que dependen sólo de la sesión y de las terapias que ofrece su profesional. */
export function checkSessionShape(s: SessionShape, offeredTherapyIds: string[]): RuleViolation[] {
  const out: RuleViolation[] = [];
  const invalid = (code: RuleCode, message: string, meta?: RuleViolation['meta']) =>
    out.push({ code, kind: 'invalid', message, meta });

  if (s.schedules.length === 0) invalid('SCHEDULE_REQUIRED', 'La sesión necesita al menos un día y horario.');
  s.schedules.forEach((slot, i) => {
    const ok =
      Number.isInteger(slot.weekday) && slot.weekday >= 1 && slot.weekday <= 7 &&
      TIME.test(slot.startTime) && TIME.test(slot.endTime) &&
      toMinutes(slot.startTime) < toMinutes(slot.endTime);
    if (!ok) invalid('SCHEDULE_INVALID', `Horario inválido: ${slotLabel(slot)}.`, { scheduleIndex: i });
  });
  for (let i = 0; i < s.schedules.length; i++) {
    for (let j = i + 1; j < s.schedules.length; j++) {
      if (slotsOverlap(s.schedules[i], s.schedules[j])) {
        invalid('SCHEDULE_SELF_OVERLAP', `Dos horarios de la sesión se superponen el ${weekdayLabel(s.schedules[i].weekday)}.`, {
          weekday: s.schedules[i].weekday, scheduleIndex: j,
        });
      }
    }
  }

  if (!Number.isInteger(s.capacity) || s.capacity < 1 || s.capacity > MAX_CLIENTS_PER_SESSION) {
    invalid('CAPACITY_RANGE', `La capacidad debe estar entre 1 y ${MAX_CLIENTS_PER_SESSION} pacientes.`);
  }
  if (s.participantIds.length === 0) invalid('PARTICIPANTS_REQUIRED', 'La sesión necesita al menos un paciente.');
  if (new Set(s.participantIds).size !== s.participantIds.length) {
    invalid('PARTICIPANT_DUPLICATED', 'Un paciente figura más de una vez en la sesión.');
  }
  if (s.participantIds.length > s.capacity) {
    invalid('OVER_CAPACITY', `La sesión tiene ${s.participantIds.length} pacientes y su capacidad es ${s.capacity}.`);
  }
  if (!offeredTherapyIds.includes(s.therapyId)) {
    invalid('THERAPY_NOT_OFFERED', 'El profesional no brinda esta terapia.');
  }
  return out;
}

/**
 * Choques con otras sesiones: ni el profesional ni ningún paciente puede estar
 * en dos sesiones a la vez. `others` son las sesiones activas que comparten
 * profesional o algún paciente (las demás no pueden chocar).
 */
export function checkSessionConflicts(s: SessionShape, others: SessionShape[]): RuleViolation[] {
  const out: RuleViolation[] = [];
  for (const other of others) {
    if (s.id && other.id === s.id) continue;
    const clash = s.schedules.find((a) => other.schedules.some((b) => slotsOverlap(a, b)));
    if (!clash) continue;

    if (other.professionalId === s.professionalId) {
      out.push({
        code: 'PROFESSIONAL_BUSY', kind: 'conflict',
        message: `El profesional ya tiene otra sesión el ${slotLabel(clash)}.`,
        meta: { weekday: clash.weekday, sessionId: other.id },
      });
    }
    for (const clientId of s.participantIds) {
      if (!other.participantIds.includes(clientId)) continue;
      out.push({
        code: 'CLIENT_BUSY', kind: 'conflict',
        message: `Un paciente ya tiene otra sesión el ${slotLabel(clash)}.`,
        meta: { weekday: clash.weekday, sessionId: other.id, clientId },
      });
    }
  }
  return out;
}

export function validateSession(
  s: SessionShape,
  ctx: { offeredTherapyIds: string[]; others: SessionShape[] },
): RuleViolation[] {
  return [...checkSessionShape(s, ctx.offeredTherapyIds), ...checkSessionConflicts(s, ctx.others)];
}
