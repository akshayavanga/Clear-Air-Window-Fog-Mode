export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH';

export type DataSource = 'DEMO_DATA' | 'USER_ENTERED_DEMO';

export interface RiskResult {
  planned_connection_minutes: number;
  incoming_delay_minutes: number;
  estimated_arrival: string;
  remaining_buffer_minutes: number;
  min_transfer_minutes: number;
  fog_buffer_minutes: number;
  required_safe_minutes: number;
  risk_level: RiskLevel;
  reason: string;
  recommended_action: string;
  should_alert: boolean;
}

export interface Journey {
  journey_id: string;
  passenger_name: string;
  alert_email: string;
  origin_station: string;
  hub_station: string;
  destination_station: string;
  inbound_train_number: string;
  inbound_train_name: string;
  connecting_train_number: string;
  connecting_train_name: string;
  scheduled_arrival: string; // YYYY-MM-DDTHH:mm
  connecting_departure: string; // YYYY-MM-DDTHH:mm
  incoming_delay_minutes: number;
  min_transfer_minutes: number;
  fog_mode_enabled: boolean;
  fog_buffer_minutes: number;
  data_source: DataSource;
  updated_at: string;
  risk: RiskResult;
}

export interface JourneyFormInput {
  passenger_name: string;
  alert_email: string;
  origin_station: string;
  hub_station: string;
  destination_station: string;
  inbound_train_number: string;
  inbound_train_name: string;
  connecting_train_number: string;
  connecting_train_name: string;
  scheduled_arrival: string;
  connecting_departure: string;
  incoming_delay_minutes: number;
  min_transfer_minutes: number;
  fog_mode_enabled: boolean;
  fog_buffer_minutes: number;
}

export interface AlertRecord {
  alert_id: string;
  journey_id: string;
  risk_level: RiskLevel;
  subject: string;
  body: string;
  recipient_email: string;
  delivery_status: 'SIMULATED_LOCAL_SNS' | 'SENT_VIA_SNS';
  trigger_source: 'USER_SAVE' | 'DELAY_UPDATE' | 'SCHEDULER_DEMO';
  sent_at: string;
}

export type ActiveView = 'dashboard' | 'alerts' | 'architecture' | 'code';
