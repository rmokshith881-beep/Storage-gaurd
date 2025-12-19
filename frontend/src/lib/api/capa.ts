import { api } from '../axios';

// CAPA API helper functions (dynamic, no hardcoded data)

export interface CAPA {
  id: string;
  capa_number?: string;
  title: string;
  description?: string;
  capa_type: string; // 'corrective' | 'preventive'
  priority: string; // 'high' | 'medium' | 'low'
  status: string; // CAPAStatus enum
  root_cause?: string;
  source?: string;
  assigned_to?: string;
  created_by?: string;
  due_date?: string;
  completion_date?: string;
  effectiveness_verified?: boolean;
  batch_id?: string | null;
  test_id?: string | null;
  created_at?: string;
  updated_at?: string;
  metadata?: Record<string, any>;
  [key: string]: any;
}

export interface CAPAListResponse {
  items: CAPA[];
  total: number;
  page: number;
  size: number;
  pages: number;
}

export interface CAPAStatsResponse {
  total: number;
  by_status: Record<string, number>;
  by_priority: Record<string, number>;
  by_type: Record<string, number>;
  avg_resolution_days?: number;
  effectiveness_rate?: number;
  overdue_count?: number;
  [key: string]: any;
}

// Fetch paginated CAPAs with optional filters
export async function fetchCAPAs(params: Record<string, any> = {}): Promise<CAPAListResponse> {
  const res = await api.get('/api/v1/capas/', { params });
  // Backend returns PaginatedResponse structure: { data: [...], pagination: {...} }
  return {
    items: res.data?.data || [],
    total: res.data?.pagination?.total || 0,
    page: res.data?.pagination?.page || 1,
    size: res.data?.pagination?.size || 50,
    pages: res.data?.pagination?.pages || 1
  };
}

// Fetch CAPA statistics
export async function fetchCAPAStats(): Promise<CAPAStatsResponse> {
  // Fetch CAPAs respecting backend's max size limit of 100
  // For accurate stats, you might want to create a dedicated backend endpoint
  const res = await api.get('/api/v1/capas/', { params: { page: 1, size: 100 } });
  const data = res.data?.data || [];
  const items: CAPA[] = Array.isArray(data) ? data : [];
  const total = res.data?.pagination?.total || items.length;
  
  const stats: CAPAStatsResponse = {
    total: total, // Use total from pagination if available
    by_status: {},
    by_priority: {},
    by_type: {},
    overdue_count: 0
  };

  const now = new Date();
  let totalResolutionDays = 0;
  let resolvedCount = 0;
  let effectiveCount = 0;

  items.forEach(capa => {
    // Status
    const status = capa.status || 'unknown';
    stats.by_status[status] = (stats.by_status[status] || 0) + 1;

    // Priority
    const priority = capa.priority || 'unknown';
    stats.by_priority[priority] = (stats.by_priority[priority] || 0) + 1;

    // Type
    const type = capa.capa_type || 'unknown';
    stats.by_type[type] = (stats.by_type[type] || 0) + 1;

    // Overdue
    if (capa.due_date && !capa.completion_date) {
      const dueDate = new Date(capa.due_date);
      if (dueDate < now) {
        stats.overdue_count! += 1;
      }
    }

    // Resolution time
    if (capa.completion_date && capa.created_at) {
      const created = new Date(capa.created_at);
      const completed = new Date(capa.completion_date);
      const days = Math.floor((completed.getTime() - created.getTime()) / (1000 * 60 * 60 * 24));
      totalResolutionDays += days;
      resolvedCount += 1;
    }

    // Effectiveness
    if (capa.effectiveness_verified) {
      effectiveCount += 1;
    }
  });

  if (resolvedCount > 0) {
    stats.avg_resolution_days = Math.round(totalResolutionDays / resolvedCount * 10) / 10;
  }

  if (items.length > 0) {
    stats.effectiveness_rate = Math.round((effectiveCount / items.length) * 1000) / 10;
  }

  return stats;
}

// Create a new CAPA
export async function createCAPA(data: Partial<CAPA>): Promise<CAPA> {
  const res = await api.post('/api/v1/capas/', data);
  // Backend returns ResponseModel[CAPAResponse] structure: { success, message, data }
  return res.data?.data || res.data;
}

// Update a CAPA
export async function updateCAPA(capaId: string, data: Partial<CAPA>): Promise<CAPA> {
  const res = await api.put(`/api/v1/capas/${capaId}`, data);
  return res.data?.data || res.data;
}

// Get single CAPA
export async function fetchCAPA(capaId: string): Promise<CAPA> {
  const res = await api.get(`/api/v1/capas/${capaId}`);
  return res.data?.data || res.data;
}
