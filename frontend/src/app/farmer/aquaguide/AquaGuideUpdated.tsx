
'use client';

import { useState, useMemo, useEffect } from 'react';
import { Button } from "../ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import { Progress } from "../ui/progress";
import { Badge } from "../ui/badge";
import Image from "next/image";
import { useRouter, usePathname } from "next/navigation";
import { 
  ArrowLeft, 
  ArrowRight, 
  Droplets, 
  Calendar, 
  Gauge, 
  PlayCircle,
  Zap, 
  Waves, 
  Filter,
  Video,
  AlertCircle
} from "lucide-react";

// Import components
import AgentVideoSection from "../AgentVideoSection";
import AgriChatAgent from "../AgriChatAgent";
import AgriAIPilotSidePeek from "../AgriAIPilotSidePeek"; 
import AgriPilotOnboarding from "../../components/AgriPilotOnboarding";

// Import the custom hook
import { useAquaGuideData } from '../../../hooks/useAquaGuideData';

// � Water Usage Chart Component
function WaterUsageChart({ fieldId }: { fieldId?: string }) {
  const [chartData, setChartData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!fieldId) return;

    const fetchChartData = async () => {
      setLoading(true);
      setError(null);

      try {
        const token = getAuthToken();
        const userId = resolveUserId();

        if (!token || !userId) {
          setError('Authentication required');
          return;
        }

        const response = await fetch(`http://localhost:8000/irrigation/analytics/${fieldId}`, {
          headers: {
            'Authorization': token,
            'X-Farmer-Id': userId,
            'Content-Type': 'application/json'
          }
        });

        if (response.ok) {
          const data = await response.json();
          console.log('[WaterUsageChart] 📊 Data received:', data);
          setChartData(data);
        } else {
          setError(`Failed to load chart data: ${response.status}`);
        }
      } catch (err) {
        setError('Error loading water usage data');
        console.error('[WaterUsageChart] Error:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchChartData();
    
    // Auto-refresh every 30 seconds for real-time updates
    const interval = setInterval(fetchChartData, 30000);
    return () => clearInterval(interval);
  }, [fieldId]);

  if (!fieldId) {
    return (
      <div className="h-64 bg-muted/30 rounded-lg border-2 border-dashed border-primary/30 flex items-center justify-center mb-6">
        <div className="text-center">
          <Droplets className="w-12 h-12 mx-auto mb-2 text-muted-foreground" />
          <p className="font-semibold text-muted-foreground">Select a plot to view water usage</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="h-64 bg-muted/30 rounded-lg border border-primary/20 flex items-center justify-center mb-6">
        <div className="text-center">
          <Droplets className="w-12 h-12 mx-auto mb-2 text-primary animate-pulse" />
          <p className="font-semibold">Loading water usage data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-64 bg-red-50 rounded-lg border border-red-200 flex items-center justify-center mb-6">
        <div className="text-center text-red-600">
          <AlertCircle className="w-12 h-12 mx-auto mb-2" />
          <p className="font-semibold">{error}</p>
        </div>
      </div>
    );
  }

  const weeklyData = chartData?.weeklyData || [];
  const maxWater = Math.max(...weeklyData.map((d: any) => d.water), 100);
  const totalWeekly = chartData?.totalWeeklyUsage || 0;

  return (
    <div className="mb-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <Waves className="w-5 h-5 text-primary" />
            Water Usage Analytics | నీటి వినియోగ విశ్లేషణ
          </h3>
          <p className="text-sm text-muted-foreground">Weekly consumption pattern</p>
        </div>
        <div className="text-right">
          <p className="text-2xl font-bold text-primary">{totalWeekly}L</p>
          <p className="text-xs text-muted-foreground">This week</p>
        </div>
      </div>
      
      <div className="bg-gradient-to-br from-primary/5 to-accent/5 rounded-lg border border-primary/20 p-6">
        <div className="flex items-end justify-between gap-2 h-48">
          {weeklyData.map((day: any, index: number) => {
            const height = maxWater > 0 ? (day.water / maxWater) * 100 : 0;
            const hasData = day.water > 0;
            const today = new Date().toLocaleDateString('en-US', { weekday: 'short' });
            const isToday = day.day === today;
            
            return (
              <div key={index} className="flex-1 flex flex-col items-center gap-2">
                <div className="relative w-full flex flex-col items-center justify-end h-40">
                  {hasData && (
                    <div className="absolute -top-6 text-xs font-semibold text-primary">
                      {Math.round(day.water)}L
                    </div>
                  )}
                  <div
                    className={`w-full rounded-t-lg transition-all duration-500 ${
                      hasData 
                        ? 'bg-gradient-to-t from-primary to-primary/70 hover:from-primary/90 hover:to-primary/80' 
                        : 'bg-muted/40'
                    }`}
                    style={{ height: `${Math.max(height, hasData ? 8 : 4)}%` }}
                  />
                </div>
                <div className={`text-xs font-medium px-2 py-0.5 rounded ${
                  isToday 
                    ? 'bg-primary text-white' 
                    : hasData 
                      ? 'text-primary' 
                      : 'text-muted-foreground'
                }`}>
                  {day.day}
                </div>
                {isToday && (
                  <div className="text-[9px] text-primary font-semibold">TODAY</div>
                )}
              </div>
            );
          })}
        </div>
        
        <div className="mt-4 pt-4 border-t border-primary/10 flex items-center justify-between text-xs text-muted-foreground">
          <span>📊 Real-time irrigation data</span>
          <span>Last 7 days</span>
        </div>
      </div>
    </div>
  );
}

// �🔑 Helper: Get tab-isolated auth token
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

interface AquaGuideProps {
  onSchedulingClick?: () => void;
  onEquipmentClick?: () => void;
  onAlertsClick?: () => void;
  onComplianceClick?: () => void;
}

export default function AquaGuide({
  onSchedulingClick,
  onEquipmentClick,
  onAlertsClick,
  onComplianceClick
}: AquaGuideProps = {}) {
  const router = useRouter();
  const pathname = usePathname();
  const [isOnboardingOpen, setIsOnboardingOpen] = useState(false);
  const [selectedField, setSelectedField] = useState<string>();
  const [userPlots, setUserPlots] = useState<any[]>([]);
  const [loadingPlots, setLoadingPlots] = useState(false);
  const [plotsError, setPlotsError] = useState<string | null>(null);

  // 🔐 Load user plots on component mount
  useEffect(() => {
    const loadUserPlots = async () => {
      try {
        setLoadingPlots(true);
        setPlotsError(null);

        if (typeof window === 'undefined') {
          setPlotsError('Window undefined');
          setLoadingPlots(false);
          return;
        }

        const token = getAuthToken();
        const userId = resolveUserId();

        console.log('[AquaGuide] 🔑 Loading user plots...');
        console.log('[AquaGuide] Token present:', !!token);
        console.log('[AquaGuide] User ID:', userId);

        if (!token) {
          setPlotsError('Authentication token not found. Please login again.');
          setLoadingPlots(false);
          return;
        }

        if (!userId) {
          setPlotsError('User ID not found. Please login again.');
          setLoadingPlots(false);
          return;
        }

        // 📡 Fetch user plots from API
        const response = await fetch(
          `http://localhost:8000/plots?user_id=${userId}`,
          {
            method: 'GET',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': token,
            },
          }
        );

        console.log('[AquaGuide] 📊 Plots API response status:', response.status);

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(
            errorData.detail || `Failed to fetch plots: ${response.statusText}`
          );
        }

        const plotsData = await response.json();
        console.log('[AquaGuide] ✅ Plots loaded:', plotsData);

        // Store plots in sessionStorage for persistence
        let tabId = sessionStorage.getItem('_agri_tab_id');
        if (!tabId) {
          tabId = `tab_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
          sessionStorage.setItem('_agri_tab_id', tabId);
        }
        
        // Parse response - API returns { status, count, plots }
        const plots = plotsData.plots || plotsData.data || [];
        sessionStorage.setItem(
          `user_plots__${tabId}`,
          JSON.stringify(plots)
        );

        setUserPlots(plots);

        // Restore previously selected field
        try {
          const cachedField = sessionStorage.getItem(`selected_field__${tabId}`);
          if (cachedField) {
            setSelectedField(cachedField);
            console.log('[AquaGuide] 📍 Restored selected field:', cachedField);
          }
        } catch {}
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'Failed to load plots';
        console.error('[AquaGuide] ❌ Error loading plots:', message);
        setPlotsError(message);

        // Fallback: Try to load from sessionStorage cache
        try {
          let tabId = sessionStorage.getItem('_agri_tab_id');
          if (!tabId) {
            tabId = `tab_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
            sessionStorage.setItem('_agri_tab_id', tabId);
          }
          const cachedPlots = sessionStorage.getItem(`user_plots__${tabId}`);
          if (cachedPlots) {
            setUserPlots(JSON.parse(cachedPlots));
            setPlotsError(null);
            console.log('[AquaGuide] ✅ Loaded plots from cache');
          }
        } catch (cacheError) {
          console.error('[AquaGuide] ❌ Cache fallback failed:', cacheError);
        }
      } finally {
        setLoadingPlots(false);
      }
    };

    loadUserPlots();
  }, []);
  
  const {
    data: {
      fields,
      waterMetrics,
      weather,
      services: aquaGuideServices,
      experts,
      schedule: irrigationSchedule
    },
    loading,
    error,
    refetch,
  } = useAquaGuideData(selectedField, "Warangal District");

  // Handle LLM call immediately after plot selection
  const callLLMForIrrigationAnalysis = async (fieldId: string) => {
    try {
      const token = getAuthToken();
      const userId = resolveUserId();
      
      if (!token) {
        console.warn('[AquaGuide] ⚠️ No auth token for LLM call');
        return;
      }

      console.log(`[AquaGuide] 🤖 Calling LLM for irrigation recommendation on field: ${fieldId}`);

      // Call the POST endpoint for irrigation recommendation (LLM analysis)
      const response = await fetch(
        `http://localhost:8000/irrigation/irrigation-recommendation/${fieldId}`,
        {
          method: 'POST',
          headers: {
            'Authorization': token,
            'X-Farmer-Id': userId || '',
            'Content-Type': 'application/json'
          }
        }
      );

      if (response.ok) {
        const llmData = await response.json();
        console.log('[AquaGuide] ✅ LLM irrigation recommendation received:', llmData);
        
        // Store LLM analysis in sessionStorage for later use
        let tabId = sessionStorage.getItem('_agri_tab_id');
        if (!tabId) {
          tabId = `tab_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
          sessionStorage.setItem('_agri_tab_id', tabId);
        }
        sessionStorage.setItem(
          `llm_recommendation__${tabId}__${fieldId}`,
          JSON.stringify(llmData)
        );
        return llmData;
      } else {
        const errorData = await response.json().catch(() => ({}));
        console.warn('[AquaGuide] ⚠️ LLM API error:', response.status, errorData);
      }
    } catch (error) {
      console.error('[AquaGuide] ❌ LLM call failed:', error);
    }
  };

  // Handle plot selection with sessionStorage
  const handlePlotSelect = async (value: string) => {
    if (!value) return;
    
    console.log('[AquaGuide] 📍 Plot selection started:', value);
    
    // 1. Save selected field
    setSelectedField(value);
    try {
      if (typeof window !== 'undefined') {
        let tabId = sessionStorage.getItem('_agri_tab_id');
        if (!tabId) {
          tabId = `tab_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
          sessionStorage.setItem('_agri_tab_id', tabId);
        }
        sessionStorage.setItem(`selected_field__${tabId}`, value);
        console.log('[AquaGuide] 📍 Selected field saved:', value);
      }
    } catch (error) {
      console.error('[AquaGuide] ❌ Error saving selected field:', error);
    }

    // 2. Call LLM immediately
    await callLLMForIrrigationAnalysis(value);
    
    // 3. useEffect will automatically trigger when selectedField changes (triggering /fields, /dashboard, /weather)
    console.log('[AquaGuide] 🚀 Plot selection complete - fetching detailed data...');
  };

  // Irrigation schedule now comes from the useAquaGuideData hook

  return (
    <div className="min-h-screen field-gradient">
      <AgriChatAgent />
      <AgriAIPilotSidePeek 
        agentType="AquaGuide"
        agentName="AquaGuide"
        agentNameTelugu="నీటిపారుదల"
        services={[]}
      />
      <div className="max-w-full mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Irrigation Dashboard */}
          <div className="lg:col-span-2 space-y-6">
            <Card className="agri-card">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-bold flex items-center gap-2">
                    <Gauge className="w-5 h-5 text-primary" />
                    Irrigation Dashboard
                  </h2>
                  {loadingPlots ? (
                    <div className="px-3 py-2 text-sm text-muted-foreground animate-pulse">
                      Loading your plots...
                    </div>
                  ) : plotsError ? (
                    <div className="px-3 py-2 text-sm text-red-600 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4" />
                      {plotsError}
                    </div>
                  ) : userPlots.length === 0 ? (
                    <div className="px-3 py-2 text-sm text-muted-foreground">
                      No plots found. Create one to get started.
                    </div>
                  ) : (
                    <select 
                      value={selectedField || ""}
                      onChange={(e) => handlePlotSelect(e.target.value)}
                      className="px-3 py-2 border border-gray-300 rounded-lg bg-white min-w-[250px] focus:outline-none focus:ring-2 focus:ring-primary"
                    >
                      <option value="">Select a plot</option>
                      {userPlots.map((plot) => (
                        <option key={plot.id} value={plot.id}>
                          {plot.name} {plot.area && `(${plot.area} acres)`}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
                
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                  {loading.waterMetrics ? (
                    <div className="col-span-4 text-center py-4">Loading water metrics...</div>
                  ) : error.waterMetrics ? (
                    <div className="col-span-4 text-center text-red-600 py-4">{error.waterMetrics}</div>
                  ) : waterMetrics && (
                    <>
                      <div className="p-4 bg-gradient-to-br from-primary/5 to-accent/5 rounded-lg border border-primary/20 text-center">
                        <p className="text-xs text-muted-foreground mb-1">Total Water Used</p>
                        <p className="text-xs text-accent font-medium mb-2">మొత్తం నీరు</p>
                        <p className="text-lg font-bold text-primary">
                          {waterMetrics?.totalUsage?.value ?? 0} {waterMetrics?.totalUsage?.unit ?? 'L'}
                        </p>
                        <Badge className="bg-accent/20 text-accent">
                          {waterMetrics?.totalUsage?.trend ?? 'N/A'}
                        </Badge>
                      </div>

                      <div className="p-4 bg-gradient-to-br from-primary/5 to-accent/5 rounded-lg border border-primary/20 text-center">
                        <p className="text-xs text-muted-foreground mb-1">Efficiency Rate</p>
                        <p className="text-xs text-accent font-medium mb-2">సామర్థ్య రేటు</p>
                        <p className="text-lg font-bold text-primary">
                          {waterMetrics?.efficiencyRate?.value ?? 0}%
                        </p>
                        <Badge className="bg-accent/20 text-accent">
                          {waterMetrics?.efficiencyRate?.trend ?? 'N/A'}
                        </Badge>
                      </div>

                      <div className="p-4 bg-gradient-to-br from-primary/5 to-accent/5 rounded-lg border border-primary/20 text-center">
                        <p className="text-xs text-muted-foreground mb-1">Cost Savings</p>
                        <p className="text-xs text-accent font-medium mb-2">ఖర్చు ఆదా</p>
                        <p className="text-lg font-bold text-primary">
                          {waterMetrics?.costSavings?.currency ?? '₹'}{waterMetrics?.costSavings?.value ?? 0}
                        </p>
                        <Badge className="bg-accent/20 text-accent">
                          {waterMetrics?.costSavings?.trend ?? 'N/A'}
                        </Badge>
                      </div>

                      <div className="p-4 bg-gradient-to-br from-primary/5 to-accent/5 rounded-lg border border-primary/20 text-center">
                        <p className="text-xs text-muted-foreground mb-1">Soil Moisture</p>
                        <p className="text-xs text-accent font-medium mb-2">మట్టి తేమ</p>
                        <p className="text-lg font-bold text-primary">
                          {waterMetrics?.soilMoisture?.value ?? 0}%
                        </p>
                        <Badge className={
                          waterMetrics?.soilMoisture?.status === 'optimal' 
                            ? 'bg-success/20 text-success' 
                            : 'bg-accent/20 text-accent'
                        }>
                          {waterMetrics?.soilMoisture?.status ?? 'N/A'}
                        </Badge>
                      </div>
                    </>
                  )}
                </div>

                {/* Water Usage Chart - Real-time Weekly Consumption */}
                <WaterUsageChart fieldId={selectedField} />
              </CardContent>
            </Card>

            <Card className="agri-card">
              <CardContent className="p-6">
                <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-primary" />
                  Irrigation Schedule | నీటిపారుదల షెడ్యూల్
                </h2>
                
                <div className="space-y-3">
                  {loading.schedule ? (
                    <div className="text-center py-4">Loading irrigation schedule...</div>
                  ) : error.schedule ? (
                    <div className="text-center text-red-600 py-4">{error.schedule}</div>
                  ) : irrigationSchedule.length > 0 ? (
                    irrigationSchedule.map((schedule, index) => (
                      <div key={index} className={`p-4 rounded-lg border flex items-center justify-between ${
                        schedule.status === 'completed' 
                          ? 'bg-success/10 border-success/20' 
                          : 'bg-primary/10 border-primary/20'
                      }`}>
                        <div className="flex items-center gap-4">
                          <div className={`w-3 h-3 rounded-full ${
                            schedule.status === 'completed' ? 'bg-success' : 'bg-primary'
                          }`} />
                          <div>
                            <p className="font-semibold">{schedule.day}</p>
                            <p className="text-sm text-muted-foreground">{schedule.time} • {schedule.duration}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold">{schedule.amount}</p>
                          <p className="text-xs capitalize text-muted-foreground">{schedule.status}</p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-4 text-muted-foreground">No irrigation scheduled</div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Smart Controls & Video */}
          <div className="space-y-6">
            <Card className="agri-card">
              <CardContent className="p-6">
                <h2 className="text-xl font-bold mb-4">Smart Irrigation Video</h2>
                
                <div className="relative">
                  <div className="aspect-video relative rounded-lg overflow-hidden">
                    <Image 
                      src="/irrigation-realistic.jpg"
                      alt="Smart drip irrigation system in action"
                      fill
                      className="object-cover"
                    />
                    
                    <div className="absolute inset-0 flex items-center justify-center bg-black/30 rounded-lg">
                      <Button 
                        size="lg" 
                        className="bg-white/90 hover:bg-white text-black"
                      >
                        <PlayCircle className="w-6 h-6 mr-2" />
                        Watch Live Demo
                      </Button>
                    </div>
                  </div>
                </div>
                
                <div className="mt-4 p-3 bg-gradient-to-br from-primary/5 to-accent/5 rounded-lg border border-primary/20">
                  <p className="font-semibold text-sm">Live System Status</p>
                  <p className="text-xs text-muted-foreground">All zones operational</p>
                </div>
              </CardContent>
            </Card>

            <Card className="agri-card">
              <CardContent className="p-6">
                <h2 className="text-xl font-bold mb-4">Water Management</h2>
                
                <div className="space-y-4">
                  <Button 
                    onClick={onSchedulingClick}
                    className="w-full agri-button-primary"
                  >
                    <Calendar className="w-4 h-4 mr-2" />
                    Irrigation Scheduling
                  </Button>
                  
                  <Button 
                    onClick={onEquipmentClick}
                    variant="outline"
                    className="w-full"
                  >
                    <Zap className="w-4 h-4 mr-2" />
                    Equipment Integration
                  </Button>
                  
                  <Button 
                    onClick={onAlertsClick}
                    variant="outline"
                    className="w-full"
                  >
                    <AlertCircle className="w-4 h-4 mr-2" />
                    SMS/IVR Alerts
                  </Button>
                  
                  <Button 
                    onClick={onComplianceClick}
                    variant="outline"
                    className="w-full"
                  >
                    <Gauge className="w-4 h-4 mr-2" />
                    Compliance Logs
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card className="agri-card">
              <CardContent className="p-6">
                <h2 className="text-xl font-bold mb-4">Weather Integration</h2>
                
                <div className="space-y-3">
                  {loading.weather ? (
                    <div className="text-center py-4">Loading weather data...</div>
                  ) : error.weather ? (
                    <div className="text-center text-red-600 py-4">{error.weather}</div>
                  ) : weather && (
                    <>
                      <div className="flex justify-between items-center p-3 bg-muted/50 rounded-lg">
                        <span className="text-sm">Today's Forecast</span>
                        <span className="font-semibold">
                          {(weather?.current?.rainProbability ?? 0) > 70 ? '🌧️' : 
                           (weather?.current?.rainProbability ?? 0) > 40 ? '🌤️' : 
                           (weather?.current?.rainProbability ?? 0) > 10 ? '☁️' : '☀️'}, {weather?.current?.temperature ?? 0}°C
                        </span>
                      </div>
                      
                      <div className="flex justify-between items-center p-3 bg-primary/10 rounded-lg">
                        <span className="text-sm">Rain Prediction</span>
                        <span className="font-semibold text-primary">
                          {weather?.current?.rainProbability ?? 0}% chance
                        </span>
                      </div>
                      
                      <div className="flex justify-between items-center p-3 bg-success/10 rounded-lg">
                        <span className="text-sm">Auto-Adjustment</span>
                        <span className="font-semibold text-success">
                          {(weather?.current?.rainProbability ?? 0) > 50 ? '✓ Reduced' : '✓ Enabled'}
                        </span>
                      </div>

                      {/* 5-Day Weather Forecast */}
                      {weather?.forecast && weather.forecast.length > 0 && (
                        <div className="mt-4 pt-4 border-t">
                          <h3 className="text-sm font-semibold mb-3">5-Day Forecast | 5 రోజుల అంచనా</h3>
                          <div className="space-y-2">
                            {weather.forecast.map((day: any, index: number) => {
                              const rainProb = Math.round(day.rainProbability ?? 0);
                              const weatherIcon = rainProb > 70 ? '🌧️' : rainProb > 40 ? '🌤️' : rainProb > 10 ? '☁️' : '☀️';
                              
                              return (
                                <div key={index} className="flex justify-between items-center p-2 bg-gradient-to-r from-muted/20 to-muted/40 rounded-lg text-xs hover:shadow-sm transition-shadow">
                                  <div className="flex items-center gap-2">
                                    <span className="text-lg">{weatherIcon}</span>
                                    <div>
                                      <p className="font-medium">
                                        {day.date ? new Date(day.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) : `Day ${index + 1}`}
                                      </p>
                                      <p className="text-[10px] text-muted-foreground">Humidity: {day.humidity ?? 'N/A'}%</p>
                                    </div>
                                  </div>
                                  <div className="text-right">
                                    <p className="font-semibold">{day.temperature?.min ?? 'N/A'}° - {day.temperature?.max ?? 'N/A'}°C</p>
                                    <p className="text-[10px] text-primary">
                                      {rainProb > 0 ? `💧 Rain: ${rainProb}%` : 'No rain'}
                                    </p>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Navigation to AquaGuide Features */}
        <div className="mt-12">
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold mb-4">Access AquaGuide Features</h2>
            <p className="text-lg text-muted-foreground">ఆక్వాగైడ్ ఫీచర్లను యాక్సెస్ చేయండి</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Scheduling Card - Callback Navigation */}
            <Card className="agri-card hover:shadow-lg transition-shadow cursor-pointer border-primary/20" onClick={onSchedulingClick}>
              <CardContent className="p-6 text-center">
                <Calendar className="w-8 h-8 text-primary mx-auto mb-3" />
                <h3 className="font-bold mb-2">Scheduling</h3>
                <p className="text-sm text-accent font-medium mb-2">షెడ్యూలింగ్</p>
                <p className="text-xs text-muted-foreground">Automated irrigation scheduling</p>
              </CardContent>
            </Card>
            
            {/* Equipment Card - Callback Navigation */}
            <Card className="agri-card hover:shadow-lg transition-shadow cursor-pointer border-secondary/20" onClick={onEquipmentClick}>
              <CardContent className="p-6 text-center">
                <Zap className="w-8 h-8 text-secondary mx-auto mb-3" />
                <h3 className="font-bold mb-2">Equipment</h3>
                <p className="text-sm text-accent font-medium mb-2">పరికరాలు</p>
                <p className="text-xs text-muted-foreground">Smart equipment integration</p>
              </CardContent>
            </Card>
            
            {/* Alerts Card - Callback Navigation */}
            <Card className="agri-card hover:shadow-lg transition-shadow cursor-pointer border-accent/20" onClick={onAlertsClick}>
              <CardContent className="p-6 text-center">
                <AlertCircle className="w-8 h-8 text-accent mx-auto mb-3" />
                <h3 className="font-bold mb-2">Alerts</h3>
                <p className="text-sm text-accent font-medium mb-2">హెచ్చరికలు</p>
                <p className="text-xs text-muted-foreground">SMS & IVR alert system</p>
              </CardContent>
            </Card>
            
            {/* Compliance Card - Callback Navigation */}
            <Card className="agri-card hover:shadow-lg transition-shadow cursor-pointer border-success/20" onClick={onComplianceClick}>
              <CardContent className="p-6 text-center">
                <Gauge className="w-8 h-8 text-success mx-auto mb-3" />
                <h3 className="font-bold mb-2">Compliance</h3>
                <p className="text-sm text-accent font-medium mb-2">కంప్లైయన్స్</p>
                <p className="text-xs text-muted-foreground">Regulatory compliance logs</p>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Expert Services Card */}
        <Card className="agri-card mt-8 bg-gradient-to-r from-primary/5 to-accent/5 border-primary/20">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl flex items-center justify-center gap-2">
              <Droplets className="w-8 h-8 text-primary" />
              Need Expert Water Management? | నిపుణుల నీటి నిర్వహణ అవసరమా?
            </CardTitle>
            <CardDescription className="text-lg">
              Connect with certified Agri AI Pilots for professional irrigation system design and management
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <div className="mb-6">
              <Image
                src="/irrigation.jpg"
                alt="Professional irrigation management service"
                width={800}
                height={400}
                className="w-full rounded-lg"
              />
            </div>
            
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                {loading.experts ? (
                  <div className="col-span-3 text-center py-4">Loading expert information...</div>
                ) : error.experts ? (
                  <div className="col-span-3 text-center text-red-600 py-4">{error.experts}</div>
                ) : experts && (
                  <>
                    <div className="p-4 bg-card rounded-lg border">
                      <div className="text-2xl font-bold text-primary">{experts?.count ?? 0}+</div>
                      <div className="text-sm text-muted-foreground">Irrigation Experts</div>
                    </div>
                    <div className="p-4 bg-card rounded-lg border">
                      <div className="text-2xl font-bold text-success">
                        {experts?.availability ? 'Available' : 'Busy'}
                      </div>
                      <div className="text-sm text-muted-foreground">Expert Status</div>
                    </div>
                    <div className="p-4 bg-card rounded-lg border">
                      <div className="text-2xl font-bold text-accent">
                        {experts?.nearestDistance?.value ?? 0}{experts?.nearestDistance?.unit ?? 'km'}
                      </div>
                      <div className="text-sm text-muted-foreground">Nearest Expert Distance</div>
                    </div>
                  </>
                )}
              </div>            <Button 
              size="lg" 
              className="agri-button-primary px-8 py-4 text-lg"
              onClick={() => setIsOnboardingOpen(true)}
            >
              <Droplets className="w-5 h-5 mr-2" />
              Appoint Your Water Expert | మీ నీటి నిపుణుడిని నియమించండి
            </Button>
          </CardContent>
        </Card>
        
        {/* Video Section */}
        {AgentVideoSection && (
          <AgentVideoSection
            agentName="AquaGuide"
            agentNameTelugu="నీటిపారుదల"
            videos={[
              {
                title: "Smart Drip Irrigation Setup",
                titleTelugu: "స్మార్ట్ డ్రిప్ నీటిపారుదల సెటప్",
                duration: "11:40",
                type: "demo"
              },
              {
                title: "Water Conservation Techniques", 
                titleTelugu: "నీటి సంరక్షణ పద్ధతులు",
                duration: "9:25",
                type: "tutorial"
              },
              {
                title: "70% Water Savings Achievement",
                titleTelugu: "70% నీటి ఆదా సాధన",
                duration: "8:15",
                type: "case-study"
              }
            ]}
          />
        )}
      </div>

      {/* AgriPilotOnboarding Dialog */}
      {AgriPilotOnboarding && (
        <AgriPilotOnboarding
          isOpen={isOnboardingOpen}
          onClose={() => setIsOnboardingOpen(false)}
          landLocation="Warangal District"
        />
      )}

      <style jsx>{`
        .field-gradient {
          background: linear-gradient(to bottom right, var(--background), 95%, var(--muted));
        }
        .agri-card {
          transition: all 0.3s ease;
        }
        .agri-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 10px 30px -10px rgba(0,0,0,0.1);
        }
        .agri-button-primary {
          background: linear-gradient(to right, var(--primary), var(--primary-foreground));
          color: white;
          transition: all 0.3s ease;
        }
        .agri-button-primary:hover {
          opacity: 0.9;
          transform: translateY(-1px);
        }
      `}</style>
    </div>
  );
}