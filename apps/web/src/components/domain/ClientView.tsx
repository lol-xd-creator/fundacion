import { Link } from 'react-router-dom';
import { ageFrom, fullName, type Client } from '@fundacion/shared';
import { Avatar, Badge } from '../ui/ui';
import { TherapyTag } from './TherapyTag';

/**
 * Un paciente, varias presentaciones:
 *  - row:    fila del listado general (con sus terapias en color)
 *  - header: cabecera de su ficha
 *  - inline: referencia breve dentro de otra vista (sin enlace)
 *  - roster: fila dentro de la lista de participantes de una sesión
 */
export type ClientVariant = 'row' | 'header' | 'inline' | 'roster';

export function ClientView({ client: c, variant }: { client: Client; variant: ClientVariant }) {
  const name = fullName(c.person);
  const age = ageFrom(c.person.birthDate);

  if (variant === 'inline') {
    return (
      <span className="row" style={{ gap: 10 }}>
        <Avatar person={c.person} size="sm" />
        <span>{name}</span>
      </span>
    );
  }

  if (variant === 'header') {
    return (
      <div className="card card-pad row" style={{ gap: 20 }}>
        <Avatar person={c.person} size="lg" />
        <div className="grow">
          <h2 style={{ fontSize: 22 }}>{name}</h2>
          <div className="muted">
            {age !== null ? `${age} años` : 'Edad no registrada'} · Ingreso {new Date(c.intakeDate).toLocaleDateString('es')}
          </div>
          <div className="chips" style={{ marginTop: 10 }}>
            <Badge tone={c.active ? 'ok' : undefined}>{c.active ? 'Activo' : 'Inactivo'}</Badge>
            {c.sessions?.map((s) => <TherapyTag key={s.id} therapy={s.therapy} />)}
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'roster') {
    return (
      <Link to={`/pacientes/${c.id}`} className="list-row">
        <Avatar person={c.person} size="sm" />
        <div className="grow">
          <div style={{ fontWeight: 500 }}>{name}</div>
          <div className="muted ellipsis">{c.person.phone ?? c.person.email ?? 'Sin contacto'}</div>
        </div>
        {c.notes && <Badge tone="warn">Nota</Badge>}
      </Link>
    );
  }

  // row
  const sessions = c.sessions ?? [];
  return (
    <Link to={`/pacientes/${c.id}`} className="list-row">
      <Avatar person={c.person} />
      <div className="grow">
        <div style={{ fontWeight: 600 }}>{name}</div>
        <div className="muted ellipsis">{c.person.email ?? c.person.phone ?? 'Sin contacto'}</div>
      </div>
      <div className="chips" style={{ justifyContent: 'flex-end', maxWidth: 440 }}>
        {sessions.length === 0 && <span className="muted">Sin terapias</span>}
        {sessions.map((s) => <TherapyTag key={s.id} therapy={s.therapy} />)}
      </div>
    </Link>
  );
}
