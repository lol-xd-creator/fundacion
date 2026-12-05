/**
 * Catálogos y reglas del dominio: única fuente de verdad.
 * La base de datos guarda los enums como texto; API y front validan contra estas listas.
 */

export const ROLES = ['BOARD', 'PROFESSIONAL', 'CLIENT'] as const;
export type Role = (typeof ROLES)[number];
export const ROLE_LABEL: Record<Role, string> = {
  BOARD: 'Directivo',
  PROFESSIONAL: 'Profesional',
  CLIENT: 'Paciente',
};

export const BOARD_POSITIONS = ['PRESIDENT', 'SECRETARY', 'TREASURER', 'MEMBER'] as const;
export type BoardPosition = (typeof BOARD_POSITIONS)[number];
export const BOARD_POSITION_LABEL: Record<BoardPosition, string> = {
  PRESIDENT: 'Presidencia',
  SECRETARY: 'Secretaría',
  TREASURER: 'Tesorería',
  MEMBER: 'Vocal',
};

export const PROFESSIONAL_KINDS = ['EMPLOYEE', 'VOLUNTEER'] as const;
export type ProfessionalKind = (typeof PROFESSIONAL_KINDS)[number];
export const PROFESSIONAL_KIND_LABEL: Record<ProfessionalKind, string> = {
  EMPLOYEE: 'Empleado',
  VOLUNTEER: 'Voluntario',
};

/**
 * Cuántas terapias puede tener un profesional. Hoy es 1; el modelo de datos ya
 * es muchos-a-muchos, así que para permitir varias basta subir este número.
 */
export const MAX_THERAPIES_PER_PROFESSIONAL = 1;

/** Una sesión admite entre 1 (individual) y 10 pacientes. */
export const MAX_CLIENTS_PER_SESSION = 10;

/** Un paciente asiste a entre 3 y 5 terapias distintas. */
export const MIN_THERAPIES_PER_CLIENT = 3;
export const MAX_THERAPIES_PER_CLIENT = 5;

/** Días de la semana ISO-8601 (1 = lunes … 7 = domingo). */
export const WEEKDAYS = [
  { value: 1, label: 'Lunes', short: 'Lun' },
  { value: 2, label: 'Martes', short: 'Mar' },
  { value: 3, label: 'Miércoles', short: 'Mié' },
  { value: 4, label: 'Jueves', short: 'Jue' },
  { value: 5, label: 'Viernes', short: 'Vie' },
  { value: 6, label: 'Sábado', short: 'Sáb' },
  { value: 7, label: 'Domingo', short: 'Dom' },
] as const;
export type Weekday = (typeof WEEKDAYS)[number]['value'];
