import { Button } from "../ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Badge } from "../ui/badge";
import { Progress } from "../ui/progress";
import { ArrowLeft, Crown, Gift, Star, Users, TrendingUp, Award, Heart, Sparkles, Target, Calendar, DollarSign } from "lucide-react";
import { useRouter } from "next/navigation";  // Replace react-router-dom
import { useState, useEffect } from "react";
const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "http://127.0.0.1:8000";
// import AgriAgentsSidebar from "../AgriAgentsSidebar";
import AgriChatAgent from "../AgriChatAgent";
import AgriAIPilotSidePeek from "../AgriAIPilotSidePeek";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts';

interface LoyaltyProgramsProps {
  onNavigateBack?: () => void;
}

const LoyaltyPrograms = ({ onNavigateBack }: LoyaltyProgramsProps) => {
  const router = useRouter();  // Replace useNavigate with useRouter
  const [activeTab, setActiveTab] = useState("overview");
  const [programsFromApi, setProgramsFromApi] = useState<any[] | null>(null);
  const [userSummary, setUserSummary] = useState<any | null>(null);
  const [tierDistribution, setTierDistribution] = useState<any[]>([]);
  const [monthlyTrends, setMonthlyTrends] = useState<any[]>([]);
  const [engagementMetrics, setEngagementMetrics] = useState<any[]>([]);
  const [rewardsPrograms, setRewardsPrograms] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      setLoading(true);
      try {
        const [programsRes, userRes, tierDistRes, engagementRes, metricsRes, rewardsRes] = await Promise.all([
          fetch(`${API_BASE}/api/loyalty/programs`),
          fetch(`${API_BASE}/api/loyalty/user/demo-user`),
          fetch(`${API_BASE}/api/loyalty/analytics/tier-distribution`),
          fetch(`${API_BASE}/api/loyalty/analytics/engagement-trends?months=6`),
          fetch(`${API_BASE}/api/loyalty/analytics/metrics`),
          fetch(`${API_BASE}/api/loyalty/rewards-programs`)
        ]);

        if (!programsRes.ok) throw new Error('Failed to load loyalty programs');
        if (!userRes.ok) {
          // allow missing user summary
        }

        const programsData = await programsRes.json();
        const userData = userRes.ok ? await userRes.json() : null;
        const tierDistData = tierDistRes.ok ? await tierDistRes.json() : { distribution: [] };
        const engagementData = engagementRes.ok ? await engagementRes.json() : { trends: [] };
        const metricsData = metricsRes.ok ? await metricsRes.json() : { metrics: [] };
        const rewardsData = rewardsRes.ok ? await rewardsRes.json() : [];

        if (!mounted) return;
        setProgramsFromApi(programsData);
        setUserSummary(userData);
        setTierDistribution(tierDistData.distribution || []);
        setMonthlyTrends(engagementData.trends || []);
        setEngagementMetrics(metricsData.metrics || []);
        setRewardsPrograms(rewardsData || []);

        // also fetch feedback metrics to surface summary on this page
        try {
          const metricsRes = await fetch(`${API_BASE}/api/consumer-feedback/metrics`);
          if (metricsRes.ok) {
            const metricsJson = await metricsRes.json();
            if (mounted) setUserSummary((prev: any) => ({ ...prev, feedbackMetrics: metricsJson }));
          }
        } catch (_e) {
          // ignore metrics failure; UI will show placeholders
        }
      } catch (e: any) {
        if (!mounted) return;
        setError(e?.message || 'Failed to load loyalty data');
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => { mounted = false; };
  }, []);

  // Use programs returned from API (programsFromApi). No hard-coded loyalty tiers.
  const loyaltyTiers: any[] = programsFromApi || [];

  const topRewards: any[] = [];

  const memberSpotlight: any[] = [];

  const campaignInsights: any[] = [];

  return (
    <div className="min-h-screen bg-gradient-to-br from-white-50 to-white-100">
      {/* <AgriAgentsSidebar />
       */}
      <div className="ml-0">
        {/* Header */}
        <header className="bg-white shadow-sm border-b p-4">
          <div className="flex items-center justify-between max-w-7xl mx-auto">
            <div className="flex items-center gap-4">
              <Button
                onClick={() => router.push('/farmer/consumer-feedback')}
                variant="outline"
                className="flex items-center gap-2"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Consumer Feedback
              </Button>
              <h1 className="text-2xl font-bold text-primary flex items-center gap-2">
                <Crown className="w-6 h-6" />
                Loyalty Programs | లాయల్టీ ప్రోగ్రామ్స్
              </h1>
            </div>
            <div className="flex gap-2">
              {['overview', 'tiers', 'rewards', 'campaigns'].map((tab) => (
                <Button
                  key={tab}
                  variant={activeTab === tab ? "default" : "outline"}
                  onClick={() => setActiveTab(tab)}
                  size="sm"
                >
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                </Button>
              ))}
            </div>
          </div>
        </header>

        <div className="max-w-7xl mx-auto p-6 space-y-6">
          {/* Overview Metrics */}
          <div className="grid grid-cols-4 gap-4">
            {engagementMetrics && engagementMetrics.length > 0 ? (
              engagementMetrics.map((metric, index) => (
                <Card key={index}>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div className="p-2 rounded-lg bg-primary/10">
                        <Heart className="w-5 h-5 text-primary" />
                      </div>
                      <Badge variant="secondary">{metric.trend}</Badge>
                    </div>
                    <div className="space-y-2">
                      <h3 className="font-semibold text-sm text-muted-foreground">{metric.metric}</h3>
                      <p className="text-xs text-primary">{metric.metricTelugu}</p>
                      <div className="flex items-baseline gap-2">
                        <span className="text-2xl font-bold">
                          {metric.value != null ? (metric.metric.includes('Points') ? metric.value : `${metric.value}%`) : '—'}
                        </span>
                        <span className="text-sm text-muted-foreground">
                          / {metric.target != null ? (metric.metric.includes('Points') ? metric.target : `${metric.target}%`) : '—'}
                        </span>
                      </div>
                      {Number.isFinite(Number(metric.value)) && Number.isFinite(Number(metric.target)) && Number(metric.target) > 0 ? (
                        <Progress value={(Number(metric.value) / Number(metric.target)) * 100} className="h-2" />
                      ) : (
                        <div className="h-2 bg-gray-100 rounded" />
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))
            ) : (
              <div className="col-span-4 p-4 text-center text-muted-foreground">No loyalty metrics available</div>
            )}
          </div>

          {/* Loyalty Tiers */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="w-5 h-5" />
                Loyalty Tiers | లాయల్టీ టైర్స్
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-6">
                {loyaltyTiers && loyaltyTiers.length > 0 ? (
                  loyaltyTiers.map((tier: any, index: number) => (
                    <Card key={index} className={`border-2 ${tier.color || 'border-gray-200'}`}>
                      <CardContent className="p-6">
                        <div className="flex items-center gap-4 mb-4">
                          <div className="text-4xl">{tier.icon || '💎'}</div>
                          <div className="flex-1">
                            <h3 className="text-xl font-bold">{tier.name}</h3>
                            <p className="text-sm text-gray-600">{tier.tierTelugu}</p>
                            <p className="text-xs text-muted-foreground mt-1">
                              {tier.members} members • Min ₹{tier.minSpend}/month
                            </p>
                          </div>
                        </div>
                        <div className="space-y-2 mb-4">
                          {(tier.benefits || []).map((benefit: string, i: number) => (
                            <div key={i} className="flex items-start gap-2">
                              <Star className="w-4 h-4 text-yellow-500 fill-yellow-500 mt-0.5 flex-shrink-0" />
                              <span className="text-sm text-gray-700">{benefit}</span>
                            </div>
                          ))}
                        </div>
                        <div className="text-xs text-gray-500 bg-white border border-gray-200 p-3 rounded">
                          {tier.nextTier}
                        </div>
                      </CardContent>
                    </Card>
                  ))
                ) : (
                  <div className="col-span-2 p-4 text-center text-muted-foreground">No loyalty tiers available</div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Member Distribution & Trends */}
          <div className="grid grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Tier Distribution | టైర్ పంపిణీ</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={tierDistribution}
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                        label={({ name, value }) => `${name}: ${value}`}
                      >
                        {tierDistribution.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Monthly Engagement Trends | మాసిక ఎంగేజ్‌మెంట్ ట్రెండ్స్</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={monthlyTrends}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis />
                      <Tooltip />
                      <Line type="monotone" dataKey="newMembers" stroke="#3b82f6" strokeWidth={2} name="New Members" />
                      <Line type="monotone" dataKey="activeMembers" stroke="#10b981" strokeWidth={2} name="Active Members" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Rewards Programs */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Gift className="w-5 h-5" />
                Rewards Programs | రివార్డ్స్ ప్రోగ్రామ్స్
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                {rewardsPrograms && rewardsPrograms.length > 0 ? (
                  rewardsPrograms.map((program, index) => (
                    <Card key={index} className="border-l-4 border-l-primary">
                      <CardContent className="p-4">
                        <div className="flex items-start gap-4">
                          <div className="p-2 bg-primary/10 rounded-lg">
                            {program.icon}
                          </div>
                          <div className="flex-1">
                            <h3 className="font-semibold text-lg">{program.program}</h3>
                            <p className="text-sm text-primary">{program.programTelugu}</p>
                            <p className="text-sm text-muted-foreground mt-2">{program.description}</p>
                            <div className="grid grid-cols-3 gap-4 mt-4">
                              <div className="text-center">
                                <p className="text-lg font-bold">{program.participants}</p>
                                <p className="text-xs text-muted-foreground">Participants</p>
                              </div>
                              <div className="text-center">
                                <p className="text-lg font-bold">{program.totalEarned}</p>
                                <p className="text-xs text-muted-foreground">Total Earned</p>
                              </div>
                              <div className="text-center">
                                <p className="text-lg font-bold">{program.avgReward}</p>
                                <p className="text-xs text-muted-foreground">Avg Reward</p>
                              </div>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                ) : (
                  <div className="col-span-2 p-4 text-center text-muted-foreground">No rewards programs available</div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Top Rewards */}
          <Card>
            <CardHeader>
              <CardTitle>Popular Rewards | ప్రసిద్ధ రివార్డ్స్</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-3">Reward | రివార్డ్</th>
                      <th className="text-center p-3">Points Required | అవసరమైన పాయింట్లు</th>
                      <th className="text-center p-3">Times Claimed | క్లెయిమ్ చేసిన సార్లు</th>
                      <th className="text-center p-3">Value | విలువ</th>
                      <th className="text-center p-3">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topRewards && topRewards.length > 0 ? (
                      topRewards.map((reward, index) => (
                        <tr key={index} className="border-b hover:bg-gray-50">
                          <td className="p-3">
                            <div>
                              <div className="font-semibold">{reward.reward}</div>
                              <div className="text-sm text-primary">{reward.rewardTelugu}</div>
                            </div>
                          </td>
                          <td className="text-center p-3 font-semibold">{reward.points}</td>
                          <td className="text-center p-3">{reward.claimed}</td>
                          <td className="text-center p-3">
                            <Badge variant="outline">{reward.value}</Badge>
                          </td>
                          <td className="text-center p-3">
                            <Button size="sm" variant="outline">
                              Edit
                            </Button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={5} className="p-4 text-center text-muted-foreground">No rewards available</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* Member Spotlight */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Award className="w-5 h-5" />
                Top Member Spotlight | టాప్ మెంబర్ స్పాట్‌లైట్
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-4">
                {memberSpotlight && memberSpotlight.length > 0 ? (
                  memberSpotlight.map((member, index) => (
                    <Card key={index} className="border-2 border-yellow-200 bg-yellow-50">
                      <CardContent className="p-4 text-center">
                        <div className="text-4xl mb-2">👑</div>
                        <h3 className="font-bold text-lg">{member.name}</h3>
                        <p className="text-sm text-muted-foreground">{member.location}</p>
                        <Badge className="my-2">{member.tier}</Badge>
                        <div className="space-y-1 text-sm">
                          <p><strong>Joined:</strong> {member.joinDate}</p>
                          <p><strong>Total Spent:</strong> {member.totalSpent}</p>
                          <p><strong>Points Balance:</strong> {member.pointsEarned - member.pointsRedeemed}</p>
                          <p><strong>Favorite:</strong> {member.favoriteProduct}</p>
                        </div>
                        <Button size="sm" className="mt-3 agri-button-primary">
                          View Profile
                        </Button>
                      </CardContent>
                    </Card>
                  ))
                ) : (
                  <div className="col-span-3 p-4 text-center text-muted-foreground">No spotlight members available</div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <AgriAIPilotSidePeek
        agentType="Loyalty Programs Expert"
        agentName="Loyalty Programs AI"
        agentNameTelugu="లాయల్టీ ప్రోగ్రామ్స్ AI"
        services={[
          { title: "Program Optimization", titleTelugu: "ప్రోగ్రామ్ ఆప్టిమైజేషన్", description: "Optimize loyalty program structure and rewards", descriptionTelugu: "లాయల్టీ ప్రోగ్రామ్ నిర్మాణం మరియు రివార్డులను ఆప్టిమైజ్ చేయండి", duration: "45 min", price: "₹700", icon: "🏆", available: true },
          { title: "Tier Management", titleTelugu: "టైర్ మేనేజ్‌మెంట్", description: "AI-powered tier progression analysis", descriptionTelugu: "AI-ఆధారిత టైర్ పురోగతి విశ్లేషణ", duration: "35 min", price: "₹500", icon: "🔝", available: true },
          { title: "Reward Calculation", titleTelugu: "రివార్డ్ లెక్కింపు", description: "Optimize reward point calculations", descriptionTelugu: "రివార్డ్ పాయింట్ లెక్కింపులను ఆప్టిమైజ్ చేయండి", duration: "30 min", price: "₹400", icon: "🎁", available: true },
          { title: "Engagement Analysis", titleTelugu: "ఎంగేజ్‌మెంట్ అనాలిసిస్", description: "Analyze program engagement and effectiveness", descriptionTelugu: "ప్రోగ్రామ్ ఎంగేజ్‌మెంట్ మరియు ప్రభావాన్ని విశ్లేషించండి", duration: "40 min", price: "₹600", icon: "📊", available: true }
        ]}
      />
      <AgriChatAgent />
    </div>
  );
};

export default LoyaltyPrograms;