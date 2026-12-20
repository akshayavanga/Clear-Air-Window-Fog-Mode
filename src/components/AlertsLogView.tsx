import {useState} from 'react';
import {Check, Copy, Mail, Trash2} from 'lucide-react';
import {AlertRecord} from '../types/fogMode';
import {RiskLabel} from './RiskLabel';

interface AlertsLogViewProps {
  alerts: AlertRecord[];
  onClearAlerts: () => void;
}

export function AlertsLogView({alerts, onClearAlerts}: AlertsLogViewProps) {
  const [selectedId, setSelectedId] = useState<string | null>(alerts[0]?.alert_id ?? null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const selected = alerts.find((a) => a.alert_id === selectedId) ?? alerts[0] ?? null;

  const handleCopy = async (alert: AlertRecord) => {
    try {
      await navigator.clipboard.writeText(`Subject: ${alert.subject}\n\n${alert.body}`);
      setCopiedId(alert.alert_id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Alerts log
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Simulated Amazon SNS email notifications created whenever a journey hits High risk. Real email delivery requires deploying the AWS stack and confirming your SNS subscription.
          </p>
        </div>
        {alerts.length > 0 && (
          <button
            type="button"
            onClick={onClearAlerts}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Clear log
          </button>
        )}
      </div>

      {alerts.length === 0 ? (
        <section className="rounded-xl border border-slate-200 bg-white px-6 py-14 text-center">
          <Mail className="mx-auto h-8 w-8 text-slate-300" aria-hidden="true" />
          <p className="mt-3 text-sm font-medium text-slate-900">No high-risk alerts logged</p>
          <p className="mt-1 text-xs text-slate-500">
            Increase a journey&apos;s delay on the Dashboard or add a tight connection to see the generated Amazon SNS email alert payload here.
          </p>
        </section>
      ) : (
        <section className="grid grid-cols-1 overflow-hidden rounded-xl border border-slate-200 bg-white lg:grid-cols-12">
          <div className="divide-y divide-slate-100 border-b border-slate-200 lg:col-span-5 lg:border-b-0 lg:border-r">
            {alerts.map((alert) => {
              const isSelected = selected?.alert_id === alert.alert_id;
              return (
                <button
                  key={alert.alert_id}
                  type="button"
                  onClick={() => setSelectedId(alert.alert_id)}
                  className={`block w-full px-5 py-4 text-left transition-colors ${
                    isSelected ? 'bg-slate-50' : 'hover:bg-slate-50/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <RiskLabel level={alert.risk_level} />
                    <span className="font-mono text-[11px] tabular-nums text-slate-500">
                      {alert.journey_id}
                    </span>
                  </div>
                  <p className="mt-1.5 truncate text-sm font-medium text-slate-900">
                    {alert.subject}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {alert.recipient_email || 'No recipient'} · Simulated locally ·{' '}
                    {alert.trigger_source.replace('_', ' ').toLowerCase()}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="p-6 lg:col-span-7">
            {selected && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
                  <div>
                    <p className="font-mono text-xs text-slate-500">
                      {selected.alert_id} · Simulated SNS publish
                    </p>
                    <h2 className="mt-1 text-base font-semibold text-slate-900">
                      {selected.subject}
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      To: {selected.recipient_email || 'Configured SNS Topic Subscribers'} · Trigger:{' '}
                      {selected.trigger_source} · Sent {selected.sent_at}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(selected)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    {copiedId === selected.alert_id ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-700" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy email
                      </>
                    )}
                  </button>
                </div>

                <pre className="overflow-x-auto whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-800">
                  {selected.body}
                </pre>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
