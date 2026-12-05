import { formatHours, scheduleMinutes, weekdayLabel, type Schedule } from '@fundacion/shared';

/** Franjas como etiquetas: "Lun 09:00–10:00". */
export function ScheduleChips({ schedules }: { schedules: Schedule[] }) {
  if (!schedules.length) return <span className="muted">Sin horarios</span>;
  return (
    <div className="chips">
      {schedules.map((s) => (
        <span key={s.id} className="chip">
          <b>{weekdayLabel(s.weekday, true)}</b> {s.startTime}–{s.endTime}
        </span>
      ))}
    </div>
  );
}

export const weeklyMinutesOf = (schedules: Schedule[]) =>
  schedules.reduce((sum, s) => sum + scheduleMinutes(s), 0);

export const weeklyHoursLabel = (schedules: Schedule[]) => formatHours(weeklyMinutesOf(schedules));
