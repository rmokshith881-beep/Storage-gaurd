// Prefer unified API URL; fallback to legacy var for compatibility
const BASE_URL = (process.env.NEXT_PUBLIC_API_URL || process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000') + '/irrigation';

export interface Field {
  id: string;
  name: string;
  area: string;
  crop: string;
  stage: string;
  location: string;
}

export interface WaterMetrics {
  totalWaterUsed: number;
  efficiencyRate: number;
  costSavings: number;
  soilMoisture: number;
  comparisonText: string;
  status: string;
}

export interface WeatherData {
  current: {
    temperature: number;
    humidity: number;
    rainProbability: number;
  };
  forecast: Array<{
    date: string;
    temperature: number;
    humidity: number;
    rainProbability: number;
  }>;
}

export interface IrrigationService {
  id: string;
  title: string;
  titleTelugu: string;
  description: string;
  descriptionTelugu: string;
  duration: string;
  price: {
    amount: number;
    currency: string;
  };
  available: boolean;
}

export interface ExpertInfo {
  count: number;
  nearestDistance: {
    value: number;
    unit: string;
  };
  availability: boolean;
}

export interface IrrigationScheduleItem {
  id: string;
  plot_id: string;
  startTime: string;
  duration: {
    value: number;
    unit: string;
  };
  waterAmount: {
    value: number;
    unit: string;
  };
  method: string;
  status: 'scheduled' | 'in-progress' | 'completed' | 'cancelled';
  day_name?: string;
  llm_analysis?: string;
  ml_confidence?: number;
}

class AquaGuideAPI {
  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    try {
      const farmerId = typeof window !== 'undefined' ? localStorage.getItem('farmer_id') : null;
      
      if (!farmerId) {
        throw new Error('Farmer ID not found. Please log in again.');
      }
      
      const response = await fetch(`${BASE_URL}/${endpoint}`, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          'X-Farmer-Id': farmerId,
          ...options.headers,
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('AquaGuide API Error:', error);
      throw error;
    }
  }

  async getFields(): Promise<Field[]> {
    // Call the irrigation fields endpoint
    const farmerId = typeof window !== 'undefined' ? localStorage.getItem('farmer_id') : null;
    
    if (!farmerId) {
      throw new Error('Farmer ID not found. Please log in again.');
    }
    
    const response = await fetch(`${BASE_URL}/fields`, {
      headers: {
        'Content-Type': 'application/json',
        'X-Farmer-Id': farmerId,
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const plots = await response.json();
    
    // Transform plots data to match the expected Field interface
    return plots.map((plot: any) => ({
      id: plot.id?.toString() || 'unknown',
      name: plot.name || plot.plot_name || `Plot ${plot.id}`,
      area: plot.area?.toString() || '0',
      crop: plot.crop || 'Unknown',
      stage: plot.season || 'Unknown',
      location: plot.location || 'Unknown'
    }));
  }

  async getWaterMetrics(fieldId: string): Promise<WaterMetrics> {
    // Call the irrigation dashboard endpoint
    const farmerId = typeof window !== 'undefined' ? localStorage.getItem('farmer_id') : null;
    
    if (!farmerId) {
      throw new Error('Farmer ID not found. Please log in again.');
    }
    
    const response = await fetch(`${BASE_URL}/dashboard/${fieldId}`, {
      headers: {
        'Content-Type': 'application/json',
        'X-Farmer-Id': farmerId,
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    
    // Backend returns flat structure directly matching DashboardMetrics
    return {
      totalWaterUsed: data.totalWaterUsed || 0,
      efficiencyRate: data.efficiencyRate || 0,
      costSavings: data.costSavings || 0,
      soilMoisture: data.soilMoisture || 0,
      comparisonText: data.comparisonText || 'stable',
      status: data.status || 'optimal'
    };
  }

  async getWeatherData(fieldId: string): Promise<WeatherData> {
  return this.request<WeatherData>(`weather/${fieldId}`);
  }

  async getServices(): Promise<IrrigationService[]> {
    return this.request<IrrigationService[]>('services');
  }

  async getExpertInfo(location: string): Promise<ExpertInfo> {
    return this.request<ExpertInfo>(`experts/${encodeURIComponent(location)}`);
  }

  async getIrrigationSchedule(plotId: string): Promise<IrrigationScheduleItem[]> {
    try {
      console.log('🚀 API: Fetching irrigation schedule for plot ID:', plotId);
  const url = `${BASE_URL}/schedules/${plotId}`;
      console.log('🌐 API: Making request to:', url);
      
  const farmerId = typeof window !== 'undefined' ? localStorage.getItem('farmer_id') : null;
      
      if (!farmerId) {
        throw new Error('Farmer ID not found. Please log in again.');
      }
      
    const response = await fetch(url, {
        headers: {
          'Content-Type': 'application/json',
    'X-Farmer-Id': farmerId,
        },
      });
      
      console.log('📡 API: Response status:', response.status);
      console.log('📡 API: Response headers:', Object.fromEntries(response.headers.entries()));
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ API: HTTP error!', { status: response.status, statusText: response.statusText, body: errorText });
        throw new Error(`HTTP error! status: ${response.status} - ${errorText}`);
      }
      
      const data = await response.json();
      console.log('📦 API: Raw schedule response:', data);
      console.log('📊 API: Response type:', typeof data, 'Array?', Array.isArray(data), 'Length:', data?.length);
      
      // Transform backend response to frontend format
      // Backend returns array directly, not wrapped in 'value' field
      return data?.map((item: any) => ({
        id: item.id,
        plot_id: item.plot_id || plotId,
        startTime: item.startTime,
        duration: item.duration,
        waterAmount: item.waterAmount,
        method: item.method || 'Sprinkler',
        status: item.status,
        day_name: item.day_name,
        llm_analysis: item.llm_analysis,
        ml_confidence: item.ml_confidence
      })) || [];
    } catch (error) {
      console.error('Error fetching irrigation schedule:', error);
      throw error;
    }
  }
}

export const aquaGuideAPI = new AquaGuideAPI();