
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
  const [userId, setUserId] = useState<string | null>(null);

  console.log("AquaGuide rendered with userId:", userId);

  // Helper: Extract user id from storage/URL/common user objects
  const resolveUserId = (): string | null => {
    try {
      if (typeof window === 'undefined') return null;
      const tryKeys = (keys: string[]) => {
        for (const k of keys) {
          const v = sessionStorage.getItem(k) || localStorage.getItem(k);
          if (v) return v;
        }
        return null;
      };
      // Direct keys first
      const direct = tryKeys(['user_id','userId','farmer_id','farmerId']);
      if (direct) return direct;
      // Try user objects
      const objectKeys = ['currentUser','user','loggedInUser'];
      for (const ok of objectKeys) {
        const raw = sessionStorage.getItem(ok) || localStorage.getItem(ok);
        if (raw) {
          try {
            const obj = JSON.parse(raw);
            const candidate = obj?.id || obj?.user_id || obj?.farmer_id || obj?.user?.id || obj?.user?.user_id;
            if (typeof candidate === 'string' && candidate.length > 0) return candidate;
          } catch {}
        }
      }
      // URL fallback
      const url = new URL(window.location.href);
      const qp = url.searchParams.get('user_id') || url.searchParams.get('userId') || url.searchParams.get('farmer_id');
      if (qp) return qp;
      return null;
    } catch { return null; }
  };

  // Rehydrate previously selected field to persist session across navigation
  // Load user id and cached field on mount
  useEffect(() => {
    const loadCachedField = () => {
      try {
        if (typeof window === 'undefined') return;
        const cached = window.localStorage.getItem('agri_aquaguide_selected_field');
        if (cached) setSelectedField(JSON.parse(cached));
      } catch {}
    };
    
    // Resolve user id from storage/URL
    const uid = resolveUserId();
    if (uid) setUserId(uid);
    
    // Listen for storage changes (set by login flow)
    const onStorage = () => {
      const nu = resolveUserId();
      if (nu && nu !== userId) setUserId(nu);
    };
    window.addEventListener('storage', onStorage);
    
    setTimeout(loadCachedField, 0);
    
    return () => {
      try { window.removeEventListener('storage', onStorage); } catch {}
    };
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
    refetch
  } = useAquaGuideData(selectedField, "Warangal District");
  
  // Extract llmRecommendation separately if available
  const llmRecommendation = waterMetrics?.recommendation || null;

  // Handle plot selection
  const handlePlotSelect = (value: string) => {
    setSelectedField(value);
    try { if (typeof window !== 'undefined') window.localStorage.setItem('agri_aquaguide_selected_field', JSON.stringify(value)); } catch {}
    // useEffect will automatically trigger when selectedField changes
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
                  <select 
                    value={selectedField || ""}
                    onChange={(e) => handlePlotSelect(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-lg bg-white min-w-[200px]"
                  >
                    <option value="">Select a plot</option>
                    {fields?.map((plot) => (
                      <option key={plot.id} value={plot.id}>
                        {plot.name} {plot.area && `(${plot.area} acres)`}
                      </option>
                    ))}
                  </select>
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
                      </div>

                      <div className="p-4 bg-gradient-to-br from-primary/5 to-accent/5 rounded-lg border border-primary/20 text-center">
                        <p className="text-xs text-muted-foreground mb-1">Efficiency Rate</p>
                        <p className="text-xs text-accent font-medium mb-2">సామర్థ్య రేటు</p>
                        <p className="text-lg font-bold text-primary">
                          {waterMetrics?.efficiencyRate?.value ?? 0}%
                        </p>
                        <Badge className="bg-accent/20 text-accent">
                          {waterMetrics?.efficiencyRate?.trend ?? 'stable'}
                        </Badge>
                      </div>

                      <div className="p-4 bg-gradient-to-br from-primary/5 to-accent/5 rounded-lg border border-primary/20 text-center">
                        <p className="text-xs text-muted-foreground mb-1">Cost Savings</p>
                        <p className="text-xs text-accent font-medium mb-2">ఖర్చు ఆదా</p>
                        <p className="text-lg font-bold text-primary">
                          {waterMetrics?.costSavings?.currency ?? '₹'}{waterMetrics?.costSavings?.value ?? 0}
                        </p>
                        <Badge className="bg-accent/20 text-accent">
                          {waterMetrics?.costSavings?.trend ?? '—'}
                        </Badge>
                      </div>

                      <div className="p-4 bg-gradient-to-br from-primary/5 to-accent/5 rounded-lg border border-primary/20 text-center">
                        <p className="text-xs text-muted-foreground mb-1">Soil Moisture</p>
                        <p className="text-xs text-accent font-medium mb-2">మట్టి తేమ</p>
                        <p className="text-lg font-bold text-primary">
                          {waterMetrics?.soilMoisture?.value ?? 0}%
                        </p>
                        <Badge className={
                          (waterMetrics?.soilMoisture?.status ?? 'low') === 'optimal' 
                            ? 'bg-success/20 text-success' 
                            : 'bg-accent/20 text-accent'
                        }>
                          {waterMetrics?.soilMoisture?.status ?? 'low'}
                        </Badge>
                      </div>
                    </>
                  )}
                </div>

                {/* AI Analysis Insights Card */}
                {waterMetrics?.totalUsage?.trend && waterMetrics.totalUsage.trend !== '—' && waterMetrics.totalUsage.trend !== 'stable' && (
                  <div className="mb-6 p-4 bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-blue-950/20 dark:to-cyan-950/20 rounded-lg border border-blue-200 dark:border-blue-800">
                    <div className="flex items-start gap-3">
                      <div className="p-2 bg-blue-100 dark:bg-blue-900/50 rounded-lg">
                        <Gauge className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-semibold text-blue-900 dark:text-blue-100 mb-1">
                          AI Water Analysis | AI నీటి విశ్లేషణ
                        </h3>
                        <p className="text-sm text-blue-700 dark:text-blue-300">
                          {waterMetrics.totalUsage.trend}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Water Usage Chart */}
                <div className="mb-6 p-6 bg-gradient-to-br from-cyan-50/50 to-blue-50/50 dark:from-cyan-950/20 dark:to-blue-950/20 rounded-lg border border-cyan-200 dark:border-cyan-800">
                  <h3 className="font-semibold text-lg mb-4 flex items-center gap-2">
                    <Droplets className="w-5 h-5 text-cyan-600" />
                    Water Usage Analytics | నీటి వినియోగ విశ్లేషణ
                  </h3>
                  
                  {loading.schedule ? (
                    <div className="h-48 flex items-center justify-center">
                      <p className="text-muted-foreground">Loading chart data...</p>
                    </div>
                  ) : irrigationSchedule.length > 0 ? (
                    <div className="space-y-3">
                      {/* Chart bars - Fixed height container with padding for labels */}
                      <div className="relative" style={{ height: '280px' }}>
                        <div className="absolute inset-0 flex items-end justify-between gap-3 px-2 pb-8">
                          {irrigationSchedule.slice(0, 7).reverse().map((schedule, index) => {
                            const waterAmount = schedule.waterAmount || 0;
                            const allAmounts = irrigationSchedule.slice(0, 7).map(s => s.waterAmount || 0);
                            const maxWater = Math.max(...allAmounts, 1);
                            const minWater = Math.min(...allAmounts.filter(a => a > 0), 0);
                            
                            // Calculate bar height (224px chart area)
                            const chartHeight = 224;
                            let barHeight;
                            
                            if (maxWater === minWater || maxWater === 0) {
                              barHeight = chartHeight * 0.6;
                            } else {
                              const normalized = (waterAmount - minWater) / (maxWater - minWater);
                              const scaled = Math.sqrt(normalized);
                              barHeight = chartHeight * (0.3 + (scaled * 0.7));
                            }
                            
                            const isExecuted = schedule.status === 'EXECUTED';
                            
                            return (
                              <div key={schedule.id || index} className="flex-1 flex flex-col items-center relative" style={{ height: '100%' }}>
                                {/* Bar - positioned at bottom */}
                                <div className="absolute bottom-0 left-0 right-0 flex flex-col items-center">
                                  <div 
                                    className={`w-full rounded-t-lg transition-all duration-300 hover:scale-y-105 hover:shadow-xl cursor-pointer relative overflow-hidden ${
                                      isExecuted 
                                        ? 'bg-gradient-to-t from-emerald-600 via-emerald-500 to-emerald-400' 
                                        : 'bg-gradient-to-t from-sky-600 via-sky-500 to-sky-400'
                                    }`}
                                    style={{ 
                                      height: `${barHeight}px`,
                                      minHeight: '40px'
                                    }}
                                    title={`${waterAmount.toLocaleString()}L - ${schedule.status} - ${schedule.duration || 60}min`}
                                  >
                                    {/* Shimmer effect */}
                                    <div className="absolute inset-0 bg-gradient-to-t from-transparent via-white/30 to-white/50" />
                                    
                                    {/* Value inside bar - only for tall bars */}
                                    {barHeight > 70 && (
                                      <div className="absolute inset-0 flex items-center justify-center">
                                        <span className="text-xs font-bold text-white drop-shadow-md">
                                          {waterAmount >= 1000 ? `${(waterAmount / 1000).toFixed(1)}k` : waterAmount}L
                                        </span>
                                      </div>
                                    )}
                                  </div>
                                  
                                  {/* Date and status below bar */}
                                  <div className="mt-2 flex flex-col items-center gap-1">
                                    <div className="text-[10px] text-muted-foreground font-medium">
                                      {new Date(schedule.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                                    </div>
                                    <div className={`w-2 h-2 rounded-full ${
                                      isExecuted ? 'bg-emerald-500' : 'bg-sky-500'
                                    }`} />
                                  </div>
                                </div>
                                
                                {/* Water amount label - positioned above bar */}
                                <div 
                                  className="absolute text-xs font-semibold text-cyan-700 dark:text-cyan-300"
                                  style={{ bottom: `${barHeight + 4}px` }}
                                >
                                  {waterAmount >= 1000 
                                    ? `${(waterAmount / 1000).toFixed(1)}k` 
                                    : waterAmount > 0 ? `${waterAmount}` : ''}L
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                      
                      {/* Summary stats */}
                      <div className="grid grid-cols-3 gap-4 pt-4 border-t border-cyan-200 dark:border-cyan-800">
                        <div className="text-center">
                          <p className="text-xs text-muted-foreground">Total Used</p>
                          <p className="text-lg font-bold text-emerald-600">
                            {(irrigationSchedule.filter(s => s.status === 'EXECUTED')
                              .reduce((sum, s) => sum + (s.waterAmount || 0), 0) / 1000).toFixed(1)}k L
                          </p>
                        </div>
                        <div className="text-center">
                          <p className="text-xs text-muted-foreground">Planned</p>
                          <p className="text-lg font-bold text-sky-600">
                            {(irrigationSchedule.filter(s => s.status === 'SCHEDULED')
                              .reduce((sum, s) => sum + (s.waterAmount || 0), 0) / 1000).toFixed(1)}k L
                          </p>
                        </div>
                        <div className="text-center">
                          <p className="text-xs text-muted-foreground">Avg/Session</p>
                          <p className="text-lg font-bold text-primary">
                            {(irrigationSchedule.slice(0, 7)
                              .reduce((sum, s) => sum + (s.waterAmount || 0), 0) / 
                              Math.min(7, irrigationSchedule.length) / 1000).toFixed(1)}k L
                          </p>
                        </div>
                      </div>
                      
                      {/* Legend */}
                      <div className="flex items-center justify-center gap-6 pt-2">
                        <div className="flex items-center gap-2">
                          <div className="w-4 h-4 rounded bg-gradient-to-t from-emerald-600 to-emerald-400" />
                          <span className="text-xs text-muted-foreground">Executed</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="w-4 h-4 rounded bg-gradient-to-t from-sky-600 to-sky-400" />
                          <span className="text-xs text-muted-foreground">Scheduled</span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="h-48 flex items-center justify-center">
                      <div className="text-center">
                        <Droplets className="w-12 h-12 mx-auto mb-2 text-muted-foreground/50" />
                        <p className="text-sm text-muted-foreground">No irrigation data available</p>
                      </div>
                    </div>
                  )}
                </div>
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
                    irrigationSchedule.map((schedule, index) => {
                      const scheduleDate = new Date(schedule.date);
                      const isExecuted = schedule.status === 'EXECUTED';
                      const dayName = scheduleDate.toLocaleDateString('en-US', { weekday: 'short' });
                      const dateStr = scheduleDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                      
                      return (
                        <div key={schedule.id || index} className={`p-4 rounded-lg border flex items-center justify-between ${
                          isExecuted 
                            ? 'bg-success/10 border-success/20' 
                            : 'bg-primary/10 border-primary/20'
                        }`}>
                          <div className="flex items-center gap-4">
                            <div className={`w-3 h-3 rounded-full ${
                              isExecuted ? 'bg-success' : 'bg-primary'
                            }`} />
                            <div>
                              <p className="font-semibold">{dayName}, {dateStr}</p>
                              <p className="text-sm text-muted-foreground">
                                {schedule.duration ? `${schedule.duration} min` : 'Duration not set'}
                                {schedule.llmAnalysis && (
                                  <span className="ml-2 text-xs italic text-primary">
                                    • AI optimized
                                  </span>
                                )}
                              </p>
                              {schedule.soilMoisturePredicted && (
                                <p className="text-xs text-muted-foreground">
                                  Predicted moisture: {schedule.soilMoisturePredicted}%
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="font-semibold">
                              {isExecuted && schedule.actualWaterAmount 
                                ? `${schedule.actualWaterAmount}L` 
                                : `${schedule.waterAmount}L`}
                            </p>
                            <p className="text-xs capitalize text-muted-foreground">
                              {isExecuted ? 'EXECUTED' : schedule.status}
                            </p>
                            {schedule.confidence && (
                              <p className="text-xs text-primary">
                                {Math.round(schedule.confidence * 100)}% confidence
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="text-center py-4 text-muted-foreground">No irrigation scheduled</div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* AI Recommendation Card */}
            {llmRecommendation && (
              <Card className="agri-card border-primary/30 bg-gradient-to-br from-primary/5 to-accent/5">
                <CardContent className="p-6">
                  <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                    🤖 AI Irrigation Recommendation | AI నీటిపారుదల సూచన
                  </h2>
                  
                  <div className="space-y-4">
                    <div className="grid grid-cols-3 gap-4">
                      <div className="p-3 bg-card rounded-lg border">
                        <p className="text-xs text-muted-foreground mb-1">Schedule</p>
                        <p className="font-semibold text-primary">{llmRecommendation.schedule}</p>
                      </div>
                      <div className="p-3 bg-card rounded-lg border">
                        <p className="text-xs text-muted-foreground mb-1">Water Amount</p>
                        <p className="font-semibold text-primary">{llmRecommendation.waterAmount}L</p>
                      </div>
                      <div className="p-3 bg-card rounded-lg border">
                        <p className="text-xs text-muted-foreground mb-1">Best Time</p>
                        <p className="font-semibold text-primary">{llmRecommendation.timing}</p>
                      </div>
                    </div>
                    
                    <div className="p-4 bg-card rounded-lg border">
                      <p className="text-sm font-semibold mb-2">AI Analysis:</p>
                      <p className="text-sm text-muted-foreground">{llmRecommendation.reasoning}</p>
                      <div className="mt-2 flex items-center gap-2">
                        <div className="text-xs text-primary">
                          Confidence: {Math.round((llmRecommendation.confidence || 0.75) * 100)}%
                        </div>
                        <Badge className="bg-success/20 text-success text-xs">
                          Powered by Gemini AI
                        </Badge>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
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
                          {((weather?.current?.rainProbability ?? 0) > 70) ? '🌧️' : 
                           ((weather?.current?.rainProbability ?? 0) > 40) ? '🌤️' : 
                           ((weather?.current?.rainProbability ?? 0) > 10) ? '☁️' : '☀️'}, {(weather?.current?.temperature ?? 0)}°C
                        </span>
                      </div>
                      
                      <div className="flex justify-between items-center p-3 bg-primary/10 rounded-lg">
                        <span className="text-sm">Rain Prediction</span>
                        <span className="font-semibold text-primary">
                          {(weather?.current?.rainProbability ?? 0)}% chance
                        </span>
                      </div>

                      <div className="flex justify-between items-center p-3 bg-muted/50 rounded-lg">
                        <span className="text-sm">Humidity</span>
                        <span className="font-semibold">
                          {(weather?.current?.humidity ?? 0)}%
                        </span>
                      </div>
                      
                      <div className="flex justify-between items-center p-3 bg-success/10 rounded-lg">
                        <span className="text-sm">Auto-Adjustment</span>
                        <span className="font-semibold text-success">
                          {((weather?.current?.rainProbability ?? 0) > 50) ? '✓ Reduced' : '✓ Enabled'}
                        </span>
                      </div>

                      {/* Hourly Forecast Timeline (Google Weather style) */}
                      {weather.hourly && weather.hourly.length > 0 && (
                        <div className="mt-4 pt-4 border-t">
                          <h3 className="text-sm font-semibold mb-3">Hourly Forecast</h3>
                          <div className="overflow-x-auto">
                            <div className="flex gap-3 pb-2" style={{ minWidth: 'max-content' }}>
                              {weather.hourly.map((hour: any, idx: number) => {
                                const hourTime = hour.hour !== undefined ? hour.hour : new Date().getHours() + idx;
                                const displayHour = hourTime % 12 || 12;
                                const ampm = hourTime >= 12 ? 'PM' : 'AM';
                                const rainIcon = hour.rainProbability > 50 ? '🌧️' : hour.rainProbability > 20 ? '🌤️' : '☀️';
                                
                                return (
                                  <div 
                                    key={idx} 
                                    className="flex flex-col items-center gap-2 p-3 bg-muted/30 rounded-lg min-w-[80px]"
                                  >
                                    <span className="text-xs font-medium">
                                      {idx === 0 ? 'Now' : `${displayHour}${ampm}`}
                                    </span>
                                    <span className="text-2xl">{rainIcon}</span>
                                    <span className="text-sm font-semibold">{Math.round(hour.temperature)}°C</span>
                                    <span className="text-xs text-primary">{hour.rainProbability}%</span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Forecast section */}
                      {weather.forecast && weather.forecast.length > 0 && (
                        <div className="mt-4 pt-4 border-t">
                          <h3 className="text-sm font-semibold mb-3">7-Day Forecast</h3>
                          <div className="space-y-2">
                            {weather.forecast.slice(0, 7).map((day: any, idx: number) => (
                              <div key={idx} className="flex justify-between items-center text-xs p-2 bg-muted/30 rounded">
                                <span>{new Date(day.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</span>
                                <div className="flex gap-3 items-center">
                                  <span>{day.temperature}°C</span>
                                  <span className="text-primary">{day.rainProbability}% 🌧️</span>
                                </div>
                              </div>
                            ))}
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
                      <div className="text-2xl font-bold text-primary">{experts.count}+</div>
                      <div className="text-sm text-muted-foreground">Irrigation Experts</div>
                    </div>
                    <div className="p-4 bg-card rounded-lg border">
                      <div className="text-2xl font-bold text-success">
                        {experts.availability ? 'Available' : 'Busy'}
                      </div>
                      <div className="text-sm text-muted-foreground">Expert Status</div>
                    </div>
                    <div className="p-4 bg-card rounded-lg border">
                      <div className="text-2xl font-bold text-accent">
                        {experts.nearestDistance.value}{experts.nearestDistance.unit}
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