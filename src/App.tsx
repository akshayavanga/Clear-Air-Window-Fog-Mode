import {useEffect, useMemo, useState} from 'react';
import {Menu, Play, Plus} from 'lucide-react';
import {AddJourneyModal} from './components/AddJourneyModal';
import {AlertsLogView} from './components/AlertsLogView';
import {ArchitectureView} from './components/ArchitectureView';
import {AwsCodeView} from './components/AwsCodeView';
import {JourneyDetailDrawer} from './components/JourneyDetailDrawer';
import {JourneyTable} from './components/JourneyTable';
import {KpiRow} from './components/KpiRow';
import {OverviewBanner} from './components/OverviewBanner';
import {Sidebar} from './components/Sidebar';
import {createInitialDemoAlerts, createInitialDemoJourneys} from './services/demoData';
import {
  buildAlertMessage,
  calculateConnectionRisk,
  simulateFogDelayDrift,
} from './services/riskEngine';
import {
  loadAlerts,
  loadChecklist,
  loadJourneys,
  loadLastCheck,
  saveAlerts,
  saveChecklist,
  saveJourneys,
  saveLastCheck,
} from './services/storage';
import {ActiveView, AlertRecord, Journey, JourneyFormInput} from './types/fogMode';

const VIEW_LABELS: Record<ActiveView, string> = {
  dashboard: 'Dashboard',
  alerts: 'Alerts Log',
  architecture: 'Architecture',
  code: 'AWS Code & Setup',
};

