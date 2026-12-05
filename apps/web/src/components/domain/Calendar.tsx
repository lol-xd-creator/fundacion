import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { WEEKDAYS, fullName, participantsLabel, toMinutes, type Therapy, type TherapySession } from '@fundacion/shared';
import { ErrorBoundary } from '../ui/ErrorBoundary';

/**
 * Un evento de calendario es una franja semanal de una sesión. Lo que cambia
 * entre el calendario del profesional y el del paciente es sólo la perspectiva:
 *  - profesional: título = paciente (o "Grupo · N pacientes"), subtítulo = terapia
 *  - paciente:    título = terapia,   subtítulo = profesional
 * El color siempre es el de la terapia.
 */
export interface CalendarEvent {
  id: string;
  sessionId: string;
  weekday: number;
  start: string;
  end: string;
  title: string;
  subtitle: string;
  therapy: Therapy;
}

export function sessionsToEvents(sessions: TherapySession[], perspective: 'professional' | 'client'): CalendarEvent[] {
  return sessions
    .filter((s) => s.active && s.therapy)
    .flatMap((s) =>
      s.schedules.map((sc) => ({
        id: sc.id,
        sessionId: s.id,
        weekday: sc.weekday,
        start: sc.startTime,
        end: sc.endTime,
        title: perspective === 'professional' ? participantsLabel(s) : s.therapy!.name,
        subtitle:
          perspective === 'professional'
            ? s.therapy!.name
            : [s.professional && fullName(s.professional.person), s.participantCount > 1 && 'grupal'].filter(Boolean).join(' · '),
        therapy: s.therapy!,
      })),
    );
}

const tint = (t: Therapy) => ({ '--c': t.color }) as CSSProperties;
const isoWeekday = (d: Date) => d.getDay() || 7;
const describe = (e: CalendarEvent) => `${e.start}–${e.end} · ${e.title} · ${e.subtitle}`;
const monthTitle = (d: Date) => {
  const s = d.toLocaleDateString('es', { month: 'long', year: 'numeric' });
  return s[0].toUpperCase() + s.slice(1);
};

// ── Semana ────────────────────────────────────────────────────────────
const HOUR_H = 54;

/**
 * Grilla semanal con horas. Tiene su propio scroll: la fila de días queda fija
 * arriba y la columna de horas fija a la izquierda, así en pantallas chicas no
 * se pierde de vista qué día y qué hora se está mirando.
 */
