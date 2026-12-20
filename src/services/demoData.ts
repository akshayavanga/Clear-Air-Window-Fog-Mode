import {AlertRecord, Journey} from '../types/fogMode';
import {buildAlertMessage, calculateConnectionRisk} from './riskEngine';

const SEED_TIME = '2026-12-20T06:00:00Z';

function makeDemoJourney(
  raw: Omit<Journey, 'risk' | 'updated_at'>,
): Journey {
  const risk = calculateConnectionRisk({
    scheduled_arrival: raw.scheduled_arrival,
    connecting_departure: raw.connecting_departure,
    incoming_delay_minutes: raw.incoming_delay_minutes,
    min_transfer_minutes: raw.min_transfer_minutes,
    fog_mode_enabled: raw.fog_mode_enabled,
    fog_buffer_minutes: raw.fog_buffer_minutes,
  });

  return {
    ...raw,
    updated_at: SEED_TIME,
    risk,
  };
}

export function createInitialDemoJourneys(): Journey[] {
  return [
    makeDemoJourney({
      journey_id: 'DEMO-101',
      passenger_name: 'Demo Passenger A',
      alert_email: 'demo-alerts@example.com',
      origin_station: 'New Delhi (NDLS)',
      hub_station: 'Kanpur Central (CNB)',
      destination_station: 'Varanasi Jn (BSB)',
      inbound_train_number: '12420',
      inbound_train_name: 'Gomti Express (Demo)',
      connecting_train_number: '22436',
      connecting_train_name: 'Vande Bharat Link (Demo)',
      scheduled_arrival: '2026-12-21T07:15',
      connecting_departure: '2026-12-21T08:10',
      incoming_delay_minutes: 48,
      min_transfer_minutes: 15,
      fog_mode_enabled: true,
      fog_buffer_minutes: 10,
      data_source: 'DEMO_DATA',
    }),
    makeDemoJourney({
      journey_id: 'DEMO-102',
      passenger_name: 'Demo Passenger B',
      alert_email: 'demo-alerts@example.com',
      origin_station: 'Amritsar Jn (ASR)',
      hub_station: 'Ambala Cantt (UMB)',
      destination_station: 'Chandigarh (CDG)',
      inbound_train_number: '12014',
      inbound_train_name: 'Shatabdi Express (Demo)',
      connecting_train_number: '12925',
      connecting_train_name: 'Paschim Connector (Demo)',
      scheduled_arrival: '2026-12-21T09:05',
      connecting_departure: '2026-12-21T10:15',
      incoming_delay_minutes: 38,
      min_transfer_minutes: 15,
      fog_mode_enabled: true,
      fog_buffer_minutes: 10,
      data_source: 'DEMO_DATA',
    }),
    makeDemoJourney({
      journey_id: 'DEMO-103',
      passenger_name: 'Demo Passenger C',
      alert_email: 'demo-alerts@example.com',
      origin_station: 'Agra Cantt (AGC)',
      hub_station: 'Jhansi Jn (VGLJ)',
      destination_station: 'Bhopal Jn (BPL)',
      inbound_train_number: '12002',
      inbound_train_name: 'Winter Corridor Exp (Demo)',
      connecting_train_number: '12628',
      connecting_train_name: 'Karnataka Express (Demo)',
      scheduled_arrival: '2026-12-21T10:40',
      connecting_departure: '2026-12-21T12:15',
      incoming_delay_minutes: 20,
      min_transfer_minutes: 15,
      fog_mode_enabled: true,
      fog_buffer_minutes: 10,
      data_source: 'DEMO_DATA',
    }),
    makeDemoJourney({
      journey_id: 'DEMO-104',
      passenger_name: 'Demo Passenger D',
      alert_email: 'demo-alerts@example.com',
      origin_station: 'Lucknow NR (LKO)',
      hub_station: 'Moradabad (MB)',
      destination_station: 'Dehradun (DDN)',
      inbound_train_number: '12327',
      inbound_train_name: 'Upasana Express (Demo)',
      connecting_train_number: '14113',
      connecting_train_name: 'Link Express (Demo)',
      scheduled_arrival: '2026-12-21T06:20',
      connecting_departure: '2026-12-21T07:05',
      incoming_delay_minutes: 55,
      min_transfer_minutes: 15,
      fog_mode_enabled: true,
      fog_buffer_minutes: 10,
      data_source: 'DEMO_DATA',
    }),
  ];
}

export function createInitialDemoAlerts(journeys: Journey[]): AlertRecord[] {
  return journeys
    .filter((journey) => journey.risk.should_alert)
    .map((journey, index) => {
      const msg = buildAlertMessage(journey, journey.risk);
      return {
        alert_id: `ALT-DEMO-0${index + 1}`,
        journey_id: journey.journey_id,
        risk_level: journey.risk.risk_level,
        subject: msg.subject,
        body: msg.body,
        recipient_email: journey.alert_email,
        delivery_status: 'SIMULATED_LOCAL_SNS',
        trigger_source: 'SCHEDULER_DEMO',
        sent_at: SEED_TIME,
      };
    });
}
