import { describe, expect, it } from 'vitest';
import { MAX_CLIENTS_PER_SESSION } from './constants';
import { checkSessionConflicts, checkSessionShape, slotsOverlap, validateSession, type SessionShape } from './rules';

const base: SessionShape = {
  therapyId: 'psico',
  professionalId: 'malena',
  capacity: 1,
  participantIds: ['juanito'],
  schedules: [{ weekday: 1, startTime: '17:15', endTime: '18:00' }],
};
const codes = (v: { code: string }[]) => v.map((x) => x.code);

describe('slotsOverlap', () => {
  it('detecta cruce el mismo día', () => {
    expect(slotsOverlap({ weekday: 1, startTime: '15:00', endTime: '17:00' }, { weekday: 1, startTime: '16:30', endTime: '17:30' })).toBe(true);
  });
  it('tocarse no es superponerse (15–17 y 17–18)', () => {
    expect(slotsOverlap({ weekday: 1, startTime: '15:00', endTime: '17:00' }, { weekday: 1, startTime: '17:00', endTime: '18:00' })).toBe(false);
  });
  it('días distintos nunca chocan', () => {
    expect(slotsOverlap({ weekday: 1, startTime: '15:00', endTime: '17:00' }, { weekday: 2, startTime: '15:00', endTime: '17:00' })).toBe(false);
  });
});

describe('checkSessionShape', () => {
  it('acepta una sesión individual válida', () => {
    expect(checkSessionShape(base, ['psico'])).toEqual([]);
  });

  it(`acepta una sesión grupal de hasta ${MAX_CLIENTS_PER_SESSION} pacientes`, () => {
    const ids = Array.from({ length: MAX_CLIENTS_PER_SESSION }, (_, i) => `p${i}`);
    expect(checkSessionShape({ ...base, capacity: MAX_CLIENTS_PER_SESSION, participantIds: ids }, ['psico'])).toEqual([]);
  });

  it('rechaza capacidad fuera de rango', () => {
    expect(codes(checkSessionShape({ ...base, capacity: 0 }, ['psico']))).toContain('CAPACITY_RANGE');
    expect(codes(checkSessionShape({ ...base, capacity: MAX_CLIENTS_PER_SESSION + 1 }, ['psico']))).toContain('CAPACITY_RANGE');
  });

  it('rechaza más participantes que la capacidad', () => {
    expect(codes(checkSessionShape({ ...base, capacity: 1, participantIds: ['a', 'b'] }, ['psico']))).toContain('OVER_CAPACITY');
  });

  it('rechaza sesión sin pacientes o con pacientes repetidos', () => {
    expect(codes(checkSessionShape({ ...base, participantIds: [] }, ['psico']))).toContain('PARTICIPANTS_REQUIRED');
    expect(codes(checkSessionShape({ ...base, capacity: 2, participantIds: ['a', 'a'] }, ['psico']))).toContain('PARTICIPANT_DUPLICATED');
  });

  it('rechaza horarios inválidos, vacíos o superpuestos entre sí', () => {
    expect(codes(checkSessionShape({ ...base, schedules: [] }, ['psico']))).toContain('SCHEDULE_REQUIRED');
    expect(codes(checkSessionShape({ ...base, schedules: [{ weekday: 1, startTime: '18:00', endTime: '17:00' }] }, ['psico']))).toContain('SCHEDULE_INVALID');
    expect(codes(checkSessionShape({ ...base, schedules: [{ weekday: 8, startTime: '10:00', endTime: '11:00' }] }, ['psico']))).toContain('SCHEDULE_INVALID');
    expect(codes(checkSessionShape({ ...base, schedules: [{ weekday: 1, startTime: '9:00', endTime: '10:00' }] }, ['psico']))).toContain('SCHEDULE_INVALID');
    const twice = [{ weekday: 3, startTime: '10:00', endTime: '11:00' }, { weekday: 3, startTime: '10:30', endTime: '11:30' }];
    expect(codes(checkSessionShape({ ...base, schedules: twice }, ['psico']))).toContain('SCHEDULE_SELF_OVERLAP');
  });

  it('rechaza una terapia que el profesional no brinda', () => {
    expect(codes(checkSessionShape(base, ['kinesio']))).toEqual(['THERAPY_NOT_OFFERED']);
  });
});

describe('checkSessionConflicts', () => {
  // Ejemplo del enunciado: Juanito tiene psicología de 15 a 17 y apoyo escolar de 17:15 a 18.
  const psicologia: SessionShape = {
    id: 'psico-juanito', therapyId: 'psico', professionalId: 'ana', capacity: 1,
    participantIds: ['juanito'], schedules: [{ weekday: 1, startTime: '15:00', endTime: '17:00' }],
  };
  const grupal: SessionShape = {
    id: 'grupo', therapyId: 'apoyo', professionalId: 'malena', capacity: 10,
    participantIds: ['pepito', 'jose'], schedules: [{ weekday: 1, startTime: '18:15', endTime: '19:00' }],
  };

  it('permite sesiones consecutivas del mismo paciente', () => {
    expect(checkSessionConflicts(base, [psicologia, grupal])).toEqual([]);
  });

  it('detecta un paciente en dos sesiones a la vez', () => {
    const v = checkSessionConflicts({ ...base, schedules: [{ weekday: 1, startTime: '16:00', endTime: '17:00' }] }, [psicologia]);
    expect(codes(v)).toEqual(['CLIENT_BUSY']);
    expect(v[0]).toMatchObject({ kind: 'conflict', meta: { clientId: 'juanito', sessionId: 'psico-juanito', weekday: 1 } });
  });

  it('detecta al profesional en dos sesiones a la vez', () => {
    const v = checkSessionConflicts({ ...base, participantIds: ['otro'], schedules: [{ weekday: 1, startTime: '18:30', endTime: '19:30' }] }, [grupal]);
    expect(codes(v)).toEqual(['PROFESSIONAL_BUSY']);
  });

  it('un paciente de una sesión grupal también queda ocupado', () => {
    const v = checkSessionConflicts(
      { ...base, professionalId: 'otra', participantIds: ['jose'], schedules: [{ weekday: 1, startTime: '18:00', endTime: '18:30' }] },
      [grupal],
    );
    expect(codes(v)).toEqual(['CLIENT_BUSY']);
  });

  it('al editar, una sesión no choca consigo misma', () => {
    expect(checkSessionConflicts(grupal, [grupal])).toEqual([]);
  });
});

describe('validateSession', () => {
  it('reúne problemas de forma y de choque', () => {
    const v = validateSession(
      { ...base, capacity: 0, schedules: [{ weekday: 1, startTime: '16:00', endTime: '17:00' }] },
      { offeredTherapyIds: ['psico'], others: [{ ...base, id: 'x', participantIds: ['juanito'], schedules: [{ weekday: 1, startTime: '16:30', endTime: '17:30' }] }] },
    );
    expect(codes(v).sort()).toEqual(['CAPACITY_RANGE', 'CLIENT_BUSY', 'OVER_CAPACITY', 'PROFESSIONAL_BUSY']);
  });
});
