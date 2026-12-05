import type { CSSProperties } from 'react';
import type { Therapy } from '@fundacion/shared';

/** Etiqueta con el color pastel de la terapia. */
export function TherapyTag({ therapy }: { therapy?: Pick<Therapy, 'name' | 'color'> }) {
  if (!therapy) return null;
  return <span className="tag" style={{ '--c': therapy.color } as CSSProperties}>{therapy.name}</span>;
}
