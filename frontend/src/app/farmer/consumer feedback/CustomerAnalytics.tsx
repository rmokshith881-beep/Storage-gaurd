import { Button } from "../ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Badge } from "../ui/badge";
import { Progress } from "../ui/progress";
import { ArrowLeft, Users, TrendingUp, Eye, BarChart3, PieChart } from "lucide-react";
import { useRouter } from "next/navigation";  // Replace react-router-dom with Next.js navigation
import { useState, useEffect } from "react";
// API base from environment so frontend can call backend directly in dev/prod
// Default to local backend when env var is not set
const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "http://127.0.0.1:8000";
// import AgriAgentsSidebar from "../AgriAgentsSidebar";
import AgriChatAgent from "../AgriChatAgent";
import AgriAIPilotSidePeek from "../AgriAIPilotSidePeek";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart as RechartsPieChart, Cell, Pie } from 'recharts';

interface CustomerAnalyticsProps {
  onNavigateBack?: () => void;
}

interface PurchaseCategory {
  category: string;
  order_count: number;
  total_quantity: number;
  total_revenue: number;
  unique_customers: number;
  avg_order_value: number;
  revenue_percentage: number;
  [key: string]: any; // For Recharts compatibility
}

interface PurchasePatterns {
  categories: PurchaseCategory[];
  total_categories: number;
  total_revenue: number;
  analysis_period: string;
}

interface TopProduct {
  product_id: string;
  product_name: string;
  category: string;
  order_count: number;
  total_quantity: number;
  total_revenue: number;
  avg_order_value: number;
  unique_customers: number;
  avg_rating: number;
  review_count: number;
  growth_trend: string;
  performance_score: number;
}

interface CustomerSegment {
  segment: string;
  segmentTelugu: string;
  size: number;
  growth: string;
  avgOrder: string;
  frequency: string;
  preferences: string[];
  satisfaction: number;
}

