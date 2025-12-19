import { Button } from "../ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Badge } from "../ui/badge";
import { ArrowLeft, Map, Navigation, Fuel, Clock, Truck, Zap, BarChart3 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
// import AgriAgentsSidebar from "../AgriAgentsSidebar";
import AgriChatAgent from "../AgriChatAgent";
import AgriAIPilotSidePeek from "../AgriAIPilotSidePeek";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface RouteOptimizationProps {
  onNavigateBack?: () => void;
}

interface OptimizedRoute {
  id: string;
  name: string;
  nameTeugu: string;
  deliveries: number;
  distance: string;
  estimatedTime: string;
  fuelSaving: string;
  status: string;
}

interface RouteAnalytics {
  zone: string;
  planned: number;
  optimized: number;
  saved: number;
}

interface OptimizationMetric {
  metric: string;
  value: number;
  trend: string;
}

interface AIInsight {
  insight: string;
  description: string;
  recommendation: string;
  impact: string;
}

const RouteOptimization: React.FC<RouteOptimizationProps> = ({ onNavigateBack: _onNavigateBack }) => {
  const router = useRouter();
  const [selectedRoute, setSelectedRoute] = useState("route1");

  const [optimizedRoutesState, setOptimizedRoutesState] = useState<OptimizedRoute[]>([]);
  const [routeAnalyticsState, setRouteAnalyticsState] = useState<RouteAnalytics[]>([]);
  const [optimizationMetricsState, setOptimizationMetricsState] = useState<OptimizationMetric[]>([]);
  const [aiInsightsState, setAiInsightsState] = useState<AIInsight[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [_error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [showZonePopup, setShowZonePopup] = useState(false);
  const [zoneInput, setZoneInput] = useState("");
  const [notification, setNotification] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ||'http://localhost:8000';

  const handleRunAiRouteOptimizer = async () => {
    try {
      const zone = zoneInput.trim();
      if (!zone) {
        setNotification({ type: "error", message: "Please enter a zone to optimize routes for." });
        return;
      }

      const res = await fetch(
        `${API_BASE_URL}/api/consumer-delivery/routes/optimize-assigned`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ zone }),
        }
      );

      if (!res.ok) {
        const errorText = await res.text();
        console.error("Failed to run AI Route Optimizer", errorText);
        setNotification({ type: "error", message: "Failed to run AI Route Optimizer. Please check console for details." });
        return;
      }

      const data = await res.json();
      setNotification({ type: "success", message: data.message || "AI Route Optimizer completed successfully." });
      setShowZonePopup(false);
      // After optimization, trigger a refresh to fetch latest route data
      setRefreshKey((prev) => prev + 1);
    } catch (err) {
      console.error("Unexpected error while running AI Route Optimizer", err);
      setNotification({ type: "error", message: "Unexpected error while running AI Route Optimizer. Please try again." });
    }
  };

  useEffect(() => {
    let mounted = true;
    const controller = new AbortController();
    const { signal } = controller;

    async function fetchData() {
      try {
        setIsLoading(true);
        setError(null);

        const fetchOptions = {
          signal,
          headers: {
            'Cache-Control': 'no-cache',
            'Pragma': 'no-cache'
          }
        };

        const [routesRes, analyticsRes, metricsRes, insightsRes] = await Promise.all([
          fetch(`${API_BASE_URL}/api/consumer-delivery/routes/optimized`, fetchOptions),
          fetch(`${API_BASE_URL}/api/consumer-delivery/routes/analytics`, fetchOptions),
          fetch(`${API_BASE_URL}/api/consumer-delivery/routes/metrics`, fetchOptions),
          fetch(`${API_BASE_URL}/api/consumer-delivery/routes/insights`, fetchOptions)
        ]);

        if (!routesRes.ok) throw new Error('Failed to fetch routes');
        if (!analyticsRes.ok) throw new Error('Failed to fetch analytics');
        if (!metricsRes.ok) throw new Error('Failed to fetch metrics');
        if (!insightsRes.ok) throw new Error('Failed to fetch insights');

        const [routes, analytics, metrics, insights] = await Promise.all([
          routesRes.json(),
          analyticsRes.json(),
          metricsRes.json(),
          insightsRes.json()
        ]);

        if (mounted) {
          // Batch state updates to prevent multiple re-renders
          const updates = () => {
            setOptimizedRoutesState(Array.isArray(routes) ? routes : []);
            setRouteAnalyticsState(Array.isArray(analytics) ? analytics : []);
            setOptimizationMetricsState(Array.isArray(metrics) ? metrics : []);
            setAiInsightsState(Array.isArray(insights) ? insights : []);
            setIsLoading(false);
          };
          updates();
        }
      } catch (err) {
        const error = err as Error;
        if (error.name === 'AbortError') {
          // Ignore abort errors
          console.log('Fetch aborted');
          return;
        }
        if (mounted) {
          setError(error instanceof Error ? error.message : 'An error occurred');
          console.error('Error fetching route data:', error);
          setIsLoading(false);
        }
      }
    }

    // Debounce the fetch call to prevent rapid consecutive calls
    const timeoutId = setTimeout(() => {
      fetchData();
    }, 100);

    return () => {
      mounted = false;
      controller.abort(); // Abort any in-flight requests
      clearTimeout(timeoutId); // Clear the debounce timeout
    };
  }, [refreshKey]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-white-50 to-white-100">
      {/* <AgriAgentsSidebar /> */}

      <div className="ml-0">
        <div className="max-w-7xl mx-auto p-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
              <Button onClick={() => router.push('/consumer-delivery')} variant="outline" className="flex items-center gap-2">
                <ArrowLeft className="w-4 h-4" />
                Back to Consumer Delivery
              </Button>
              <h1 className="text-3xl font-bold text-primary flex items-center gap-2">
                🗺️ Route Optimization | రూట్ ఆప్టిమైజేషన్
              </h1>
            </div>
            <Button
              className="agri-button-primary flex items-center gap-2"
              type="button"
              onClick={() => setShowZonePopup(true)}
            >
              <Zap className="w-4 h-4" />
              AI Route Optimizer
            </Button>
          </div>

          <div className="space-y-6">
            {/* Optimization Metrics */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5" />
                  Route Optimization Metrics | రూట్ ఆప్టిమైజేషన్ మెట్రిక్స్
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-4 gap-4">
                  {isLoading ? (
                    Array(4).fill(0).map((_, index) => (
                      <div key={index} className="p-4 bg-gray-100 rounded-lg text-center animate-pulse">
                        <div className="h-8 bg-gray-200 rounded mb-2"></div>
                        <div className="h-4 bg-gray-200 rounded w-3/4 mx-auto"></div>
                      </div>
                    ))
                  ) : (
                    optimizationMetricsState.map((metric, index) => (
                      <div key={index} className="p-4 bg-green-50 rounded-lg text-center">
                        <div className="text-2xl font-bold text-green-700">{metric.value}%</div>
                        <p className="text-sm font-medium text-gray-800">{metric.metric}</p>
                        <div className="flex justify-center items-center mt-2">
                          <span className="text-xs font-semibold text-green-600">
                            {metric.trend}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Route Comparison Chart */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Map className="w-5 h-5" />
                  Route Efficiency Analysis | రూట్ సామర్థ్యం విశ్లేషణ
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  {isLoading ? (
                    <div className="w-full h-full flex items-center justify-center bg-gray-50 rounded-lg animate-pulse">
                      <div className="text-gray-400">Loading chart data...</div>
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={routeAnalyticsState}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="zone" />
                        <YAxis />
                        <Tooltip />
                        <Bar dataKey="planned" fill="#ef4444" name="Original Route (km)" />
                        <Bar dataKey="optimized" fill="#22c55e" name="Optimized Route (km)" />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Active Routes */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Navigation className="w-5 h-5" />
                  Optimized Routes | ఆప్టిమైజ్ చేసిన రూట్లు
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {isLoading ? (
                    Array(3).fill(0).map((_, index) => (
                      <div key={index} className="p-4 border-2 rounded-lg animate-pulse">
                        <div className="flex justify-between items-start mb-3">
                          <div className="space-y-2">
                            <div className="h-5 bg-gray-200 rounded w-32"></div>
                            <div className="h-4 bg-gray-200 rounded w-24"></div>
                          </div>
                          <div className="h-6 bg-gray-200 rounded w-20"></div>
                        </div>
                        <div className="grid grid-cols-4 gap-4">
                          {Array(4).fill(0).map((_, i) => (
                            <div key={i} className="text-center space-y-2">
                              <div className="h-4 bg-gray-200 rounded mx-auto w-12"></div>
                              <div className="h-3 bg-gray-200 rounded mx-auto w-16"></div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))
                  ) : (
                    optimizedRoutesState.map((route) => (
                      <Card
                        key={route.id}
                        className={`cursor-pointer transition-all hover:shadow-lg border-2 ${selectedRoute === route.id ? 'ring-2 ring-primary border-primary' : 'hover:border-primary/30'
                          }`}
                        onClick={() => setSelectedRoute(route.id)}
                      >
                      <CardContent className="p-4">
                        <div className="flex justify-between items-start mb-3">
                          <div>
                            <h3 className="font-semibold text-lg">{route.name}</h3>
                            <p className="text-primary text-sm">{route.nameTeugu}</p>
                          </div>
                          <Badge variant={route.status === 'Optimized' ? 'default' : 'secondary'}>
                            {route.status}
                          </Badge>
                        </div>
                        <div className="grid grid-cols-4 gap-4 text-sm">
                          <div className="text-center">
                            <div className="flex items-center justify-center mb-1">
                              <Truck className="w-4 h-4 mr-1" />
                              <span className="font-semibold">{route.deliveries}</span>
                            </div>
                            <p className="text-muted-foreground">Deliveries</p>
                          </div>
                          <div className="text-center">
                            <div className="flex items-center justify-center mb-1">
                              <Map className="w-4 h-4 mr-1" />
                              <span className="font-semibold">{route.distance}</span>
                            </div>
                            <p className="text-muted-foreground">Distance</p>
                          </div>
                          <div className="text-center">
                            <div className="flex items-center justify-center mb-1">
                              <Clock className="w-4 h-4 mr-1" />
                              <span className="font-semibold">{route.estimatedTime}</span>
                            </div>
                            <p className="text-muted-foreground">Est. Time</p>
                          </div>
                          <div className="text-center">
                            <div className="flex items-center justify-center mb-1">
                              <Fuel className="w-4 h-4 mr-1" />
                              <span className="font-semibold text-success">{route.fuelSaving}</span>
                            </div>
                            <p className="text-muted-foreground">Fuel Saved</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )))}
                </div>
              </CardContent>
            </Card>

            {/* AI Insights */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  🤖 AI Route Insights | AI రూట్ అంతర్దృష్టి
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {aiInsightsState.map((insight, index) => (
                    <Card key={index} className="border-l-4 border-l-blue-500">
                      <CardContent className="p-4">
                        <h3 className="font-semibold text-lg mb-2">{insight.insight}</h3>
                        <p className="text-muted-foreground mb-2">{insight.description}</p>
                        <div className="bg-blue-50 p-3 rounded-lg">
                          <p className="font-medium text-blue-800">Recommendation: {insight.recommendation}</p>
                          <p className="text-sm text-blue-600">Impact: {insight.impact}</p>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Right Sidebar */}
      <AgriAIPilotSidePeek
        agentType="Route Expert"
        agentName="Route AI Assistant"
        agentNameTelugu="రూట్ AI సహాయకుడు"
      />

      {/* Chat Agent */}
      <AgriChatAgent />

      {showZonePopup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <Card className="w-full max-w-md">
            <CardHeader>
              <CardTitle>Run AI Route Optimizer</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Enter the zone/city to optimize assigned routes for.
                </p>
                <input
                  type="text"
                  value={zoneInput}
                  onChange={(e) => setZoneInput(e.target.value)}
                  className="w-full border rounded px-3 py-2 text-sm"
                  placeholder="e.g., Hyderabad Central"
                />
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowZonePopup(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    className="agri-button-primary"
                    onClick={handleRunAiRouteOptimizer}
                  >
                    Run Optimizer
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {notification && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50">
          <Card className={notification.type === "success" ? "border-green-500 bg-green-50" : "border-red-500 bg-red-50"}>
            <CardContent className="py-2 px-4 text-sm flex items-center justify-between gap-4">
              <span className={notification.type === "success" ? "text-green-800" : "text-red-800"}>
                {notification.message}
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setNotification(null)}
              >
                Close
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};

export default RouteOptimization;