import { BOARD_POSITION_LABEL, fullName } from '@fundacion/shared';
import { useBoard } from '../../api/hooks';
import { Avatar, Badge, PageHeader, Query } from '../../components/ui/ui';

export function BoardPage() {
  const query = useBoard();
  return (
    <>
      <PageHeader title="Directivo" subtitle="Autoridades vigentes de la fundación" />
      <Query query={query}>
        {(members) => (
          <div className="grid-cards">
            {members.map((m) => (
              <article key={m.id} className="card card-pad stack" style={{ gap: 16 }}>
                <div className="row">
                  <Avatar person={m.person} />
                  <div className="grow">
                    <div style={{ fontWeight: 600 }}>{fullName(m.person)}</div>
                    <div className="muted">{m.person.email}</div>
                  </div>
                  <Badge tone="accent">{BOARD_POSITION_LABEL[m.position]}</Badge>
                </div>
                <dl className="kv" style={{ gridTemplateColumns: '90px 1fr', fontSize: 13 }}>
                  <dt>Teléfono</dt><dd>{m.person.phone ?? '—'}</dd>
                  <dt>Mandato</dt>
                  <dd>
                    {new Date(m.termStart).toLocaleDateString('es')} →{' '}
                    {m.termEnd ? new Date(m.termEnd).toLocaleDateString('es') : 'vigente'}
                  </dd>
                </dl>
              </article>
            ))}
          </div>
        )}
      </Query>
    </>
  );
}
