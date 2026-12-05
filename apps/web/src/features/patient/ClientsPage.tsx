import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CLIENTS_PAGE_SIZE, useClients } from '../../api/hooks';
import { ClientView } from '../../components/domain/ClientView';
import { TherapyFilter } from '../../components/domain/TherapyFilter';
import { Empty, PageHeader, Pager, Query, SearchBox, useDebounced } from '../../components/ui/ui';

export function ClientsPage() {
  const [params, setParams] = useSearchParams();
  const therapy = params.get('terapia') ?? '';
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const query = useClients({ q: useDebounced(q), therapy, page });

  const setTherapy = (slug: string) => {
    setParams(slug ? { terapia: slug } : {});
    setPage(1);
  };

  return (
    <>
      <PageHeader
        title="Pacientes"
        subtitle="Personas que asisten a la fundación"
        actions={<SearchBox value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Buscar por nombre o documento" />}
      />
      <TherapyFilter value={therapy} onChange={setTherapy} />
      <Query query={query}>
        {({ items, total }) =>
          items.length === 0 ? (
            <Empty>No se encontraron pacientes.</Empty>
          ) : (
            <>
              <div className="card">
                {items.map((c) => <ClientView key={c.id} client={c} variant="row" />)}
              </div>
              <Pager page={page} pageSize={CLIENTS_PAGE_SIZE} total={total} onPage={setPage} />
            </>
          )
        }
      </Query>
    </>
  );
}
