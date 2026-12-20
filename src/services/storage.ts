import {AlertRecord, Journey} from '../types/fogMode';
import {createInitialDemoAlerts, createInitialDemoJourneys} from './demoData';

const JOURNEYS_KEY = 'fog_mode_demo_journeys_v1';
const ALERTS_KEY = 'fog_mode_demo_alerts_v1';
const CHECKLIST_KEY = 'fog_mode_aws_checklist_v1';
const LAST_CHECK_KEY = 'fog_mode_last_check_v1';

export function loadJourneys(): Journey[] {
  try {
    const raw = window.localStorage.getItem(JOURNEYS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Journey[];
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch {
    // Fallback to fresh demo dataset if localStorage is unavailable
  }
  return createInitialDemoJourneys();
}

export function saveJourneys(journeys: Journey[]): void {
  try {
    window.localStorage.setItem(JOURNEYS_KEY, JSON.stringify(journeys));
  } catch {
    // Ignore quota errors
  }
}

export function loadAlerts(fallbackJourneys: Journey[]): AlertRecord[] {
  try {
    const raw = window.localStorage.getItem(ALERTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AlertRecord[];
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage error
  }
  return createInitialDemoAlerts(fallbackJourneys);
}

export function saveAlerts(alerts: AlertRecord[]): void {
  try {
    window.localStorage.setItem(ALERTS_KEY, JSON.stringify(alerts));
  } catch {
    // Ignore quota errors
  }
}

export function loadChecklist(): Record<string, boolean> {
  try {
    const raw = window.localStorage.getItem(CHECKLIST_KEY);
    if (raw) {
      return JSON.parse(raw) as Record<string, boolean>;
    }
  } catch {
    // Ignore
  }
  return {};
}

export function saveChecklist(state: Record<string, boolean>): void {
  try {
    window.localStorage.setItem(CHECKLIST_KEY, JSON.stringify(state));
  } catch {
    // Ignore
  }
}

export function loadLastCheck(): string | null {
  try {
    return window.localStorage.getItem(LAST_CHECK_KEY);
  } catch {
    return null;
  }
}

export function saveLastCheck(iso: string): void {
  try {
    window.localStorage.setItem(LAST_CHECK_KEY, iso);
  } catch {
    // Ignore
  }
}
