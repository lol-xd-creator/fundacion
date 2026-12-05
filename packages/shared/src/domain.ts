/**
 * Esquema único de objetos del dominio.
 *
 * Todas las vistas (directivo, profesional, paciente) consumen estos mismos
 * objetos; lo que cambia es cómo se presentan. Las relaciones son opcionales
 * porque la API las incluye según el contexto de la consulta: una sesión trae
 * `client` cuando se mira desde un profesional y `professional` cuando se mira
 * desde un paciente.
 */
import type { BoardPosition, ProfessionalKind, Role, Weekday } from './constants';

/** Metadatos comunes a toda entidad persistida. */
export interface Entity {
  id: string;
  /** Contador para control de concurrencia optimista. */
  version: number;
  createdAt: string;
  updatedAt: string;
}

/** Datos personales. Un mismo registro puede ocupar varios roles. */
export interface Person extends Entity {
  firstName: string;
  lastName: string;
  documentId: string | null;
  email: string | null;
  phone: string | null;
  birthDate: string | null;
  address: string | null;
}

export interface BoardMember extends Entity {
  person: Person;
  position: BoardPosition;
  termStart: string;
  termEnd: string | null;
}

export interface TherapyStats {
  professionalCount: number;
  clientCount: number;
  sessionCount: number;
  weeklyMinutes: number;
}

/** Tipo de terapia. `color` es el tono pastel (#RRGGBB) usado en calendarios y etiquetas. */
export interface Therapy extends Entity {
  name: string;
  slug: string;
  color: string;
  description: string | null;
  position: number;
  active: boolean;
  stats?: TherapyStats;
}

export interface ProfessionalStats {
  sessionCount: number;
  clientCount: number;
  weeklyMinutes: number;
}

export interface Professional extends Entity {
  person: Person;
  kind: ProfessionalKind;
  licenseNumber: string | null;
  active: boolean;
  therapies?: Therapy[];
  stats?: ProfessionalStats;
  sessions?: TherapySession[];
}

/** Franja horaria recurrente: se repite todas las semanas. */
export interface Schedule {
  id: string;
  weekday: Weekday;
  /** HH:mm (24 h). */
  startTime: string;
  endTime: string;
}

/**
 * Terapia de un profesional con uno o más pacientes (1 = individual, hasta
 * MAX_CLIENTS_PER_SESSION). Se repite cada semana en los mismos días y a la
 * misma hora. Los participantes forman parte de la definición de la sesión:
 * no existe inscripción.
 */
export interface TherapySession extends Entity {
  active: boolean;
  /** Máximo de participantes. */
  capacity: number;
  therapyId: string;
  professionalId: string;
  schedules: Schedule[];
  /** Siempre presente. La lista `participants` sólo viene si la consulta la necesita. */
  participantCount: number;
  participants?: Client[];
  therapy?: Therapy;
  professional?: Professional;
}

export interface Client extends Entity {
  person: Person;
  intakeDate: string;
  emergencyContactName: string | null;
  emergencyContactPhone: string | null;
  notes: string | null;
  active: boolean;
  sessions?: TherapySession[];
}

export interface AuthUser {
  id: string;
  email: string;
  role: Role;
  person: Person;
}

export interface DashboardSummary {
  counts: { professionals: number; clients: number; therapies: number; sessions: number };
  therapies: Therapy[];
  /** Cantidad total de franjas que hay hoy. */
  todayCount: number;
  /** Próximas franjas de hoy (las que aún no terminaron), por hora. */
  upcomingToday: Array<{ schedule: Schedule; session: TherapySession }>;
  /** Minutos de atención por día de la semana. */
  weeklyLoad: Array<{ weekday: Weekday; minutes: number }>;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ApiErrorBody {
  error: {
    code: 'VALIDATION' | 'NOT_FOUND' | 'CONFLICT' | 'UNAUTHORIZED' | 'FORBIDDEN' | 'INTERNAL';
    message: string;
    details?: unknown;
  };
}
