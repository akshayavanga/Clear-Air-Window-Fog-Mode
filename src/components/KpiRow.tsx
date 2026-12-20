import {AlertRecord, Journey} from '../types/fogMode';

interface KpiRowProps {
  journeys: Journey[];
  alerts: AlertRecord[];
}

export function KpiRow({journeys, alerts}: KpiRowProps) {
  const highCount = journeys.filter((j) => j.risk.risk_level === 'HIGH').length;
  const mediumCount = journeys.filter((j) => j.risk.risk_level === 'MEDIUM').length;
  const avgDelay =
    journeys.length > 0
      ? Math.round(
          journeys.reduce((acc, j) => acc + j.incoming_delay_minutes, 0) / journeys.length,
        )
      : 0;

  const stats = [
    {
      label: 'Tracked connections',
      value: journeys.length,
      detail: 'Sample schedules loaded',
      tone: 'text-slate-900',
    },
    {
      label: 'High risk',
      value: highCount,
      detail: 'Below minimum transfer',
      tone: highCount > 0 ? 'text-red-700' : 'text-slate-900',
    },
    {
      label: 'Medium risk',
      value: mediumCount,
      detail: 'Inside fog safety cushion',
      tone: mediumCount > 0 ? 'text-amber-700' : 'text-slate-900',
    },
    {
      label: 'Simulated SNS alerts',
      value: alerts.length,
      detail: `Avg inbound delay +${avgDelay}m`,
      tone: 'text-slate-900',
    },
  ];

  return (
    <section
      aria-label="Connection summary metrics"
      className="grid grid-cols-2 divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white md:grid-cols-4 md:divide-x md:divide-y-0"
    >
      {stats.map((stat, index) => (
        <div
          key={stat.label}
          className={`px-5 py-4 ${index % 2 === 1 ? 'border-l border-slate-200 md:border-l-0' : ''}`}
        >
          <p className="text-xs font-medium text-slate-500">{stat.label}</p>
          <p className={`mt-1.5 font-mono text-2xl font-semibold tabular-nums ${stat.tone}`}>
            {stat.value}
          </p>
          <p className="mt-1 text-xs text-slate-500">{stat.detail}</p>
        </div>
      ))}
    </section>
  );
}
