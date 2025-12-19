// API utility functions for soil sense module
const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000';

// Helper function to get authentication token from tab-isolated sessionStorage (tagged)
export const getAuthToken = (): string | null => {
  if (typeof window === 'undefined') return null;
  
  // First try tab-isolated token with tagged key format
  const tabId = sessionStorage.getItem('_agri_tab_id');
  if (tabId) {
    const expectedKey = `access_token__${tabId}`;
    const tabToken = sessionStorage.getItem(expectedKey);
    if (tabToken) {
      return tabToken;
    }
  }
  
  // Get tab ID for sessionStorage isolation
  const getTabId = (): string => {
    if (typeof window === 'undefined') return '';
    let tabId = sessionStorage.getItem('_agri_tab_id');
    if (!tabId) {
      tabId = `tab_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      sessionStorage.setItem('_agri_tab_id', tabId);
    }
    return tabId;
  };
  
  // Fallback to standard keys in sessionStorage only
  return (
    sessionStorage.getItem(`access_token__${getTabId()}`) ||
    sessionStorage.getItem('access_token') ||
    sessionStorage.getItem('token') ||
    sessionStorage.getItem('authToken')
  );
};

interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: any;
  signal?: AbortSignal;
  requireAuth?: boolean;
}

/**
 * Make an authenticated API request
 */
export const makeApiRequest = async (
  endpoint: string, 
  options: ApiRequestOptions = {}
): Promise<Response> => {
  const { 
    method = 'GET', 
    body, 
    signal, 
    requireAuth = true 
  } = options;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  // Add authentication header if required
  if (requireAuth) {
    const token = getAuthToken();
    if (!token) {
      throw new Error('Authentication token not found. Please log in again.');
    }
    headers['Authorization'] = `Bearer ${token}`;
  }

  const requestOptions: RequestInit = {
    method,
    headers,
    signal,
  };

  if (body && method !== 'GET') {
    requestOptions.body = JSON.stringify(body);
  }

  const url = `${API_BASE_URL}${endpoint}`;
  console.debug(`API Request: ${method} ${url}`);

  const response = await fetch(url, requestOptions);

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Authentication failed. Please log in again.');
    }
    throw new Error(`API request failed: ${response.status} ${response.statusText}`);
  }

  return response;
};

/**
 * Make an authenticated API request and return JSON data
 */
export const makeApiRequestJson = async <T = any>(
  endpoint: string, 
  options: ApiRequestOptions = {}
): Promise<T> => {
  const response = await makeApiRequest(endpoint, options);
  return response.json();
};

/**
 * Check if user is authenticated (has valid token)
 */
export const isAuthenticated = (): boolean => {
  const token = getAuthToken();
  return !!token;
};

/**
 * Clear authentication token (for logout)
 */
export const clearAuthToken = (): void => {
  // Clear from all possible sessionStorage locations
  const tabId = sessionStorage.getItem('_agri_tab_id');
  if (tabId) {
    sessionStorage.removeItem(`access_token__${tabId}`);
  }
  sessionStorage.removeItem('access_token');
  sessionStorage.removeItem('token');
  sessionStorage.removeItem('authToken');
  // Also remove tab ID to force fresh session
  sessionStorage.removeItem('_agri_tab_id');
};