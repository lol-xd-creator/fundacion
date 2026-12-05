import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { fullName, initials } from '@fundacion/shared';
import type { Person } from '@fundacion/shared';

export function Avatar({ person, size }: { person: Pick<Person, 'firstName' | 'lastName'>; size?: 'sm' | 'lg' }) {
  return (
    <div className={`avatar ${size ?? ''}`} title={fullName(person)}>
      {initials(person)}
    </div>
  );
}

export function Badge({ tone, children }: { tone?: 'accent' | 'ok' | 'warn'; children: ReactNode }) {
  return <span className={`badge ${tone ?? ''}`}>{children}</span>;
}

export interface Crumb { label: string; to?: string }

export function PageHeader({
  title, subtitle, crumbs, actions,
}: { title?: ReactNode; subtitle?: ReactNode; crumbs?: Crumb[]; actions?: ReactNode }) {
  return (
    <header className="page-head">
      <div>
        {crumbs && (
          <nav className="crumbs">
            {crumbs.map((c, i) => (
              <span key={i} className="row" style={{ gap: 8 }}>
                {i > 0 && <span>/</span>}
                {c.to ? <Link to={c.to}>{c.label}</Link> : <span>{c.label}</span>}
              </span>
            ))}
          </nav>
        )}
        {title && <h1>{title}</h1>}
        {subtitle && <p>{subtitle}</p>}
      </div>
      {actions}
    </header>
  );
}

export const Loading = () => <div className="state">Cargando…</div>;
export const Empty = ({ children }: { children: ReactNode }) => <div className="state">{children}</div>;
export const ErrorState = ({ error }: { error: unknown }) => (
  <div className="state error">{error instanceof Error ? error.message : 'Ocurrió un error'}</div>
);

/** Estados de carga/error/vacío en un solo lugar para todas las páginas. */
export function Query<T>({
  query, children,
}: {
  query: { data?: T; isLoading: boolean; error: unknown };
  children: (data: T) => ReactNode;
}) {
  if (query.isLoading) return <Loading />;
  if (query.error || !query.data) return <ErrorState error={query.error} />;
  return <>{children(query.data)}</>;
}

export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <label className="search">
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="9" cy="9" r="6" /><path d="m14 14 4 4" strokeLinecap="round" /></svg>
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </label>
  );
}

export function Pager({ page, pageSize, total, onPage }: { page: number; pageSize: number; total: number; onPage: (p: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages === 1) return null;
  return (
    <div className="pager">
      <span>{total} resultados</span>
      <div className="row" style={{ gap: 8 }}>
        <button className="btn" disabled={page <= 1} onClick={() => onPage(page - 1)}>Anterior</button>
        <span>{page} / {pages}</span>
        <button className="btn" disabled={page >= pages} onClick={() => onPage(page + 1)}>Siguiente</button>
      </div>
    </div>
  );
}

/** Búsqueda con retardo para no consultar en cada tecla. */
import { useEffect, useState } from 'react';
export function useDebounced<T>(value: T, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}
