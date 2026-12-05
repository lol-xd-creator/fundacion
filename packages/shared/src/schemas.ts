import { z } from 'zod';
import { MAX_CLIENTS_PER_SESSION } from './constants';

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});
export type LoginInput = z.infer<typeof loginSchema>;

/** Paginación + búsqueda + filtro por terapia (slug), comunes a los listados. */
export const listQuerySchema = z.object({
  q: z.string().trim().optional(),
  therapy: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(24),
});
export type ListQuery = z.infer<typeof listQuerySchema>;

/** Capacidad de una sesión: 1 (individual) hasta el máximo del dominio. */
export const sessionCapacitySchema = z.number().int().min(1).max(MAX_CLIENTS_PER_SESSION);

/** Franja semanal tal como llega en una petición de escritura. */
export const scheduleInputSchema = z.object({
  weekday: z.number().int().min(1).max(7),
  startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Formato HH:mm'),
  endTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Formato HH:mm'),
});

/**
 * Forma de una sesión al crearla o editarla. Valida formato; las reglas de
 * negocio (capacidad, superposiciones, terapia del profesional) las aplica
 * `validateSession` en el servidor, dentro de una transacción.
 */
export const sessionDraftSchema = z.object({
  therapyId: z.string().min(1),
  professionalId: z.string().min(1),
  capacity: sessionCapacitySchema,
  participantIds: z.array(z.string().min(1)).min(1).max(MAX_CLIENTS_PER_SESSION),
  schedules: z.array(scheduleInputSchema).min(1).max(7),
});
export type SessionDraft = z.infer<typeof sessionDraftSchema>;
