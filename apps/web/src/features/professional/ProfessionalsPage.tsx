import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PROFESSIONALS_PAGE_SIZE, useProfessionals } from '../../api/hooks';
import { ProfessionalView } from '../../components/domain/ProfessionalView';
import { TherapyFilter } from '../../components/domain/TherapyFilter';
import { Empty, PageHeader, Pager, Query, SearchBox, useDebounced } from '../../components/ui/ui';

export function ProfessionalsPage() {
  const [params, setParams] = useSearchParams();
  const therapy = params.get('terapia') ?? '';
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const query = useProfessionals({ q: useDebounced(q), therapy, page });

  const setTherapy = (slug: string) => {
    setParams(slug ? { terapia: slug } : {});
    setPage(1);
  };

  return (
    <>
      <PageHeader
        title="Profesionales"
        subtitle="Empleados y voluntarios, por terapia"
        actions={<SearchBox value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Buscar por nombre" />}
      />
      <TherapyFilter value={therapy} onChange={setTherapy} />
      <Query query={query}>
        {({ items, total }) =>
          items.length === 0 ? (
            <Empty>No se encontraron profesionales.</Empty>
          ) : (
            <>
              <div className="grid-cards">
                {items.map((p) => <ProfessionalView key={p.id} professional={p} variant="card" />)}
              </div>
              <Pager page={page} pageSize={PROFESSIONALS_PAGE_SIZE} total={total} onPage={setPage} />
            </>
          )
        }
      </Query>
    </>
  );
}
