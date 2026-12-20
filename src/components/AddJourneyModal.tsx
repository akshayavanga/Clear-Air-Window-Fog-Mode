import {FormEvent, useMemo, useState} from 'react';
import {X} from 'lucide-react';
import {calculateConnectionRisk} from '../services/riskEngine';
import {JourneyFormInput} from '../types/fogMode';
import {RiskLabel} from './RiskLabel';

interface AddJourneyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (input: JourneyFormInput) => void;
}

const DEFAULT_FORM: JourneyFormInput = {
  passenger_name: 'Student Demo Traveler',
  alert_email: 'team-alerts@example.com',
  origin_station: 'New Delhi (NDLS)',
  hub_station: 'Prayagraj Jn (PRYJ)',
  destination_station: 'Patna Jn (PNBE)',
  inbound_train_number: '12302',
  inbound_train_name: 'Rajdhani Demo',
  connecting_train_number: '12394',
  connecting_train_name: 'Sampoorna Link Demo',
  scheduled_arrival: '2026-12-21T08:00',
  connecting_departure: '2026-12-21T08:55',
  incoming_delay_minutes: 32,
  min_transfer_minutes: 15,
  fog_mode_enabled: true,
  fog_buffer_minutes: 10,
};

export function AddJourneyModal({isOpen, onClose, onAdd}: AddJourneyModalProps) {
  const [form, setForm] = useState<JourneyFormInput>(DEFAULT_FORM);
  const [error, setError] = useState<string | null>(null);

  const preview = useMemo(() => {
    try {
      return {
        risk: calculateConnectionRisk({
          scheduled_arrival: form.scheduled_arrival,
          connecting_departure: form.connecting_departure,
          incoming_delay_minutes: form.incoming_delay_minutes,
          min_transfer_minutes: form.min_transfer_minutes,
          fog_mode_enabled: form.fog_mode_enabled,
          fog_buffer_minutes: form.fog_buffer_minutes,
        }),
        error: null,
      };
    } catch (err) {
      return {
        risk: null,
        error: err instanceof Error ? err.message : 'Invalid schedule',
      };
    }
  }, [
    form.scheduled_arrival,
    form.connecting_departure,
    form.incoming_delay_minutes,
    form.min_transfer_minutes,
    form.fog_mode_enabled,
    form.fog_buffer_minutes,
  ]);

  if (!isOpen) return null;

  const update = <K extends keyof JourneyFormInput>(key: K, value: JourneyFormInput[K]) => {
    setForm((prev) => ({...prev, [key]: value}));
    setError(null);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!form.hub_station.trim() || !form.inbound_train_number.trim() || !form.connecting_train_number.trim()) {
      setError('Please enter the hub station and both train numbers.');
      return;
    }
    if (preview.error || !preview.risk) {
      setError(preview.error || 'Please check the arrival and departure timestamps.');
      return;
    }
    onAdd(form);
    setForm(DEFAULT_FORM);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Add train connection"
    >
      <div
        className="fixed inset-0 bg-slate-950/45 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <form
        onSubmit={handleSubmit}
        className="relative z-10 flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Add train connection</h2>
            <p className="text-xs text-slate-500">
              Saved locally in Demo Mode using the same formula as backend/src/risk_engine.py.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Passenger name</span>
              <input
                type="text"
                value={form.passenger_name}
                onChange={(e) => update('passenger_name', e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-slate-500 focus:outline-none"
                required
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Alert email (SNS subscriber)</span>
              <input
                type="email"
                value={form.alert_email}
                onChange={(e) => update('alert_email', e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-slate-500 focus:outline-none"
                required
              />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Origin station</span>
              <input
                type="text"
                value={form.origin_station}
                onChange={(e) => update('origin_station', e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-slate-500 focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Transfer hub station</span>
              <input
                type="text"
                value={form.hub_station}
                onChange={(e) => update('hub_station', e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-slate-500 focus:outline-none"
                required
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Destination</span>
              <input
                type="text"
                value={form.destination_station}
                onChange={(e) => update('destination_station', e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-slate-500 focus:outline-none"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Inbound train number</span>
              <input
                type="text"
                value={form.inbound_train_number}
                onChange={(e) => update('inbound_train_number', e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-slate-500 focus:outline-none"
                required
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Connecting train number</span>
              <input
                type="text"
                value={form.connecting_train_number}
                onChange={(e) => update('connecting_train_number', e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-slate-500 focus:outline-none"
                required
              />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Scheduled arrival</span>
              <input
                type="datetime-local"
                value={form.scheduled_arrival}
                onChange={(e) => update('scheduled_arrival', e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs text-slate-900 focus:border-slate-500 focus:outline-none"
                required
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Connecting departure</span>
              <input
                type="datetime-local"
                value={form.connecting_departure}
                onChange={(e) => update('connecting_departure', e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs text-slate-900 focus:border-slate-500 focus:outline-none"
                required
              />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Reported delay (min)</span>
              <input
                type="number"
                min={0}
                max={360}
                value={form.incoming_delay_minutes}
                onChange={(e) => update('incoming_delay_minutes', Math.max(0, Number(e.target.value) || 0))}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-slate-500 focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Min transfer (min)</span>
              <input
                type="number"
                min={5}
                max={90}
                value={form.min_transfer_minutes}
                onChange={(e) => update('min_transfer_minutes', Math.max(5, Number(e.target.value) || 15))}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-slate-500 focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Fog cushion (min)</span>
              <input
                type="number"
                min={0}
                max={60}
                disabled={!form.fog_mode_enabled}
                value={form.fog_buffer_minutes}
                onChange={(e) => update('fog_buffer_minutes', Math.max(0, Number(e.target.value) || 0))}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 disabled:bg-slate-100 disabled:text-slate-400 focus:border-slate-500 focus:outline-none"
              />
            </label>
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={form.fog_mode_enabled}
              onChange={(e) => update('fog_mode_enabled', e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 accent-slate-900"
            />
            <span>Apply winter Fog Mode extra transfer buffer</span>
          </label>

          {/* Live Risk Calculation Preview */}
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            {preview.risk ? (
              <div className="space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <RiskLabel level={preview.risk.risk_level} />
                  <span className="font-mono text-xs tabular-nums text-slate-600">
                    Planned {preview.risk.planned_connection_minutes}m · Buffer left{' '}
                    {preview.risk.remaining_buffer_minutes}m
                  </span>
                </div>
                <p className="text-xs text-slate-600">{preview.risk.reason}</p>
              </div>
            ) : (
              <p className="text-xs font-medium text-red-700">{preview.error}</p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 bg-slate-50 px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={Boolean(preview.error)}
            className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Save &amp; evaluate risk
          </button>
        </div>
      </form>
    </div>
  );
}
