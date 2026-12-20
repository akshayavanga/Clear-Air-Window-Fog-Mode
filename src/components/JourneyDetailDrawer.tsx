import {Copy, Check, Mail, Trash2, X} from 'lucide-react';
import {useState} from 'react';
import {buildAlertMessage, formatShortDate, formatShortTime} from '../services/riskEngine';
import {Journey} from '../types/fogMode';
import {RiskLabel} from './RiskLabel';

interface JourneyDetailDrawerProps {
  journey: Journey | null;
  onClose: () => void;
  onUpdateJourney: (
    journeyId: string,
    updates: Partial<Pick<Journey, 'incoming_delay_minutes' | 'fog_mode_enabled' | 'fog_buffer_minutes' | 'min_transfer_minutes'>>,
  ) => void;
  onDeleteJourney: (journeyId: string) => void;
}

export function JourneyDetailDrawer({
  journey,
  onClose,
  onUpdateJourney,
  onDeleteJourney,
}: JourneyDetailDrawerProps) {
  const [copied, setCopied] = useState(false);

  if (!journey) return null;

  const {risk} = journey;
  const maxBar = Math.max(risk.planned_connection_minutes, risk.incoming_delay_minutes, 60);
  const delayPct = Math.min(100, (risk.incoming_delay_minutes / maxBar) * 100);
  const plannedPct = Math.min(100, (risk.planned_connection_minutes / maxBar) * 100);
  const snsPreview = buildAlertMessage(journey, risk);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(`Subject: ${snsPreview.subject}\n\n${snsPreview.body}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Journey risk details">
      <div
        className="fixed inset-0 bg-slate-950/35 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="relative z-10 flex h-full w-full max-w-lg flex-col border-l border-slate-200 bg-white shadow-xl">
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <p className="font-mono text-xs text-slate-500">
              {journey.journey_id} · {journey.data_source === 'DEMO_DATA' ? 'Demo schedule' : 'Custom demo'}
            </p>
            <h2 className="mt-0.5 text-lg font-semibold text-slate-900">
              {journey.inbound_train_number} → {journey.connecting_train_number}
            </h2>
            <p className="text-xs text-slate-500">
              {journey.origin_station} → {journey.hub_station} → {journey.destination_station}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close detail panel"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {/* Risk Summary */}
          <div className="space-y-2 border-b border-slate-200 pb-5">
            <div className="flex items-center justify-between">
              <RiskLabel level={risk.risk_level} size="md" />
              <span className="font-mono text-xs tabular-nums text-slate-500">
                {formatShortDate(journey.scheduled_arrival)}
              </span>
            </div>
            <p className="text-sm leading-relaxed text-slate-700">{risk.reason}</p>
            <p className="text-xs font-medium text-slate-600">
              Recommended action: {risk.recommended_action}
            </p>
          </div>

          {/* Transfer Window Visualization */}
          <div className="space-y-3 border-b border-slate-200 pb-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">Transfer window math</h3>
              <span className="font-mono text-xs tabular-nums text-slate-500">
                {formatShortTime(journey.scheduled_arrival)} → {formatShortTime(journey.connecting_departure)}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="text-xs text-slate-500">Planned gap</p>
                <p className="mt-1 font-mono text-base font-semibold tabular-nums text-slate-900">
                  {risk.planned_connection_minutes}m
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="text-xs text-slate-500">Delay</p>
                <p className="mt-1 font-mono text-base font-semibold tabular-nums text-slate-900">
                  +{risk.incoming_delay_minutes}m
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="text-xs text-slate-500">Buffer left</p>
                <p
                  className={`mt-1 font-mono text-base font-semibold tabular-nums ${
                    risk.remaining_buffer_minutes < risk.min_transfer_minutes
                      ? 'text-red-700'
                      : risk.remaining_buffer_minutes < risk.required_safe_minutes
                        ? 'text-amber-700'
                        : 'text-emerald-700'
                  }`}
                >
                  {risk.remaining_buffer_minutes}m
                </p>
              </div>
            </div>

            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Scheduled window vs. inbound delay</span>
                <span className="font-mono tabular-nums">
                  Est. arrival {formatShortTime(risk.estimated_arrival)}
                </span>
              </div>
              <div className="relative h-3 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="absolute inset-y-0 left-0 bg-slate-300"
                  style={{width: `${plannedPct}%`}}
                  title={`Planned gap: ${risk.planned_connection_minutes} min`}
                />
                <div
                  className={`absolute inset-y-0 left-0 transition-all duration-150 ${
                    risk.risk_level === 'HIGH'
                      ? 'bg-red-600'
                      : risk.risk_level === 'MEDIUM'
                        ? 'bg-amber-500'
                        : 'bg-emerald-600'
                  }`}
                  style={{width: `${delayPct}%`}}
                  title={`Inbound delay: ${risk.incoming_delay_minutes} min`}
                />
              </div>
              <p className="text-xs text-slate-500 tabular-nums">
                Minimum transfer: {risk.min_transfer_minutes}m · Safe target:{' '}
                {risk.required_safe_minutes}m
                {journey.fog_mode_enabled ? ` (includes +${risk.fog_buffer_minutes}m fog cushion)` : ''}
              </p>
            </div>
          </div>

          {/* Interactive Simulation Controls */}
          <div className="space-y-4 border-b border-slate-200 pb-5">
            <h3 className="text-sm font-semibold text-slate-900">Simulate delay &amp; fog buffer</h3>

            <div>
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="drawer-delay-slider" className="font-medium text-slate-700">
                  Inbound train delay
                </label>
                <span className="font-mono font-semibold tabular-nums text-slate-900">
                  +{journey.incoming_delay_minutes} min
                </span>
              </div>
              <input
                id="drawer-delay-slider"
                type="range"
                min={0}
                max={120}
                step={1}
                value={journey.incoming_delay_minutes}
                onChange={(e) =>
                  onUpdateJourney(journey.journey_id, {
                    incoming_delay_minutes: Number(e.target.value),
                  })
                }
                className="mt-2 h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-slate-900"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs font-medium text-slate-700">Min transfer (min)</span>
                <input
                  type="number"
                  min={5}
                  max={90}
                  value={journey.min_transfer_minutes}
                  onChange={(e) =>
                    onUpdateJourney(journey.journey_id, {
                      min_transfer_minutes: Math.max(5, Number(e.target.value) || 15),
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-1.5 font-mono text-xs tabular-nums text-slate-900 focus:border-slate-500 focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-700">Fog cushion (min)</span>
                <input
                  type="number"
                  min={0}
                  max={60}
                  disabled={!journey.fog_mode_enabled}
                  value={journey.fog_buffer_minutes}
                  onChange={(e) =>
                    onUpdateJourney(journey.journey_id, {
                      fog_buffer_minutes: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-1.5 font-mono text-xs tabular-nums text-slate-900 disabled:bg-slate-100 disabled:text-slate-400 focus:border-slate-500 focus:outline-none"
                />
              </label>
            </div>

            <label className="flex cursor-pointer items-center gap-2.5 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={journey.fog_mode_enabled}
                onChange={(e) =>
                  onUpdateJourney(journey.journey_id, {
                    fog_mode_enabled: e.target.checked,
                  })
                }
                className="h-4 w-4 rounded border-slate-300 accent-slate-900"
              />
              <span>Enable Fog Mode safety cushion during dense winter fog</span>
            </label>
          </div>

          {/* SNS Email Preview */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                <Mail className="h-4 w-4 text-slate-500" aria-hidden="true" />
                <span>Amazon SNS email preview</span>
              </div>
              <button
                type="button"
                onClick={handleCopyEmail}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-700" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <p className="text-xs text-slate-500">
              {risk.should_alert
                ? 'This connection is HIGH risk and triggers an Amazon SNS email when deployed.'
                : 'Preview only — SNS emails are only published when risk reaches HIGH.'}
            </p>
            <div className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className="font-mono text-xs font-semibold text-slate-800">
                Subject: {snsPreview.subject}
              </p>
              <pre className="mt-2 whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-slate-700">
                {snsPreview.body}
              </pre>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-6 py-3.5">
          <button
            type="button"
            onClick={() => {
              onDeleteJourney(journey.journey_id);
              onClose();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Delete journey
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
          >
            Done
          </button>
        </div>
      </aside>
    </div>
  );
}
