'use client';

import { Button } from "../ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Badge } from "../ui/badge";
import { Progress } from "../ui/progress";
import { ArrowLeft, Star, TrendingUp, Heart, MessageSquare, Users, Target, Brain, Award, BarChart3, ThumbsUp, AlertCircle, Lightbulb, Phone, Mail } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
// Use NEXT_PUBLIC_API_BASE to target backend in development/production
// Default to local backend when env var is not set to avoid 404s from Next dev server
const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "http://127.0.0.1:8000";
import AgriChatAgent from "../AgriChatAgent";
import AgriAIPilotSidePeek from "../AgriAIPilotSidePeek";
import AgentVideoSection from "../AgentVideoSection";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';

interface ConsumerFeedbackProps {
  onCustomerAnalyticsClick?: () => void;
  onReviewManagementClick?: () => void;
  onLoyaltyProgramsClick?: () => void;
  onMarketResearchClick?: () => void;
}

const ConsumerFeedback = ({
  onCustomerAnalyticsClick,
  onReviewManagementClick,
  onLoyaltyProgramsClick,
  onMarketResearchClick
}: ConsumerFeedbackProps) => {
  const router = useRouter();
  const [selectedModule, setSelectedModule] = useState<string>("market");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [metrics, setMetrics] = useState<any>(null);
  const [reviews, setReviews] = useState<any[]>([]);
  // Removed hard-coded fallback arrays — these will be empty until API provides data
  const [demandTrends, setDemandTrends] = useState<any[]>([]);
  const [customerSegments, setCustomerSegments] = useState<any[]>([]);
  const [sentimentAnalysis, setSentimentAnalysis] = useState<any | null>(null);
  const [marketInsights, setMarketInsights] = useState<any[]>([]);
  const [loyaltyProgram, setLoyaltyProgram] = useState<any | null>(null);
  const [competitiveAnalysis, setCompetitiveAnalysis] = useState<any[]>([]);
  const [trendPredictions, setTrendPredictions] = useState<any[]>([]);
  const [aiRecommendations, setAiRecommendations] = useState<any[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        // Fetch metrics, reviews, and demand trends in parallel using fetch
        const [metricsRes, reviewsRes, demandTrendsRes, aiRecommendationsRes] = await Promise.all([
          fetch(`${API_BASE}/api/consumer-feedback/metrics`),
          fetch(`${API_BASE}/api/consumer-feedback?limit=3`), // Remove status filter since records have null status
          fetch(`${API_BASE}/api/consumer-feedback/dashboard/demand-trends?months=6`),
          fetch(`${API_BASE}/recommendations/latest/unified`)
        ]);

        if (!metricsRes.ok) throw new Error(`Metrics fetch failed: ${metricsRes.status}`);
        if (!reviewsRes.ok) throw new Error(`Reviews fetch failed: ${reviewsRes.status}`);
        if (!demandTrendsRes.ok) throw new Error(`Demand trends fetch failed: ${demandTrendsRes.status}`);

        const metricsJson = await metricsRes.json();
        const reviewsJson = await reviewsRes.json();
        const demandTrendsJson = await demandTrendsRes.json();

        // Handle AI recommendations - don't throw error if not available
        let aiRecommendationsJson = null;
        if (aiRecommendationsRes.ok) {
          try {
            aiRecommendationsJson = await aiRecommendationsRes.json();
          } catch (e) {
            console.warn('Failed to parse AI recommendations:', e);
          }
        } else {
          console.warn(`AI recommendations fetch failed: ${aiRecommendationsRes.status}`);
        }

        setMetrics(metricsJson);
        setReviews(reviewsJson);
        setDemandTrends(demandTrendsJson);

        // Transform and set AI recommendations
        if (aiRecommendationsJson && aiRecommendationsJson.crop_recommendations) {
          const transformedRecommendations = aiRecommendationsJson.crop_recommendations.map((rec: any) => ({
            crop: rec.crop_name || rec.crop || 'Unknown Crop',
            cropTeugu: rec.crop_name_telugu || rec.cropTelugu || 'తెలియని పంట',
            reason: rec.recommendation_reason || rec.reason || 'AI-based recommendation for optimal yield',
            demand: rec.market_demand || rec.demand || 'Moderate',
            profitIncrease: rec.expected_profit_increase || rec.profitIncrease || '+15%'
          }));
          setAiRecommendations(transformedRecommendations);
        } else {
          console.warn('No valid crop recommendations data found');
          setAiRecommendations([]);
        }

        setLoading(false);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to load data');
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Recent feedback comes directly from API (reviews state). No hard-coded fallbacks.
  const recentFeedback = reviews;

  // Use real metrics provided by the API only. No frontend fallbacks.
  const trustMetrics = {
    overallRating: metrics?.averageRating ?? null,
    totalReviews: metrics?.totalReviews ?? null,
    qualityScore: metrics?.detailRatings?.quality ?? null,
    deliveryScore: metrics?.detailRatings?.delivery ?? null,
    freshnessScore: metrics?.detailRatings?.freshness ?? null,
    packagingScore: metrics?.detailRatings?.packaging ?? null
  };

  // Additional API-driven fields
  const responseRate = metrics?.responseRate ?? metrics?.response_rate ?? null;
  const positiveSentiment = metrics?.positiveSentiment ?? metrics?.positive_sentiment ?? null;
  const ratingDistribution = metrics?.ratingDistribution ?? metrics?.rating_distribution ?? null;

  // Hard-coded arrays removed. The UI will show empty-state placeholders until backend provides these datasets.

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

      <div className="ml-0">{/* Content area with sidebar spacing */}
        {/* Header
        <header className="sticky top-0 z-50 bg-white shadow-sm border-b p-4">
          <div className="flex items-center justify-between max-w-7xl mx-auto">
            <div className="flex items-center gap-4">
              <Button onClick={() => router.push('/consumer-delivery')} variant="outline" className="flex items-center gap-2">
                <ArrowLeft className="w-4 h-4" />
                Back to Delivery
              </Button>
              <h1 className="text-2xl font-bold text-primary flex items-center gap-2">
                💝 Consumer Feedback & Loyalty | వినియోగదారు ప్రతిస్పందన
              </h1>
            </div>
            <div className="flex gap-2" />
          </div>
        </header> */}

        {/* Hero Section */}
        <div className="relative h-64 overflow-hidden">
          <img
            src="/happy-family-fresh-food.jpg"
            alt="Happy family receiving fresh food at home"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
            <div className="text-center text-white">
              <h2 className="text-4xl font-bold mb-2">Happy Families, Fresh Food</h2>
              <p className="text-xl">Building trust through quality and transparency</p>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto p-6">
          {/* Main Content */}
          <div className="grid grid-cols-8 gap-6">
            <div className="col-span-9 space-y-6">
              {/* Consumer Feedback Navigation */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                {/* Review Management Card */}
                <Card
                  className={`cursor-pointer hover:shadow-lg transition-all duration-300 border-2 ${selectedModule === "review" ? 'ring-2 ring-primary border-primary' : 'hover:border-primary'}`}
                  onClick={() => {
                    setSelectedModule("review");
                    if (onReviewManagementClick) {
                      onReviewManagementClick();
                    } else {
                      router.push("/consumer-feedback/review-management");
                    }
                  }}
                >
                  <CardContent className="p-6 text-center">
                    <div className="text-4xl mb-3">⭐</div>
                    <h3 className="font-semibold text-lg mb-1">Review Management</h3>
                    <p className="text-primary font-medium text-sm mb-2">రివ్యూ మేనేజ్‌మెంట్</p>
                    <p className="text-xs text-muted-foreground">Customer review analysis & response</p>
                    <Button size="sm" className="w-full mt-3 agri-button-primary">
                      Open Module
                    </Button>
                  </CardContent>
                </Card>

                {/* Customer Analytics Card */}
                <Card
                  className={`cursor-pointer hover:shadow-lg transition-all duration-300 border-2 ${selectedModule === "analytics" ? 'ring-2 ring-primary border-primary' : 'hover:border-primary'}`}
                  onClick={() => {
                    setSelectedModule("analytics");
                    if (onCustomerAnalyticsClick) {
                      onCustomerAnalyticsClick();
                    } else {
                      router.push("/consumer-feedback/customer-analytics");
                    }
                  }}
                >
                  <CardContent className="p-6 text-center">
                    <div className="text-4xl mb-3">📈</div>
                    <h3 className="font-semibold text-lg mb-1">Customer Analytics</h3>
                    <p className="text-primary font-medium text-sm mb-2">కస్టమర్ అనలిటిక్స్</p>
                    <p className="text-xs text-muted-foreground">Behavior analysis & insights</p>
                    <Button size="sm" className="w-full mt-3 agri-button-primary">
                      Open Module
                    </Button>
                  </CardContent>
                </Card>

                {/* Loyalty Programs Card */}
                <Card
                  className={`cursor-pointer hover:shadow-lg transition-all duration-300 border-2 ${selectedModule === "loyalty" ? 'ring-2 ring-primary border-primary' : 'hover:border-primary'}`}
                  onClick={() => {
                    setSelectedModule("loyalty");
                    if (onLoyaltyProgramsClick) {
                      onLoyaltyProgramsClick();
                    } else {
                      router.push("/consumer-feedback/loyalty-programs");
                    }
                  }}
                >
                  <CardContent className="p-6 text-center">
                    <div className="text-4xl mb-3">💎</div>
                    <h3 className="font-semibold text-lg mb-1">Loyalty Programs</h3>
                    <p className="text-primary font-medium text-sm mb-2">లాయల్టీ ప్రోగ్రామ్స్</p>
                    <p className="text-xs text-muted-foreground">Reward programs & tiers</p>
                    <Button size="sm" className="w-full mt-3 agri-button-primary">
                      Open Module
                    </Button>
                  </CardContent>
                </Card>

                {/* Market Research Card */}
                <Card
                  className={`cursor-pointer hover:shadow-lg transition-all duration-300 border-2 ${selectedModule === "market" ? 'ring-2 ring-primary border-primary' : 'hover:border-primary'}`}
                  onClick={() => {
                    setSelectedModule("market");
                    if (onMarketResearchClick) {
                      onMarketResearchClick();
                    } else {
                      router.push("/consumer-feedback/market-research");
                    }
                  }}
                >
                  <CardContent className="p-6 text-center">
                    <div className="text-4xl mb-3">🔍</div>
                    <h3 className="font-semibold text-lg mb-1">Market Research</h3>
                    <p className="text-primary font-medium text-sm mb-2">మార్కెట్ రిసెర్చ్</p>
                    <p className="text-xs text-muted-foreground">Trend analysis & recommendations</p>
                    <Button size="sm" className="w-full mt-3 agri-button-primary">
                      Open Module
                    </Button>
                  </CardContent>
                </Card>
              </div>

              {/* Trust Index Dashboard */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Heart className="w-5 h-5" />
                    Consumer Trust Index | వినియోగదారు నమ్మకం సూచిక
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-6">
                    <div className="text-center">
                      <div className="text-6xl font-bold text-primary mb-2">{trustMetrics.overallRating ?? '—'}</div>
                      <div className="flex justify-center mb-2">
                        {[...Array(5)].map((_, i) => {
                          const filled = Number.isFinite(Number(trustMetrics.overallRating)) && i < Math.floor(Number(trustMetrics.overallRating));
                          return (
                            <Star
                              key={i}
                              className={`w-6 h-6 ${filled ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'}`}
                            />
                          );
                        })}
                      </div>
                      <p className="text-lg font-semibold">Overall Rating</p>
                      <p className="text-muted-foreground">{trustMetrics.totalReviews ?? '—'} reviews</p>
                    </div>
                    <div className="space-y-4">
                      {[
                        { label: "Quality Score", labelTeugu: "నాణ్యత స్కోర్", score: trustMetrics.qualityScore },
                        { label: "Delivery Score", labelTeugu: "డెలివరీ స్కోర్", score: trustMetrics.deliveryScore },
                        { label: "Freshness Score", labelTeugu: "తాజా స్కోర్", score: trustMetrics.freshnessScore },
                        { label: "Packaging Score", labelTeugu: "ప్యాకేజింగ్ స్కోర్", score: trustMetrics.packagingScore },
                      ].map((metric, index) => (
                        <div key={index}>
                          <div className="flex justify-between mb-1">
                            <span className="text-sm font-medium">{metric.label}</span>
                            <span className="text-sm text-primary">{metric.labelTeugu}</span>
                            <span className="text-sm font-semibold">{metric.score != null ? `${metric.score}%` : '—'}</span>
                          </div>
                          <Progress value={metric.score ?? 0} className="h-2" />
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Recent Customer Feedback */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MessageSquare className="w-5 h-5" />
                    Recent Customer Reviews | ఇటీవలి వినియోగదారు సమీక్షలు
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {recentFeedback && recentFeedback.length > 0 ? (
                      recentFeedback.map((feedback) => (
                        <Card key={feedback.id} className="border-l-4 border-l-green-500">
                          <CardContent className="p-4">
                            <div className="flex items-start justify-between mb-3">
                              <div>
                                <h3 className="font-semibold text-lg">{feedback.customer}</h3>
                                <p className="text-sm text-muted-foreground">{feedback.location} • {feedback.date}</p>
                              </div>
                              <div className="text-right">
                                <div className="flex items-center gap-1 mb-1">
                                  {[...Array(5)].map((_, i) => (
                                    <Star
                                      key={i}
                                      className={`w-4 h-4 ${i < (feedback.rating || 0) ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'}`}
                                    />
                                  ))}
                                </div>
                                <Badge variant="outline">{feedback.product}</Badge>
                              </div>
                            </div>
                            <p className="text-muted-foreground italic">"{feedback.comment}"</p>
                          </CardContent>
                        </Card>
                      ))
                    ) : (
                      <div className="p-4 text-center text-muted-foreground">No recent customer reviews available</div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Demand Analytics */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5" />
                    Consumer Demand Trends | వినియోగదారు డిమాండ్ ట్రెండ్స్
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-64">
                    {demandTrends && demandTrends.length > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={demandTrends}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="month" />
                          <YAxis />
                          <Tooltip />
                          <Line type="monotone" dataKey="tomatoes" stroke="#ef4444" strokeWidth={3} name="Tomatoes" />
                          <Line type="monotone" dataKey="leafyVegs" stroke="#22c55e" strokeWidth={3} name="Leafy Vegetables" />
                          <Line type="monotone" dataKey="carrots" stroke="#f97316" strokeWidth={3} name="Carrots" />
                        </LineChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="p-6 text-center text-muted-foreground">No demand trend data available</div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* AI Crop Recommendations */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    🤖 AI Crop Planning Recommendations | AI పంట ప్రణాళిక సిఫార్సులు
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4">
                    {aiRecommendations && aiRecommendations.length > 0 ? (
                      aiRecommendations.map((rec, index) => (
                        <Card key={index} className="hover:shadow-md transition-shadow">
                          <CardContent className="p-4">
                            <div className="flex items-center justify-between">
                              <div className="flex-1">
                                <h3 className="font-semibold text-lg">{rec.crop}</h3>
                                <p className="text-primary font-medium text-sm">{rec.cropTeugu}</p>
                                <p className="text-muted-foreground text-sm mt-1">{rec.reason}</p>
                              </div>
                              <div className="text-right">
                                <Badge
                                  variant={rec.demand === 'High' ? 'default' : 'secondary'}
                                  className={rec.demand === 'High' ? 'bg-green-500' : rec.demand === 'Growing' ? 'bg-yellow-500' : 'bg-blue-500'}
                                >
                                  {rec.demand} Demand
                                </Badge>
                                <p className="text-lg font-bold text-green-600 mt-2">{rec.profitIncrease}</p>
                                <p className="text-xs text-muted-foreground">Profit Increase</p>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))
                    ) : (
                      <div className="p-4 text-center text-muted-foreground">No AI recommendations available</div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Video Section */}
              <AgentVideoSection
                agentName="AgriPulse"
                agentNameTelugu="అగ్రిపల్స్"
                videos={[
                  {
                    title: "Consumer Feedback Dashboard",
                    titleTelugu: "వినియోగదారు ఫీడ్‌బ్యాక్ డ్యాష్‌బోర్డ్",
                    duration: "5:30",
                    type: "demo"
                  },
                  {
                    title: "AI-Powered Demand Forecasting",
                    titleTelugu: "AI ఆధారిత డిమాండ్ అంచనా",
                    duration: "7:45",
                    type: "tutorial"
                  }
                ]}
              />
            </div>

            {/* Sidebar */}
            <div className="col-span-3">
              <AgriAIPilotSidePeek
                agentType="Analytics"
                agentName="AgriPulse"
                agentNameTelugu="అగ్రిపల్స్"
                services={[
                  {
                    title: "Demand Analytics Consultation",
                    titleTelugu: "డిమాండ్ అనలిటిక్స్ సలహా",
                    description: "AI-powered consumer demand analysis and crop recommendations",
                    descriptionTelugu: "AI ఆధారిత వినియోగదారుల డిమాండ్ విశ్లేషణ మరియు పంట సిఫార్సులు",
                    duration: "1.5 hours",
                    price: "₹1,500",
                    icon: Star,
                    available: true
                  },
                  {
                    title: "Market Research Setup",
                    titleTelugu: "మార్కెట్ రిసెర్చ్ సెటప్",
                    description: "Consumer feedback collection and analysis system setup",
                    descriptionTelugu: "వినియోగదారుల ఫీడ్‌బ్యాక్ సేకరణ మరియు విశ్లేషణ సిస్టమ్ సెటప్",
                    duration: "2 hours",
                    price: "₹2,000",
                    icon: Users,
                    available: true
                  }
                ]}
              />
            </div>
          </div>
        </div>
      </div>

      <AgriChatAgent />
    </div>
  );
};

export default ConsumerFeedback;