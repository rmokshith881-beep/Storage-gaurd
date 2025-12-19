// Custom hook for active leases management
import { useState, useEffect } from 'react';

// Helper function to get authentication token from tab-isolated sessionStorage
const getAuthToken = (): string | null => {
  if (typeof window === 'undefined') return null;
  
  // First try tab-isolated token with tagged key format
  const tabId = sessionStorage.getItem('_agri_tab_id');
  console.log("🔑 [useActiveLeases] Tab ID for token retrieval:", tabId);
  
  if (tabId) {
    // Build the exact key we're looking for
    const expectedKey = `access_token__${tabId}`;
    console.log("🔑 [useActiveLeases] Looking for key:", expectedKey);
    
    // Try the correct tab-isolated key format (double underscore)
    const tabToken = sessionStorage.getItem(expectedKey);
    console.log("🔑 [useActiveLeases] Tab-isolated access_token found:", tabToken ? "yes (✓)" : "no (✗)");
    
    if (tabToken) {
      console.log("🔑 [useActiveLeases] ✅ Successfully retrieved token from tab-isolated key!");
      return tabToken;
    }
    
    // Debug: Log all sessionStorage keys to understand structure
    console.log("🔑 [useActiveLeases] DEBUG - All sessionStorage keys with 'access_token':");
    for (let i = 0; i < sessionStorage.length; i++) {
      const key = sessionStorage.key(i);
      if (key && key.includes('access_token')) {
        console.log(`  ${key}: ${sessionStorage.getItem(key)?.substring(0, 20)}...`);
      }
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
  console.log("🔑 [useActiveLeases] Attempting token retrieval...");
  const fallbackToken = (
    sessionStorage.getItem(`access_token__${getTabId()}`) ||
    sessionStorage.getItem('access_token') ||
    sessionStorage.getItem('token') ||
    sessionStorage.getItem('authToken')
  );
  console.log("🔑 [useActiveLeases] Token found:", fallbackToken ? "yes (✓)" : "no");
  return fallbackToken;
};

export interface ActiveLease {
  id: string;
  plotId: string;
  plotName: string;
  plotSize: string;
  farmerName: string;
  leaseType: string;
  duration: string;
  startDate: string;
  endDate: string;
  rent: number;
  status: 'active' | 'expired' | 'pending_approval';
  monthlyPayment: string;
  revenueShare: string;
  tenant: string;
  landlord: string;
}

export function useActiveLeases() {
  const [leases, setLeases] = useState<ActiveLease[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchLeases = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = getAuthToken();
      const res = await fetch('http://localhost:8000/lease-management/active-leases', {
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        },
      });
      if (!res.ok) throw new Error('Failed to fetch active leases');
      const data = await res.json();
      // Map backend response to ActiveLease[]
      const mapped = (data.leases || []).map((lease: any) => ({
        id: lease.id,
        plotId: lease.plot_id,
        plotName: lease.plot_info?.plot_name || '',
        plotSize: lease.plot_info?.extent_area ? `${lease.plot_info.extent_area} acres` : '',
        farmerName: lease.lessee_name || '',
        leaseType: lease.lease_type || '',
        duration: lease.lease_duration || '',
        startDate: lease.start_date || '',
        endDate: lease.end_date || '',
        rent: lease.rent_amount || 0,
        status: lease.status || 'active',
        monthlyPayment: lease.rent_frequency || '',
        revenueShare: lease.revenue_share || '',
        tenant: lease.lessee_name || '',
        landlord: lease.lessor_name || '',
      }));
      setLeases(mapped);
    } catch (err: any) {
      setError(err.message || 'Unknown error');
      setLeases([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeases();
  }, []);

  const addLease = (lease: Omit<ActiveLease, 'id'>) => {
    const newLease = {
      ...lease,
      id: Date.now().toString()
    };
    setLeases(prev => [...prev, newLease]);
  };

  const updateLease = (id: string, updates: Partial<ActiveLease>) => {
    setLeases(prev => prev.map(lease => 
      lease.id === id ? { ...lease, ...updates } : lease
    ));
  };

  const deleteLease = (id: string) => {
    setLeases(prev => prev.filter(lease => lease.id !== id));
  };

  const refetch = () => {
    fetchLeases();
  };

  return { 
    leases, 
    loading, 
    error, 
    totalCount: leases.length,
    refetch,
    addLease, 
    updateLease, 
    deleteLease 
  };
}