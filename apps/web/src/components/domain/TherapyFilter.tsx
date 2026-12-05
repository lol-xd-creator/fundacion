import type { CSSProperties } from 'react';
import { useTherapies } from '../../api/hooks';

/** Filtro por terapia con los colores pastel. `value` es el slug ('' = todas). */
export function TherapyFilter({ value, onChange }: { value: string; onChange: (slug: string) => void }) {
  const { data } = useTherapies();
  return (
    <div className="pills">
      <button className={`pill ${value === '' ? 'on' : ''}`} onClick={() => onChange('')}>Todas</button>
      {data?.map((t) => (
        <button
          key={t.id}
          className={`pill ${value === t.slug ? 'on' : ''}`}
          style={{ '--c': t.color } as CSSProperties}
          onClick={() => onChange(value === t.slug ? '' : t.slug)}
        >
          <i />{t.name}
        </button>
      ))}
    </div>
  );
}