function makeAlert(
  journey: Journey,
  triggerSource: AlertRecord['trigger_source'],
): AlertRecord {
  const msg = buildAlertMessage(journey, journey.risk);
  const idPart = Math.random().toString(16).slice(2, 8).toUpperCase();
  return {
    alert_id: `ALT-${idPart}`,
    journey_id: journey.journey_id,
    risk_level: journey.risk.risk_level,
    subject: msg.subject,
    body: msg.body,
    recipient_email: journey.alert_email,
    delivery_status: 'SIMULATED_LOCAL_SNS',
    trigger_source: triggerSource,
    sent_at: new Date().toISOString().slice(0, 19).replace('T', ' ') + ' UTC',
  };
}

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [selectedJourneyId, setSelectedJourneyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [journeys, setJourneys] = useState<Journey[]>(() => loadJourneys());
  const [alerts, setAlerts] = useState<AlertRecord[]>(() => loadAlerts(loadJourneys()));
  const [checklist, setChecklist] = useState<Record<string, boolean>>(() => loadChecklist());
  const [lastCheckTime, setLastCheckTime] = useState<string | null>(() => loadLastCheck());

  useEffect(() => {
    saveJourneys(journeys);
  }, [journeys]);

  useEffect(() => {
    saveAlerts(alerts);
  }, [alerts]);

  useEffect(() => {
    saveChecklist(checklist);
  }, [checklist]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const selectedJourney = useMemo(
    () => journeys.find((j) => j.journey_id === selectedJourneyId) ?? null,
    [journeys, selectedJourneyId],
  );

  const handleAddJourney = (input: JourneyFormInput) => {
    const id = `JRN-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const risk = calculateConnectionRisk({
      scheduled_arrival: input.scheduled_arrival,
      connecting_departure: input.connecting_departure,
      incoming_delay_minutes: input.incoming_delay_minutes,
      min_transfer_minutes: input.min_transfer_minutes,
      fog_mode_enabled: input.fog_mode_enabled,
      fog_buffer_minutes: input.fog_buffer_minutes,
    });

    const newJourney: Journey = {
      ...input,
      journey_id: id,
      data_source: 'USER_ENTERED_DEMO',
      updated_at: new Date().toISOString(),
      risk,
    };

    setJourneys((prev) => [newJourney, ...prev]);

    if (risk.should_alert) {
      const alert = makeAlert(newJourney, 'USER_SAVE');
      setAlerts((prev) => [alert, ...prev]);
      setNotice(`Saved ${id} as High risk and logged a simulated SNS email alert.`);
    } else {
      setNotice(`Saved ${id} classified as ${risk.risk_level} risk.`);
    }
  };

  const handleUpdateJourney = (
    journeyId: string,
    updates: Partial<
      Pick<
        Journey,
        'incoming_delay_minutes' | 'fog_mode_enabled' | 'fog_buffer_minutes' | 'min_transfer_minutes'
      >
    >,
  ) => {
    let newlyAlerted: AlertRecord | null = null;

    setJourneys((prev) =>
      prev.map((j) => {
        if (j.journey_id !== journeyId) return j;
        const merged = {
          ...j,
          ...updates,
        };
        const risk = calculateConnectionRisk({
          scheduled_arrival: merged.scheduled_arrival,
          connecting_departure: merged.connecting_departure,
          incoming_delay_minutes: merged.incoming_delay_minutes,
          min_transfer_minutes: merged.min_transfer_minutes,
          fog_mode_enabled: merged.fog_mode_enabled,
          fog_buffer_minutes: merged.fog_buffer_minutes,
        });
        const updated: Journey = {
          ...merged,
          updated_at: new Date().toISOString(),
          risk,
        };
        if (risk.should_alert && j.risk.risk_level !== 'HIGH') {
          newlyAlerted = makeAlert(updated, 'DELAY_UPDATE');
        }
        return updated;
      }),
    );

    if (newlyAlerted) {
      setAlerts((prev) => [newlyAlerted!, ...prev]);
      setNotice(`Connection ${journeyId} moved to High risk — simulated SNS alert logged.`);
    }
  };

  const handleAdjustDelay = (journeyId: string, deltaMinutes: number) => {
    const target = journeys.find((j) => j.journey_id === journeyId);
    if (!target) return;
    const nextDelay = Math.max(0, target.incoming_delay_minutes + deltaMinutes);
    handleUpdateJourney(journeyId, {incoming_delay_minutes: nextDelay});
  };

  const handleDeleteJourney = (journeyId: string) => {
    setJourneys((prev) => prev.filter((j) => j.journey_id !== journeyId));
    if (selectedJourneyId === journeyId) {
      setSelectedJourneyId(null);
    }
    setNotice(`Removed journey ${journeyId}.`);
  };

  const handleRunScheduledCheck = () => {
    const seedMinute = new Date().getUTCSeconds();
    const newAlerts: AlertRecord[] = [];

    const nextJourneys = journeys.map((j, idx) => {
      const nextDelay = simulateFogDelayDrift(j.incoming_delay_minutes, seedMinute + idx);
      const risk = calculateConnectionRisk({
        scheduled_arrival: j.scheduled_arrival,
        connecting_departure: j.connecting_departure,
        incoming_delay_minutes: nextDelay,
        min_transfer_minutes: j.min_transfer_minutes,
        fog_mode_enabled: j.fog_mode_enabled,
        fog_buffer_minutes: j.fog_buffer_minutes,
      });
      const updated: Journey = {
        ...j,
        incoming_delay_minutes: nextDelay,
        updated_at: new Date().toISOString(),
        risk,
      };
      if (risk.should_alert && j.risk.risk_level !== 'HIGH') {
        newAlerts.push(makeAlert(updated, 'SCHEDULER_DEMO'));
      }
      return updated;
    });

    const timestamp = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

    setJourneys(nextJourneys);
    if (newAlerts.length > 0) {
      setAlerts((prev) => [...newAlerts, ...prev]);
    }
    setLastCheckTime(timestamp);
    saveLastCheck(timestamp);

    setNotice(
      `Simulated EventBridge check complete: ${nextJourneys.length} checked, ${newAlerts.length} new High-risk alert${
        newAlerts.length === 1 ? '' : 's'
      } logged.`,
    );
  };

  const handleResetDemo = () => {
    const fresh = createInitialDemoJourneys();
    setJourneys(fresh);
    setAlerts(createInitialDemoAlerts(fresh));
    setSelectedJourneyId(null);
    setLastCheckTime(null);
    setNotice('Restored initial demo journeys and simulated SNS alerts.');
  };

  const handleToggleChecklist = (stepId: string) => {
    setChecklist((prev) => ({
      ...prev,
      [stepId]: !prev[stepId],
    }));
  };

  return (
    <div className="flex min-h-screen bg-[#F4F6F8] text-slate-900">
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        alertCount={alerts.length}
        isOpenMobile={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm whitespace-nowrap truncate">
              <span className="font-medium text-slate-500">Fog Mode</span>
              <span className="text-slate-300" aria-hidden="true">/</span>
              <span className="font-semibold text-slate-900">{VIEW_LABELS[activeView]}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleRunScheduledCheck}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Run check now</span>
              <span className="sm:hidden">Check</span>
            </button>
            <button
              type="button"
              onClick={() => setIsAddOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add journey</span>
            </button>
          </div>
        </header>

        {/* Main workspace viewport */}
        <main className="mx-auto w-full max-w-[1280px] flex-1 space-y-6 px-4 py-6 sm:px-6 lg:px-8">
          {notice && (
            <div
              role="status"
              className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-medium text-slate-800 shadow-xs"
            >
              {notice}
            </div>
          )}

          {activeView === 'dashboard' && (
            <>
              <OverviewBanner
                lastCheckTime={lastCheckTime}
                onResetDemo={handleResetDemo}
              />
              <KpiRow journeys={journeys} alerts={alerts} />
              <JourneyTable
                journeys={journeys}
                onSelectJourney={(journey) => setSelectedJourneyId(journey.journey_id)}
                onAdjustDelay={handleAdjustDelay}
                onDeleteJourney={handleDeleteJourney}
                onOpenAddModal={() => setIsAddOpen(true)}
              />
            </>
          )}

          {activeView === 'alerts' && (
            <AlertsLogView
              alerts={alerts}
              onClearAlerts={() => {
                setAlerts([]);
                setNotice('Cleared simulated SNS alerts log.');
              }}
            />
          )}

          {activeView === 'architecture' && <ArchitectureView />}

          {activeView === 'code' && (
            <AwsCodeView
              checklist={checklist}
              onToggleStep={handleToggleChecklist}
            />
          )}
        </main>
      </div>

      <JourneyDetailDrawer
        journey={selectedJourney}
        onClose={() => setSelectedJourneyId(null)}
        onUpdateJourney={handleUpdateJourney}
        onDeleteJourney={handleDeleteJourney}
      />

      <AddJourneyModal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        onAdd={handleAddJourney}
      />
    </div>
  );
}
