// Custom hook for AquaGuide data management
import { useState, useEffect } from 'react';

export interface AquaGuideData {
  schedules: any[];
  equipment: any[];
  alerts: any[];
  compliance: any[];
  fields: any[];
  waterMetrics: any;
  weather: any;
  services: any[];
  experts: {
    list: any[];
    count: number;
    availability: boolean;
    nearestDistance: { value: number; unit: string };
  };
  schedule: any[];
}

// 🔑 Helper: Get tab-isolated auth token
const getAuthToken = (): string | null => {
  if (typeof window === 'undefined') return null;
  let tabId = sessionStorage.getItem('_agri_tab_id');
  if (!tabId) {
    tabId = `tab_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    sessionStorage.setItem('_agri_tab_id', tabId);
  }
  let token = sessionStorage.getItem(`access_token__${tabId}`);
  if (!token) token = sessionStorage.getItem('access_token');
  return token ? `Bearer ${token}` : null;
};

// 👤 Helper: Get user ID with priority order
const resolveUserId = (): string | null => {
  if (typeof window === 'undefined') return null;
  let tabId = sessionStorage.getItem('_agri_tab_id');
  if (!tabId) {
    tabId = `tab_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    sessionStorage.setItem('_agri_tab_id', tabId);
  }
  
  // Priority 1: Check user__${tabId} tagged object
  const taggedUser = sessionStorage.getItem(`user__${tabId}`);
  if (taggedUser) {
    try {
      const user = JSON.parse(taggedUser);
      if (user?.id) return user.id;
    } catch {}
  }
  
  // Priority 2: Check direct id key
  const directId = sessionStorage.getItem('id');
  if (directId) return directId;
  
  // Priority 3: Check user object
  const userObj = sessionStorage.getItem('user');
  if (userObj) {
    try {
      const user = JSON.parse(userObj);
      if (user?.id) return user.id;
    } catch {}
  }
  
  // Priority 4: Try to decode JWT token
  const token = sessionStorage.getItem(`access_token__${tabId}`) || sessionStorage.getItem('access_token');
  if (token) {
    try {
      const decoded = JSON.parse(atob(token.split('.')[1]));
      if (decoded?.sub) return decoded.sub;
      if (decoded?.user_id) return decoded.user_id;
    } catch {}
  }
  
  return null;
};

