import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { MAX_THERAPIES_PER_CLIENT, MAX_THERAPIES_PER_PROFESSIONAL, MIN_THERAPIES_PER_CLIENT } from '@fundacion/shared';

const prisma = new PrismaClient();

// Credenciales de demostración (solo desarrollo).
const DEMO_EMAIL = 'presidente@fundacion.test';
const DEMO_PASSWORD = 'fundacion123';

const PROFESSIONAL_COUNT = 50;
const CLIENT_COUNT = 200;

/** Terapias de la fundación. Colores: arcoíris en tonos pastel. */
const THERAPIES = [
  { name: 'Psicología', slug: 'psicologia', color: '#B7A6E6', description: 'Abordaje psicológico individual.' },
  { name: 'Psicomotricidad', slug: 'psicomotricidad', color: '#F3A6A0', description: 'Desarrollo motor y expresión corporal.' },
  { name: 'Psicopedagogía', slug: 'psicopedagogia', color: '#F0CF7E', description: 'Procesos de aprendizaje.' },
  { name: 'Kinesiología', slug: 'kinesiologia', color: '#96D2B0', description: 'Rehabilitación y movimiento.' },
  { name: 'Apoyo escolar', slug: 'apoyo-escolar', color: '#96C4EC', description: 'Acompañamiento en tareas y estudio.' },
];

const FIRST = [
  'Malena', 'Valentina', 'Camila', 'Sofía', 'Lucía', 'Martina', 'Julieta', 'Agustina', 'Florencia', 'Micaela',
  'Renata', 'Paula', 'Carolina', 'Delfina', 'Abril', 'Milagros', 'Candela', 'Rocío', 'Antonella', 'Bianca',
  'Daniela', 'Eugenia', 'Fernanda', 'Gabriela', 'Irene', 'Jimena', 'Luciana', 'Mariana', 'Noelia', 'Olivia',
  'Juan', 'Mateo', 'Facundo', 'Bruno', 'Nicolás', 'Santiago', 'Emiliano', 'Joaquín', 'Ignacio', 'Lautaro',
  'Franco', 'Thiago', 'Ezequiel', 'Tomás', 'Gonzalo', 'Rodrigo', 'Martín', 'Lucas', 'Agustín', 'Benjamín',
  'Diego', 'Federico', 'Gastón', 'Hernán', 'Iván', 'Leandro', 'Maximiliano', 'Pablo', 'Sebastián', 'Uriel',
];
const LAST = [
  'Alvarado', 'Benítez', 'Cabrera', 'Domínguez', 'Escobar', 'Figueroa', 'Gallardo', 'Herrera', 'Ibarra', 'Juárez',
  'Krause', 'Luna', 'Molina', 'Navarro', 'Olivera', 'Pereyra', 'Quintero', 'Ramos', 'Sosa', 'Toledo',
  'Urquiza', 'Vega', 'Wagner', 'Yáñez', 'Zapata', 'Acosta', 'Bustos', 'Castro', 'Díaz', 'Esquivel',
  'Flores', 'Giménez', 'Heredia', 'Ledesma', 'Maldonado', 'Núñez', 'Ortiz', 'Peralta', 'Rojas', 'Silva',
  'Torres', 'Vázquez', 'Aguirre', 'Bravo', 'Correa', 'Duarte', 'Fernández', 'Godoy', 'Ríos', 'Salvatierra',
];

/** Generador pseudoaleatorio con semilla: el seed siempre produce los mismos datos. */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(20261005);
const int = (n: number) => Math.floor(rnd() * n);
const pick = <T>(a: readonly T[]): T => a[int(a.length)];
const shuffle = <T>(a: readonly T[]): T[] => {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = int(i + 1);
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
};

const slug = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const hhmm = (min: number) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

// ── Agenda ─────────────────────────────────────────────────────────────
const DAY_START = 8 * 60;
const DAY_END = 20 * 60;
const GAP = 15; // margen mínimo entre dos sesiones de la misma persona

