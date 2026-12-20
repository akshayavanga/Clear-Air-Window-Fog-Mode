import {AlertTriangle, OctagonAlert, ShieldCheck} from 'lucide-react';
import {RiskLevel} from '../types/fogMode';

interface RiskLabelProps {
  level: RiskLevel;
  size?: 'sm' | 'md';
}

export function RiskLabel({level, size = 'sm'}: RiskLabelProps) {
  const iconSize = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4';
  const textSize = size === 'sm' ? 'text-xs' : 'text-sm';

  if (level === 'HIGH') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 font-semibold tracking-wide text-red-700 whitespace-nowrap shrink-0 ${textSize}`}
      >
        <OctagonAlert className={`${iconSize} shrink-0`} aria-hidden="true" />
        <span>High risk</span>
      </span>
    );
  }

  if (level === 'MEDIUM') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 font-semibold tracking-wide text-amber-700 whitespace-nowrap shrink-0 ${textSize}`}
      >
        <AlertTriangle className={`${iconSize} shrink-0`} aria-hidden="true" />
        <span>Medium risk</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-semibold tracking-wide text-emerald-700 whitespace-nowrap shrink-0 ${textSize}`}
    >
      <ShieldCheck className={`${iconSize} shrink-0`} aria-hidden="true" />
      <span>Low risk</span>
    </span>
  );
}
