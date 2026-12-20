import {BellRing, Code2, LayoutDashboard, Network, TrainFront, X} from 'lucide-react';
import {ActiveView} from '../types/fogMode';

interface SidebarProps {
  activeView: ActiveView;
  onSelectView: (view: ActiveView) => void;
  alertCount: number;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: {id: ActiveView; label: string; icon: typeof LayoutDashboard}[] = [
  {id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard},
  {id: 'alerts', label: 'Alerts Log', icon: BellRing},
  {id: 'architecture', label: 'Architecture', icon: Network},
  {id: 'code', label: 'AWS Code & Setup', icon: Code2},
];

export function Sidebar({
  activeView,
  onSelectView,
  alertCount,
  isOpenMobile,
  onCloseMobile,
}: SidebarProps) {
  const navContent = (
    <div className="flex h-full flex-col justify-between bg-slate-950 text-slate-200">
      <div>
        <div className="flex h-16 items-center justify-between border-b border-slate-800/80 px-5">
          <div className="flex items-center gap-2.5">
            <TrainFront className="h-5 w-5 text-sky-400 shrink-0" aria-hidden="true" />
            <span className="font-display text-base font-semibold tracking-tight text-white whitespace-nowrap shrink-0">
              Fog Mode
            </span>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="mt-4 space-y-1 px-3" aria-label="Primary navigation">
          {NAV_ITEMS.map(({id, label, icon: Icon}) => {
            const isActive = activeView === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  onSelectView(id);
                  onCloseMobile();
                }}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
                  isActive
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:bg-slate-900 hover:text-slate-100'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{label}</span>
                </span>
                {id === 'alerts' && alertCount > 0 && (
                  <span className="font-mono text-xs tabular-nums text-slate-300">
                    {alertCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-slate-800/80 px-5 py-4">
        <p className="text-xs font-semibold text-slate-200">Demo Data Mode</p>
        <p className="mt-1 text-xs leading-relaxed text-slate-400">
          Schedules are sample records for the AWS student challenge MVP. No live train API or AWS stack is deployed yet.
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden w-60 shrink-0 lg:block">{navContent}</aside>

      {/* Mobile overlay drawer */}
      {isOpenMobile && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[80vw]">{navContent}</aside>
        </div>
      )}
    </>
  );
}
