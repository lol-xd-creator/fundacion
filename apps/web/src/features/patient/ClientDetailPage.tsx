import { useParams } from 'react-router-dom';
import { fullName } from '@fundacion/shared';
import { useClient } from '../../api/hooks';
import { CalendarPanel, sessionsToEvents } from '../../components/domain/Calendar';
import { ClientView } from '../../components/domain/ClientView';
import { SessionView } from '../../components/domain/SessionView';
import { Empty, PageHeader, Query } from '../../components/ui/ui';

const fmt = (d: string | null) => (d ? new Date(d).toLocaleDateString('es') : '—');

export function ClientDetailPage() {
  const { id = '' } = useParams();
  const query = useClient(id);

  return (
    <Query query={query}>
      {(c) => {
        const sessions = c.sessions ?? [];
        const p = c.person;
        return (
          <>
            <PageHeader crumbs={[{ label: 'Pacientes', to: '/pacientes' }, { label: fullName(p) }]} />
            <ClientView client={c} variant="header" />

            <h2 className="section-title">Calendario</h2>
            <CalendarPanel events={sessionsToEvents(sessions, 'client')} />

            <div className="grid-2" style={{ alignItems: 'start' }}>
              <section>
                <h2 className="section-title">Terapias a las que asiste ({sessions.length})</h2>
                {sessions.length === 0 ? (
                  <Empty>Este paciente no tiene terapias asignadas.</Empty>
                ) : (
                  <div className="card">
                    {sessions.map((s) => <SessionView key={s.id} session={s} variant="client" />)}
                  </div>
                )}
              </section>

              <section>
                <h2 className="section-title">Datos personales</h2>
                <div className="card card-pad stack" style={{ gap: 22 }}>
                  <dl className="kv">
                    <dt>Documento</dt><dd>{p.documentId ?? '—'}</dd>
                    <dt>Nacimiento</dt><dd>{fmt(p.birthDate)}</dd>
                    <dt>Correo</dt><dd>{p.email ?? '—'}</dd>
                    <dt>Teléfono</dt><dd>{p.phone ?? '—'}</dd>
                    <dt>Dirección</dt><dd>{p.address ?? '—'}</dd>
                  </dl>
                  <hr style={{ border: 0, borderTop: '1px solid var(--border)', width: '100%', margin: 0 }} />
                  <dl className="kv">
                    <dt>Contacto de emergencia</dt>
                    <dd>{c.emergencyContactName ?? '—'}<br /><span className="muted">{c.emergencyContactPhone}</span></dd>
                    <dt>Notas</dt><dd>{c.notes ?? '—'}</dd>
                  </dl>
                </div>
              </section>
            </div>
          </>
        );
      }}
    </Query>
  );
}
