import { Link, useParams } from 'react-router-dom';
import { fullName } from '@fundacion/shared';
import { useSession } from '../../api/hooks';
import { ClientView } from '../../components/domain/ClientView';
import { ProfessionalView } from '../../components/domain/ProfessionalView';
import { SessionView } from '../../components/domain/SessionView';
import { Empty, PageHeader, Query } from '../../components/ui/ui';

export function SessionDetailPage() {
  const { id = '' } = useParams();
  const query = useSession(id);

  return (
    <Query query={query}>
      {(s) => {
        const pro = s.professional;
        const participants = s.participants ?? [];
        return (
          <>
            <PageHeader
              title={s.therapy?.name}
              crumbs={[
                { label: 'Profesionales', to: '/profesionales' },
                ...(pro ? [{ label: fullName(pro.person), to: `/profesionales/${pro.id}` }] : []),
                { label: s.therapy?.name ?? 'Sesión' },
              ]}
            />
            <SessionView session={s} variant="header" />

            <div className="grid-2" style={{ alignItems: 'start' }}>
              <section>
                <h2 className="section-title">
                  {participants.length === 1 ? 'Paciente' : `Pacientes (${participants.length}/${s.capacity})`}
                </h2>
                {participants.length === 0 ? (
                  <Empty>Esta sesión no tiene pacientes.</Empty>
                ) : (
                  <div className="card">
                    {participants.map((c) => <ClientView key={c.id} client={c} variant="roster" />)}
                  </div>
                )}
              </section>
              {pro && (
                <section>
                  <h2 className="section-title">Profesional a cargo</h2>
                  <Link to={`/profesionales/${pro.id}`} className="card card-pad" style={{ display: 'block' }}>
                    <ProfessionalView professional={pro} variant="inline" />
                  </Link>
                </section>
              )}
            </div>
          </>
        );
      }}
    </Query>
  );
}
