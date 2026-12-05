import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { fullName, participantsLabel, weekdayLabel, type DashboardSummary } from '@fundacion/shared';
import { useDashboard } from '../../api/hooks';
import { TherapyTag } from '../../components/domain/TherapyTag';
import { Empty, PageHeader, Query } from '../../components/ui/ui';

const hours = (minutes: number) => Math.round(minutes / 60);

export function DashboardPage() {
  const query = useDashboard();

  return (
    <>
      <PageHeader
        title="Resumen"
        subtitle={new Date().toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' })}
      />
      <Query query={query}>
        {(d) => (
          <>
            <div className="stats">
              <Stat value={d.counts.professionals} label="Profesionales" />
              <Stat value={d.counts.clients} label="Pacientes" />
              <Stat value={d.counts.therapies} label="Terapias" />
              <Stat value={d.counts.sessions} label="Sesiones activas" />
            </div>

            <h2 className="section-title">Terapias</h2>
            <TherapiesTable therapies={d.therapies} />

            <div className="dash-grid">
              <UpcomingToday data={d} />
              <WeeklyLoad load={d.weeklyLoad} />
            </div>
          </>
        )}
      </Query>
    </>
  );
}

const Stat = ({ value, label }: { value: number; label: string }) => (
  <div className="card stat"><b>{value}</b><span>{label}</span></div>
);

/** Una fila por terapia; la barra compara las horas semanales entre terapias. */
function TherapiesTable({ therapies }: { therapies: DashboardSummary['therapies'] }) {
  const max = Math.max(...therapies.map((t) => t.stats?.weeklyMinutes ?? 0), 1);
  return (
    <div className="card therapy-table">
      <div className="therapy-row head">
        <span>Terapia</span>
        <span className="num">Profesionales</span>
        <span className="num">Pacientes</span>
        <span className="num">Horas/sem.</span>
        <span className="meter-col" aria-hidden />
      </div>
      {therapies.map((t) => {
        const minutes = t.stats?.weeklyMinutes ?? 0;
        return (
          <Link
            key={t.id}
            to={`/profesionales?terapia=${t.slug}`}
            className="therapy-row"
            style={{ '--c': t.color } as CSSProperties}
            title={`Ver profesionales de ${t.name}`}
          >
            <span className="therapy-name">{t.name}</span>
            <span className="num">{t.stats?.professionalCount ?? 0}</span>
            <span className="num">{t.stats?.clientCount ?? 0}</span>
            <span className="num">{hours(minutes)} h</span>
            <span className="meter-col">
              <span className="meter"><i style={{ width: `${(minutes / max) * 100}%` }} /></span>
            </span>
          </Link>
        );
      })}
    </div>
  );
}

function UpcomingToday({ data: d }: { data: DashboardSummary }) {
  return (
    <section className="card card-pad">
      <div className="card-head">
        <h3>Próximas hoy</h3>
        <span className="muted">{d.todayCount} en el día</span>
      </div>
      {d.upcomingToday.length === 0 ? (
        <Empty>No quedan sesiones por hoy.</Empty>
      ) : (
        <div>
          {d.upcomingToday.map(({ schedule, session }) => (
            <Link key={schedule.id} to={`/sesiones/${session.id}`} className="upcoming-row">
              <b className="time">{schedule.startTime}–{schedule.endTime}</b>
              <span className="who">
                <span className="ellipsis">{participantsLabel(session)}</span>
                <span className="muted ellipsis">{session.professional && fullName(session.professional.person)}</span>
              </span>
              <TherapyTag therapy={session.therapy} />
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}

function WeeklyLoad({ load }: { load: DashboardSummary['weeklyLoad'] }) {
  const today = new Date().getDay() || 7;
  const max = Math.max(...load.map((w) => w.minutes), 1);
  return (
    <section className="card card-pad">
      <div className="card-head">
        <h3>Carga semanal</h3>
        <span className="muted">horas por día</span>
      </div>
      <div className="bars">
        {load.map((w) => (
          <div key={w.weekday} className={`bar ${w.weekday === today ? 'today' : ''}`} title={`${weekdayLabel(w.weekday)}: ${hours(w.minutes)} h`}>
            <span>{w.minutes ? hours(w.minutes) : ''}</span>
            <i style={{ height: `${(w.minutes / max) * 80}%` }} />
            <span>{weekdayLabel(w.weekday, true)}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
