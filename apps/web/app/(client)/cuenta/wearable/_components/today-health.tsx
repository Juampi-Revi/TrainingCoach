interface Props {
  steps: number | null;
  sleepMinutes: number | null;
}

function formatSleep(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (rest === 0) return `${hours} h`;
  return `${hours} h ${rest} m`;
}

export function TodayHealth({ steps, sleepMinutes }: Props) {
  return (
    <div className="today-health">
      <div className="today-health-card">
        <div className="today-health-label">Pasos hoy</div>
        <div className="today-health-value">{steps != null ? steps.toLocaleString("es-AR") : "—"}</div>
      </div>
      <div className="today-health-card">
        <div className="today-health-label">Sueño</div>
        <div className="today-health-value">{sleepMinutes != null ? formatSleep(sleepMinutes) : "—"}</div>
      </div>
    </div>
  );
}
