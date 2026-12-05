import { Link } from 'react-router-dom';
import { fullName, participantsLabel, type TherapySession } from '@fundacion/shared';
import { Badge } from '../ui/ui';
import { ScheduleChips, weeklyHoursLabel } from './Schedule';
import { TherapyTag } from './TherapyTag';

/**
 * Una sesión, varias presentaciones según desde dónde se mire:
 *  - professional: fila que destaca QUIÉN asiste: el paciente o el grupo (ficha del profesional)
 *  - client:       fila que destaca CON QUÉ profesional se atiende (ficha del paciente)
 *  - header:       cabecera de su ficha
 */
export type SessionVariant = 'professional' | 'client' | 'header';

export function SessionView({ session: s, variant }: { session: TherapySession; variant: SessionVariant }) {
  if (variant === 'header') {
    return (
      <div className="card card-pad row" style={{ alignItems: 'flex-start', gap: 20, flexWrap: 'wrap' }}>
        <div className="grow stack" style={{ gap: 12 }}>
          <div className="chips">
            <TherapyTag therapy={s.therapy} />
            <Badge tone={s.participantCount > 1 ? 'accent' : undefined}>
              {s.participantCount > 1 ? `Grupal · ${s.participantCount}/${s.capacity} pacientes` : 'Individual'}
            </Badge>
          </div>
          <ScheduleChips schedules={s.schedules} />
          <div className="muted">Se repite todas las semanas, en los mismos días y horario.</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontWeight: 600, fontSize: 20 }}>{weeklyHoursLabel(s.schedules)}</div>
          <div className="muted" style={{ fontSize: 12 }}>por semana</div>
        </div>
      </div>
    );
  }

  const who =
    variant === 'professional'
      ? participantsLabel(s)
      : s.professional && `Con ${fullName(s.professional.person)}${s.participantCount > 1 ? ' · grupal' : ''}`;

  return (
    <Link to={`/sesiones/${s.id}`} className="list-row" style={{ alignItems: 'flex-start' }}>
      <div className="grow stack" style={{ gap: 8 }}>
        <div className="row" style={{ gap: 10 }}>
          <TherapyTag therapy={s.therapy} />
          <span style={{ fontWeight: 600 }}>{who}</span>
        </div>
        <ScheduleChips schedules={s.schedules} />
      </div>
      <div style={{ textAlign: 'right' }}>
        <div style={{ fontWeight: 600 }}>{weeklyHoursLabel(s.schedules)}</div>
        <div className="muted" style={{ fontSize: 12 }}>por semana</div>
      </div>
    </Link>
  );
}
