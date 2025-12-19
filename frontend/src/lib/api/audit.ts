import { api } from '../axios';

// Audit API helper functions (dynamic, database-backed)

export interface Audit {
  id: string;
  audit_number?: string;
  title: string;
  description?: string;
  audit_type: string; // 'internal' | 'external' | 'surveillance' | 'certification'
  audit_standard?: string; // 'FSSAI', 'ISO 22000', etc.
  scope?: string;
  status: string; // 'scheduled' | 'in_progress' | 'completed' | 'cancelled'
  priority: string; // 'high' | 'medium' | 'low'
  scheduled_date: string;
  start_date?: string;
  completion_date?: string;
  lead_auditor?: string;
  audit_team?: string[];
  auditee_department?: string;
  findings_count?: number;
  non_conformities?: number;
  observations?: number;
  compliance_score?: number;
  report_url?: string;
  created_by?: string;
  created_at?: string;
  updated_at?: string;
  metadata?: Record<string, any>;
  [key: string]: any;
}

export interface AuditListResponse {
  items: Audit[];
  total: number;
  page: number;
  size: number;
  pages: number;
}

export interface AuditStatsResponse {
  total_audits: number;
  status_distribution: Record<string, number>;
  upcoming_count: number;
  average_compliance_score: number;
  total_findings: number;
  total_non_conformities: number;
  compliance_rate: number;
  [key: string]: any;
}

// Fetch paginated audits with optional filters
export async function fetchAudits(params: Record<string, any> = {}): Promise<AuditListResponse> {
  const res = await api.get('/api/v1/audits/', { params });
  // Backend returns PaginatedResponse structure: { data: [...], pagination: {...} }
  const responseData = res.data?.data || res.data;
  
  return {
    items: responseData.data || [],
    total: responseData.pagination?.total || 0,
    page: responseData.pagination?.page || 1,
    size: responseData.pagination?.size || 50,
    pages: responseData.pagination?.pages || 0
  };
}

// Fetch audit statistics
export async function fetchAuditStats(): Promise<AuditStatsResponse> {
  const res = await api.get('/api/v1/audits/stats', {
    params: { size: 100 }
  });
  // Backend returns ResponseModel[AuditStats] structure: { success, message, data }
  return res.data?.data || res.data;
}

// Get a single audit by ID
export async function fetchAuditById(id: string): Promise<Audit> {
  const res = await api.get(`/api/v1/audits/${id}`);
  return res.data?.data || res.data;
}

// Create a new audit
export async function createAudit(data: Partial<Audit>): Promise<Audit> {
  const res = await api.post('/api/v1/audits/', data);
  // Backend returns ResponseModel[AuditResponse] structure: { success, message, data }
  return res.data?.data || res.data;
}

// Update an existing audit
export async function updateAudit(id: string, data: Partial<Audit>): Promise<Audit> {
  const res = await api.put(`/api/v1/audits/${id}`, data);
  return res.data?.data || res.data;
}

// Delete an audit
export async function deleteAudit(id: string): Promise<void> {
  await api.delete(`/api/v1/audits/${id}`);
}

// Complete an audit with results
export async function completeAudit(
  id: string,
  data: {
    compliance_score: number;
    findings_count?: number;
    non_conformities?: number;
    observations?: number;
    report_url?: string;
  }
): Promise<Audit> {
  return updateAudit(id, {
    status: 'completed',
    completion_date: new Date().toISOString(),
    ...data
  });
}

// Start an audit (change status to in_progress)
export async function startAudit(id: string): Promise<Audit> {
  return updateAudit(id, {
    status: 'in_progress',
    start_date: new Date().toISOString()
  });
}

// Cancel an audit
export async function cancelAudit(id: string): Promise<Audit> {
  return updateAudit(id, {
    status: 'cancelled'
  });
}
