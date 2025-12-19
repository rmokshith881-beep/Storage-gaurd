import { Button } from "../ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Badge } from "../ui/badge";
import { Progress } from "../ui/progress";
import { ArrowLeft, BarChart3, TrendingUp, Clock, DollarSign, Truck, MapPin, Users, Star, AlertCircle, CheckCircle, Target, Activity } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
// import AgriAgentsSidebar from "../AgriAgentsSidebar";
import AgriChatAgent from "../AgriChatAgent";
import AgriAIPilotSidePeek from "../AgriAIPilotSidePeek";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts';

interface DeliveryAnalyticsProps {
  onNavigateBack?: () => void;
}

const DeliveryAnalytics: React.FC<DeliveryAnalyticsProps> = ({ onNavigateBack }) => {
  const router = useRouter();
  const [selectedPeriod, setSelectedPeriod] = useState("week");

  interface DeliveryKPI {
    metric: string;
    metricTelugu: string;
    value: number;
    target: number;
    trend: string;
    status: "good" | "warning";
    icon: JSX.Element;
  }

  const DEFAULT_DELIVERY_KPIS: DeliveryKPI[] = [];

  interface PerformanceData {
    day: string;
    onTime: number;
    delayed: number;
    cancelled: number;
  }

  const DEFAULT_PERFORMANCE_DATA: PerformanceData[] = [];

  interface CostAnalysisDataPoint {
    month: string;
    month_telugu: string;
    fuel: number;
    maintenance: number;
    salaries: number;
  }

  interface CostLabel {
    en: string;
    te: string;
  }

  interface CostAnalysis {
    data: CostAnalysisDataPoint[];
    labels: {
      fuel: CostLabel;
      maintenance: CostLabel;
      salaries: CostLabel;
    };
  }

  const DEFAULT_COST_ANALYSIS: CostAnalysis = {
    data: [
      { month: 'Jan', month_telugu: 'జనవరి', fuel: 12000, maintenance: 8000, salaries: 25000 },
      { month: 'Feb', month_telugu: 'ఫిబ్రవరి', fuel: 13500, maintenance: 7500, salaries: 25000 },
      { month: 'Mar', month_telugu: 'మార్చి', fuel: 11800, maintenance: 9200, salaries: 26000 },
      { month: 'Apr', month_telugu: 'ఏప్రిల్', fuel: 14200, maintenance: 6800, salaries: 26000 },
      { month: 'May', month_telugu: 'మే', fuel: 13900, maintenance: 7200, salaries: 27000 },
      { month: 'Jun', month_telugu: 'జూన్', fuel: 12600, maintenance: 8800, salaries: 27000 }
    ],
    labels: {
      fuel: { en: 'Fuel Cost', te: 'ఇంధన వ్యయం' },
      maintenance: { en: 'Maintenance', te: 'నిర్వహణ' },
      salaries: { en: 'Salaries', te: 'జీతాలు' }
    }
  };

  interface ZonePerformance {
    zone: string;
    zoneTelugu: string;
    deliveries: number;
    onTimeRate: number;
    avgTime: number;
    cost: number;
    rating: number;
    issues: number;
  }

  const DEFAULT_ZONE_PERFORMANCE: ZonePerformance[] = [];

  interface VehicleUtilization {
    name: string;
    value: number;
    color: string;
    [key: string]: string | number;  // Add index signature for chart compatibility
  }

  const DEFAULT_VEHICLE_UTILIZATION: VehicleUtilization[] = [];

  interface CustomerFeedbackTrend {
    week: string;
    satisfaction: number;
    complaints: number;
    compliments: number;
  }

  const DEFAULT_CUSTOMER_FEEDBACK_TRENDS: CustomerFeedbackTrend[] = [];

  interface PredictiveInsight {
    insight: string;
    insightTelugu: string;
    prediction: string;
    action: string;
    impact: string;
    timeline: string;
  }

  const DEFAULT_PREDICTIVE_INSIGHTS: PredictiveInsight[] = [];

  const [deliveryKPIsState, setDeliveryKPIsState] = useState(DEFAULT_DELIVERY_KPIS);
  const [performanceDataState, setPerformanceDataState] = useState(DEFAULT_PERFORMANCE_DATA);
  const [costAnalysisState, setCostAnalysisState] = useState<CostAnalysis>(DEFAULT_COST_ANALYSIS);
  const [zonePerformanceState, setZonePerformanceState] = useState(DEFAULT_ZONE_PERFORMANCE);
  const [vehicleUtilizationState, setVehicleUtilizationState] = useState(DEFAULT_VEHICLE_UTILIZATION);
  const [customerFeedbackTrendsState, setCustomerFeedbackTrendsState] = useState(DEFAULT_CUSTOMER_FEEDBACK_TRENDS);
  const [predictiveInsightsState, setPredictiveInsightsState] = useState(DEFAULT_PREDICTIVE_INSIGHTS);

  const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ||'http://localhost:8000';

  useEffect(() => {
    let mounted = true;

    async function tryFetch(url: string): Promise<any | null> {
      try {
        const res = await fetch(url);
        if (!res.ok) {
          console.warn(`Failed to fetch ${url}: ${res.status} ${res.statusText}`);
          return null;
        }
        return await res.json();
      } catch (e) {
        console.warn(`Failed to fetch ${url}:`, e);
        return null;
      }
    }

    (async () => {
      // Fetch KPIs from analytics-details/kpis endpoint
      const kpis = await tryFetch(`${API_BASE_URL}/api/consumer-delivery/analytics-details/kpis`);
      if (mounted && kpis) {
        const formattedKPIs: DeliveryKPI[] = [
          {
            metric: "On-Time Delivery Rate",
            metricTelugu: "సమయానికి డెలివరీ రేటు",
            value: kpis.onTimeRate.value,
            target: kpis.onTimeRate.target,
            trend: kpis.onTimeRate.trend,
            status: kpis.onTimeRate.value >= kpis.onTimeRate.target ? "good" : "warning",
            icon: <Clock className="w-5 h-5" />
          },
          {
            metric: "Average Delivery Time",
            metricTelugu: "సగటు డెలివరీ సమయం",
            value: kpis.avgDeliveryTime.value,
            target: kpis.avgDeliveryTime.target,
            trend: kpis.avgDeliveryTime.trend,
            status: kpis.avgDeliveryTime.value <= kpis.avgDeliveryTime.target ? "good" : "warning",
            icon: <TrendingUp className="w-5 h-5" />
          },
          {
            metric: "Customer Satisfaction",
            metricTelugu: "కస్టమర్ సంతృప్తి",
            value: kpis.customerSatisfaction.value,
            target: kpis.customerSatisfaction.target,
            trend: kpis.customerSatisfaction.trend,
            status: kpis.customerSatisfaction.value >= kpis.customerSatisfaction.target ? "good" : "warning",
            icon: <Star className="w-5 h-5" />
          },
          {
            metric: "Delivery Cost per Order",
            metricTelugu: "ప్రతి ఆర్డర్ డెలివరీ వ్యయం",
            value: kpis.deliveryCostPerOrder.value,
            target: kpis.deliveryCostPerOrder.target,
            trend: kpis.deliveryCostPerOrder.trend,
            status: kpis.deliveryCostPerOrder.value <= kpis.deliveryCostPerOrder.target ? "good" : "warning",
            icon: <DollarSign className="w-5 h-5" />
          }
        ];
        setDeliveryKPIsState(formattedKPIs);
      }

      // Fetch performance data
      const perf = await tryFetch(`${API_BASE_URL}/api/consumer-delivery/delivery/performance`);
      if (mounted && Array.isArray(perf)) {
        const formattedPerf: PerformanceData[] = perf.map(p => ({
          day: p.day,
          onTime: p.onTime,
          delayed: p.delayed,
          cancelled: p.cancelled
        }));
        setPerformanceDataState(formattedPerf);
      }

      // Fetch cost analysis data
      const costs = await tryFetch(`${API_BASE_URL}/api/consumer-delivery/analytics-details/cost-analysi`);
      if (mounted && costs?.data && costs?.labels) {
        setCostAnalysisState(costs as CostAnalysis);
      }

      // Fetch zone performance data
      const zones = await tryFetch(`${API_BASE_URL}/api/consumer-delivery/delivery/zones`);
      if (mounted && Array.isArray(zones)) {
        const formattedZones: ZonePerformance[] = zones.map(z => ({
          zone: z.zone,
          zoneTelugu: z.zoneTelugu,
          deliveries: z.deliveries,
          onTimeRate: z.onTimeRate,
          avgTime: z.avgTime,
          cost: z.cost,
          rating: z.rating,
          issues: z.issues
        }));
        setZonePerformanceState(formattedZones);
      }

      // Fetch vehicle utilization data
      const vehicles = await tryFetch(`${API_BASE_URL}/api/consumer-delivery/analytics-details/vehicle-utilization`);
      if (mounted && Array.isArray(vehicles)) {
        const formattedVehicles: VehicleUtilization[] = vehicles.map(v => ({
          name: v.name,
          value: v.value,
          color: v.color
        }));
        setVehicleUtilizationState(formattedVehicles);
      }

      // Fetch feedback trends
      const feedback = await tryFetch(`${API_BASE_URL}/api/consumer-delivery/delivery/feedback-trends`);
      if (mounted && Array.isArray(feedback)) {
        const formattedFeedback: CustomerFeedbackTrend[] = feedback.map(f => ({
          week: f.week,
          satisfaction: f.satisfaction,
          complaints: f.complaints,
          compliments: f.compliments
        }));
        setCustomerFeedbackTrendsState(formattedFeedback);
      }

      // Fetch predictive insights
      const insights = await tryFetch(`${API_BASE_URL}/api/consumer-delivery/delivery/predictive-insights`);
      if (mounted && Array.isArray(insights)) {
        const formattedInsights: PredictiveInsight[] = insights.map(i => ({
          insight: i.insight,
          insightTelugu: i.insightTelugu,
          prediction: i.prediction,
          action: i.action,
          impact: i.impact,
          timeline: i.timeline
        }));
        setPredictiveInsightsState(formattedInsights);
      }
    })();

    return () => { mounted = false; };
  }, []);

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6'];

  return (
    <div className="min-h-screen bg-gradient-to-br from-white-50 to-white-100">
      {/* <AgriAgentsSidebar />
       */}
      <div className="ml-0">
        {/* Header */}
        <header className="bg-white shadow-sm border-b p-4">
          <div className="flex items-center justify-between max-w-7xl mx-auto">
            <div className="flex items-center gap-4">
              <Button onClick={() => router.push('/consumer-delivery')} variant="outline" className="flex items-center gap-2">
                <ArrowLeft className="w-4 h-4" />
                Back to Consumer Delivery
              </Button>
              <h1 className="text-2xl font-bold text-primary flex items-center gap-2">
                <BarChart3 className="w-6 h-6" />
                Delivery Analytics | డెలివరీ అనలిటిక్స్
              </h1>
            </div>
            <div className="flex gap-2">
              {['day', 'week', 'month'].map((period) => (
                <Button
                  key={period}
                  variant={selectedPeriod === period ? "default" : "outline"}
                  onClick={() => setSelectedPeriod(period)}
                  size="sm"
                >
                  {period.charAt(0).toUpperCase() + period.slice(1)}
                </Button>
              ))}
            </div>
          </div>
        </header>

        <div className="max-w-7xl mx-auto p-6 space-y-6">
          {/* Key Performance Indicators */}
          <div className="grid grid-cols-4 gap-6">
            {deliveryKPIsState.map((kpi, index) => (
              <Card key={index}>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className={`p-2 rounded-lg ${kpi.status === 'good' ? 'bg-green-100 text-green-600' :
                        kpi.status === 'warning' ? 'bg-yellow-100 text-yellow-600' :
                          'bg-red-100 text-red-600'
                      }`}>
                      {kpi.icon}
                    </div>
                    <Badge variant={kpi.status === 'good' ? 'default' : 'secondary'}>
                      {kpi.trend}
                    </Badge>
                  </div>
                  <div className="space-y-2">
                    <h3 className="font-semibold text-sm text-muted-foreground">{kpi.metric}</h3>
                    <p className="text-xs text-primary">{kpi.metricTelugu}</p>
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl font-bold">
                        {kpi.metric.includes('Time') ? `${kpi.value} hrs` :
                          kpi.metric.includes('Cost') ? `₹${kpi.value}` :
                            kpi.metric.includes('Satisfaction') ? kpi.value : `${kpi.value}%`}
                      </span>
                      <span className="text-sm text-muted-foreground">
                        / {kpi.metric.includes('Time') ? `${kpi.target} hrs` :
                          kpi.metric.includes('Cost') ? `₹${kpi.target}` :
                            kpi.metric.includes('Satisfaction') ? kpi.target : `${kpi.target}%`}
                      </span>
                    </div>
                    <Progress
                      value={(kpi.value / kpi.target) * 100}
                      className="h-2"
                    />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Performance Charts */}
          <div className="grid grid-cols-2 gap-6">
            {/* Weekly Performance */}
            <Card>
              <CardHeader>
                <CardTitle>Weekly Delivery Performance | వారంలోని డెలివరీ పనితీరు</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={performanceDataState}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="day" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="onTime" stackId="a" fill="#10b981" name="On Time" />
                      <Bar dataKey="delayed" stackId="a" fill="#f59e0b" name="Delayed" />
                      <Bar dataKey="cancelled" stackId="a" fill="#ef4444" name="Cancelled" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Vehicle Utilization */}
            <Card>
              <CardHeader>
                <CardTitle>Vehicle Utilization | వాహన వినియోగం</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={vehicleUtilizationState}
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                        label={({ name, value }) => `${name}: ${value}%`}
                      >
                        {vehicleUtilizationState.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Zone Performance Analysis */}
          <Card>
            <CardHeader>
              <CardTitle>Zone Performance Analysis | జోన్ పనితీరు విశ్లేషణ</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-3">Zone | జోన్</th>
                      <th className="text-center p-3">Deliveries | డెలివరీలు</th>
                      <th className="text-center p-3">On-Time Rate | సమయానికి రేటు</th>
                      <th className="text-center p-3">Avg Time | సగటు సమయం</th>
                      <th className="text-center p-3">Cost/Order | వ్యయం/ఆర్డర్</th>
                      <th className="text-center p-3">Rating | రేటింగ్</th>
                      <th className="text-center p-3">Issues | సమస్యలు</th>
                    </tr>
                  </thead>
                  <tbody>
                    {zonePerformanceState.map((zone, index) => (
                      <tr key={index} className="border-b hover:bg-gray-50">
                        <td className="p-3">
                          <div>
                            <div className="font-semibold">{zone.zone}</div>
                            <div className="text-sm text-primary">{zone.zoneTelugu}</div>
                          </div>
                        </td>
                        <td className="text-center p-3 font-semibold">{zone.deliveries}</td>
                        <td className="text-center p-3">
                          <Badge variant={zone.onTimeRate >= 95 ? "default" : "secondary"}>
                            {zone.onTimeRate}%
                          </Badge>
                        </td>
                        <td className="text-center p-3">{zone.avgTime} hrs</td>
                        <td className="text-center p-3">₹{zone.cost}</td>
                        <td className="text-center p-3">
                          <div className="flex items-center justify-center gap-1">
                            <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                            <span>{zone.rating}</span>
                          </div>
                        </td>
                        <td className="text-center p-3">
                          <Badge variant={zone.issues <= 10 ? "default" : "destructive"}>
                            {zone.issues}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* Cost Analysis */}
          <Card>
            <CardHeader>
              <CardTitle>Monthly Cost Analysis | మాసిక వ్యయ విశ్లేషణ</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={costAnalysisState?.data || []}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis 
                      dataKey="month"
                      tickFormatter={(value) => {
                        const item = costAnalysisState?.data?.find(d => d.month === value);
                        return item ? `${value}\n${item.month_telugu}` : value;
                      }}
                    />
                    <YAxis />
                    <Tooltip
                      formatter={(value, name) => {
                        const label = costAnalysisState?.labels?.[name as keyof typeof costAnalysisState.labels];
                        return [`₹${value}`, label ? `${label.en} | ${label.te}` : name];
                      }}
                    />
                    <Bar 
                      dataKey="fuel" 
                      stackId="a" 
                      fill="#3b82f6" 
                      name="fuel"
                    />
                    <Bar 
                      dataKey="maintenance" 
                      stackId="a" 
                      fill="#10b981" 
                      name="maintenance"
                    />
                    <Bar 
                      dataKey="salaries" 
                      stackId="a" 
                      fill="#f59e0b" 
                      name="salaries"
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Predictive Insights */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="w-5 h-5" />
                AI Predictive Insights | AI అంచనా అంతర్దృష్టులు
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {predictiveInsightsState.map((insight, index) => (
                  <Card key={index} className="border-l-4 border-l-blue-500">
                    <CardContent className="p-4">
                      <div className="grid grid-cols-4 gap-4 items-center">
                        <div>
                          <h3 className="font-semibold text-lg">{insight.insight}</h3>
                          <p className="text-sm text-primary">{insight.insightTelugu}</p>
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground mb-1">Prediction:</p>
                          <p className="font-medium">{insight.prediction}</p>
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground mb-1">Action:</p>
                          <p className="font-medium text-green-600">{insight.action}</p>
                          <p className="text-xs text-muted-foreground mt-1">Impact: {insight.impact}</p>
                        </div>
                        <div className="text-right">
                          <Badge variant="outline">{insight.timeline}</Badge>
                          <Button size="sm" className="ml-2 agri-button-primary">
                            Act Now
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <AgriAIPilotSidePeek
        agentType="Analytics Expert"
        agentName="Delivery Analytics AI"
        agentNameTelugu="డెలివరీ అనలిటిక్స్ AI"
        services={[
          { title: "Performance Analytics", titleTelugu: "పనితీరు అనలిటిక్స్", description: "Comprehensive delivery performance analysis", descriptionTelugu: "సమగ్ర డెలివరీ పనితీరు విశ్లేషణ", duration: "45 min", price: "₹700", icon: BarChart3, available: true },
          { title: "Cost Analysis", titleTelugu: "వ్యయ విశ్లేషణ", description: "Detailed cost breakdown and optimization", descriptionTelugu: "వివరణాత్మక వ్యయ విభజన మరియు ఆప్టిమైజేషన్", duration: "40 min", price: "₹600", icon: TrendingUp, available: true },
          { title: "Predictive Insights", titleTelugu: "ప్రిడిక్టివ్ ఇన్‌సైట్‌లు", description: "AI-powered future trend predictions", descriptionTelugu: "AI-ఆధారిత భవిష్యత్ ట్రెండ్ అంచనాలు", duration: "50 min", price: "₹800", icon: Activity, available: true },
          { title: "Customer Satisfaction Analysis", titleTelugu: "కస్టమర్ సంతృప్తి విశ్లేషణ", description: "Analyze customer feedback and satisfaction", descriptionTelugu: "కస్టమర్ ఫీడ్‌బ్యాక్ మరియు సంతృప్తిని విశ్లేషించండి", duration: "35 min", price: "₹500", icon: Star, available: true }
        ]}
      />
      <AgriChatAgent />
    </div>
  );
};

export default DeliveryAnalytics;