import { WEEKDAYS } from './constants';
import type { Person, Schedule, TherapySession } from './domain';

export const fullName = (p: Pick<Person, 'firstName' | 'lastName'>) => `${p.firstName} ${p.lastName}`;

export const initials = (p: Pick<Person, 'firstName' | 'lastName'>) =>
  `${p.firstName[0] ?? ''}${p.lastName[0] ?? ''}`.toUpperCase();

export const weekdayLabel = (w: number, short = false) => {
  const d = WEEKDAYS.find((x) => x.value === w);
  return d ? (short ? d.short : d.label) : '';
};

const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

export const scheduleMinutes = (s: Pick<Schedule, 'startTime' | 'endTime'>) =>
  toMinutes(s.endTime) - toMinutes(s.startTime);

export const formatHours = (minutes: number) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
};

export const ageFrom = (birthDate: string | null) => {
  if (!birthDate) return null;
  const b = new Date(birthDate);
  const now = new Date();
  let age = now.getFullYear() - b.getFullYear();
  if (now < new Date(now.getFullYear(), b.getMonth(), b.getDate())) age--;
  return age;
};

/** Quién asiste a una sesión: el nombre si es individual, "Grupo · N pacientes" si no. */
export const participantsLabel = (s: Pick<TherapySession, 'participants' | 'participantCount'>) => {
  const list = s.participants ?? [];
  if (s.participantCount === 1 && list[0]) return fullName(list[0].person);
  return `Grupo · ${s.participantCount} pacientes`;
};
