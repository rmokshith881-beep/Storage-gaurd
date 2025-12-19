import { Button } from "../ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Badge } from "../ui/badge";
import { Progress } from "../ui/progress";
import { ArrowLeft, Star, MessageSquare, ThumbsUp, AlertTriangle, Eye, Reply } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
// API base from environment so frontend can call backend directly in dev/prod
// Default to local backend when env var is not set
const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "http://127.0.0.1:8000";
// import AgriAgentsSidebar from "../AgriAgentsSidebar";
import AgriChatAgent from "../AgriChatAgent";
import AgriAIPilotSidePeek from "../AgriAIPilotSidePeek";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

interface ReviewManagementProps {
  onNavigateBack?: () => void;
}

const ReviewManagement = ({ onNavigateBack }: ReviewManagementProps) => {
  const router = useRouter();
  const [selectedFilter, setSelectedFilter] = useState("all");
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [reviewStats, setReviewStats] = useState<any | null>(null);
  // loadData is used by effects and action handlers to refresh the list/metrics
  const loadData = async () => {
    try {
      setLoading(true);
      const [reviewsRes, metricsRes] = await Promise.all([
        fetch(`${API_BASE}/api/consumer-feedback?limit=50`),
        fetch(`${API_BASE}/api/consumer-feedback/metrics`)
      ]);

      if (!reviewsRes.ok) throw new Error(`Reviews fetch failed: ${reviewsRes.status}`);
      if (!metricsRes.ok) throw new Error(`Metrics fetch failed: ${metricsRes.status}`);

      const reviewsJson = await reviewsRes.json();
      const metricsJson = await metricsRes.json();

      setReviews(Array.isArray(reviewsJson) ? reviewsJson : []);
      setReviewStats(metricsJson || null);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load reviews');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleRespond = async (feedbackId: string) => {
    const responseText = window.prompt('Enter response to this feedback:');
    if (!responseText) return;
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE}/api/consumer-feedback/${feedbackId}/respond`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ response: responseText })
      });
      if (!res.ok) throw new Error(`Respond failed: ${res.status}`);
      // refresh list/metrics
      await loadData();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to respond to feedback');
    } finally {
      setLoading(false);
    }
  };

  const handleMarkHelpful = async (feedbackId: string) => {
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE}/api/consumer-feedback/${feedbackId}/helpful`, { method: 'POST' });
      if (!res.ok) throw new Error(`Mark helpful failed: ${res.status}`);
      await loadData();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to mark helpful');
    } finally {
      setLoading(false);
    }
  };

  // No hard-coded fallback data — frontend will only display values returned by the API

  const filteredReviews = reviews.filter((review: any) => {
    if (selectedFilter === "all") return true;
    if (selectedFilter === "positive") return (review.rating || 0) >= 4;
    if (selectedFilter === "neutral") return (review.rating || 0) === 3;
    if (selectedFilter === "negative") return (review.rating || 0) <= 2;
    if (selectedFilter === "pending") return review.status === 'pending' && !(review.has_response || review.status === 'responded');
    return true;
  });

  // Derived metrics for rendering: normalize different backend shapes
  const metricsObj = reviewStats || {};
  const averageRating = metricsObj.averageRating ?? metricsObj.average_rating ?? null;
  const totalReviews = metricsObj.totalReviews ?? metricsObj.total_reviews ?? metricsObj.totalFeedback ?? metricsObj.total_feedback ?? (Array.isArray(reviews) ? reviews.length : null);
  const recentCount = metricsObj.recent_feedback_count ?? metricsObj.recentFeedbackCount ?? metricsObj.recent_feedback ?? null;
  const responseRate = metricsObj.responseRate ?? metricsObj.response_rate ?? null;

  const detailRatings = metricsObj.detailRatings ?? metricsObj.detail_ratings ?? null;

  // ratingDistribution may now be a canonical array (preferred) or the older dict shape
  const rawRatingDist = metricsObj.ratingDistribution ?? metricsObj.rating_distribution ?? null;
  let ratingDistributionForUI: Array<any> = [];

  if (Array.isArray(rawRatingDist)) {
    // Backend canonical shape: array of { stars, count, percentage }
    const mapped = rawRatingDist.map((b: any) => {
      const starsRaw = b.stars ?? b.star ?? b.rating ?? '';
      const starsLabel = typeof starsRaw === 'number' ? `${starsRaw} Star` : String(starsRaw || '').trim();
      const count = Number(b.count ?? b.value ?? 0);
      const percentage = Number(b.percentage ?? b.percent ?? 0);
      return { stars: starsLabel, count, percentage };
    });
    // ensure descending order (5 -> 1)
    ratingDistributionForUI = mapped.sort((a, b) => parseInt(String(b.stars)) - parseInt(String(a.stars)));
  } else if (rawRatingDist && typeof rawRatingDist === 'object') {
    // Backwards-compat: object shape with numeric keys or mixed keys
    const starKeys = ['5', '4', '3', '2', '1'];
    const hasStarKeys = starKeys.some(k => k in rawRatingDist);
    if (hasStarKeys) {
      const arr = starKeys.map(k => ({ stars: `${k} Star`, count: Number(rawRatingDist[k] ?? rawRatingDist[Number(k)] ?? 0) }));
      const totalCount = arr.reduce((s, a) => s + (a.count || 0), 0) || (totalReviews || 0);
      ratingDistributionForUI = arr.map(r => ({ ...r, percentage: totalCount ? Math.round((r.count / totalCount) * 100) : 0 }));
    } else {
      // try to pick numeric entries from the object
      const entries = Object.entries(rawRatingDist)
        .filter(([k]) => /^(?:[1-5])$/.test(k))
        .map(([k, v]) => ({ stars: `${k} Star`, count: Number(v || 0) }));
      const totalCount = entries.reduce((s, a) => s + (a.count || 0), 0) || (totalReviews || 0);
      ratingDistributionForUI = entries.map(r => ({ ...r, percentage: totalCount ? Math.round((r.count / totalCount) * 100) : 0 }))
        .sort((a, b) => parseInt(String(b.stars)) - parseInt(String(a.stars)));
    }
  }

  // Compute derived display values and sentiment from normalized distribution
  const displayAverage = typeof averageRating === 'number' ? Number(averageRating).toFixed(1) : (averageRating ?? '—');
  const displayTotalReviews = totalReviews != null ? Number(totalReviews).toLocaleString() : '—';
  // Do not compute fallbacks in the frontend; only use API-provided responseRate
  const displayResponseRate = (responseRate != null && !Number.isNaN(Number(responseRate)))
    ? (Number(responseRate).toFixed(1) + '%')
    : '—';

  // sentiment counts from ratingDistributionForUI (5&4 positive, 3 neutral, 2&1 negative)
  let positiveCount = 0;
  let neutralCount = 0;
  let negativeCount = 0;
  const totalDistCount = ratingDistributionForUI.reduce((s, r) => s + (Number(r.count) || 0), 0) || (totalReviews || 0);
  if (ratingDistributionForUI && ratingDistributionForUI.length) {
    ratingDistributionForUI.forEach(r => {
      const stars = String(r.stars || '').trim();
      const starNum = parseInt(stars, 10) || 0;
      if (starNum >= 4) positiveCount += Number(r.count || 0);
      else if (starNum === 3) neutralCount += Number(r.count || 0);
      else negativeCount += Number(r.count || 0);
    });
  }
  const positivePercent = totalDistCount ? Math.round((positiveCount / totalDistCount) * 100) : 0;
  const neutralPercent = totalDistCount ? Math.round((neutralCount / totalDistCount) * 100) : 0;
  const negativePercent = totalDistCount ? Math.round((negativeCount / totalDistCount) * 100) : 0;

  // Only prefer explicit positiveSentiment from backend; do not synthesize it if missing
  const displayPositive = (metricsObj.positiveSentiment ?? metricsObj.positive_sentiment) ?? null;

  // Build sentiment data only when we have distribution info or explicit positiveSentiment
  const hasDistribution = ratingDistributionForUI && ratingDistributionForUI.length;
  const computedSentimentData = hasDistribution ? [
    { name: 'Positive', value: positivePercent, color: '#22c55e' },
    { name: 'Neutral', value: neutralPercent, color: '#fbbf24' },
    { name: 'Negative', value: negativePercent, color: '#ef4444' }
  ] : null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-white-50 to-white-100">
      {/* <AgriAgentsSidebar /> */}

      <div className="ml-0">
        <div className="max-w-7xl mx-auto p-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
              <Button onClick={() => router.push('/consumer-feedback')} variant="outline" className="flex items-center gap-2">
                <ArrowLeft className="w-4 h-4" />
                Back to Consumer Feedback
              </Button>
              <h1 className="text-3xl font-bold text-primary flex items-center gap-2">
                ⭐ Review Management | రివ్యూ మేనేజ్‌మెంట్
              </h1>
            </div>
            <Button className="agri-button-primary flex items-center gap-2">
              <MessageSquare className="w-4 h-4" />
              AI Response Assistant
            </Button>
          </div>

          <div className="space-y-6">
            {loading && (
              <div className="p-4 text-center">Loading reviews...</div>
            )}
            {error && (
              <div className="p-4 text-center text-destructive">{error}</div>
            )}
            {/* Review Statistics */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Star className="w-5 h-5" />
                  Review Analytics Dashboard | రివ్యూ అనలిటిక్స్ డ్యాష్‌బోర్డ్
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-4 gap-4 mb-6">
                  {/* Top KPI tiles: Average Rating, Total Reviews, Response Rate, Positive Sentiment */}
                  <div className="p-4 bg-gradient-field rounded-lg text-center">
                    <div className="text-2xl font-bold text-primary">{displayAverage}</div>
                    <p className="text-sm font-medium">Average Rating</p>
                    <div className="text-xs text-success mt-2">{/* optional trend */}</div>
                  </div>

                  <div className="p-4 bg-gradient-field rounded-lg text-center">
                    <div className="text-2xl font-bold text-primary">{displayTotalReviews}</div>
                    <p className="text-sm font-medium">Total Reviews</p>
                    <div className="text-xs text-success mt-2">{/* optional trend */}</div>
                  </div>

                  <div className="p-4 bg-gradient-field rounded-lg text-center">
                    <div className="text-2xl font-bold text-primary">{displayResponseRate}</div>
                    <p className="text-sm font-medium">Response Rate</p>
                    <div className="text-xs text-success mt-2">{/* optional trend */}</div>
                  </div>

                  <div className="p-4 bg-gradient-field rounded-lg text-center">
                    <div className="text-2xl font-bold text-primary">{(typeof displayPositive === 'number' ? `${Number(displayPositive).toFixed(1)}%` : '—')}</div>
                    <p className="text-sm font-medium">Positive Sentiment</p>
                    <div className="text-xs text-success mt-2">{/* optional trend */}</div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  {/* Sentiment Distribution */}
                  <div>
                    <h3 className="font-semibold mb-3">Sentiment Distribution</h3>
                    <div className="h-48">
                      {computedSentimentData ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={computedSentimentData}
                              cx="50%"
                              cy="50%"
                              innerRadius={40}
                              outerRadius={80}
                              dataKey="value"
                            >
                              {computedSentimentData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} />
                              ))}
                            </Pie>
                            <Tooltip />
                          </PieChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="flex items-center justify-center h-full text-sm text-muted-foreground">No sentiment distribution available</div>
                      )}
                    </div>
                  </div>

                  {/* Rating Distribution */}
                  <div>
                    <h3 className="font-semibold mb-3">Rating Distribution</h3>
                    <div className="space-y-2">
                      {ratingDistributionForUI && ratingDistributionForUI.length ? (
                        ratingDistributionForUI.map((rating, index) => (
                          <div key={index} className="flex items-center gap-3">
                            <span className="text-sm w-12">{rating.stars}</span>
                            {Number.isFinite(Number(rating.percentage)) ? (
                              <Progress value={Number(rating.percentage)} className="flex-1" />
                            ) : (
                              <div className="flex-1 h-2 bg-gray-100 rounded" />
                            )}
                            <span className="text-sm text-muted-foreground w-12">{rating.count != null ? rating.count : '—'}</span>
                          </div>
                        ))
                      ) : (
                        <div className="text-sm text-muted-foreground">No rating distribution available</div>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Reviews List */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <MessageSquare className="w-5 h-5" />
                    Customer Reviews | కస్టమర్ రివ్యూలు
                  </span>
                  <div className="flex gap-2">
                    <Button
                      variant={selectedFilter === "all" ? "default" : "outline"}
                      size="sm"
                      onClick={() => setSelectedFilter("all")}
                    >
                      All ({reviews.length})
                    </Button>
                    <Button
                      variant={selectedFilter === "positive" ? "default" : "outline"}
                      size="sm"
                      onClick={() => setSelectedFilter("positive")}
                    >
                      Positive ({reviews.filter((r: any) => (r.rating || 0) >= 4).length})
                    </Button>
                    <Button
                      variant={selectedFilter === "pending" ? "default" : "outline"}
                      size="sm"
                      onClick={() => setSelectedFilter("pending")}
                    >
                      Pending ({reviews.filter((r: any) => r.status === 'pending' && !(r.has_response || r.status === 'responded')).length})
                    </Button>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {filteredReviews.map((review) => (
                    <Card key={review.id} className="border-l-4 border-l-primary">
                      <CardContent className="p-4">
                        <div className="flex justify-between items-start mb-3">
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <h3 className="font-semibold">{review.customer}</h3>
                              <span className="text-sm text-primary">({review.customer})</span>
                            </div>
                            <div className="flex items-center gap-1 mb-2">
                              {[...Array(5)].map((_, i) => (
                                <Star
                                  key={i}
                                  className={`w-4 h-4 ${i < review.rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'}`}
                                />
                              ))}
                              <span className="ml-2 text-sm text-muted-foreground">{review.date}</span>
                            </div>
                            <Badge variant="outline" className="mb-2">
                              {review.product || 'Fresh Produce'}
                            </Badge>
                          </div>
                          <div className="flex flex-col gap-2">
                            <Badge
                              variant={review.rating >= 4 ? 'default' : review.rating === 3 ? 'secondary' : 'destructive'}
                            >
                              {review.rating >= 4 ? 'Positive' : review.rating === 3 ? 'Neutral' : 'Negative'}
                            </Badge>
                            {review.status === 'responded' || review.has_response ? (
                              <Badge variant="outline" className="bg-green-50">
                                <ThumbsUp className="w-3 h-3 mr-1" />
                                Responded
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="bg-yellow-50">
                                <AlertTriangle className="w-3 h-3 mr-1" />
                                Pending
                              </Badge>
                            )}
                          </div>
                        </div>
                        <p className="text-muted-foreground italic mb-3">"{review.comment}"</p>
                        <div className="flex gap-2">
                          <Button size="sm" variant="outline">
                            <Eye className="w-4 h-4 mr-1" />
                            View Details
                          </Button>
                          {!(review.status === 'responded' || review.has_response) && (
                            <Button size="sm" className="agri-button-primary" onClick={() => handleRespond(review.id)}>
                              <Reply className="w-4 h-4 mr-1" />
                              Respond
                            </Button>
                          )}
                          <Button size="sm" variant="outline" onClick={() => handleMarkHelpful(review.id)}>
                            <ThumbsUp className="w-4 h-4 mr-1" />
                            Helpful
                          </Button>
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
        agentType="Review Expert"
        agentName="Review AI Assistant"
        agentNameTelugu="రివ్యూ AI సహాయకుడు"
      />

      {/* Chat Agent */}
      <AgriChatAgent />
    </div>
  );
};

export default ReviewManagement;