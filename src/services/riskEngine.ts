import {Journey, RiskLevel, RiskResult} from '../types/fogMode';

export const DEFAULT_MIN_TRANSFER_MINUTES = 15;
export const DEFAULT_FOG_BUFFER_MINUTES = 10;
export const MEDIUM_SAFETY_WINDOW_MINUTES = 15;

function parseLocalTimestamp(value: string): Date {
  const cleaned = value.trim().replace(/Z$/, '');
  const dt = new Date(cleaned);
  if (Number.isNaN(dt.getTime())) {
    throw new Error(`Invalid timestamp: ${value}`);
  }
  return dt;
}

export function formatIsoLocalMinutes(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function formatShortTime(value: string): string {
  const match = value.match(/T(\d{2}:\d{2})/);
  return match ? match[1] : value;
}

export function formatShortDate(value: string): string {
  const date = parseLocalTimestamp(value);
  return date.toLocaleDateString('en-US', {month: 'short', day: 'numeric'});
}

/**
 * TypeScript mirror of backend/src/risk_engine.py so the browser demo MVP
 * calculates identical buffers and risk classifications.
 */
export function calculateConnectionRisk(params: {
  scheduled_arrival: string;
  connecting_departure: string;
  incoming_delay_minutes: number;
  min_transfer_minutes?: number;
  fog_mode_enabled?: boolean;
  fog_buffer_minutes?: number;
}): RiskResult {
  const arrivalDt = parseLocalTimestamp(params.scheduled_arrival);
  const departureDt = parseLocalTimestamp(params.connecting_departure);

  if (departureDt.getTime() <= arrivalDt.getTime()) {
    throw new Error('Connecting departure must be after scheduled arrival.');
  }

  const delay = Math.max(0, Math.round(params.incoming_delay_minutes || 0));
  const minTransfer = Math.max(1, Math.round(params.min_transfer_minutes ?? DEFAULT_MIN_TRANSFER_MINUTES));
  const fogEnabled = params.fog_mode_enabled ?? true;
  const activeFogBuffer = fogEnabled
    ? Math.max(0, Math.round(params.fog_buffer_minutes ?? DEFAULT_FOG_BUFFER_MINUTES))
    : 0;

  const plannedMinutes = Math.round((departureDt.getTime() - arrivalDt.getTime()) / 60000);
  const estimatedArrivalDt = new Date(arrivalDt.getTime() + delay * 60000);
  const remainingBuffer = plannedMinutes - delay;
  const requiredSafe = minTransfer + activeFogBuffer + MEDIUM_SAFETY_WINDOW_MINUTES;

  let level: RiskLevel;
  let reason: string;
  let recommendedAction: string;
  let shouldAlert: boolean;

  if (remainingBuffer < 0) {
    level = 'HIGH';
    const shortfall = Math.abs(remainingBuffer);
    reason = `Projected arrival is ${shortfall} min AFTER the connecting train departs (delay ${delay} min exceeds ${plannedMinutes} min connection window).`;
    recommendedAction = 'Review alternative connecting trains immediately and prepare to rebook.';
    shouldAlert = true;
  } else if (remainingBuffer < minTransfer) {
    level = 'HIGH';
    reason = `Only ${remainingBuffer} min left to transfer, below the ${minTransfer} min minimum platform transfer requirement.`;
    recommendedAction = 'Prepare backup itinerary and request station platform assistance.';
    shouldAlert = true;
  } else if (remainingBuffer < requiredSafe) {
    level = 'MEDIUM';
    const fogNote =
      activeFogBuffer > 0 ? ` (includes ${activeFogBuffer} min winter fog cushion)` : '';
    reason = `${remainingBuffer} min remaining is below the ${requiredSafe} min safe comfort window${fogNote}.`;
    recommendedAction = 'Monitor closely; even a small additional delay could miss the connection.';
    shouldAlert = false;
  } else {
    level = 'LOW';
    reason = `${remainingBuffer} min remaining comfortably exceeds the ${requiredSafe} min safe connection target.`;
    recommendedAction = 'No action needed. Routine scheduled checks continue.';
    shouldAlert = false;
  }

  return {
    planned_connection_minutes: plannedMinutes,
    incoming_delay_minutes: delay,
    estimated_arrival: formatIsoLocalMinutes(estimatedArrivalDt),
    remaining_buffer_minutes: remainingBuffer,
    min_transfer_minutes: minTransfer,
    fog_buffer_minutes: activeFogBuffer,
    required_safe_minutes: requiredSafe,
    risk_level: level,
    reason,
    recommended_action: recommendedAction,
    should_alert: shouldAlert,
  };
}

/**
 * TypeScript mirror of backend/src/sns_notifier.py message builder.
 */
export function buildAlertMessage(
  journey: Pick<
    Journey,
    | 'journey_id'
    | 'hub_station'
    | 'inbound_train_number'
    | 'inbound_train_name'
    | 'connecting_train_number'
    | 'connecting_train_name'
    | 'scheduled_arrival'
    | 'connecting_departure'
  >,
  risk: RiskResult,
): {subject: string; body: string} {
  let subject = `[Fog Mode HIGH Risk] ${journey.inbound_train_number} -> ${journey.connecting_train_number} at ${journey.hub_station}`;
  if (subject.length > 99) {
    subject = `${subject.slice(0, 96)}...`;
  }

  const body = [
    'Fog Mode Train Connection Risk Alert (DEMO DATA MVP)',
    '='.repeat(54),
    '',
    `Journey ID:         ${journey.journey_id}`,
    `Hub Station:        ${journey.hub_station}`,
    `Inbound Train:      ${journey.inbound_train_number} (${journey.inbound_train_name || 'Demo'})`,
    `Connecting Train:   ${journey.connecting_train_number} (${journey.connecting_train_name || 'Demo'})`,
    `Scheduled Arrival:  ${journey.scheduled_arrival}`,
    `Reported Delay:     +${risk.incoming_delay_minutes} min`,
    `Estimated Arrival:  ${risk.estimated_arrival}`,
    `Connecting Departs: ${journey.connecting_departure}`,
    `Buffer Remaining:   ${risk.remaining_buffer_minutes} min (min required: ${risk.min_transfer_minutes} min)`,
    `Risk Level:         ${risk.risk_level}`,
    '',
    `Assessment: ${risk.reason}`,
    `Next Step:  ${risk.recommended_action}`,
    '',
    'Notice: This MVP uses clearly labeled demo schedules unless a verified',
    'live railway-status API has been connected by the team.',
  ].join('\n');

  return {subject, body};
}

export function simulateFogDelayDrift(currentDelay: number, seedOffset: number): number {
  const step = ((currentDelay + seedOffset) % 13) - 4; // -4 to +8 min
  return Math.max(0, currentDelay + step);
}