const CustomerAnalytics = ({ onNavigateBack }: CustomerAnalyticsProps) => {
  const router = useRouter();  // Replace useNavigate with useRouter
  const [selectedPeriod, setSelectedPeriod] = useState("month");

  // API data states
  const [customerSegments, setCustomerSegments] = useState<CustomerSegment[]>([]);
  const [behaviorData, setBehaviorData] = useState<any[]>([]);
  const [customerLifecycle, setCustomerLifecycle] = useState<any[]>([]);
  const [purchasePatterns, setPurchasePatterns] = useState<PurchasePatterns | null>(null);
  const [topProducts, setTopProducts] = useState<TopProduct[]>([]);
  const [metrics, setMetrics] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch data from APIs
  useEffect(() => {
    const fetchAllData = async () => {
      try {
        setLoading(true);
        setError(null);

        // Fetch customer segments
        const segmentsRes = await fetch(`${API_BASE}/api/consumer-feedback/demand-trends/segments`);
        if (!segmentsRes.ok) throw new Error(`Segments fetch failed: ${segmentsRes.status}`);
        const segmentsData = await segmentsRes.json();

        // Fetch monthly trends for behavior data
        const monthlyRes = await fetch(`${API_BASE}/api/consumer-feedback/demand-trends/monthly`);
        if (!monthlyRes.ok) throw new Error(`Monthly trends fetch failed: ${monthlyRes.status}`);
        const monthlyData = await monthlyRes.json();

        // Fetch customer lifecycle data
        const lifecycleRes = await fetch(`${API_BASE}/api/consumer-feedback/customer-lifecycle`);
        if (!lifecycleRes.ok) throw new Error(`Customer lifecycle fetch failed: ${lifecycleRes.status}`);
        const lifecycleData = await lifecycleRes.json();

        // Fetch overall metrics
        const metricsRes = await fetch(`${API_BASE}/api/consumer-feedback/metrics`);
        if (!metricsRes.ok) throw new Error(`Metrics fetch failed: ${metricsRes.status}`);
        const metricsData = await metricsRes.json();

        // Fetch purchase patterns
        const patternsRes = await fetch(`${API_BASE}/api/consumer-feedback/purchase-patterns`);
        if (!patternsRes.ok) throw new Error(`Purchase patterns fetch failed: ${patternsRes.status}`);
        const patternsData = await patternsRes.json();

        // Fetch top products
        const productsRes = await fetch(`${API_BASE}/api/consumer-feedback/top-products?limit=10`);
        if (!productsRes.ok) throw new Error(`Top products fetch failed: ${productsRes.status}`);
        const productsData = await productsRes.json();

        // Transform API data to component format
        setCustomerSegments(transformSegmentsData(segmentsData));
        setBehaviorData(transformMonthlyData(monthlyData));
        setCustomerLifecycle(lifecycleData.lifecycle_stages || []);
        setPurchasePatterns(patternsData);
        setTopProducts(productsData.products || []);
        setMetrics(metricsData);

      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to load analytics data');
      } finally {
        setLoading(false);
      }
    };

    fetchAllData();
  }, []);

  // Transform functions for API data
  const transformSegmentsData = (apiData: any) => {
    // Transform backend segments data to frontend format
    if (!apiData?.segments) return [];

    return apiData.segments.map((segment: any, index: number) => ({
      segment: segment.segment_name || `Segment ${index + 1}`,
      segmentTelugu: segment.segment_name_telugu || `విభాగం ${index + 1}`,
      size: segment.customer_count || 0,
      growth: segment.growth_rate ? `${segment.growth_rate > 0 ? '+' : ''}${segment.growth_rate}%` : '+0%',
      avgOrder: `₹${segment.avg_order_value || 0}`,
      frequency: segment.order_frequency || 'Weekly',
      preferences: segment.top_categories?.split(',') || [],
      satisfaction: segment.avg_satisfaction || 4.5
    }));
  };

  const transformMonthlyData = (apiData: any) => {
    // Transform backend monthly data to frontend format
    if (!apiData?.chart_data && !apiData?.trends) return [];

    const trends = apiData.chart_data || apiData.trends || [];
    return trends.map((trend: any) => ({
      month: trend.month || 'Jan',
      orders: trend.demand || trend.orders || 0,
      revenue: trend.revenue || 0,
      newCustomers: trend.customers || 0
    }));
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-white-50 to-white-100">
      {/* <AgriAgentsSidebar /> */}

      <div className="ml-0">
        <div className="max-w-7xl mx-auto p-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
              <Button
                onClick={() => router.push('/farmer/consumer-feedback')}  // Update navigation
                variant="outline"
                className="flex items-center gap-2"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Consumer Feedback
              </Button>
              <h1 className="text-3xl font-bold text-primary flex items-center gap-2">
                📈 Customer Analytics | కస్టమర్ అనలిటిక్స్
              </h1>
            </div>
            <div className="flex gap-2">
              <Button
                variant={selectedPeriod === "week" ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedPeriod("week")}
              >
                Week
              </Button>
              <Button
                variant={selectedPeriod === "month" ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedPeriod("month")}
              >
                Month
              </Button>
              <Button
                variant={selectedPeriod === "year" ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedPeriod("year")}
              >
                Year
              </Button>
            </div>
          </div>

          {/* Loading and Error States */}
          {loading && (
            <div className="flex items-center justify-center py-12">
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2"></div>
                <p className="text-muted-foreground">Loading customer analytics...</p>
              </div>
            </div>
          )}

          {error && (
            <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4 text-center">
              <p className="text-destructive font-medium">Failed to load analytics</p>
              <p className="text-destructive/80 text-sm">{error}</p>
              <Button
                variant="outline"
                size="sm"
                className="mt-2"
                onClick={() => window.location.reload()}
              >
                Retry
              </Button>
            </div>
          )}

          {/* Feedback metrics (from backend) */}
          {!loading && !error && (
            <div className="space-y-6">
              {/* Customer Lifecycle */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="w-5 h-5" />
                    Customer Lifecycle Analysis | కస్టమర్ లైఫ్‌సైకిల్ విశ్లేషణ
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {customerLifecycle.length > 0 ? (
                    <div className="grid grid-cols-4 gap-4">
                      {customerLifecycle.map((stage, index) => (
                        <div key={index} className="p-4 bg-gradient-field rounded-lg text-center">
                          <div className="text-2xl font-bold text-primary">{stage.count}</div>
                          <p className="text-sm font-medium">{stage.stage}</p>
                          <div className="flex justify-center items-center mt-2">
                            <Progress value={stage.percentage} className="w-16 h-2 mr-2" />
                            <span className={`text-xs font-semibold ${stage.trend.startsWith('+') ? 'text-success' : 'text-destructive'
                              }`}>
                              {stage.trend}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center p-8 text-muted-foreground">
                      <Users className="w-8 h-8 mx-auto mb-2 opacity-50" />
                      <p>Customer lifecycle data will be loaded from API</p>
                      <p className="text-sm">Real-time customer segmentation coming soon</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Purchase Behavior Trends */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5" />
                    Purchase Behavior Trends | కొనుగోలు ప్రవర్తన ట్రెండ్స్
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <h3 className="font-semibold mb-3">Monthly Performance</h3>
                      <div className="h-64">
                        {behaviorData.length > 0 ? (
                          <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={behaviorData}>
                              <CartesianGrid strokeDasharray="3 3" />
                              <XAxis dataKey="month" />
                              <YAxis />
                              <Tooltip />
                              <Line type="monotone" dataKey="orders" stroke="#22c55e" strokeWidth={3} name="Orders" />
                              <Line type="monotone" dataKey="newCustomers" stroke="#3b82f6" strokeWidth={3} name="New Customers" />
                            </LineChart>
                          </ResponsiveContainer>
                        ) : (
                          <div className="flex items-center justify-center h-full text-center text-muted-foreground">
                            <div>
                              <BarChart3 className="w-8 h-8 mx-auto mb-2 opacity-50" />
                              <p>Monthly performance data loading...</p>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                    <div>
                      <h3 className="font-semibold mb-3">Purchase Categories</h3>
                      <div className="h-64">
                        {purchasePatterns ? (
                          <ResponsiveContainer width="100%" height="100%">
                            <RechartsPieChart>
                              <Pie
                                data={purchasePatterns.categories}
                                cx="50%"
                                cy="50%"
                                innerRadius={40}
                                outerRadius={80}
                                fill="#8884d8"
                                dataKey="revenue_percentage"
                                label={(props: any) => {
                                  const data = props.payload as PurchaseCategory;
                                  return `${data.category} (${data.revenue_percentage.toFixed(1)}%)`;
                                }}
                              >
                                {purchasePatterns.categories.map((entry: PurchaseCategory, index: number) => (
                                  <Cell key={`cell-${index}`} fill={`hsl(${index * 45}, 70%, 60%)`} />
                                ))}
                              </Pie>
                              <Tooltip
                                formatter={(value: any) => [`${Number(value).toFixed(1)}%`, 'Revenue Share']}
                                labelFormatter={(label: any, payload: any) => {
                                  if (payload && payload[0] && payload[0].payload) {
                                    return `Category: ${payload[0].payload.category}`;
                                  }
                                  return 'Category';
                                }}
                              />
                            </RechartsPieChart>
                          </ResponsiveContainer>
                        ) : (
                          <div className="h-full flex items-center justify-center text-center text-muted-foreground">
                            <div>
                              <PieChart className="w-8 h-8 mx-auto mb-2 opacity-50" />
                              <p>Purchase pattern data loading...</p>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Customer Segments */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="w-5 h-5" />
                    Customer Segments | కస్టమర్ విభాగాలు
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {customerSegments.length > 0 ? (
                      customerSegments.map((segment, index) => (
                        <Card key={index} className="border-l-4 border-l-primary">
                          <CardContent className="p-4">
                            <div className="flex justify-between items-start mb-3">
                              <div>
                                <h3 className="font-semibold text-lg">{segment.segment}</h3>
                                <p className="text-primary text-sm">{segment.segmentTelugu}</p>
                              </div>
                              <div className="text-right">
                                <Badge variant="default" className="bg-green-500">
                                  {segment.growth} Growth
                                </Badge>
                                <div className="flex items-center gap-1 mt-1">
                                  <span className="text-yellow-400">★</span>
                                  <span className="text-sm font-medium">{segment.satisfaction}</span>
                                </div>
                              </div>
                            </div>
                            <div className="grid grid-cols-4 gap-4 mb-3">
                              <div className="text-center">
                                <div className="text-lg font-bold text-primary">{segment.size.toLocaleString()}</div>
                                <p className="text-xs text-muted-foreground">Customers</p>
                              </div>
                              <div className="text-center">
                                <div className="text-lg font-bold text-primary">{segment.avgOrder}</div>
                                <p className="text-xs text-muted-foreground">Avg Order</p>
                              </div>
                              <div className="text-center">
                                <div className="text-lg font-bold text-primary">{segment.frequency}</div>
                                <p className="text-xs text-muted-foreground">Frequency</p>
                              </div>
                              <div className="text-center">
                                <div className="text-lg font-bold text-primary">{segment.satisfaction}★</div>
                                <p className="text-xs text-muted-foreground">Satisfaction</p>
                              </div>
                            </div>
                            <div>
                              <p className="text-xs font-medium mb-1">Preferences:</p>
                              <div className="flex flex-wrap gap-1">
                                {segment.preferences.map((pref: string, i: number) => (
                                  <Badge key={i} variant="outline" className="text-xs">
                                    {pref}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))
                    ) : (
                      <div className="text-center p-8 text-muted-foreground">
                        <Users className="w-8 h-8 mx-auto mb-2 opacity-50" />
                        <p>Customer segment data will be loaded from API</p>
                        <p className="text-sm">Real-time customer segmentation coming soon</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Top Products */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Eye className="w-5 h-5" />
                    Top Performing Products | అధిక అమ్మకాల ఉత్పత్తులు
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {topProducts.length > 0 ? (
                    <div className="space-y-4">
                      {topProducts.slice(0, 5).map((product, index) => (
                        <Card key={product.product_id} className="border-l-4 border-l-green-500">
                          <CardContent className="p-4">
                            <div className="flex justify-between items-start mb-2">
                              <div>
                                <h3 className="font-semibold">{product.product_name}</h3>
                                <p className="text-sm text-muted-foreground">{product.category}</p>
                              </div>
                              <div className="text-right">
                                <Badge
                                  variant="outline"
                                  className={`${product.growth_trend === 'high_growth' ? 'bg-green-100 text-green-800' :
                                    product.growth_trend === 'moderate_growth' ? 'bg-blue-100 text-blue-800' :
                                      product.growth_trend === 'stable' ? 'bg-gray-100 text-gray-800' :
                                        'bg-red-100 text-red-800'
                                    }`}
                                >
                                  {product.growth_trend.replace('_', ' ').toUpperCase()}
                                </Badge>
                              </div>
                            </div>
                            <div className="grid grid-cols-4 gap-4 mb-2">
                              <div className="text-center">
                                <div className="text-lg font-bold text-primary">₹{product.total_revenue.toLocaleString()}</div>
                                <p className="text-xs text-muted-foreground">Revenue</p>
                              </div>
                              <div className="text-center">
                                <div className="text-lg font-bold text-primary">{product.order_count}</div>
                                <p className="text-xs text-muted-foreground">Orders</p>
                              </div>
                              <div className="text-center">
                                <div className="text-lg font-bold text-primary">{product.avg_rating}★</div>
                                <p className="text-xs text-muted-foreground">Rating</p>
                              </div>
                              <div className="text-center">
                                <div className="text-lg font-bold text-primary">{product.performance_score}</div>
                                <p className="text-xs text-muted-foreground">Score</p>
                              </div>
                            </div>
                            <Progress value={product.performance_score} className="h-2" />
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center p-8 text-muted-foreground">
                      <Eye className="w-8 h-8 mx-auto mb-2 opacity-50" />
                      <p>Top products data loading...</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </div>

      {/* Right Sidebar */}
      <AgriAIPilotSidePeek
        agentType="Analytics Expert"
        agentName="Analytics AI Assistant"
        agentNameTelugu="అనలిటిక్స్ AI సహాయకుడు"
      />

      {/* Chat Agent */}
      <AgriChatAgent />
    </div>
  );
};

export default CustomerAnalytics;