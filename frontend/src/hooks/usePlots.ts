// Custom hook for plots management with API integration
import { useState, useEffect } from 'react';
import { getAuthToken, getUser } from '@/lib/auth';

export interface Plot {
  id: string;
  name: string;
  area: number | string;
  coordinates: [number, number][];
  owner: string;
  status: 'available' | 'leased' | 'pending' | 'verified' | 'rejected' | 'approved' | 'pending_approval' | 'assign_agri_copilot';
  cropType?: string;
  // Additional properties expected by LandOnboarding component
  location: string;
  ownerName: string;
  surveyNo?: string;
  soilType?: string;
  cropHistory?: string[];
  // Additional API response fields
  passbookNumber?: string;
  totalExtent?: number;
  createdAt?: string;
  updatedAt?: string;
}

// API Response interface to match backend
interface APIPlotResponse {
  success: boolean;
  total_count: number;
  returned_count: number;
  skip: number;
  limit: number;
  plots: Plot[];
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000';

export function usePlots() {
  const [plots, setPlots] = useState<Plot[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  // Fetch plots from API
  const fetchPlots = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const token = getAuthToken();
      const user = getUser();
      
      if (!token || !user) {
        console.warn('⚠️ No authentication token or user found, attempting to get test token');
        
        // Try to get a test token for development
        try {
          const testResponse = await fetch(`${API_BASE_URL}/land-registration/debug-auth-test`);
          if (testResponse.ok) {
            const testData = await testResponse.json();
            if (testData.status === 'success') {
              console.log('🧪 Using test authentication:', testData.test_user);
              localStorage.setItem('access_token', testData.test_token);
              localStorage.setItem('user', JSON.stringify(testData.test_user));
              
              // Retry with test token
              const retryResponse = await fetch(`${API_BASE_URL}/land-registration/my-plots`, {
                method: 'GET',
                headers: {
                  'Authorization': `Bearer ${testData.test_token}`,
                  'Content-Type': 'application/json',
                },
              });
              
              if (retryResponse.ok) {
                const retryData: APIPlotResponse = await retryResponse.json();
                console.log('✅ Plots fetched successfully with test token:', retryData);
                
                if (retryData.success) {
                  setPlots(retryData.plots);
                  setLoading(false);
                  return;
                }
              }
            }
          }
        } catch (testError) {
          console.error('❌ Test token creation failed:', testError);
        }
        
        setError('Authentication required. Please login or use test mode.');
        setLoading(false);
        return;
      }

      console.log('👤 Current user:', user.email, 'Role:', user.role);

      console.log('🔐 Using token:', token ? `${token.substring(0, 20)}...` : 'none');
      console.log('🌐 API URL:', `${API_BASE_URL}/land-registration/my-plots`);

      const response = await fetch(`${API_BASE_URL}/land-registration/my-plots`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      console.log('📡 Response status:', response.status);
      console.log('📡 Response headers:', Object.fromEntries(response.headers.entries()));

      if (!response.ok) {
        // Get error details from response
        let errorDetail = `HTTP ${response.status}`;
        try {
          const errorData = await response.text();
          console.error('❌ Error response body:', errorData);
          errorDetail = errorData;
        } catch (parseErr) {
          console.error('❌ Failed to parse error response');
        }

        if (response.status === 401) {
          setError('Authentication expired. Please login again.');
          return;
        } else if (response.status === 500) {
          setError('Server error occurred. The backend is being updated, please try refreshing in a moment.');
          return;
        }
        
        throw new Error(`Failed to fetch plots: ${response.status} - ${errorDetail}`);
      }

      const data: APIPlotResponse = await response.json();
      console.log('✅ Plots fetched successfully:', data);
      
      if (data.success) {
        setPlots(data.plots);
      } else {
        throw new Error('API returned success: false');
      }
      
    } catch (error) {
      console.error('❌ Error fetching plots:', error);
      
      // Try to get more detailed error information
      let errorMessage = 'Failed to fetch plots';
      if (error instanceof Error) {
        errorMessage = error.message;
      }
      
      // Test if the server is accessible at all
      try {
        const healthResponse = await fetch(`${API_BASE_URL}/land-registration/debug-health`);
        if (healthResponse.ok) {
          console.log('✅ Server is accessible - issue is with authentication or specific endpoint');
          errorMessage = 'Authentication or endpoint issue. Please try logging in again.';
        } else {
          console.log('⚠️ Server responded but with error status:', healthResponse.status);
          errorMessage = `Server error: ${healthResponse.status}`;
        }
      } catch (healthError) {
        console.log('❌ Server is not accessible:', healthError);
        errorMessage = 'Cannot connect to server. Please check if the backend is running.';
      }
      
      setError(errorMessage);
      
      // Fallback to empty array instead of mock data
      setPlots([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPlots();
  }, []);

  const addPlot = async (plot: Omit<Plot, 'id'>) => {
    // This would normally call the API to create a new plot
    // For now, just refetch all plots
    await fetchPlots();
  };

  const updatePlot = async (id: string, updates: Partial<Plot>) => {
    // This would normally call the API to update a plot
    // For now, just refetch all plots
    await fetchPlots();
  };

  const refetch = () => {
    setRetryCount(0); // Reset retry count
    fetchPlots();
  };

  const retryFetch = () => {
    if (retryCount < 3) {
      setRetryCount(prev => prev + 1);
      console.log(`🔄 Retrying fetch plots (attempt ${retryCount + 1}/3)`);
      setTimeout(() => fetchPlots(), 1000 * (retryCount + 1)); // Exponential backoff
    } else {
      setError('Failed to load plots after multiple attempts. Please check your connection and try again.');
    }
  };

  return { plots, loading, error, addPlot, updatePlot, refetch, fetchPlots, retryFetch, retryCount };
}