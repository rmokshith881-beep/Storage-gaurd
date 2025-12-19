// Authentication debug utility for soil sense module
import { isAuthenticated, getAuthToken } from './apiUtils';

export const debugAuth = () => {
  console.log('🔍 Authentication Debug Info:');
  console.log('- Is Authenticated:', isAuthenticated());
  console.log('- Token exists:', !!getAuthToken());
  
  const token = getAuthToken();
  if (token) {
    console.log('- Token length:', token.length);
    console.log('- Token preview:', token.substring(0, 20) + '...');
    
    // Try to decode JWT to check expiration (basic check)
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      console.log('- Token payload:', payload);
      if (payload.exp) {
        const expirationDate = new Date(payload.exp * 1000);
        const now = new Date();
        console.log('- Token expires:', expirationDate);
        console.log('- Token expired:', expirationDate < now);
      }
    } catch (e) {
      console.log('- Token decode error:', e);
    }
  } else {
    console.log('- No token found in sessionStorage');
    console.log('- Available sessionStorage keys:', Object.keys(sessionStorage));
  }
};

export const testApiCall = async () => {
  console.log('🧪 Testing API call to /soil-sense/plots');
  
  try {
    const token = getAuthToken();
    if (!token) {
      console.error('❌ No authentication token found');
      return;
    }

    const response = await fetch('http://localhost:8000/soil-sense/plots', {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      }
    });

    console.log('📡 Response status:', response.status);
    console.log('📡 Response headers:', Object.fromEntries(response.headers.entries()));

    if (response.ok) {
      const data = await response.json();
      console.log('✅ API call successful:', data);
    } else {
      const errorText = await response.text();
      console.error('❌ API call failed:', errorText);
    }
  } catch (error) {
    console.error('❌ Network error:', error);
  }
};

// Add to window object for easy debugging in browser console
if (typeof window !== 'undefined') {
  (window as any).debugAuth = debugAuth;
  (window as any).testApiCall = testApiCall;
}