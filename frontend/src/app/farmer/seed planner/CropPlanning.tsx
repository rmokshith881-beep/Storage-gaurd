import { useEffect, useState } from "react";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { Badge } from "../ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  TrendingUp,
  DollarSign,
  Calendar,
  Sprout,
  AlertTriangle,
  CheckCircle,
  Clock,
  Target,
  BarChart3
} from "lucide-react";
// import PageHeader from "../PageHeader";
// import AgriAgentsSidebar from "../AgriAgentsSidebar";
import AgriChatAgent from "../AgriChatAgent";
import AgriAIPilotSidePeek from "./seedplannersidepeek";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000';

// Crop icon mapper based on crop name
const getCropIcon = (cropName: string): string => {
  const name = cropName.toLowerCase();
  const iconMap: Record<string, string> = {
    rice: '🌾', wheat: '🌾', maize: '🌽', corn: '🌽', cotton: '🌱',
    sugarcane: '🎋', chickpea: '🫘', pigeonpea: '🫘', jute: '🌿',
    mungbean: '🫘', soybean: '🫘', groundnut: '🥜', lentil: '🫘',
    coffee: '☕', tea: '🍵', coconut: '🥥', banana: '🍌', mango: '🥭',
    apple: '🍎', grapes: '🍇', pomegranate: '🍎', papaya: '🍈',
    watermelon: '🍉', tomato: '🍅', potato: '🥔', onion: '🧅',
    garlic: '🧄', chili: '🌶️', pepper: '🫑', beans: '🫘', peas: '🫛'
  };
  if (iconMap[name]) return iconMap[name];
  for (const [key, icon] of Object.entries(iconMap)) {
    if (name.includes(key) || key.includes(name)) return icon;
  }
  return '🌱';
};