export function useAquaGuideData(selectedField?: string, location?: string) {
  const [data, setData] = useState<AquaGuideData>({
    schedules: [],
    equipment: [],
    alerts: [],
    compliance: [],
    fields: [],
    waterMetrics: null,
    weather: null,
    services: [],
    experts: {
      list: [],
      count: 0,
      availability: false,
      nearestDistance: { value: 0, unit: 'km' }
    },
    schedule: []
  });
  const [loading, setLoading] = useState({
    waterMetrics: false,
    weather: false,
    schedule: false,
    experts: false
  });
  const [error, setError] = useState({
    waterMetrics: null as string | null,
    weather: null as string | null,
    schedule: null as string | null,
    experts: null as string | null
  });

  const refetch = () => {
    // Trigger data refetch
    setLoading({
      waterMetrics: true,
      weather: true,
      schedule: true,
      experts: true
    });
    setTimeout(() => {
      setLoading({
        waterMetrics: false,
        weather: false,
        schedule: false,
        experts: false
      });
    }, 1000);
  };

  // 📡 Fetch data ONLY when a field is selected
  useEffect(() => {
    if (!selectedField) {
      console.log('[useAquaGuideData] ℹ️ No field selected, skipping data fetch');
      return;
    }

    const fetchAquaGuideData = async () => {
      try {
        console.log(`[useAquaGuideData] 🚀 Fetching data for field: ${selectedField}`);
        
        const token = getAuthToken();
        const userId = resolveUserId();
        
        if (!token) {
          console.warn('[useAquaGuideData] ⚠️ No auth token available');
          return;
        }

        const headers = {
          'Authorization': token,
          'X-Farmer-Id': userId || '',
          'Content-Type': 'application/json'
        };

        // Set loading states
        setLoading({
          waterMetrics: true,
          weather: true,
          schedule: true,
          experts: true
        });

        // 🌊 Fetch dashboard metrics (includes water metrics & schedule)
        console.log('[useAquaGuideData] 📊 Calling /irrigation/dashboard/{field_id}...');
        try {
          const dashboardRes = await fetch(
            `http://localhost:8000/irrigation/dashboard/${selectedField}`,
            { headers, method: 'GET' }
          );
          
          if (dashboardRes.ok) {
            const dashboardData = await dashboardRes.json();
            console.log('[useAquaGuideData] ✅ Dashboard data received:', dashboardData);
            
            // Extract water metrics from dashboard
            setData(prev => ({
              ...prev,
              waterMetrics: {
                totalUsage: { value: dashboardData.totalWaterUsed, unit: 'L' },
                efficiencyRate: { value: dashboardData.efficiencyRate },
                costSavings: { value: dashboardData.costSavings, currency: '₹' },
                soilMoisture: { value: dashboardData.soilMoisture }
              }
            }));
          } else {
            console.warn('[useAquaGuideData] ⚠️ Dashboard API error:', dashboardRes.status);
            setError(prev => ({ ...prev, waterMetrics: `API Error: ${dashboardRes.status}` }));
          }
        } catch (err) {
          console.error('[useAquaGuideData] ❌ Dashboard fetch error:', err);
          setError(prev => ({ ...prev, waterMetrics: String(err) }));
        }

        // 🌤️ Fetch weather from /irrigation/weather/{field_id}
        console.log('[useAquaGuideData] 🌤️ Calling /irrigation/weather/{field_id}...');
        try {
          const weatherRes = await fetch(
            `http://localhost:8000/irrigation/weather/${selectedField}`,
            { headers, method: 'GET' }
          );
          
          if (weatherRes.ok) {
            const weatherData = await weatherRes.json();
            console.log('[useAquaGuideData] ✅ Weather data received:', weatherData);
            
            setData(prev => ({
              ...prev,
              weather: weatherData || null
            }));
          } else {
            console.warn('[useAquaGuideData] ⚠️ Weather API error:', weatherRes.status);
            setError(prev => ({ ...prev, weather: `API Error: ${weatherRes.status}` }));
          }
        } catch (err) {
          console.error('[useAquaGuideData] ❌ Weather fetch error:', err);
          setError(prev => ({ ...prev, weather: String(err) }));
        }

        // 🌾 Fetch irrigation schedules from /irrigation/schedules/{field_id}
        console.log('[useAquaGuideData] 📅 Calling /irrigation/schedules/{field_id}...');
        try {
          const schedulesRes = await fetch(
            `http://localhost:8000/irrigation/schedules/${selectedField}`,
            { headers, method: 'GET' }
          );
          
          if (schedulesRes.ok) {
            const schedulesData = await schedulesRes.json();
            console.log('[useAquaGuideData] ✅ Schedules data received:', schedulesData);
            
            // Backend returns {schedules: [...], total: n, plotName: ..., crop: ...}
            const scheduleArray = schedulesData.schedules || [];
            
            // Parse schedule data into the expected format
            const parsedSchedules = scheduleArray.map((s: any) => {
              const scheduleDate = s.date ? new Date(s.date) : new Date();
              const isToday = scheduleDate.toDateString() === new Date().toDateString();
              const isTomorrow = scheduleDate.toDateString() === new Date(Date.now() + 86400000).toDateString();
              
              return {
                day: isToday ? 'Today' : isTomorrow ? 'Tomorrow' : scheduleDate.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' }),
                time: scheduleDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
                duration: s.duration ? `${s.duration} mins` : '60 mins',
                amount: s.waterAmount ? `${Math.round(s.waterAmount)}L` : 'N/A',
                status: s.status || 'pending',
                executedAt: s.executedAt,
                actualWaterAmount: s.actualWaterAmount
              };
            });
            
            console.log('[useAquaGuideData] 📊 Parsed schedules:', parsedSchedules);
            
            setData(prev => ({
              ...prev,
              schedule: parsedSchedules
            }));
          } else {
            console.warn('[useAquaGuideData] ⚠️ Schedules API error:', schedulesRes.status);
            setError(prev => ({ ...prev, schedule: `API Error: ${schedulesRes.status}` }));
          }
        } catch (err) {
          console.error('[useAquaGuideData] ❌ Schedules fetch error:', err);
          setError(prev => ({ ...prev, schedule: String(err) }));
        }

        // Clear loading states
        setLoading({
          waterMetrics: false,
          weather: false,
          schedule: false,
          experts: false
        });

      } catch (err) {
        console.error('[useAquaGuideData] ❌ Unexpected error:', err);
        setLoading({
          waterMetrics: false,
          weather: false,
          schedule: false,
          experts: false
        });
      }
    };

    fetchAquaGuideData();
  }, [selectedField, location]);

  return { data, loading, error, setData, refetch };
}