# Fundación · Sistema de gestión

Plataforma para supervisar una fundación: directivo (presidente, secretario, tesorero),
profesionales (empleados o voluntarios) y pacientes. Hoy está construida la **vista del directivo**;
las de profesional y paciente se montan sobre la misma base.

## Arranque

```bash
npm run setup   # instala dependencias, crea la base SQLite y carga datos de ejemplo
npm run dev     # API en :3001 y web en :5173
```

Abrir http://localhost:5173 — usuario demo: `presidente@fundacion.test` / `fundacion123`

Datos de ejemplo: 5 terapias, 50 profesionales (10 por terapia), 200 pacientes y ~800 sesiones.

```bash
npm test          # reglas (unitarios) + servidor contra una base de prueba propia (prisma/test.db)
npm run verify    # audita la base de desarrollo con las mismas reglas que aplica el servidor
npm run typecheck
```

## Reglas del dominio

- Hay 5 **terapias**: Psicología, Psicomotricidad, Psicopedagogía, Kinesiología y Apoyo escolar.
  Cada una tiene un color pastel (campo `Therapy.color`) que se usa en todas las etiquetas y calendarios.
- Cada **profesional** pertenece a **1** terapia. La relación ya es muchos-a-muchos
  (`ProfessionalTherapy`); para permitir varias basta subir `MAX_THERAPIES_PER_PROFESSIONAL`
  en `packages/shared/src/constants.ts`.
- Cada **paciente** asiste a entre 3 y 5 terapias distintas, rotando entre los profesionales de cada una.
- Una **sesión** es una terapia de un profesional con **1 a 10 pacientes** (`capacity`; tope en
  `MAX_CLIENTS_PER_SESSION`). Los pacientes no se inscriben: son participantes definidos junto con la
  sesión (`SessionParticipant`). Un paciente puede estar en varias sesiones, p. ej. una 1 a 1 y otra
  grupal. Hoy todas las sesiones de ejemplo son individuales; el modelo, la API y las pantallas ya
  soportan las grupales.
- Una sesión se repite todas las semanas en los mismos días y a la misma hora (`Schedule`: día + hora
  inicio/fin). Nadie —paciente o profesional— tiene dos sesiones superpuestas, y el paciente nunca
  repite una terapia.

## Arquitectura

```
packages/shared   Tipos del dominio, catálogos y validaciones (zod). Única fuente de verdad.
apps/api          Express + Prisma. Módulos por recurso: routes → (service) → DB.
apps/web          React + Vite + React Query. Páginas por feature, vistas del dominio reutilizables.
```

### Esquema único de objetos

`Person` · `BoardMember` · `Therapy` · `Professional` · `Client` (paciente) · `TherapySession` (+ `Schedule`, `SessionParticipant`) · `User`

Se definen una sola vez (`packages/shared/src/domain.ts` y `apps/api/prisma/schema.prisma`).
Las pantallas **no tienen modelos propios**: cada entidad tiene un componente con variantes
(`components/domain/*View.tsx`) y lo que cambia entre vistas es la variante y qué relaciones trae la API:

| Entidad     | Variantes                            | Dónde se usa                                              |
|-------------|--------------------------------------|-----------------------------------------------------------|
| Profesional | `card` · `header` · `inline`         | listado, ficha, referencia dentro de una sesión           |
| Sesión      | `professional` · `client` · `header` | ficha del profesional (destaca quién asiste), ficha del paciente (destaca el profesional) |
| Paciente    | `row` · `header` · `inline` · `roster` | listado general, ficha, referencia o lista de participantes de una sesión |

### Calendarios

`components/domain/Calendar.tsx` dibuja los calendarios **semanal** (grilla por horas) y **mensual**
(días del mes) a partir de una lista de eventos. `sessionsToEvents(sessions, perspectiva)` convierte
las sesiones del mismo esquema en eventos:

- perspectiva `professional`: título = paciente (o "Grupo · N pacientes"), subtítulo = terapia.
- perspectiva `client`: título = terapia, subtítulo = profesional.

El color siempre es el de la terapia. Como las sesiones se repiten semanalmente, el calendario mensual
proyecta cada franja sobre todos los días del mes que caen en ese día de la semana.