export function WeekCalendar({ events }: { events: CalendarEvent[] }) {
  const startH = Math.min(8, ...events.map((e) => Math.floor(toMinutes(e.start) / 60)));
  const endH = Math.max(20, ...events.map((e) => Math.ceil(toMinutes(e.end) / 60)));
  const hours = endH - startH;
  const days = WEEKDAYS.filter((d) => d.value <= 5 || events.some((e) => e.weekday === d.value));
  const today = isoWeekday(new Date());

  // Al abrir, mostrar desde la primera sesión de la semana (y no horas vacías).
  const scroller = useRef<HTMLDivElement>(null);
  const firstStart = events.length ? Math.min(...events.map((e) => toMinutes(e.start))) : null;
  useLayoutEffect(() => {
    if (!scroller.current || firstStart === null) return;
    scroller.current.scrollTop = Math.max(0, ((firstStart - startH * 60) / 60) * HOUR_H - 12);
  }, [firstStart, startH]);

  const gridStyle = { '--cols': days.length, '--hours': hours, '--hh': `${HOUR_H}px` } as CSSProperties;

  return (
    <div className="wcal-scroll" ref={scroller}>
      <div className="wcal" style={gridStyle}>
        <div className="wcal-head">
          <div className="wcal-corner" />
          {days.map((d) => (
            <div key={d.value} className={d.value === today ? 'today' : ''}>{d.short}</div>
          ))}
        </div>
        <div className="wcal-body">
          <div className="wcal-times">
            {Array.from({ length: hours + 1 }, (_, i) => (
              <span key={i} style={{ top: i * HOUR_H }}>{String(startH + i).padStart(2, '0')}:00</span>
            ))}
          </div>
          {days.map((d) => (
            <div key={d.value} className={`wcal-day ${d.value === today ? 'today' : ''}`}>
              {events
                .filter((e) => e.weekday === d.value)
                .map((e) => {
                  const top = ((toMinutes(e.start) - startH * 60) / 60) * HOUR_H;
                  const height = ((toMinutes(e.end) - toMinutes(e.start)) / 60) * HOUR_H - 2;
                  return (
                    <Link
                      key={e.id}
                      to={`/sesiones/${e.sessionId}`}
                      className="ev"
                      style={{ ...tint(e.therapy), top, height }}
                      title={describe(e)}
                    >
                      <b>{e.title}</b>
                      <span>{e.start}–{e.end}{height > 46 ? ` · ${e.subtitle}` : ''}</span>
                    </Link>
                  );
                })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Mes ───────────────────────────────────────────────────────────────
const MAX_CHIPS = 4;

/**
 * Mes con sus días. Como las sesiones se repiten cada semana, cada franja se
 * proyecta sobre todos los días del mes que caen en ese día de la semana.
 * En espacios angostos cada evento se reduce a su hora y su color (el detalle
 * queda en el tooltip).
 */
export function MonthCalendar({ events }: { events: CalendarEvent[] }) {
  const [cursor, setCursor] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const todayKey = new Date().toDateString();

  const byWeekday = useMemo(() => {
    const map = new Map<number, CalendarEvent[]>();
    for (const e of events) map.set(e.weekday, [...(map.get(e.weekday) ?? []), e]);
    for (const list of map.values()) list.sort((a, b) => a.start.localeCompare(b.start));
    return map;
  }, [events]);

  // Cuadrícula que empieza en lunes.
  const offset = (new Date(year, month, 1).getDay() + 6) % 7;
  const rows = Math.ceil((offset + new Date(year, month + 1, 0).getDate()) / 7);
  const cells = Array.from({ length: rows * 7 }, (_, i) => new Date(year, month, 1 - offset + i));

  const go = (delta: number) => setCursor(new Date(year, month + delta, 1));

  return (
    <div className="mcal-wrap">
      <div className="mcal-head">
        <button className="btn" onClick={() => go(-1)} aria-label="Mes anterior">‹</button>
        <h3>{monthTitle(cursor)}</h3>
        <button className="btn" onClick={() => go(1)} aria-label="Mes siguiente">›</button>
        <button className="btn ghost" onClick={() => setCursor(new Date(new Date().getFullYear(), new Date().getMonth(), 1))}>
          Hoy
        </button>
      </div>
      <div className="mcal">
        {WEEKDAYS.map((d) => <div key={d.value} className="mcal-dow">{d.short}</div>)}
        {cells.map((date) => {
          const list = byWeekday.get(isoWeekday(date)) ?? [];
          const classes = ['mcal-cell', date.getMonth() !== month && 'out', date.toDateString() === todayKey && 'today']
            .filter(Boolean)
            .join(' ');
          return (
            <div key={`${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`} className={classes}>
              <span className="mcal-num">{date.getDate()}</span>
              {list.slice(0, MAX_CHIPS).map((e) => (
                <Link key={e.id} to={`/sesiones/${e.sessionId}`} className="chip-ev" style={tint(e.therapy)} title={describe(e)}>
                  <span className="h">{e.start}</span> <span className="t">{e.title}</span>
                </Link>
              ))}
              {list.length > MAX_CHIPS && <span className="more">+{list.length - MAX_CHIPS} más</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Panel con selector Semana / Mes y leyenda de colores ──────────────
export function CalendarPanel({ events }: { events: CalendarEvent[] }) {
  const [view, setView] = useState<'week' | 'month'>('week');
  const legend = useMemo(() => {
    const map = new Map<string, Therapy>();
    events.forEach((e) => map.set(e.therapy.id, e.therapy));
    return [...map.values()].sort((a, b) => a.position - b.position);
  }, [events]);

  return (
    <section className="card cal">
      <div className="cal-bar">
        <div className="legend">
          {legend.map((t) => <span key={t.id} className="tag" style={tint(t)}>{t.name}</span>)}
        </div>
        <div className="seg" role="tablist">
          <button className={view === 'week' ? 'on' : ''} onClick={() => setView('week')}>Semana</button>
          <button className={view === 'month' ? 'on' : ''} onClick={() => setView('month')}>Mes</button>
        </div>
      </div>
      {events.length === 0 ? (
        <div className="state">Sin sesiones programadas.</div>
      ) : (
        // Si una vista falla, el error queda dentro del calendario y se puede volver a la otra.
        <ErrorBoundary key={view} label={view === 'week' ? 'la vista semanal' : 'la vista mensual'}>
          {view === 'week' ? <WeekCalendar events={events} /> : <MonthCalendar events={events} />}
        </ErrorBoundary>
      )}
    </section>
  );
}
