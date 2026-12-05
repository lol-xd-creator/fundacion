import { useParams } from 'react-router-dom';
import { fullName } from '@fundacion/shared';
import { useProfessional } from '../../api/hooks';
import { CalendarPanel, sessionsToEvents } from '../../components/domain/Calendar';
import { ProfessionalView } from '../../components/domain/ProfessionalView';
import { SessionView } from '../../components/domain/SessionView';
import { Empty, PageHeader, Query } from '../../components/ui/ui';

export function ProfessionalDetailPage() {
  const { id = '' } = useParams();
  const query = useProfessional(id);

  return (
    <Query query={query}>
      {(p) => {
        const sessions = p.sessions ?? [];
        return (
          <>
            <PageHeader crumbs={[{ label: 'Profesionales', to: '/profesionales' }, { label: fullName(p.person) }]} />
            <ProfessionalView professional={p} variant="header" />

            <h2 className="section-title">Calendario</h2>
            <CalendarPanel events={sessionsToEvents(sessions, 'professional')} />

            <h2 className="section-title">Sesiones con pacientes ({sessions.length})</h2>
            {sessions.length === 0 ? (
              <Empty>Este profesional aún no tiene sesiones.</Empty>
            ) : (
              <div className="card">
                {sessions.map((s) => <SessionView key={s.id} session={s} variant="professional" />)}
              </div>
            )}
          </>
        );
      }}
    </Query>
  );
}