const CropPlanning = () => {
  const router = useRouter();
  const [selectedCrop, setSelectedCrop] = useState<string | null>(null);
  const [budgetApproved, setBudgetApproved] = useState(false);
  const [pesticideApproved, setPesticideApproved] = useState(false);
  const [aiRecommendations, setAiRecommendations] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  // Logged-in user id (loaded from session/local storage or URL)
  const [userId, setUserId] = useState<string | null>(null);
  const [plots, setPlots] = useState<Array<{id:string,name:string,area?:number}>>([]);
  const [selectedPlotId, setSelectedPlotId] = useState<string | null>(null);
  const [_lastByPlotRaw, setLastByPlotRaw] = useState<any>(null);

  // Helper: Extract user id from sessionStorage only (tagged user objects) - NO localStorage
  const resolveUserId = (): string | null => {
    try {
      if (typeof window === 'undefined') return null;
      
      console.log("🔑 [CropPlanning] Resolving user ID from sessionStorage...");
      
      // FIRST: Try to get userId from tagged user object (NEW PRIORITY)
      const tabId = sessionStorage.getItem('_agri_tab_id');
      if (tabId) {
        console.log("🔑 [CropPlanning] Found tabId:", tabId);
        const taggedUserKey = `user__${tabId}`;
        console.log("🔑 [CropPlanning] Checking for tagged user object:", taggedUserKey);
        const taggedUserStr = sessionStorage.getItem(taggedUserKey);
        if (taggedUserStr) {
          try {
            const userObj = JSON.parse(taggedUserStr);
            const userId = userObj?.id || userObj?.user_id;
            if (userId) {
              console.log(`🔑 [CropPlanning] ✅ RESOLVED from tagged user object [${taggedUserKey}]:`, userId);
              return userId;
            }
          } catch (e) {
            console.log(`🔑 [CropPlanning] Failed to parse ${taggedUserKey}:`, e);
          }
        }
      }
      
      const tryKeys = (keys: string[]) => {
        console.log("🔑 [CropPlanning] Trying direct keys:", keys);
        for (const k of keys) {
          const v = sessionStorage.getItem(k);
          if (v) {
            console.log(`🔑 [CropPlanning] ✅ Found in sessionStorage[${k}]:`, v);
            return v;
          }
        }
        return null;
      };
      
      // Direct keys first - sessionStorage only
      const direct = tryKeys(['user_id','userId','farmer_id','farmerId']);
      if (direct) {
        console.log("🔑 [CropPlanning] ✅ RESOLVED from direct keys:", direct);
        return direct;
      }
      
      // Try user objects - sessionStorage only
      console.log("🔑 [CropPlanning] Trying user objects in sessionStorage...");
      const objectKeys = ['currentUser','user','loggedInUser'];
      for (const ok of objectKeys) {
        const raw = sessionStorage.getItem(ok);
        console.log(`🔑 [CropPlanning] sessionStorage[${ok}]:`, raw ? "EXISTS" : "NOT FOUND");
        if (raw) {
          try {
            const obj = JSON.parse(raw);
            const candidate = obj?.id || obj?.user_id || obj?.farmer_id || obj?.user?.id || obj?.user?.user_id;
            if (typeof candidate === 'string' && candidate.length > 0) {
              console.log(`🔑 [CropPlanning] ✅ RESOLVED from ${ok} object:`, candidate);
              return candidate;
            }
          } catch (e) {
            console.log(`🔑 [CropPlanning] Failed to parse ${ok}:`, e);
          }
        }
      }
      
      // URL fallback
      console.log("🔑 [CropPlanning] Checking URL parameters...");
      const url = new URL(window.location.href);
      const qp = url.searchParams.get('user_id') || url.searchParams.get('userId') || url.searchParams.get('farmer_id');
      if (qp) {
        console.log("🔑 [CropPlanning] ✅ RESOLVED from URL params:", qp);
        return qp;
      }
      
      console.log("🔑 [CropPlanning] ❌ FAILED - No userId found anywhere!");
      return null;
    } catch (e) {
      console.error("🔑 [CropPlanning] ERROR:", e);
      return null;
    }
  };

  // Resolve user id from storage/URL
  useEffect(() => {
    const uid = resolveUserId();
    if (uid) setUserId(uid);
    // Listen for storage changes to pick up ID when login sets it
    const onStorage = () => {
      const nu = resolveUserId();
      if (nu && nu !== userId) setUserId(nu);
    };
    window.addEventListener('storage', onStorage);
    return () => {
      try { window.removeEventListener('storage', onStorage); } catch {}
    };
  }, []);

  // Load plots scoped to user
  useEffect(() => {
    const fetchPlots = async () => {
      try {
        if (!userId) { 
          console.log("📊 [CropPlanning] userId not available yet, skipping plots fetch");
          setPlots([]); 
          return; 
        }
        
        // Get auth token from sessionStorage
        const tabId = sessionStorage.getItem('_agri_tab_id');
        const token = tabId ? sessionStorage.getItem(`access_token__${tabId}`) : sessionStorage.getItem('access_token');
        
        console.log("📊 [CropPlanning] Fetching plots for userId:", userId);
        console.log("🔑 [CropPlanning] Using token:", token ? "✓" : "✗");
        
        const res = await fetch(`${API_BASE_URL}/plots?user_id=${encodeURIComponent(userId)}`, {
          headers: token ? { 'Authorization': `Bearer ${token}` } : {}
        });
        if (!res.ok) {
          console.warn("📊 [CropPlanning] Failed to fetch plots:", res.status);
          return;
        }
        const data = await res.json();
        if (data && data.plots) {
          console.log("✅ [CropPlanning] Plots fetched:", data.plots);
          setPlots(data.plots);
        }
      } catch (e) { 
        console.warn('❌ [CropPlanning] Could not load plots', e); 
      }
    };
    fetchPlots();
  }, [userId]);

  // Load crop planning data for selected plot only
  useEffect(() => {
    const loadCropPlanningData = async () => {
      try {
        setIsLoading(true);
        setAiRecommendations([]);
        if (!selectedPlotId) {
          return; // no selection -> empty
        }
        const response = await fetch(`${API_BASE_URL}/recommendations/latest/by-plot/${encodeURIComponent(selectedPlotId)}`);
        if (response.ok) {
          const data = await response.json();
          setLastByPlotRaw(data);
          // Extract recommendations from the response
          const recommendations: any[] = [];
          // Add primary crop if exists
          if (data.recommendations?.primary_crop) {
            const c = data.recommendations.primary_crop;
            const cropLifecycle = c.crop_lifecycle || {};
            const investmentRoi = c.investment_roi || {};
            const yieldEstimation = c.yield_estimation || {};
            const marketInfo = c.market_information || {};
            let investmentStr = c.investment || investmentRoi?.total_investment || '—';
            if (typeof investmentStr === 'string') {
              const openIdx = investmentStr.indexOf('(');
              const closeIdx = investmentStr.lastIndexOf(')');
              if (openIdx !== -1 && closeIdx !== -1 && closeIdx > openIdx) {
                investmentStr = investmentStr.substring(openIdx + 1, closeIdx); // Only items list
              }
            }
            let expectedProfitStr = c.expected_profit || investmentRoi?.net_profit || '—';
            if (typeof expectedProfitStr === 'string') {
              const consMatch = expectedProfitStr.match(/Conservative: *([₹,0-9]+)/i);
              if (consMatch) expectedProfitStr = consMatch[1];
            }
            let roiStr = c.roi || investmentRoi?.roi_percentage || '—';
            if (typeof roiStr === 'string') {
              const roiMatch = roiStr.match(/Conservative:\s*([0-9.]+)%/i);
              if (roiMatch) roiStr = `${roiMatch[1]}%`;
            }
            // Build input BOM: prefer explicit, else parse from investmentStr
            let parsedBOM: any[] = [];
            if (typeof investmentStr === 'string' && investmentStr.includes(':')) {
              parsedBOM = investmentStr.split(',').map((part) => {
                const [left, ...rest] = part.trim().split(':');
                const item = left.trim();
                const right = rest.join(':').trim();
                return { item, quantity: right, rate: '', amount: right };
              });
            }
            const inputBOM = Array.isArray(c.input_bom) && c.input_bom.length > 0
              ? c.input_bom
              : (Array.isArray(c.bom) && c.bom.length > 0 ? c.bom : parsedBOM);
            const netProfitValue = investmentRoi?.net_profit || c.investment_return || '';
            console.log('Investment ROI Object:', investmentRoi);
            console.log('Net Profit Value:', netProfitValue);
            console.log('Full Crop Data:', c);
            
            recommendations.push({
              crop: c.name || 'Unknown',
              icon: getCropIcon(c.name || ''),
              variety: c.variety || '—',
              confidence: typeof c.confidence === 'number' ? Math.round(c.confidence * 100) / 100 : 0,
              expectedROI: roiStr,
              seedRate: c.seed_rate || cropLifecycle?.seed_rate || '—',
              sowingWindow: c.sowing_window || cropLifecycle?.sowing_window || '—',
              expectedYield: c.expected_yield || yieldEstimation?.yield_per_hectare || yieldEstimation?.total_yield || marketInfo?.expected_yield || '—',
              investment: investmentStr,
              investmentReturn: netProfitValue,
              expectedProfit: expectedProfitStr,
              riskLevel: c.risk_level || investmentRoi?.risk_factors || 'Medium',
              durationDays: c.duration_days || cropLifecycle?.duration_days || '—',
              calendar: c.calendar || cropLifecycle || {},
              inputBOM,
            });
          }
          // Add alternative crops if they exist
          if (Array.isArray(data.recommendations?.alternative_crops)) {
            data.recommendations.alternative_crops.forEach((c: any) => {
              const cropLifecycle = c.crop_lifecycle || {};
              const investmentRoi = c.investment_roi || {};
              const yieldEstimation = c.yield_estimation || {};
              const marketInfo = c.market_information || {};
              let investmentStr = c.investment || investmentRoi?.total_investment || '—';
              if (typeof investmentStr === 'string') {
                const openIdx = investmentStr.indexOf('(');
                const closeIdx = investmentStr.lastIndexOf(')');
                if (openIdx !== -1 && closeIdx !== -1 && closeIdx > openIdx) {
                  investmentStr = investmentStr.substring(openIdx + 1, closeIdx); // Only items list
                }
              }
              let expectedProfitStr = c.expected_profit || investmentRoi?.net_profit || '—';
              if (typeof expectedProfitStr === 'string') {
                const consMatch = expectedProfitStr.match(/Conservative: *([₹,0-9]+)/i);
                if (consMatch) expectedProfitStr = consMatch[1];
              }
              let roiStr = c.roi || investmentRoi?.roi_percentage || '—';
              if (typeof roiStr === 'string') {
                const roiMatch = roiStr.match(/Conservative:\s*([0-9.]+)%/i);
                if (roiMatch) roiStr = `${roiMatch[1]}%`;
              }
              let parsedBOM: any[] = [];
              if (typeof investmentStr === 'string' && investmentStr.includes(':')) {
                parsedBOM = investmentStr.split(',').map((part) => {
                  const [left, ...rest] = part.trim().split(':');
                  const item = left.trim();
                  const right = rest.join(':').trim();
                  return { item, quantity: right, rate: '', amount: right };
                });
              }
              const inputBOM = Array.isArray(c.input_bom) && c.input_bom.length > 0
                ? c.input_bom
                : (Array.isArray(c.bom) && c.bom.length > 0 ? c.bom : parsedBOM);
              const altNetProfitValue = investmentRoi?.net_profit || c.investment_return || '';
              console.log('Alt Crop - Investment ROI Object:', investmentRoi);
              console.log('Alt Crop - Net Profit Value:', altNetProfitValue);
              
              recommendations.push({
                crop: c.name || 'Unknown',
                icon: getCropIcon(c.name || ''),
                variety: c.variety || '—',
                confidence: typeof c.confidence === 'number' ? Math.round(c.confidence * 100) / 100 : 0,
                expectedROI: roiStr,
                seedRate: c.seed_rate || cropLifecycle?.seed_rate || '—',
                sowingWindow: c.sowing_window || cropLifecycle?.sowing_window || '—',
                expectedYield: c.expected_yield || yieldEstimation?.yield_per_hectare || yieldEstimation?.total_yield || marketInfo?.expected_yield || '—',
                investment: investmentStr,
                investmentReturn: altNetProfitValue,
                expectedProfit: expectedProfitStr,
                riskLevel: c.risk_level || investmentRoi?.risk_factors || 'Medium',
                durationDays: c.duration_days || cropLifecycle?.duration_days || '—',
                calendar: c.calendar || cropLifecycle || {},
                inputBOM,
              });
            });
          }
          setAiRecommendations(recommendations);
        } else {
          setAiRecommendations([]);
          setLastByPlotRaw(null);
        }
      } catch (error) {
        console.error('❌ Error loading crop planning data:', error);
        setAiRecommendations([]);
        setLastByPlotRaw(null);
      } finally {
        setIsLoading(false);
      }
    };
    loadCropPlanningData();
  }, [selectedPlotId]);

  // HITL Gates
  const hitlGates = [
    {
      gate: "Budget Exceed Alert",
      status: budgetApproved ? "approved" : "pending",
      message: "Cotton BT investment exceeds your set budget of ₹25,000/acre by ₹3,500",
      action: budgetApproved ? "Approved" : "Requires Approval",
      risk: "medium"
    },
    {
      gate: "Pesticide Class Approval",
      status: pesticideApproved ? "approved" : "pending",
      message: "Cotton requires Class II pesticides for bollworm control",
      action: pesticideApproved ? "Approved" : "Requires Approval",
      risk: "high"
    },
    {
      gate: "Crop Switch Recommendation",
      status: "info",
      message: "Consider switching to Soybean for lower risk and organic certification",
      action: "Optional",
      risk: "low"
    }
  ];

  return (
    <div className="min-h-screen field-gradient">
      {/* <AgriAgentsSidebar /> */}
      <AgriChatAgent />
      <AgriAIPilotSidePeek
        agentType="CropPlanning"
        agentName="AI Crop Planning"
        agentNameTelugu="కృత్రిమ మేధ పంట ప్రణాళిక"
        services={[]}
      />

      <div className="ml-0 min-h-screen">
        {/* Plot selection */}
        <div className="max-w-7xl mx-auto px-1 py-2">
          <div className="mb-4 p-4 bg-white rounded-lg border border-border">
            <h2 className="text-xl font-bold mb-2">Select Plot</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2 items-end">
              <div className="md:col-span-2">
                <label className="block text-sm font-medium mb-0.5">Plot</label>
                <select
                  className="w-full border rounded px-2 py-2 text-sm"
                  value={selectedPlotId ?? ''}
                  onChange={e => setSelectedPlotId(e.target.value || null)}
                >
                  <option value="">-- Select a plot --</option>
                  {plots.map(p => (
                    <option key={p.id} value={p.id}>{p.name}{p.area ? ` — ${p.area} acres` : ''}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* <PageHeader
          title="AI Crop Planning"
          titleTelugu="కృత్రిమ మేధ పంట ప్రణాళిక"
          icon={Brain}
          backButton={{ label: "SeedPlanner", route: "/seed-planner" }}
        /> */}

        <div className="max-w-7xl mx-auto px-1 py-2">
          {/* HITL Gates Alert */}
          <Card className="agri-card mb-6 border-warning bg-warning/5">
            <div className="p-6">
              <div className="flex items-center gap-2 mb-4">
                <AlertTriangle className="w-6 h-6 text-warning" />
                <h2 className="text-xl font-bold">Human-in-the-Loop Gates | మానవ అనుమతి అవసరం</h2>
              </div>

              <div className="space-y-3">
                {hitlGates.map((gate, index) => (
                  <div key={index} className={`p-4 rounded-lg border ${gate.status === 'approved' ? 'bg-success/10 border-success/20' :
                      gate.status === 'pending' ? 'bg-warning/10 border-warning/20' :
                        'bg-muted/30 border-border'
                    }`}>
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-semibold">{gate.gate}</span>
                          <Badge variant={
                            gate.status === 'approved' ? 'default' :
                              gate.status === 'pending' ? 'destructive' : 'secondary'
                          }>
                            {gate.status}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">{gate.message}</p>
                      </div>

                      {gate.status === 'pending' && (
                        <div className="flex gap-2 ml-4">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              if (gate.gate.includes('Budget')) setBudgetApproved(true);
                              if (gate.gate.includes('Pesticide')) setPesticideApproved(true);
                            }}
                          >
                            Approve
                          </Button>
                          <Button size="sm" variant="destructive">Reject</Button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Card>

          <Tabs defaultValue="recommendations" className="space-y-6">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="recommendations">AI Recommendations</TabsTrigger>
              <TabsTrigger value="calendar">Crop Calendar</TabsTrigger>
              <TabsTrigger value="bom">Input BOM</TabsTrigger>
            </TabsList>

            {/* AI Recommendations */}
            <TabsContent value="recommendations">
              {isLoading ? (
                <div className="flex items-center justify-center p-12">
                  <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
                    <p className="text-muted-foreground">Loading crop recommendations...</p>
                  </div>
                </div>
              ) : aiRecommendations.length === 0 ? (
                <Card className="agri-card">
                  <div className="p-12 text-center">
                    <Sprout className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-xl font-bold mb-2">No Recommendations Available</h3>
                    <p className="text-muted-foreground mb-4">
                      {selectedPlotId ? 'No stored recommendation for this plot yet. Please compute from Seed Planner.' : 'Please select a plot to view its recommendations.'}
                    </p>
                    <Button onClick={() => router.push('/seed-planner')}>
                      Go to Seed Planner
                    </Button>
                  </div>
                </Card>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                  {aiRecommendations.map((rec, index) => (
                    <Card key={index} className={`border-0 shadow-lg bg-white/95 backdrop-blur-sm transition-all duration-300 hover:shadow-xl ${
                      selectedCrop === rec.crop ? 'ring-2 ring-blue-400 scale-[1.02]' : ''
                    } ${index === 0 ? 'ring-2 ring-emerald-400' : ''}`}>
                      
                      {/* Best Match Badge */}
                      {index === 0 && (
                        <div className="absolute -top-3 left-1/2 transform -translate-x-1/2 z-10">
                          <Badge className="bg-emerald-500 text-white px-3 py-1 text-xs font-semibold shadow-md">
                            ⭐ AI Best Match
                          </Badge>
                        </div>
                      )}

                      <div className="p-6 h-full flex flex-col">
                        {/* Crop Header */}
                        <div className="text-center mb-6">
                          <div className="text-5xl mb-3">{rec.icon}</div>
                          <h3 className="text-2xl font-bold text-gray-800 mb-2">{rec.crop}</h3>
                          {rec.variety && rec.variety !== '—' && (
                            <p className="text-sm text-gray-600 mb-3">
                              Variety: <span className="font-medium text-gray-700">{rec.variety}</span>
                            </p>
                          )}
                          
                          {/* Confidence Badge */}
                          <div className="flex justify-center gap-2 mb-4">
                            <Badge className="bg-emerald-100 text-emerald-700 text-xs font-medium">
                              {rec.confidence} Match
                            </Badge>
                          </div>
                        </div>

                        {/* Risk Analysis Section */}
                        <div className="mb-6">
                          <div className="bg-red-50 rounded-lg p-4 border border-red-100">
                            <div className="flex items-center gap-2 mb-3">
                              <AlertTriangle className="w-4 h-4 text-red-600" />
                              <span className="text-sm font-semibold text-red-800">Risk Factors</span>
                            </div>
                            <div className="bg-red-500 text-white px-3 py-2 rounded-lg text-xs leading-relaxed">
                              {rec.riskLevel || 'Standard farming risks apply'}
                            </div>
                          </div>
                        </div>

                        {/* Key Metrics Grid */}
                        <div className="space-y-4 mb-6 flex-grow">
                          {/* ROI & Profitability */}
                          <div className="bg-green-50 rounded-lg p-4 border border-green-100">
                            <div className="flex items-center gap-2 mb-2">
                              <TrendingUp className="w-4 h-4 text-green-600" />
                              <span className="text-sm font-semibold text-green-800">Profitability</span>
                            </div>
                            <div className="space-y-2">
                              <div className="flex justify-between items-center">
                                <span className="text-green-600 text-xs">Expected ROI</span>
                                <span className="font-bold text-green-700">{rec.expectedROI}</span>
                              </div>
                              <div className="flex justify-between items-center">
                                <span className="text-green-600 text-xs">Expected Profit</span>
                                <span className="font-bold text-green-800">{rec.expectedProfit}</span>
                              </div>
                            </div>
                          </div>

                          {/* Cultivation Details */}
                          <div className="bg-blue-50 rounded-lg p-4 border border-blue-100">
                            <div className="flex items-center gap-2 mb-2">
                              <Sprout className="w-4 h-4 text-blue-600" />
                              <span className="text-sm font-semibold text-blue-800">Cultivation</span>
                            </div>
                            <div className="space-y-2">
                              <div className="flex justify-between items-center">
                                <span className="text-blue-600 text-xs">Sowing Window</span>
                                <span className="font-medium text-blue-700 text-xs">{rec.sowingWindow}</span>
                              </div>
                              <div className="flex justify-between items-center">
                                <span className="text-blue-600 text-xs">Seed Rate</span>
                                <span className="font-medium text-blue-700 text-xs">{rec.seedRate}</span>
                              </div>
                              <div className="flex justify-between items-center">
                                <span className="text-blue-600 text-xs">Expected Yield</span>
                                <span className="font-medium text-blue-700 text-xs">{rec.expectedYield}</span>
                              </div>
                            </div>
                          </div>

                          {/* Net Profit Analysis */}
                          <div className="bg-green-50 rounded-lg p-4 border border-green-100">
                            <div className="flex items-center gap-2 mb-2">
                              <TrendingUp className="w-4 h-4 text-green-600" />
                              <span className="text-sm font-semibold text-green-800">Net Profit Analysis</span>
                            </div>
                            <div className="space-y-2">
                              {/* Parse net_profit data */}
                              {(() => {
                                const netProfit = rec.investmentReturn || '';
                                console.log('Net Profit Data:', netProfit); // Debug log
                                
                                if (typeof netProfit === 'string' && netProfit.length > 0) {
                                  if (netProfit.includes('Conservative:')) {
                                    // Parse: "Conservative: ₹149,040 (Revenue: ₹359,040 - Investment: ₹210,000), Optimistic: ₹219,000 (Revenue: ₹429,000 - Investment: ₹210,000)"
                                    const parts = netProfit.split('), ');
                                    let conservative = parts[0]?.replace('Conservative: ', '').trim();
                                    const optimistic = parts[1]?.replace('Optimistic: ', '').trim();
                                    
                                    // Add closing parenthesis back to conservative if it was split
                                    if (conservative && !conservative.endsWith(')')) {
                                      conservative += ')';
                                    }
                                    
                                    return (
                                      <>
                                        {/* Conservative Net Profit */}
                                        <div className="bg-green-100 rounded-md px-3 py-2 border border-green-200">
                                          <div className="flex flex-col gap-1">
                                            <span className="text-green-700 text-xs font-semibold">Conservative Net Profit</span>
                                            <span className="font-bold text-green-800 text-sm">{conservative}</span>
                                          </div>
                                        </div>
                                        
                                        {/* Optimistic Net Profit */}
                                        <div className="bg-green-100 rounded-md px-3 py-2 border border-green-200">
                                          <div className="flex flex-col gap-1">
                                            <span className="text-green-700 text-xs font-semibold">Optimistic Net Profit</span>
                                            <span className="font-bold text-green-800 text-sm">{optimistic}</span>
                                          </div>
                                        </div>
                                      </>
                                    );
                                  } else {
                                    // Show raw net profit data if it doesn't match expected format
                                    return (
                                      <div className="bg-green-100 rounded-md px-3 py-2 border border-green-200">
                                        <div className="flex flex-col gap-1">
                                          <span className="text-green-700 text-xs font-semibold">Net Profit</span>
                                          <span className="font-bold text-green-800 text-sm">{netProfit}</span>
                                        </div>
                                      </div>
                                    );
                                  }
                                } else {
                                  // Show placeholder when no net profit data is available
                                  return (
                                    <div className="bg-gray-100 rounded-md px-3 py-2 border border-gray-200">
                                      <div className="flex flex-col gap-1">
                                        <span className="text-gray-700 text-xs font-semibold">Net Profit</span>
                                        <span className="font-medium text-gray-600 text-sm">Data not available</span>
                                      </div>
                                    </div>
                                  );
                                }
                              })()}
                            </div>
                          </div>
                        </div>

                        {/* Action Button */}
                        <Button 
                          className={`w-full font-semibold transition-all duration-300 ${
                            selectedCrop === rec.crop
                              ? 'bg-blue-500 hover:bg-blue-600 text-white shadow-md' 
                              : index === 0 
                              ? 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-md' 
                              : 'bg-white hover:bg-gray-50 text-gray-700 border-2 border-gray-300 hover:border-gray-400'
                          }`}
                          onClick={() => {
                            setSelectedCrop(rec.crop);
                          }}
                        >
                          {selectedCrop === rec.crop 
                            ? '✓ Selected' 
                            : index === 0 
                            ? '✨ Select Best Match' 
                            : `Select ${rec.crop}`}
                        </Button>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>

            {/* Crop Calendar */}
            <TabsContent value="calendar">
              {isLoading ? (
                <div className="flex items-center justify-center p-12">
                  <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
                    <p className="text-muted-foreground">Loading calendar...</p>
                  </div>
                </div>
              ) : selectedCrop ? (
                <div className="space-y-6">
                  {/* Header */}
                  <Card className="border-0 shadow-lg bg-white/95 backdrop-blur-sm">
                    <div className="p-6">
                      <div className="flex items-center gap-4 mb-2">
                        <span className="text-4xl">{aiRecommendations.find(r => r.crop === selectedCrop)?.icon}</span>
                        <div>
                          <h3 className="text-2xl font-bold text-gray-800">Crop Calendar - {selectedCrop}</h3>
                          <p className="text-gray-600">Complete farming timeline and important milestones</p>
                        </div>
                      </div>
                    </div>
                  </Card>

                  {(() => {
                    const calendarData = aiRecommendations.find(r => r.crop === selectedCrop)?.calendar || {};
                    
                    if (Object.keys(calendarData).length > 0) {
                      return (
                        <>
                          {/* Key Information Cards */}
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                            
                            {/* Duration Days */}
                            <Card className="border-0 shadow-md bg-blue-50">
                              <div className="p-4">
                                <div className="flex items-center gap-2 mb-3">
                                  <Calendar className="w-5 h-5 text-blue-600" />
                                  <span className="text-sm font-semibold text-blue-800">Duration Days</span>
                                </div>
                                <p className="text-lg font-bold text-blue-900">
                                  {calendarData.duration_days || aiRecommendations.find(r => r.crop === selectedCrop)?.durationDays || '150-180 days'}
                                </p>
                              </div>
                            </Card>

                            {/* Growth Stages */}
                            <Card className="border-0 shadow-md bg-green-50">
                              <div className="p-4">
                                <div className="flex items-center gap-2 mb-3">
                                  <Sprout className="w-5 h-5 text-green-600" />
                                  <span className="text-sm font-semibold text-green-800">Growth Stages</span>
                                </div>
                                <p className="text-sm text-green-700 leading-relaxed">
                                  {calendarData.growth_stages || 'Germination (5-10 days), Vegetative (60-80 days), Flowering & Boll Formation (60-70 days), Boll Maturation & Picking (30-40 days)'}
                                </p>
                              </div>
                            </Card>

                            {/* Sowing Window */}
                            <Card className="border-0 shadow-md bg-orange-50">
                              <div className="p-4">
                                <div className="flex items-center gap-2 mb-3">
                                  <Target className="w-5 h-5 text-orange-600" />
                                  <span className="text-sm font-semibold text-orange-800">Sowing Window</span>
                                </div>
                                <p className="text-lg font-bold text-orange-900">
                                  {calendarData.sowing_window || aiRecommendations.find(r => r.crop === selectedCrop)?.sowingWindow || 'June 15 - July 15 for Kharif season'}
                                </p>
                              </div>
                            </Card>

                            {/* Harvest Period */}
                            <Card className="border-0 shadow-md bg-purple-50">
                              <div className="p-4">
                                <div className="flex items-center gap-2 mb-3">
                                  <CheckCircle className="w-5 h-5 text-purple-600" />
                                  <span className="text-sm font-semibold text-purple-800">Harvest Period</span>
                                </div>
                                <p className="text-lg font-bold text-purple-900">
                                  {calendarData.harvest_period || 'October - January (multiple pickings)'}
                                </p>
                              </div>
                            </Card>
                          </div>

                          {/* Lifecycle Notes */}
                          <Card className="border-0 shadow-md bg-gray-50">
                            <div className="p-6">
                              <div className="flex items-center gap-2 mb-4">
                                <Calendar className="w-5 h-5 text-gray-600" />
                                <span className="text-lg font-semibold text-gray-800">Lifecycle Notes</span>
                              </div>
                              <div className="bg-white rounded-lg p-4 border border-gray-200">
                                <p className="text-gray-700 leading-relaxed">
                                  {calendarData.lifecycle_notes || 
                                   'Cotton requires deep, well-drained black or red soils. It is sensitive to waterlogging. Critical water requirement during flowering and boll development. Warm temperatures (25-30°C) are ideal. Long dry periods during boll opening are beneficial for quality.'}
                                </p>
                              </div>
                            </div>
                          </Card>

                          {/* Additional Calendar Activities */}
                          {Object.entries(calendarData).filter(([key]) => 
                            !['duration_days', 'growth_stages', 'sowing_window', 'harvest_period', 'lifecycle_notes'].includes(key)
                          ).length > 0 && (
                            <Card className="border-0 shadow-md bg-white">
                              <div className="p-6">
                                <div className="flex items-center gap-2 mb-4">
                                  <BarChart3 className="w-5 h-5 text-indigo-600" />
                                  <span className="text-lg font-semibold text-gray-800">Additional Activities</span>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  {Object.entries(calendarData)
                                    .filter(([key]) => !['duration_days', 'growth_stages', 'sowing_window', 'harvest_period', 'lifecycle_notes'].includes(key))
                                    .map(([activity, schedule]) => (
                                    <div key={activity} className="bg-indigo-50 rounded-lg p-4 border border-indigo-100">
                                      <div className="flex items-center gap-2 mb-2">
                                        <Calendar className="w-4 h-4 text-indigo-600" />
                                        <span className="font-semibold capitalize text-indigo-800">
                                          {activity.replace(/_/g, ' ')}
                                        </span>
                                      </div>
                                      <p className="text-sm text-indigo-700">{String(schedule)}</p>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </Card>
                          )}
                        </>
                      );
                    } else {
                      return (
                        <Card className="border-0 shadow-md bg-white">
                          <div className="p-12 text-center">
                            <AlertTriangle className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                            <h4 className="text-lg font-semibold text-gray-600 mb-2">No Calendar Data Available</h4>
                            <p className="text-gray-500">Calendar information for this crop is not currently available.</p>
                          </div>
                        </Card>
                      );
                    }
                  })()}
                </div>
              ) : (
                <Card className="border-0 shadow-md bg-white">
                  <div className="p-12 text-center">
                    <Clock className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                    <h4 className="text-lg font-semibold text-gray-600 mb-2">Select a Crop</h4>
                    <p className="text-gray-500">Choose a crop from the recommendations to view its detailed calendar and timeline.</p>
                  </div>
                </Card>
              )}
            </TabsContent>

            {/* Input BOM */}
            <TabsContent value="bom">
              {isLoading ? (
                <div className="flex items-center justify-center p-12">
                  <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
                    <p className="text-muted-foreground">Loading BOM...</p>
                  </div>
                </div>
              ) : selectedCrop ? (
                <div className="space-y-6">
                  {/* Header */}
                  <Card className="border-0 shadow-lg bg-white/95 backdrop-blur-sm">
                    <div className="p-6">
                      <div className="flex items-center gap-4 mb-2">
                        <span className="text-4xl">{aiRecommendations.find(r => r.crop === selectedCrop)?.icon}</span>
                        <div>
                          <h3 className="text-2xl font-bold text-gray-800">Input Bill of Materials - {selectedCrop}</h3>
                          <p className="text-gray-600">Detailed breakdown of inputs and costs for cultivation</p>
                        </div>
                      </div>
                    </div>
                  </Card>

                  {(() => {
                    const bomData = aiRecommendations.find(r => r.crop === selectedCrop)?.inputBOM || [];
                    const investment = aiRecommendations.find(r => r.crop === selectedCrop)?.investment || '';
                    
                    if (bomData.length > 0) {
                      // Parse investment string to get total amount
                      let totalAmount = '';
                      if (typeof investment === 'string') {
                        // Extract total from investment string like "6.18 acres) (Seeds: ₹22000, Land Prep: ₹6000..."
                        const match = investment.match(/(\d+\.?\d*\s*acres?)/i);
                        const areaText = match ? match[1] : '';
                        
                        // Calculate total from BOM items or extract from investment string
                        let calculatedTotal = 0;
                        bomData.forEach((item: any) => {
                          if (item.amount && typeof item.amount === 'string') {
                            const amount = item.amount.replace(/[₹,]/g, '');
                            const numAmount = parseFloat(amount);
                            if (!isNaN(numAmount)) {
                              calculatedTotal += numAmount;
                            }
                          }
                        });
                        
                        totalAmount = calculatedTotal > 0 ? `₹${calculatedTotal.toLocaleString()}` : areaText;
                      }

                      return (
                        <Card className="border-0 shadow-lg bg-white/95 backdrop-blur-sm">
                          <div className="p-6">
                            <div className="overflow-hidden rounded-lg border border-gray-200">
                              <table className="w-full">
                                <thead className="bg-gray-50">
                                  <tr>
                                    <th className="text-left py-4 px-6 font-semibold text-gray-800 border-b">Item</th>
                                    <th className="text-center py-4 px-6 font-semibold text-gray-800 border-b">Quantity/Rate</th>
                                    <th className="text-right py-4 px-6 font-semibold text-gray-800 border-b">Amount</th>
                                  </tr>
                                </thead>
                                <tbody className="bg-white">
                                  {bomData.map((item: any, index: number) => {
                                    // Parse the quantity/rate properly - avoid duplicates
                                    let quantityRate = '';
                                    if (item.quantity && item.rate) {
                                      // If both exist separately, combine them
                                      quantityRate = `${item.quantity} @ ${item.rate}`;
                                    } else if (item.quantity) {
                                      // If only quantity exists, use it
                                      quantityRate = item.quantity;
                                    } else if (item.rate) {
                                      // If only rate exists, use it
                                      quantityRate = item.rate;
                                    }
                                    
                                    // Clean up the amount display
                                    let displayAmount = '';
                                    if (item.amount) {
                                      if (typeof item.amount === 'string') {
                                        displayAmount = item.amount.startsWith('₹') ? item.amount : `₹${item.amount}`;
                                      } else if (typeof item.amount === 'number') {
                                        displayAmount = `₹${item.amount.toLocaleString()}`;
                                      }
                                    }

                                    return (
                                      <tr key={index} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                                        <td className="py-4 px-6 font-medium text-gray-800">{item.item || `Item ${index + 1}`}</td>
                                        <td className="py-4 px-6 text-center text-gray-600">{quantityRate || '—'}</td>
                                        <td className="py-4 px-6 text-right font-semibold text-gray-800">{displayAmount || '—'}</td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                              
                              {/* Total Investment Row */}
                              <div className="bg-green-50 border-t-2 border-green-200">
                                <div className="flex justify-between items-center py-4 px-6">
                                  <span className="text-lg font-bold text-green-800">Total Investment</span>
                                  <span className="text-xl font-bold text-green-900">{totalAmount || 'Calculating...'}</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        </Card>
                      );
                    } else {
                      return (
                        <Card className="border-0 shadow-md bg-white">
                          <div className="p-12 text-center">
                            <AlertTriangle className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                            <h4 className="text-lg font-semibold text-gray-600 mb-2">No BOM Data Available</h4>
                            <p className="text-gray-500">Bill of Materials information for this crop is not currently available.</p>
                          </div>
                        </Card>
                      );
                    }
                  })()}
                </div>
              ) : (
                <Card className="border-0 shadow-md bg-white">
                  <div className="p-12 text-center">
                    <DollarSign className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                    <h4 className="text-lg font-semibold text-gray-600 mb-2">Select a Crop</h4>
                    <p className="text-gray-500">Choose a crop from the recommendations to view its detailed Bill of Materials.</p>
                  </div>
                </Card>
              )}
            </TabsContent>
          </Tabs>

          {/* Action Buttons */}
          <div className="flex gap-4 mt-8">
            <Button
              className="agri-button-primary"
              disabled={!selectedCrop || !budgetApproved}
              onClick={() => router.push('/farmer')}
            >
              Proceed to Procurement
            </Button>
            <Button
              variant="outline"
              onClick={() => { try { sessionStorage.setItem('preferredModule', 'SeedPlanner'); } catch {}; router.push('/farmer'); }}
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Planning
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CropPlanning;