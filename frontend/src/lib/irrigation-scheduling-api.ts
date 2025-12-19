// Irrigation Scheduling API Types and Functions

export interface IrrigationEvent {
  id: string;
  field_id: string;
  field_name: string;
  scheduled_time: string;
  duration_minutes: number;
  water_amount: number;
  method: string;
  status: 'scheduled' | 'active' | 'completed' | 'cancelled';
  sensor_data: {
    soil_moisture: number;
    temperature: number;
    humidity: number;
  };
  created_at?: string;
  updated_at?: string;
}

export interface ETData {
  reference_et: number;
  crop_coefficient: number;
  crop_et: number;
  effective_rainfall: number;
  status: 'optimal' | 'normal' | 'low' | 'high';
  timestamp: string;
}

export interface SoilMoistureData {
  depth: string;
  moisture_percentage: number;
  status: 'Optimal' | 'Good' | 'Low' | 'Critical';
  timestamp: string;
}

export interface CropStageData {
  current_stage: string;
  water_requirement: {
    level: 'Low' | 'Medium' | 'High' | 'Very High';
    kc_range: string;
  };
  is_critical_period: boolean;
  days_in_stage: number;
  expected_duration: string;
  recommendations: string[];
}

export interface WaterUsageData {
  today_usage: number;
  target: number;
  remaining: number;
  percentage: number;
}

export interface CreateScheduleRequest {
  field_id: string;
  scheduling_mode: 'auto' | 'manual';
  preferences?: {
    preferred_time?: string;
    max_duration?: number;
    method?: string;
  };
}

export interface UpdateScheduleRequest {
  status?: 'scheduled' | 'active' | 'completed' | 'cancelled';
  scheduled_time?: string;
  duration_minutes?: number;
  water_amount?: number;
}

// Mock API functions (replace with actual API calls)
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export async function fetchIrrigationSchedules(fieldId: string): Promise<IrrigationEvent[]> {
  // Mock data - replace with actual API call
  return [
    {
      id: '1',
      field_id: fieldId,
      field_name: 'North Field',
      scheduled_time: new Date(Date.now() + 3600000).toISOString(),
      duration_minutes: 45,
      water_amount: 25,
      method: 'Drip',
      status: 'scheduled',
      sensor_data: {
        soil_moisture: 35,
        temperature: 28,
        humidity: 65
      }
    },
    {
      id: '2',
      field_id: fieldId,
      field_name: 'North Field',
      scheduled_time: new Date(Date.now() + 7200000).toISOString(),
      duration_minutes: 30,
      water_amount: 20,
      method: 'Drip',
      status: 'scheduled',
      sensor_data: {
        soil_moisture: 38,
        temperature: 30,
        humidity: 60
      }
    }
  ];
}

export async function fetchETData(fieldId: string): Promise<ETData> {
  // Mock data - replace with actual API call
  return {
    reference_et: 5.2,
    crop_coefficient: 1.15,
    crop_et: 5.98,
    effective_rainfall: 0,
    status: 'normal',
    timestamp: new Date().toISOString()
  };
}

export async function fetchSoilMoisture(fieldId: string): Promise<SoilMoistureData[]> {
  // Mock data - replace with actual API call
  return [
    {
      depth: '0-15 cm',
      moisture_percentage: 42,
      status: 'Optimal',
      timestamp: new Date().toISOString()
    },
    {
      depth: '15-30 cm',
      moisture_percentage: 38,
      status: 'Good',
      timestamp: new Date().toISOString()
    },
    {
      depth: '30-60 cm',
      moisture_percentage: 35,
      status: 'Good',
      timestamp: new Date().toISOString()
    }
  ];
}

export async function fetchCropStage(fieldId: string): Promise<CropStageData> {
  // Mock data - replace with actual API call
  return {
    current_stage: 'Flowering',
    water_requirement: {
      level: 'High',
      kc_range: '1.10-1.20'
    },
    is_critical_period: true,
    days_in_stage: 12,
    expected_duration: '25-30 days',
    recommendations: [
      'Maintain consistent soil moisture',
      'Avoid water stress during flowering',
      'Monitor for signs of drought stress'
    ]
  };
}

export async function fetchWaterUsage(fieldId: string): Promise<WaterUsageData> {
  // Mock data - replace with actual API call
  const todayUsage = 1250;
  const target = 2000;
  return {
    today_usage: todayUsage,
    target: target,
    remaining: target - todayUsage,
    percentage: (todayUsage / target) * 100
  };
}

export async function createIrrigationSchedule(data: CreateScheduleRequest): Promise<IrrigationEvent> {
  // Mock implementation - replace with actual API call
  return {
    id: Date.now().toString(),
    field_id: data.field_id,
    field_name: 'Field',
    scheduled_time: new Date(Date.now() + 3600000).toISOString(),
    duration_minutes: data.preferences?.max_duration || 45,
    water_amount: 25,
    method: data.preferences?.method || 'Drip',
    status: 'scheduled',
    sensor_data: {
      soil_moisture: 35,
      temperature: 28,
      humidity: 65
    }
  };
}

export async function updateIrrigationSchedule(
  scheduleId: string,
  data: UpdateScheduleRequest
): Promise<IrrigationEvent> {
  // Mock implementation - replace with actual API call
  return {
    id: scheduleId,
    field_id: 'field-1',
    field_name: 'Field',
    scheduled_time: data.scheduled_time || new Date().toISOString(),
    duration_minutes: data.duration_minutes || 45,
    water_amount: data.water_amount || 25,
    method: 'Drip',
    status: data.status || 'scheduled',
    sensor_data: {
      soil_moisture: 35,
      temperature: 28,
      humidity: 65
    }
  };
}
