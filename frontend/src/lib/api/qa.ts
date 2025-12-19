import { api } from '../axios';

// Dynamic Quality Assurance API helpers (no hardcoded or fallback data)

export interface Sample {
  id?: string;
  sample_number?: string;
  batch_id?: string;
  sample_type?: string;
  status?: string;
  collected_by?: string;
  collection_date?: string;
  chain_of_custody?: any[];
  tests?: any[]; // backend may not embed; kept generic
  [key: string]: any;
}

export interface SampleListResponse {
  samples: Sample[];
  total: number;
  page: number;
  size: number;
  pages: number;
}

export interface SampleAnalyticsResponse {
  total_samples?: number;
  samples_by_status?: Record<string, number>;
  samples_by_type?: Record<string, number>;
  metrics?: Record<string, any>;
  [key: string]: any;
}

// Fetch paginated samples with optional query params
export async function fetchSamples(params: Record<string, any> = {}): Promise<SampleListResponse> {
  const res = await api.get('/api/v1/samples/', { params });
  return res.data;
}

export async function fetchSampleAnalytics(params: Record<string, any> = {}): Promise<SampleAnalyticsResponse> {
  const res = await api.get('/api/v1/samples/analytics/summary', { params });
  return res.data;
}

export async function fetchSampleChainOfCustody(sampleId: string): Promise<any> {
  const res = await api.get(`/api/v1/samples/${sampleId}/chain-of-custody`);
  return res.data;
}

export async function createSample(sampleData: any): Promise<any> {
  const res = await api.post('/api/v1/samples/', sampleData);
  return res.data;
}

export async function assignTestsToSample(sampleId: string, testData: any): Promise<any> {
  const res = await api.post(`/api/v1/samples/${sampleId}/assign-tests`, testData);
  return res.data;
}

// Generic error shape passthrough
export function isEmpty(value: any): boolean {
  if (value == null) return true;
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === 'object') return Object.keys(value).length === 0;
  return false;
}
