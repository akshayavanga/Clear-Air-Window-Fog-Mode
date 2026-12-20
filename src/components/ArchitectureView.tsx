import {useState} from 'react';
import {ArrowRight} from 'lucide-react';

interface ArchNode {
  id: string;
  title: string;
  service: string;
  role: string;
  file: string;
}

const ARCH_NODES: ArchNode[] = [
  {
    id: 'react',
    title: 'React Dashboard',
    service: 'Frontend MVP',
    role: 'Lets users enter inbound/connecting trains, inspect buffer remaining, filter by risk, and preview alerts. Runs on local demo data until VITE_API_BASE_URL is configured.',
    file: 'src/App.tsx',
  },
  {
    id: 'apigw',
    title: 'API Gateway',
    service: 'Amazon API Gateway (HTTP API)',
    role: 'Receives REST JSON requests (/journeys, /alerts, /seed-demo) with CORS enabled and routes them to the API Lambda function.',
    file: 'infrastructure/template.yaml',
  },
  {
    id: 'api-lambda',
    title: 'API Lambda',
    service: 'AWS Lambda (Python 3.12)',
    role: 'Validates inputs, calls the shared risk engine, saves journey records into DynamoDB, and publishes to SNS when a saved connection is HIGH risk.',
    file: 'backend/src/handler.py',
  },
  {
    id: 'scheduler',
    title: 'EventBridge Scheduler',
    service: 'Amazon EventBridge Scheduler',
    role: 'Triggers the periodic check Lambda every 15 minutes (configurable rate expression) with least-privilege lambda:InvokeFunction IAM permissions.',
    file: 'infrastructure/template.yaml',
  },
  {
    id: 'sched-lambda',
    title: 'Scheduler Lambda',
    service: 'AWS Lambda (Python 3.12)',
    role: 'Scans stored journeys, re-evaluates missed-connection risk, updates DynamoDB, and only alerts SNS when a journey newly transitions into HIGH risk.',
    file: 'backend/src/scheduler_handler.py',
  },
  {
    id: 'dynamodb',
    title: 'DynamoDB Tables',
    service: 'Amazon DynamoDB (PAY_PER_REQUEST)',
    role: 'Stores FogModeJourneys (partition key: journey_id) and FogModeAlerts (partition key: alert_id) with zero idle cost for students.',
    file: 'backend/src/dynamodb_repo.py',
  },
  {
    id: 'sns',
    title: 'Amazon SNS Email',
    service: 'Amazon SNS Topic',
    role: 'Sends formatted plain-text HIGH-risk email alerts to confirmed subscribers whenever remaining transfer time falls below the minimum requirement.',
    file: 'backend/src/sns_notifier.py',
  },
];

export function ArchitectureView() {
  const [selectedId, setSelectedId] = useState<string>('api-lambda');
  const selected = ARCH_NODES.find((n) => n.id === selectedId) ?? ARCH_NODES[0];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          AWS architecture &amp; risk rules
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Blueprint defined in <span className="font-mono text-xs">infrastructure/template.yaml</span>. AWS services are not deployed yet until you run the SAM deployment guide on your account.
        </p>
      </div>

      {/* Interactive Flow Diagram */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">Serverless data flow</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Click any component to see its role and corresponding source file.
          </p>
        </div>

        <div className="space-y-5 p-6">
          {/* Request Path */}
          <div>
            <p className="mb-2 text-xs font-medium text-slate-500">On-demand user path</p>
            <div className="flex flex-col items-stretch gap-2 md:flex-row md:items-center">
              {['react', 'apigw', 'api-lambda', 'dynamodb'].map((id, idx) => {
                const node = ARCH_NODES.find((n) => n.id === id)!;
                const active = selectedId === id;
                return (
                  <div key={id} className="flex flex-1 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedId(id)}
                      className={`w-full rounded-lg border px-4 py-3 text-left transition-colors ${
                        active
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-900 hover:border-slate-400'
                      }`}
                    >
                      <p className="text-xs font-semibold">{node.title}</p>
                      <p
                        className={`mt-0.5 text-[11px] ${
                          active ? 'text-slate-300' : 'text-slate-500'
                        }`}
                      >
                        {node.service}
                      </p>
                    </button>
                    {idx < 3 && (
                      <ArrowRight
                        className="hidden h-4 w-4 shrink-0 text-slate-400 md:block"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Scheduled Alert Path */}
          <div>
            <p className="mb-2 text-xs font-medium text-slate-500">Automated periodic check path</p>
            <div className="flex flex-col items-stretch gap-2 md:flex-row md:items-center">
              {['scheduler', 'sched-lambda', 'sns'].map((id, idx) => {
                const node = ARCH_NODES.find((n) => n.id === id)!;
                const active = selectedId === id;
                return (
                  <div key={id} className="flex flex-1 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedId(id)}
                      className={`w-full rounded-lg border px-4 py-3 text-left transition-colors ${
                        active
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-900 hover:border-slate-400'
                      }`}
                    >
                      <p className="text-xs font-semibold">{node.title}</p>
                      <p
                        className={`mt-0.5 text-[11px] ${
                          active ? 'text-slate-300' : 'text-slate-500'
                        }`}
                      >
                        {node.service}
                      </p>
                    </button>
                    {idx < 2 && (
                      <ArrowRight
                        className="hidden h-4 w-4 shrink-0 text-slate-400 md:block"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Selected Node Detail */}
          <div className="border-t border-slate-200 pt-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900">
                {selected.title} · <span className="font-normal text-slate-500">{selected.service}</span>
              </h3>
              <span className="font-mono text-xs text-slate-500">{selected.file}</span>
            </div>
            <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-slate-700">
              {selected.role}
            </p>
          </div>
        </div>
      </section>

      {/* Risk Classification Rules */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">Risk classification formula</h2>
          <p className="mt-0.5 font-mono text-xs text-slate-500">
            remaining_buffer = (connecting_departure - scheduled_arrival) - incoming_delay_minutes
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="px-6 py-2.5">Level</th>
                <th className="px-4 py-2.5">Threshold condition</th>
                <th className="px-4 py-2.5">SNS email alert</th>
                <th className="px-6 py-2.5">Meaning</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              <tr>
                <td className="px-6 py-3 font-semibold text-red-700">High risk</td>
                <td className="px-4 py-3 font-mono text-xs text-slate-700">
                  remaining_buffer &lt; min_transfer_minutes
                </td>
                <td className="px-4 py-3 text-xs font-medium text-slate-900">Yes (on transition)</td>
                <td className="px-6 py-3 text-xs text-slate-600">
                  Connection is missed or below minimum safe platform transfer time.
                </td>
              </tr>
              <tr>
                <td className="px-6 py-3 font-semibold text-amber-700">Medium risk</td>
                <td className="px-4 py-3 font-mono text-xs text-slate-700">
                  min_transfer &le; remaining_buffer &lt; min_transfer + fog_buffer + 15
                </td>
                <td className="px-4 py-3 text-xs text-slate-600">No</td>
                <td className="px-6 py-3 text-xs text-slate-600">
                  Tight connection window during winter fog; monitor closely.
                </td>
              </tr>
              <tr>
                <td className="px-6 py-3 font-semibold text-emerald-700">Low risk</td>
                <td className="px-4 py-3 font-mono text-xs text-slate-700">
                  remaining_buffer &ge; min_transfer + fog_buffer + 15
                </td>
                <td className="px-4 py-3 text-xs text-slate-600">No</td>
                <td className="px-6 py-3 text-xs text-slate-600">
                  Comfortable transfer cushion remaining.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
