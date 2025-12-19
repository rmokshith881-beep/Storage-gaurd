import { api } from '../axios';

// Document API helper functions (dynamic, no hardcoded data)

export interface RawDocument {
  id: string;
  name: string;
  document_type: string; // enum value
  status?: string; // ACTIVE / ARCHIVED etc
  file_size?: number;
  mime_type?: string;
  batch_id?: string | null;
  metadata?: Record<string, any> | null;
  created_at?: string;
  updated_at?: string;
  expiry_date?: string | null;
  [key: string]: any;
}

export interface DocumentListResponse {
  documents: RawDocument[];
  total: number;
  page: number;
  size: number;
  pages: number;
}

export interface DocumentStatsSummary {
  total: number;
  by_type: Record<string, number>;
  by_status: Record<string, number>;
  by_workflow: Record<string, number>;
  expiring_within_30_days: number;
  expired: number;
  generated_at: string;
}

// Fetch list of documents (supports query params for filters/pagination)
export async function fetchDocuments(params: Record<string, any> = {}): Promise<DocumentListResponse> {
  const res = await api.get('/api/v1/documents/', { params });
  return res.data;
}

// Fetch stats summary for dashboard counters
export async function fetchDocumentStats(): Promise<DocumentStatsSummary> {
  const res = await api.get('/api/v1/documents/stats/summary');
  return res.data;
}

// Transition workflow state
export async function transitionDocument(documentId: string, toState: string, reviewDueAt?: string): Promise<RawDocument> {
  const form = new FormData();
  form.append('to_state', toState);
  if (reviewDueAt) form.append('review_due_at', reviewDueAt);
  const res = await api.post(`/api/v1/documents/${documentId}/transition`, form, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });
  return res.data;
}

// Get a presigned URL (also increments download counter)
export async function getPresignedDocumentUrl(documentId: string, expiryHours: number = 1): Promise<{ url: string; expires_in_hours: number; generated_at: string; }> {
  const res = await api.get(`/api/v1/documents/${documentId}/url`, { params: { expiry_hours: expiryHours } });
  return res.data;
}

// Direct file download (returns blob). Prefer presigned for large files.
export async function downloadDocument(documentId: string, decrypt: boolean = true): Promise<Blob> {
  const res = await api.get(`/api/v1/documents/${documentId}/download`, {
    params: { decrypt },
    responseType: 'blob'
  });
  return res.data;
}

// Helper: format file size
export function formatFileSize(bytes?: number): string {
  if (bytes == null) return '—';
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(2)} MB`;
  return `${(mb / 1024).toFixed(2)} GB`;
}

// Derive display status from workflow metadata
export function deriveWorkflowStatus(doc: RawDocument): string {
  const wf = (doc.metadata || {}).workflow_state || 'draft';
  switch (wf) {
    case 'draft': return 'Draft';
    case 'in_review': return 'Under Review';
    case 'approved': return 'Active';
    case 'obsolete': return 'Obsolete';
    default: return wf;
  }
}

export function getDownloadCount(doc: RawDocument): number {
  return parseInt(((doc.metadata || {}).download_count || 0) as any, 10) || 0;
}

export function getVersion(doc: RawDocument): number {
  return parseInt(((doc.metadata || {}).version || 1) as any, 10) || 1;
}

export function getOwnerId(doc: RawDocument): string {
  return (doc.metadata || {}).owner_id || '—';
}

export function getReviewDue(doc: RawDocument): string {
  return (doc.metadata || {}).review_due_at || '—';
}

export function getApprovedAt(doc: RawDocument): string {
  return (doc.metadata || {}).approved_at || '—';
}
