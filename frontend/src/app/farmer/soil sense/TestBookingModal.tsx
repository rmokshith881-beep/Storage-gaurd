'use client';

import { useState, useEffect } from 'react';

// API Configuration
const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000';

// Helper function to get authentication token from tab-isolated sessionStorage (tagged)
const getAuthToken = (): string | null => {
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

interface AgriPilot {
  id: string;
  name: string;
  rating: number;
  availability: 'available' | 'busy' | 'offline';
}

interface TestBookingModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function TestBookingModal({ isOpen, onClose }: TestBookingModalProps) {
  // Test hooks inside component
  const [availableAgriPilots, setAvailableAgriPilots] = useState<AgriPilot[]>([]);
  const [pilotsLoading, setPilotsLoading] = useState(false);
  const [pilotsError, setPilotsError] = useState<string | null>(null);

  // Fetch AgriPilots from API
  const fetchAgriPilots = async () => {
    try {
      setPilotsLoading(true);
      setPilotsError(null);
      
      const token = getAuthToken();
      if (!token) {
        throw new Error('Authentication token not found');
      }

      const response = await fetch(`${API_BASE_URL}/admin/agri-copilots`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch AgriPilots: ${response.status}`);
      }

      const data = await response.json();
      console.log('📡 Fetched AgriPilots from API:', data);

      // Transform API data
      const pilots: AgriPilot[] = Array.isArray(data) ? data.map((pilot: any) => ({
        id: pilot.id || `pilot-${Date.now()}`,
        name: pilot.name || pilot.full_name || 'Expert',
        rating: pilot.rating || 4.5,
        availability: pilot.availability || 'available'
      })) : [];

      setAvailableAgriPilots(pilots);
      
    } catch (error: any) {
      console.error('❌ Error fetching AgriPilots:', error);
      setPilotsError(error.message || 'Failed to fetch AgriPilots');
      setAvailableAgriPilots([]);
    } finally {
      setPilotsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && availableAgriPilots.length === 0 && !pilotsLoading) {
      fetchAgriPilots();
    }
  }, [isOpen, availableAgriPilots.length, pilotsLoading]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white p-6 rounded-lg max-w-md w-full">
        <h2 className="text-xl font-bold mb-4">Test AgriPilots</h2>
        
        {pilotsLoading ? (
          <p>Loading...</p>
        ) : pilotsError ? (
          <p className="text-red-500">Error: {pilotsError}</p>
        ) : (
          <div>
            <p>Found {availableAgriPilots.length} pilots</p>
            {availableAgriPilots.map((pilot) => (
              <div key={pilot.id} className="border p-2 mb-2">
                <p><strong>{pilot.name}</strong></p>
                <p>Rating: {pilot.rating}</p>
                <p>Status: {pilot.availability}</p>
              </div>
            ))}
          </div>
        )}
        
        <button 
          onClick={onClose}
          className="mt-4 px-4 py-2 bg-blue-500 text-white rounded"
        >
          Close
        </button>
      </div>
    </div>
  );
}