import { Button } from "../ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Badge } from "../ui/badge";
import { Progress } from "../ui/progress";
import { ArrowLeft, Search, TrendingUp, Users, Target, Brain, Lightbulb, BarChart3, Globe, Eye, MessageSquare, CheckCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
// API base from environment so frontend can call backend directly in dev/prod
// Default to local backend when env var is not set
const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "http://127.0.0.1:8000";
import AgriChatAgent from "../AgriChatAgent";
import AgriAIPilotSidePeek from "../AgriAIPilotSidePeek";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from 'recharts';

interface MarketResearchProps {
  onNavigateBack?: () => void;
}

interface FeedbackMetrics {
  averageRating?: number;
  totalReviews?: number;
  responseRate?: number;
  positiveSentiment?: number;
}

interface MarketOverview {
  marketSize?: number;
  marketSizeGrowth?: number;
  activeCustomers?: number;
  customerGrowth?: number;
  marketShare?: number;
  marketShareGrowth?: number;
  avgOrderValue?: number;
  avgOrderGrowth?: number;
  feedbackMetrics?: FeedbackMetrics;
}

const MarketResearch = ({ onNavigateBack }: MarketResearchProps) => {
  const router = useRouter();
  const [selectedInsight, setSelectedInsight] = useState("trends");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [marketOverview, setMarketOverview] = useState<MarketOverview | null>(null);
  const [segments, setSegments] = useState<any[]>([]);
  const [trends, setTrends] = useState<any[]>([]);
  const [insights, setInsights] = useState<any[]>([]);
  const [predictions, setPredictions] = useState<any[]>([]);
  const [demographics, setDemographics] = useState<any[]>([]);
  const [seasonalDemand, setSeasonalDemand] = useState<any[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);

        // Use the new unified search endpoint. Commodities can be adjusted as needed.
        const [res, metricsRes] = await Promise.all([
          fetch(`${API_BASE}/api/market-research/search?commodities=cotton,soybean`),
          fetch(`${API_BASE}/api/consumer-feedback/metrics`).catch(() => null)
        ]);
        if (!res.ok) throw new Error(`Market research search failed: ${res.status}`);
        const data = await res.json();

        const result = data?.result || {};

        // parse metrics if available
        if (metricsRes && metricsRes.ok) {
          const metricsJson = await metricsRes.json();
          setMarketOverview(prev => ({ ...(prev || {}), feedbackMetrics: metricsJson }));
        }

        // Map result.summary -> marketOverview (defensive)
        const summary = result.summary || {};
        setMarketOverview({
          marketSize: summary.price_range?.avg ? summary.price_range.avg * 100000 : summary.marketSize || 450000000,
          marketSizeGrowth: 18,
          activeCustomers: summary.total_markets ? summary.total_markets * 1000 : 9420,
          customerGrowth: 22,
          marketShare: 15,
          avgOrderValue: summary.price_range?.avg || 720
        });

        // structured_data contains parsed market records; use it for segments/trends
        const structured = Array.isArray(result.structured_data) ? result.structured_data : [];
        setSegments(structured.slice(0, 4));
        setTrends(structured.slice(0, 5).map((r: any) => ({
          trend: r.commodity || 'Commodity',
          growth: r.maximum_price ? Math.round((r.maximum_price / (r.average_price || r.maximum_price)) * 10) : 10,
          description: `Prices in ${r.market || r.district || 'N/A'}`
        })));

        // insights: take debug or sources as fallback
        setInsights(result.sources || []);

        // predictions: flatten prices map if exists
        const pricesMap = result.prices || {};
        const prices = Object.values(pricesMap).slice(0, 5);
        setPredictions(prices);

        // demographics/seasonal remain as defaults if not provided
        setLoading(false);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to load data');
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Use structured segments returned from API. No hard-coded fallback data.
  const consumerSegments = segments;

  const marketTrends = trends;

  const competitorAnalysis = [
    {
      competitor: "BigBasket",
      marketShare: 28,
      strengths: ["Wide variety", "Quick delivery", "Brand recognition"],
      weaknesses: ["Higher prices", "Generic sourcing", "Limited traceability"],
      ourAdvantage: "Direct farmer partnerships with full traceability",
      threat: "Medium",
      strategy: "Focus on freshness and farmer stories"
    },
    {
      competitor: "Amazon Fresh",
      marketShare: 18,
      strengths: ["Prime ecosystem", "Technology", "Logistics"],
      weaknesses: ["Limited fresh focus", "Impersonal service"],
      ourAdvantage: "Specialized fresh produce expertise",
      threat: "High",
      strategy: "Build stronger community relationships"
    },
    {
      competitor: "Local Vendors",
      marketShare: 32,
      strengths: ["Personal relationships", "Flexibility", "Credit terms"],
      weaknesses: ["Quality inconsistency", "Limited variety", "No technology"],
      ourAdvantage: "Quality + technology + farmer support",
      threat: "Low",
      strategy: "Digitize and modernize traditional relationships"
    }
  ];

  const consumerInsights = insights;

  const demographicData = demographics;

  const seasonalDemandData = seasonalDemand;

  const predictiveModels = predictions;

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444'];

  return (
    <div className="min-h-screen bg-gradient-to-br from-white-50 to-white-100">
      {loading && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
        </div>
      )}

      {error && (
        <div className="fixed top-4 right-4 bg-destructive text-white p-4 rounded-md shadow-lg">
          {error}
        </div>
      )}

      {/* <AgriAgentsSidebar />
       */}
      <div className="ml-0">
        {/* Header */}
        <header className="bg-white shadow-sm border-b p-4">
          <div className="flex items-center justify-between max-w-7xl mx-auto">
            <div className="flex items-center gap-4">
              <Button onClick={() => router.push('/consumer-feedback')} variant="outline" className="flex items-center gap-2">
                <ArrowLeft className="w-4 h-4" />
                Back to Consumer Feedback
              </Button>
              <h1 className="text-2xl font-bold text-primary flex items-center gap-2">
                <Search className="w-6 h-6" />
                Market Research | మార్కెట్ రిసెర్చ్
              </h1>
            </div>
            <div className="flex gap-2">
              {['trends', 'segments', 'insights', 'predictions'].map((tab) => (
                <Button
                  key={tab}
                  variant={selectedInsight === tab ? "default" : "outline"}
                  onClick={() => setSelectedInsight(tab)}
                  size="sm"
                >
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                </Button>
              ))}
            </div>
          </div>

        </header>

        <div className="max-w-7xl mx-auto p-6 space-y-6">
          {/* Market Overview */}
          <div className="grid grid-cols-4 gap-6">
            <Card>
              <CardContent className="p-6 text-center">
                <Globe className="w-8 h-8 mx-auto mb-3 text-blue-500" />
                <div className="text-2xl font-bold">{marketOverview && marketOverview.marketSize != null ? `₹${Math.round(marketOverview.marketSize / 10000000)} Cr` : '—'}</div>
                <div className="text-sm text-muted-foreground">Market Size</div>
                <div className="text-xs text-green-600">{marketOverview && marketOverview.marketSizeGrowth != null ? `+${marketOverview.marketSizeGrowth}% YoY` : ''}</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6 text-center">
                <Users className="w-8 h-8 mx-auto mb-3 text-green-500" />
                <div className="text-2xl font-bold">{marketOverview && marketOverview.activeCustomers != null ? Number(marketOverview.activeCustomers).toLocaleString() : '—'}</div>
                <div className="text-sm text-muted-foreground">Active Customers</div>
                <div className="text-xs text-green-600">{marketOverview && marketOverview.customerGrowth != null ? `+${marketOverview.customerGrowth}% growth` : ''}</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6 text-center">
                <Target className="w-8 h-8 mx-auto mb-3 text-purple-500" />
                <div className="text-2xl font-bold">{marketOverview && marketOverview.marketShare != null ? `${marketOverview.marketShare}%` : '—'}</div>
                <div className="text-sm text-muted-foreground">Market Share</div>
                <div className="text-xs text-green-600">{marketOverview && marketOverview.marketShareGrowth != null ? `+${marketOverview.marketShareGrowth}% increase` : ''}</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6 text-center">
                <TrendingUp className="w-8 h-8 mx-auto mb-3 text-orange-500" />
                <div className="text-2xl font-bold">{marketOverview && marketOverview.avgOrderValue != null ? `₹${Math.round(marketOverview.avgOrderValue)}` : '—'}</div>
                <div className="text-sm text-muted-foreground">Avg Order Value</div>
                <div className="text-xs text-green-600">{marketOverview && marketOverview.avgOrderGrowth != null ? `+${marketOverview.avgOrderGrowth}% uplift` : ''}</div>
              </CardContent>
            </Card>
          </div>

          {/* Consumer Segments Analysis */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="w-5 h-5" />
                Consumer Segments Analysis | వినియోగదారుల విభాగాల విశ్లేషణ
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {consumerSegments.map((segment, index) => (
                  <Card key={index} className="border-l-4 border-l-primary">
                    <CardContent className="p-4">
                      <div className="grid grid-cols-12 gap-4 items-center">
                        <div className="col-span-3">
                          <h3 className="font-bold text-lg">{segment.segment}</h3>
                          <p className="text-sm text-primary">{segment.segmentTelugu}</p>
                          <div className="flex gap-4 mt-2 text-sm">
                            <span><strong>{segment.size != null ? segment.size : '—'}</strong> customers</span>
                            <Badge variant="default" className="bg-green-500">{segment.growth != null ? `+${segment.growth}%` : ''}</Badge>
                          </div>
                        </div>
                        <div className="col-span-3">
                          <p className="text-sm text-muted-foreground mb-1">Key Characteristics:</p>
                          <ul className="text-xs space-y-1">
                            {segment.keyCharacteristics.map((char: string, i: number) => (
                              <li key={i} className="flex items-center gap-1">
                                <CheckCircle className="w-3 h-3 text-green-500" />
                                {char}
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div className="col-span-3">
                          <p className="text-sm text-muted-foreground mb-1">Preferred Products:</p>
                          <div className="space-y-2">
                            {Array.isArray(segment.preferredProducts) && segment.preferredProducts.length ? segment.preferredProducts.map((product: string, i: number) => (
                              <Badge key={i} variant="outline" className="text-xs mr-1">
                                {product}
                              </Badge>
                            )) : <span className="text-xs text-muted-foreground">—</span>}
                          </div>
                        </div>
                        <div className="col-span-3 text-center">
                          <div className="space-y-2">
                            <div>
                              <p className="text-lg font-bold">{segment.avgOrder != null ? `₹${segment.avgOrder}` : '—'}</p>
                              <p className="text-xs text-muted-foreground">Avg Order</p>
                            </div>
                            <div>
                              <p className="text-lg font-bold">{segment.marketShare != null ? `${segment.marketShare}%` : '—'}</p>
                              <p className="text-xs text-muted-foreground">Market Share</p>
                            </div>
                            <div>
                              {Number.isFinite(Number(segment.loyaltyScore)) ? (
                                <>
                                  <Progress value={Number(segment.loyaltyScore)} className="h-2" />
                                  <p className="text-xs text-muted-foreground">Loyalty: {segment.loyaltyScore}%</p>
                                </>
                              ) : (
                                <>
                                  <div className="h-2 bg-gray-100 rounded" />
                                  <p className="text-xs text-muted-foreground">Loyalty: —</p>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Market Trends */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5" />
                Emerging Market Trends | అభివృద్ధి చెందుతున్న మార్కెట్ ట్రెండ్స్
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {marketTrends.map((trend, index) => (
                  <Card key={index} className="border-l-4 border-l-green-500">
                    <CardContent className="p-4">
                      <div className="grid grid-cols-12 gap-4 items-center">
                        <div className="col-span-3">
                          <h3 className="font-bold text-lg">{trend.trend}</h3>
                          <p className="text-sm text-primary">{trend.trendTelugu}</p>
                          <div className="flex items-center gap-2 mt-2">
                            <Progress value={trend.growth} className="h-2 flex-1" />
                            <Badge variant="default" className="bg-green-500">+{trend.growth}%</Badge>
                          </div>
                        </div>
                        <div className="col-span-4">
                          <p className="text-sm">{trend.description}</p>
                          <div className="flex gap-2 mt-2">
                            <Badge variant={trend.impact === 'High' ? 'default' : trend.impact === 'Medium' ? 'secondary' : 'outline'}>
                              {trend.impact} Impact
                            </Badge>
                            <Badge variant="outline">{trend.timeline}</Badge>
                          </div>
                        </div>
                        <div className="col-span-3">
                          <p className="text-sm text-muted-foreground mb-1">Action Required:</p>
                          <p className="text-sm font-medium text-orange-600">{trend.actionNeeded}</p>
                        </div>
                        <div className="col-span-2">
                          <p className="text-sm text-muted-foreground mb-1">Opportunity:</p>
                          <p className="text-sm font-bold text-green-600">{trend.opportunity}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Demographics & Seasonal Analysis */}
          <div className="grid grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Age Demographics & Spending | వయస్సు జనాభా మరియు వ్యయం</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={demographicData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="ageGroup" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="percentage" fill="#3b82f6" name="Percentage" />
                      <Bar dataKey="spending" fill="#10b981" name="Avg Spending (₹)" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Seasonal Demand Patterns | కాలానుగుణ డిమాండ్ నమూనాలు</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={seasonalDemand}>
                      <PolarGrid />
                      <PolarAngleAxis dataKey="season" />
                      <PolarRadiusAxis angle={30} domain={[0, 100]} />
                      <Radar name="Tomatoes" dataKey="tomatoes" stroke="#ef4444" fill="#ef4444" fillOpacity={0.3} />
                      <Radar name="Leafy Greens" dataKey="leafyGreens" stroke="#10b981" fill="#10b981" fillOpacity={0.3} />
                      <Radar name="Fruits" dataKey="fruits" stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.3} />
                      <Radar name="Root Vegetables" dataKey="roots" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.3} />
                      <Tooltip />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Consumer Insights */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lightbulb className="w-5 h-5" />
                Key Consumer Insights | ముఖ్య వినియోగదారు అంతర్దృష్టులు
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                {consumerInsights.map((insight, index) => (
                  <Card key={index} className="border-l-4 border-l-blue-500">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-3">
                        <div>
                          <h3 className="font-bold text-lg">{insight.insight}</h3>
                          <p className="text-sm text-primary">{insight.insightTelugu}</p>
                        </div>
                        <div className="text-right">
                          <div className="text-2xl font-bold text-blue-600">{insight.percentage}%</div>
                          <div className="text-xs text-muted-foreground">of consumers</div>
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground mb-3">{insight.description}</p>
                      <div className="space-y-2">
                        <div>
                          <p className="text-xs text-muted-foreground">Implication:</p>
                          <p className="text-sm font-medium">{insight.implication}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Recommended Action:</p>
                          <p className="text-sm font-medium text-green-600">{insight.action}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Predictive Analytics */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Brain className="w-5 h-5" />
                AI Predictive Models | AI అంచనా మోడల్స్
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {predictiveModels.map((model, index) => (
                  <Card key={index} className="border-l-4 border-l-purple-500">
                    <CardContent className="p-4">
                      <div className="grid grid-cols-12 gap-4 items-center">
                        <div className="col-span-3">
                          <h3 className="font-bold text-lg">{model.model}</h3>
                          <p className="text-sm text-primary">{model.modelTelugu}</p>
                          <div className="flex items-center gap-2 mt-2">
                            <span className="text-sm">Accuracy:</span>
                            <Progress value={model.accuracy} className="h-2 flex-1" />
                            <span className="text-sm font-bold">{model.accuracy}%</span>
                          </div>
                        </div>
                        <div className="col-span-4">
                          <p className="text-sm font-medium">{model.prediction}</p>
                          <div className="flex gap-2 mt-2">
                            <Badge variant={model.impact === 'Critical' ? 'destructive' : model.impact === 'High' ? 'default' : 'secondary'}>
                              {model.impact} Impact
                            </Badge>
                            <Badge variant="outline">
                              {model.confidence}% Confidence
                            </Badge>
                          </div>
                        </div>
                        <div className="col-span-4">
                          <p className="text-sm text-muted-foreground mb-1">Recommended Action:</p>
                          <p className="text-sm font-medium text-green-600">{model.recommendation}</p>
                        </div>
                        <div className="col-span-1">
                          <Button size="sm" className="agri-button-primary">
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
        agentType="Market Research Expert"
        agentName="Market Research AI"
        agentNameTelugu="మార్కెట్ రిసెర్చ్ AI"
        services={[
          { title: "Trend Analysis", titleTelugu: "ట్రెండ్ అనాలిసిస్", description: "AI-powered market trend identification", descriptionTelugu: "AI-ఆధారిత మార్కెట్ ట్రెండ్ గుర్తింపు", duration: "60 min", price: "₹900", icon: "📈", available: true },
          { title: "Competitive Intelligence", titleTelugu: "కాంపిటీటివ్ ఇంటెలిజెన్స్", description: "Analyze competitor strategies and positioning", descriptionTelugu: "పోటీదారుల వ్యూహాలు మరియు స్థానాన్ని విశ్లేషించండి", duration: "55 min", price: "₹800", icon: "🔍", available: true },
          { title: "Demand Forecasting", titleTelugu: "డిమాండ్ ఫోర్‌కాస్టింగ్", description: "Predict future market demand patterns", descriptionTelugu: "భవిష్యత్ మార్కెట్ డిమాండ్ నమూనాలను అంచనా వేయండి", duration: "50 min", price: "₹750", icon: "🔮", available: true },
          { title: "Consumer Insights", titleTelugu: "కన్స్యూమర్ ఇన్‌సైట్‌లు", description: "Deep consumer behavior and preference analysis", descriptionTelugu: "లోతైన వినియోగదారుల ప్రవర్తన మరియు ప్రాధాన్యత విశ్లేషణ", duration: "45 min", price: "₹650", icon: "💡", available: true }
        ]}
      />
      <AgriChatAgent />
    </div>
  );
};

export default MarketResearch;