### Pensado para escalar

- **Roles**: `User.role` (BOARD/PROFESSIONAL/CLIENT). La API protege con `authenticate` + `requireRole`;
  el menú (`AppShell`) y las rutas (`App.tsx`) se organizan por rol. Para sumar una vista nueva:
  rutas de API con su rol/filtro por propietario, entradas de menú y páginas que reutilizan los `*View`
  y `CalendarPanel`.
- **Base de datos**: SQLite en desarrollo; para producción cambiar `provider = "postgresql"` en
  `schema.prisma` y regenerar migraciones. Enums como texto validado por `@fundacion/shared`.
  Índices en claves foráneas y en `(weekday, startTime)`.
- **Concurrencia**: ver "Reglas aplicadas por el servidor" más abajo.
- **Listados** paginados, con búsqueda y filtro por terapia en el servidor; el front usa React Query.
- **Errores** con formato único (`ApiErrorBody`); errores conocidos de la base (duplicados, registro
  inexistente, choque entre transacciones) se traducen a 404/409 en `middleware/error.ts`.
- **Front resistente a fallos**: un error de render queda contenido en su sección (`ErrorBoundary`)
  y muestra el mensaje real, en lugar de dejar toda la app en blanco.

## Reglas aplicadas por el servidor

Las reglas de una sesión —capacidad de 1 a 10, al menos un paciente y sin repetidos, horarios válidos,
terapia que el profesional brinda, y que **ni el profesional ni ningún paciente estén en dos sesiones
a la vez**— viven en un solo lugar:

| Pieza | Qué hace |
|---|---|
| `packages/shared/src/rules.ts` | Las reglas como funciones puras (`validateSession`). Única implementación. |
| `apps/api/src/modules/sessions/sessions.rules.ts` | `assertSessionRules(tx, draft)`: lee de la base lo necesario y aplica las reglas. Lanza 409 (choque) / 422 (inválido) con la lista de violaciones. |
| `apps/api/src/lib/transaction.ts` | `writeTransaction`: transacción **serializable** con reintento, para que validar y escribir sea atómico aunque haya usuarios concurrentes. |
| `apps/api/src/lib/concurrency.ts` | `version` + `assertUpdated`: dos personas editando el mismo registro → la segunda recibe 409. |
| `apps/api/prisma/verify.ts` | Audita toda la base con las mismas reglas (`npm run verify`). |

Por qué no son restricciones de la base de datos: "no superponerse" y "como máximo N participantes"
no se pueden expresar como restricciones simples en SQLite, y los `CHECK` escritos a mano se pierden
cuando Prisma reconstruye tablas en migraciones futuras. La base garantiza lo que sí puede (claves
foráneas, unicidad de participante por sesión); el resto lo garantiza el servidor en la transacción.
Al migrar a PostgreSQL se puede sumar una *exclusion constraint* como segunda red de seguridad.

### Receta para agregar una escritura (próxima iteración)

1. **Entrada**: validar el cuerpo con el schema de `@fundacion/shared` (`sessionDraftSchema.parse(req.body)`).
2. **Servicio**: dentro de `writeTransaction`, llamar `assertSessionRules(tx, draft)` y recién después
   escribir. Al editar: pasar `draft.id`, y actualizar con `updateMany({ where: { id, version } })` +
   `assertUpdated`.
3. **Ruta**: protegerla con `authenticate` + `requireRole(...)`.
4. **Front**: hook de mutación que invalide las `keys` afectadas (`api/hooks.ts`); mostrar
   `error.details.violations` junto al campo correspondiente. Opcional: llamar `validateSession` en el
   formulario para avisar antes de enviar.
5. **Test**: agregar el caso en `apps/api/test/`.

## Pendiente (siguientes pasos naturales)

- Altas, bajas y edición de profesionales, pacientes y sesiones (ver la receta de arriba).
- Vistas de profesional y de paciente (reutilizan `ProfessionalView`/`SessionView`/`ClientView`/`CalendarPanel`).
- Asistencia por fecha concreta, excepciones/feriados, cobros del tesorero.
- Despliegue (Docker + Postgres).
