import { Link } from 'react-router-dom';
import { PROFESSIONAL_KIND_LABEL, formatHours, fullName, type Professional } from '@fundacion/shared';
import { Avatar, Badge } from '../ui/ui';
import { TherapyTag } from './TherapyTag';

/**
 * Un profesional, varias presentaciones:
 *  - card:   tarjeta del listado (terapia + estadísticas)
 *  - header: cabecera de su ficha
 *  - inline: referencia breve dentro de otra vista (sin enlace)
 */
export type ProfessionalVariant = 'card' | 'header' | 'inline';

export function ProfessionalView({ professional: p, variant }: { professional: Professional; variant: ProfessionalVariant }) {
  const name = fullName(p.person);
  const therapies = p.therapies ?? [];

  if (variant === 'inline') {
    return (
      <span className="row" style={{ gap: 10 }}>
        <Avatar person={p.person} size="sm" />
        <span>{name}</span>
        {therapies.map((t) => <TherapyTag key={t.id} therapy={t} />)}
      </span>
    );
  }

  if (variant === 'header') {
    return (
      <div className="card card-pad row" style={{ gap: 20, flexWrap: 'wrap' }}>
        <Avatar person={p.person} size="lg" />
        <div className="grow">
          <h2 style={{ fontSize: 22 }}>{name}</h2>
          <div className="chips" style={{ marginTop: 8 }}>
            {therapies.map((t) => <TherapyTag key={t.id} therapy={t} />)}
            <Badge>{PROFESSIONAL_KIND_LABEL[p.kind]}</Badge>
            {p.licenseNumber && <Badge>{p.licenseNumber}</Badge>}
            {!p.active && <Badge>Inactivo</Badge>}
          </div>
          <div className="muted" style={{ marginTop: 8 }}>
            {[p.person.email, p.person.phone].filter(Boolean).join(' · ')}
          </div>
        </div>
        {p.stats && (
          <div className="row" style={{ gap: 28 }}>
            <Metric value={p.stats.clientCount} label="Pacientes" />
            <Metric value={p.stats.sessionCount} label="Sesiones" />
            <Metric value={formatHours(p.stats.weeklyMinutes)} label="Por semana" />
          </div>
        )}
      </div>
    );
  }

  // card
  return (
    <Link to={`/profesionales/${p.id}`} className="card card-pad stack" style={{ gap: 14 }}>
      <div className="row">
        <Avatar person={p.person} />
        <div className="grow">
          <div className="ellipsis" style={{ fontWeight: 600 }}>{name}</div>
          <div className="muted" style={{ fontSize: 13 }}>{PROFESSIONAL_KIND_LABEL[p.kind]}</div>
        </div>
      </div>
      <div className="chips">{therapies.map((t) => <TherapyTag key={t.id} therapy={t} />)}</div>
      {p.stats && (
        <div className="row" style={{ gap: 22 }}>
          <Metric value={p.stats.clientCount} label="Pacientes" small />
          <Metric value={p.stats.sessionCount} label="Sesiones" small />
          <Metric value={formatHours(p.stats.weeklyMinutes)} label="Semanal" small />
        </div>
      )}
    </Link>
  );
}

function Metric({ value, label, small }: { value: string | number; label: string; small?: boolean }) {
  return (
    <div>
      <div style={{ fontWeight: 600, fontSize: small ? 15 : 20 }}>{value}</div>
      <div className="muted" style={{ fontSize: 12 }}>{label}</div>
    </div>
  );
}