/** Patrones de días: mayoría 2 veces por semana, algunas 1 o 3. */
const DAY_PATTERNS = [
  [1, 3], [2, 4], [1, 4], [2, 5], [3, 5], [1, 3], [2, 4],
  [1, 3, 5], [2, 4, 5], [1], [2], [3], [4], [5],
];
const DURATIONS = [45, 45, 60, 60, 60, 90, 120];

interface Busy { d: number; s: number; e: number }
const busy = new Map<string, Busy[]>();
const fits = (owner: string, days: number[], s: number, e: number) =>
  days.every((d) => !(busy.get(owner) ?? []).some((b) => b.d === d && s < b.e + GAP && b.s < e + GAP));
const book = (owner: string, days: number[], s: number, e: number) => {
  const list = busy.get(owner) ?? [];
  days.forEach((d) => list.push({ d, s, e }));
  busy.set(owner, list);
};

interface Plan { professionalId: string; therapyId: string; clientId: string; days: number[]; start: number; end: number }

function place(clientId: string, therapyId: string, pros: string[], offset: number): Plan | null {
  const make = (professionalId: string, days: number[], start: number, dur: number): Plan | null => {
    const end = start + dur;
    if (!fits(professionalId, days, start, end) || !fits(clientId, days, start, end)) return null;
    book(professionalId, days, start, end);
    book(clientId, days, start, end);
    return { professionalId, therapyId, clientId, days, start, end };
  };

  // 1) Intentos aleatorios, rotando de profesional (los pacientes rotan entre profesionales).
  for (let attempt = 0; attempt < 300; attempt++) {
    const dur = pick(DURATIONS);
    const slots = Math.floor((DAY_END - dur - DAY_START) / 15) + 1;
    const plan = make(pros[(offset + attempt) % pros.length], pick(DAY_PATTERNS), DAY_START + int(slots) * 15, dur);
    if (plan) return plan;
  }
  // 2) Barrido exhaustivo por si la agenda está muy cargada.
  for (const professionalId of pros) {
    for (const days of DAY_PATTERNS) {
      for (let start = DAY_START; start + 60 <= DAY_END; start += 15) {
        const plan = make(professionalId, days, start, 60);
        if (plan) return plan;
      }
    }
  }
  return null;
}

