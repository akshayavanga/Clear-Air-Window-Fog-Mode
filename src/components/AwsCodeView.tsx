import {useState} from 'react';
import {Check, Copy} from 'lucide-react';
import riskEnginePy from '../../backend/src/risk_engine.py?raw';
import handlerPy from '../../backend/src/handler.py?raw';
import schedulerHandlerPy from '../../backend/src/scheduler_handler.py?raw';
import dynamodbRepoPy from '../../backend/src/dynamodb_repo.py?raw';
import snsNotifierPy from '../../backend/src/sns_notifier.py?raw';
import testRiskEnginePy from '../../backend/tests/test_risk_engine.py?raw';
import templateYaml from '../../infrastructure/template.yaml?raw';

interface CodeFile {
  id: string;
  label: string;
  path: string;
  summary: string;
  content: string;
}

const CODE_FILES: CodeFile[] = [
  {
    id: 'risk_engine',
    label: 'risk_engine.py',
    path: 'backend/src/risk_engine.py',
    summary: 'Pure Python LOW / MEDIUM / HIGH missed-connection risk logic shared across Lambdas.',
    content: riskEnginePy,
  },
  {
    id: 'handler',
    label: 'handler.py',
    path: 'backend/src/handler.py',
    summary: 'API Gateway Lambda handler for /journeys, /alerts, /health, and /seed-demo.',
    content: handlerPy,
  },
  {
    id: 'scheduler',
    label: 'scheduler_handler.py',
    path: 'backend/src/scheduler_handler.py',
    summary: 'EventBridge Scheduler Lambda that periodically rechecks journeys and alerts SNS.',
    content: schedulerHandlerPy,
  },
  {
    id: 'dynamodb',
    label: 'dynamodb_repo.py',
    path: 'backend/src/dynamodb_repo.py',
    summary: 'Amazon DynamoDB repository wrapper using IAM role auth (no hardcoded keys).',
    content: dynamodbRepoPy,
  },
  {
    id: 'sns',
    label: 'sns_notifier.py',
    path: 'backend/src/sns_notifier.py',
    summary: 'Amazon SNS email alert message builder and publisher.',
    content: snsNotifierPy,
  },
  {
    id: 'template',
    label: 'template.yaml',
    path: 'infrastructure/template.yaml',
    summary: 'AWS SAM template provisioning DynamoDB, SNS, API Gateway, Lambda, and EventBridge.',
    content: templateYaml,
  },
  {
    id: 'tests',
    label: 'test_risk_engine.py',
    path: 'backend/tests/test_risk_engine.py',
    summary: 'Built-in Python unittest suite (runs without AWS credentials or extra installs).',
    content: testRiskEnginePy,
  },
];

const DEPLOY_STEPS = [
  {
    id: 'step-tests',
    title: 'Run Python unit tests locally',
    command: 'python3 -m unittest discover -s backend/tests -v',
  },
  {
    id: 'step-build',
    title: 'Build the AWS SAM package',
    command: 'sam build --template-file infrastructure/template.yaml',
  },
  {
    id: 'step-deploy',
    title: 'Deploy with your AWS account',
    command: 'sam deploy --guided',
  },
  {
    id: 'step-sns',
    title: 'Click "Confirm subscription" inside your email inbox from Amazon SNS',
    command: '',
  },
  {
    id: 'step-seed',
    title: 'Seed clearly labeled demo records into DynamoDB',
    command: 'curl -X POST "<API_BASE_URL>/seed-demo"',
  },
  {
    id: 'step-check',
    title: 'Verify EventBridge Scheduler (rate: 15 minutes) in AWS Console',
    command: '',
  },
];

interface AwsCodeViewProps {
  checklist: Record<string, boolean>;
  onToggleStep: (stepId: string) => void;
}

export function AwsCodeView({checklist, onToggleStep}: AwsCodeViewProps) {
  const [activeFileId, setActiveFileId] = useState<string>('risk_engine');
  const [copied, setCopied] = useState(false);

  const activeFile = CODE_FILES.find((f) => f.id === activeFileId) ?? CODE_FILES[0];
  const completedCount = DEPLOY_STEPS.filter((s) => checklist[s.id]).length;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          AWS code &amp; deployment guide
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Live contents of the Python Lambda backend, SAM template, and unit tests included in this project repository.
        </p>
      </div>

      {/* Interactive Deployment Checklist */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Deployment checklist
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Full instructions live in <span className="font-mono">docs/AWS_DEPLOYMENT_GUIDE.md</span>.
            </p>
          </div>
          <span className="font-mono text-xs tabular-nums text-slate-600">
            {completedCount} / {DEPLOY_STEPS.length} completed
          </span>
        </div>
        <div className="divide-y divide-slate-100">
          {DEPLOY_STEPS.map((step) => {
            const done = Boolean(checklist[step.id]);
            return (
              <label
                key={step.id}
                className="flex cursor-pointer items-start gap-3 px-6 py-3.5 transition-colors hover:bg-slate-50"
              >
                <input
                  type="checkbox"
                  checked={done}
                  onChange={() => onToggleStep(step.id)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-slate-900"
                />
                <div className="min-w-0 flex-1">
                  <p
                    className={`text-sm font-medium ${
                      done ? 'text-slate-400 line-through' : 'text-slate-900'
                    }`}
                  >
                    {step.title}
                  </p>
                  {step.command && (
                    <code className="mt-1 block overflow-x-auto rounded bg-slate-100 px-2.5 py-1 font-mono text-xs text-slate-700">
                      {step.command}
                    </code>
                  )}
                </div>
              </label>
            );
          })}
        </div>
      </section>

      {/* Live Source File Browser */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200 bg-slate-50/70 px-4 py-2.5">
          {CODE_FILES.map((file) => {
            const isActive = file.id === activeFileId;
            return (
              <button
                key={file.id}
                type="button"
                onClick={() => setActiveFileId(file.id)}
                className={`rounded-md px-3 py-1.5 font-mono text-xs transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
                }`}
              >
                {file.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-3.5">
          <div>
            <p className="font-mono text-xs font-semibold text-slate-900">{activeFile.path}</p>
            <p className="mt-0.5 text-xs text-slate-500">{activeFile.summary}</p>
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-700" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy file
              </>
            )}
          </button>
        </div>

        <pre className="max-h-[480px] overflow-auto bg-slate-950 p-5 font-mono text-xs leading-relaxed text-slate-200">
          <code>{activeFile.content}</code>
        </pre>
      </section>
    </div>
  );
}
