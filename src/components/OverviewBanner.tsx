import {useState} from 'react';
import {RotateCcw, TrainFront} from 'lucide-react';

interface OverviewBannerProps {
  lastCheckTime: string | null;
  onResetDemo: () => void;
}

const BANNER_PATH = '/src/assets/images/fog_railway_banner_1797775774470.jpg';

export function OverviewBanner({lastCheckTime, onResetDemo}: OverviewBannerProps) {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <section className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-900 text-white">
      {!imageFailed ? (
        <img
          src={BANNER_PATH}
          alt="Passenger railway junction in early morning winter fog"
          referrerPolicy="no-referrer"
          onError={() => setImageFailed(true)}
          className="h-44 w-full object-cover object-center sm:h-48"
        />
      ) : (
        <div className="flex h-44 w-full items-center justify-end bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950 px-10 sm:h-48">
          <TrainFront className="h-24 w-24 text-slate-700/60" aria-hidden="true" />
        </div>
      )}

      <div
        className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/70 to-slate-950/35"
        aria-hidden="true"
      />

      <div className="absolute inset-0 flex flex-col justify-between p-6 sm:flex-row sm:items-end sm:p-7">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-slate-300">
            AWS Winter Project-Building Challenge · Demo data only
          </p>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-white [text-wrap:balance] sm:text-3xl">
            Train connection risk monitor
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-200">
            Track winter fog delays against transfer windows. Connections that drop below their minimum transfer time are flagged High risk and prepared for Amazon SNS email alerts.
          </p>
        </div>

        <div className="mt-4 flex items-center gap-4 sm:mt-0 sm:flex-col sm:items-end sm:gap-2">
          {lastCheckTime && (
            <span className="font-mono text-xs tabular-nums text-slate-300 whitespace-nowrap">
              Last check: {lastCheckTime}
            </span>
          )}
          <button
            type="button"
            onClick={onResetDemo}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-sm transition-colors hover:bg-white/20 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset demo data
          </button>
        </div>
      </div>
    </section>
  );
}