async function main() {
  await prisma.schedule.deleteMany();
  await prisma.sessionParticipant.deleteMany();
  await prisma.therapySession.deleteMany();
  await prisma.professionalTherapy.deleteMany();
  await prisma.client.deleteMany();
  await prisma.professional.deleteMany();
  await prisma.therapy.deleteMany();
  await prisma.boardMember.deleteMany();
  await prisma.user.deleteMany();
  await prisma.person.deleteMany();

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  let doc = 20_000_000;

  // Nombres únicos para profesionales y pacientes.
  const pairs = shuffle(FIRST.flatMap((f) => LAST.map((l) => [f, l] as const)));
  let next = 0;
  const nextName = () => pairs[next++];

  // Directivo
  const board = [
    { first: 'Elena', last: 'Marchetti', position: 'PRESIDENT', born: '1968-03-12' },
    { first: 'Tomás', last: 'Quiroga', position: 'SECRETARY', born: '1975-09-02' },
    { first: 'Lucía', last: 'Ferrer', position: 'TREASURER', born: '1971-06-21' },
  ];
  for (const [i, b] of board.entries()) {
    const person = await prisma.person.create({
      data: {
        firstName: b.first, lastName: b.last, documentId: String(doc++),
        email: `${slug(b.first)}.${slug(b.last)}@fundacion.test`,
        phone: `+54 11 5500-10${i}0`, birthDate: new Date(b.born), address: 'Av. Corrientes 1234, CABA',
      },
    });
    await prisma.boardMember.create({
      data: { personId: person.id, position: b.position, termStart: new Date('2024-03-01'), termEnd: new Date('2027-02-28') },
    });
    if (b.position === 'PRESIDENT') {
      await prisma.user.create({ data: { email: DEMO_EMAIL, passwordHash, role: 'BOARD', personId: person.id } });
    }
  }

  // Terapias
  const therapies = [];
  for (const [position, t] of THERAPIES.entries()) therapies.push(await prisma.therapy.create({ data: { ...t, position } }));

  // Profesionales: reparto parejo (10 por terapia), una terapia cada uno.
  if (MAX_THERAPIES_PER_PROFESSIONAL !== 1) throw new Error('El seed asume una terapia por profesional');
  const prosByTherapy: string[][] = therapies.map(() => []);
  for (let i = 0; i < PROFESSIONAL_COUNT; i++) {
    const [first, last] = nextName();
    const t = i % therapies.length;
    const person = await prisma.person.create({
      data: {
        firstName: first, lastName: last, documentId: String(doc++),
        email: `${slug(first)}.${slug(last)}@fundacion.test`, phone: `+54 11 5500-${2000 + i}`,
        birthDate: new Date(`${1975 + int(25)}-0${1 + int(9)}-1${int(9)}`),
      },
    });
    const pro = await prisma.professional.create({
      data: {
        personId: person.id,
        kind: i % 10 < 7 ? 'EMPLOYEE' : 'VOLUNTEER',
        licenseNumber: `MP ${10000 + int(30000)}`,
        therapies: { create: { therapyId: therapies[t].id } },
      },
    });
    prosByTherapy[t].push(pro.id);
  }

  // Pacientes
  const clientIds: string[] = [];
  for (let i = 0; i < CLIENT_COUNT; i++) {
    const [first, last] = nextName();
    const person = await prisma.person.create({
      data: {
        firstName: first, lastName: last, documentId: String(doc++),
        email: `${slug(first)}.${slug(last)}@correo.test`, phone: `+54 9 11 6000-${String(1000 + i)}`,
        birthDate: new Date(`${1990 + int(28)}-0${1 + int(9)}-1${int(9)}`),
        address: `Calle ${100 + i * 7}, CABA`,
      },
    });
    const client = await prisma.client.create({
      data: {
        personId: person.id, intakeDate: new Date(`2025-0${1 + int(9)}-10`),
        emergencyContactName: `Familiar de ${first}`, emergencyContactPhone: '+54 9 11 7000-0000',
        notes: i % 9 === 0 ? 'Requiere recordatorio telefónico antes de cada sesión.' : null,
      },
    });
    clientIds.push(client.id);
  }

  // Sesiones: por ahora todas son individuales (1 paciente); el modelo ya admite hasta
  // MAX_CLIENTS_PER_SESSION participantes por sesión. Cada paciente asiste a 3–5 terapias distintas.
  const rr = therapies.map(() => 0);
  const plans: Plan[] = [];
  const perClient = new Map<string, number>();
  for (const clientId of clientIds) {
    const wanted = MIN_THERAPIES_PER_CLIENT + int(MAX_THERAPIES_PER_CLIENT - MIN_THERAPIES_PER_CLIENT + 1);
    let placed = 0;
    for (const t of shuffle([...therapies.keys()])) {
      if (placed === wanted) break;
      const plan = place(clientId, therapies[t].id, prosByTherapy[t], rr[t]++);
      if (plan) { plans.push(plan); placed++; }
    }
    perClient.set(clientId, placed);
  }

  for (const p of plans) {
    await prisma.therapySession.create({
      data: {
        therapyId: p.therapyId, professionalId: p.professionalId, capacity: 1,
        participants: { create: { clientId: p.clientId } },
        schedules: { create: p.days.map((weekday) => ({ weekday, startTime: hhmm(p.start), endTime: hhmm(p.end) })) },
      },
    });
  }

  const counts = [...perClient.values()];
  const short = counts.filter((n) => n < MIN_THERAPIES_PER_CLIENT).length;
  console.log(
    `Seed listo: ${THERAPIES.length} terapias, ${PROFESSIONAL_COUNT} profesionales, ${CLIENT_COUNT} pacientes, ` +
      `${plans.length} sesiones (pacientes con menos de ${MIN_THERAPIES_PER_CLIENT}: ${short}).`,
  );
  console.log(`Usuario demo: ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
}

main().finally(() => prisma.$disconnect());
