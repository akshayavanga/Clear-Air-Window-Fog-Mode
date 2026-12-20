import {useMemo, useState} from 'react';
import {ChevronRight, Minus, Plus, Search, Trash2} from 'lucide-react';
import {formatShortTime} from '../services/riskEngine';
import {Journey, RiskLevel} from '../types/fogMode';
import {RiskLabel} from './RiskLabel';

interface JourneyTableProps {
  journeys: Journey[];
  onSelectJourney: (journey: Journey) => void;
  onAdjustDelay: (journeyId: string, deltaMinutes: number) => void;
  onDeleteJourney: (journeyId: string) => void;
  onOpenAddModal: () => void;
}

type FilterOption = 'ALL' | RiskLevel;

const FILTERS: {id: FilterOption; label: string}[] = [
  {id: 'ALL', label: 'All'},
  {id: 'HIGH', label: 'High'},
  {id: 'MEDIUM', label: 'Medium'},
  {id: 'LOW', label: 'Low'},
];

export function JourneyTable({
  journeys,
  onSelectJourney,
  onAdjustDelay,
  onDeleteJourney,
  onOpenAddModal,
}: JourneyTableProps) {
  const [filter, setFilter] = useState<FilterOption>('ALL');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return journeys.filter((j) => {
      if (filter !== 'ALL' && j.risk.risk_level !== filter) return false;
      if (!q) return true;
      return (
        j.journey_id.toLowerCase().includes(q) ||
        j.hub_station.toLowerCase().includes(q) ||
        j.inbound_train_number.toLowerCase().includes(q) ||
        j.inbound_train_name.toLowerCase().includes(q) ||
        j.connecting_train_number.toLowerCase().includes(q) ||
        j.connecting_train_name.toLowerCase().includes(q) ||
        j.passenger_name.toLowerCase().includes(q)
      );
    });
  }, [journeys, filter, query]);

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Train connections</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Select a row to inspect transfer math, fog cushion, and alert email preview.
          </p>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search train or station"
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:bg-white focus:outline-none sm:w-52"
              aria-label="Search train journeys"
            />
          </div>

          <div
            className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1"
            role="group"
            aria-label="Filter by risk level"
          >
            {FILTERS.map((item) => {
              const active = filter === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFilter(item.id)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
          <p className="text-sm font-medium text-slate-900">
            {journeys.length === 0
              ? 'No train connections added yet'
              : 'No connections match your current filter'}
          </p>
          <p className="mt-1 max-w-sm text-xs text-slate-500">
            {journeys.length === 0
              ? 'Add your first train journey and connecting train details to calculate missed-connection risk.'
              : 'Try clearing the search input or switching the risk filter back to All.'}
          </p>
          {journeys.length === 0 && (
            <button
              type="button"
              onClick={onOpenAddModal}
              className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              Add first journey
            </button>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="px-5 py-2.5 font-medium">Connection</th>
                <th className="px-4 py-2.5 font-medium">Hub station</th>
                <th className="px-4 py-2.5 font-medium text-right">Planned gap</th>
                <th className="px-4 py-2.5 font-medium text-center">Inbound delay</th>
                <th className="px-4 py-2.5 font-medium text-right">Buffer left</th>
                <th className="px-4 py-2.5 font-medium">Risk level</th>
                <th className="px-5 py-2.5 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.map((journey) => {
                const buffer = journey.risk.remaining_buffer_minutes;
                const bufferColor =
                  buffer < journey.min_transfer_minutes
                    ? 'text-red-700'
                    : buffer < journey.risk.required_safe_minutes
                      ? 'text-amber-700'
                      : 'text-emerald-700';

                return (
                  <tr
                    key={journey.journey_id}
                    onClick={() => onSelectJourney(journey)}
                    className="cursor-pointer transition-colors hover:bg-slate-50"
                  >
                    <td className="px-5 py-3">
                      <div className="flex items-baseline gap-2">
                        <span className="font-mono text-xs font-semibold tabular-nums text-slate-900">
                          {journey.inbound_train_number} → {journey.connecting_train_number}
                        </span>
                        <span className="text-xs text-slate-400">·</span>
                        <span className="text-xs text-slate-500">
                          {journey.data_source === 'DEMO_DATA' ? 'Demo' : 'Custom demo'}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {formatShortTime(journey.scheduled_arrival)} arr ·{' '}
                        {formatShortTime(journey.connecting_departure)} dep ·{' '}
                        {journey.journey_id}
                      </p>
                    </td>

                    <td className="px-4 py-3 text-xs font-medium text-slate-800">
                      {journey.hub_station}
                    </td>

                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-slate-700">
                      {journey.risk.planned_connection_minutes} min
                    </td>

                    <td
                      className="px-4 py-3"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onAdjustDelay(journey.journey_id, -5)}
                          disabled={journey.incoming_delay_minutes <= 0}
                          className="rounded border border-slate-200 p-1 text-slate-600 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                          aria-label={`Decrease delay for ${journey.journey_id} by 5 minutes`}
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-12 text-center font-mono text-xs font-semibold tabular-nums text-slate-900">
                          +{journey.incoming_delay_minutes}m
                        </span>
                        <button
                          type="button"
                          onClick={() => onAdjustDelay(journey.journey_id, 5)}
                          className="rounded border border-slate-200 p-1 text-slate-600 transition-colors hover:bg-slate-100"
                          aria-label={`Increase delay for ${journey.journey_id} by 5 minutes`}
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </td>

                    <td
                      className={`px-4 py-3 text-right font-mono text-xs font-semibold tabular-nums ${bufferColor}`}
                    >
                      {buffer < 0 ? `${buffer} min` : `${buffer} min`}
                    </td>

                    <td className="px-4 py-3">
                      <RiskLabel level={journey.risk.risk_level} />
                    </td>

                    <td
                      className="px-5 py-3 text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onSelectJourney(journey)}
                          className="rounded p-1.5 text-slate-500 transition-colors hover:bg-slate-200/70 hover:text-slate-900"
                          aria-label={`Inspect ${journey.journey_id}`}
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteJourney(journey.journey_id)}
                          className="rounded p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-700"
                          aria-label={`Delete ${journey.journey_id}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
