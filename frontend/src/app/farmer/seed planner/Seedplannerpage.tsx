'use client';

import { useEffect, useState, useRef } from 'react';
import { Button } from "../ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, } from "../ui/card";
import { Badge } from "../ui/badge";
import Image from "next/image";
import {
  Sprout,
  Cloud,
  Thermometer,
  Calendar,
  Star,
  Leaf,
  CloudRain,
  RotateCcw,
  ShieldCheck,
  Video,
  AlertCircle,
  Brain,
  ShoppingCart,
  Droplets,
  Target,
  User,
  Clock,
  MapPin,
  CheckCircle2,
  FileText
} from "lucide-react";

// Import components
import AgentVideoSection from "../AgentVideoSection";
import AgriAIPilotSidePeek from "./seedplannersidepeek";
import AgriChatAgent from "../AgriChatAgent";
import AgriPilotOnboarding from "../../components/AgriPilotOnboarding";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000';

// Define services array
const seedPlannerServices = [
  {
    title: "Seed Variety Selection",
    titleTelugu: "విత్తన రకాల ఎంపిక",
    description: "Expert guidance on best seed varieties for your land",
    descriptionTelugu: "మీ భూమికి అత్యుత్తమ విత్తన రకాలపై నిపుణుల మార్గదర్శనం",
    duration: "1-2 hours",
    price: "₹800",
    icon: Leaf,
    available: true
  },
  {
    title: "Planting Schedule Planning",
    titleTelugu: "నాట్య షెడ్యూల్ ప్రణాళిక",
    description: "Optimal timing for seed sowing based on weather",
    descriptionTelugu: "వాతావరణం ఆధారంగా విత్తనాల వేయడానికి అనుకూల సమయం",
    duration: "1 hour",
    price: "₹600",
    icon: Calendar,
    available: true
  },
  {
    title: "Weather Pattern Analysis",
    titleTelugu: "వాతావరణ నమూనా విశ్లేషణ",
    description: "Weather-based crop planning and risk assessment",
    descriptionTelugu: "వాతావరణ ఆధారిత పంట ప్రణాళిక మరియు రిస్క్ అంచనా",
    duration: "1.5 hours",
    price: "₹700",
    icon: CloudRain,
    available: true
  },
  {
    title: "Crop Rotation Planning",
    titleTelugu: "పంట భ్రమణ ప్రణాళిక",
    description: "Strategic crop rotation for soil health and yield",
    descriptionTelugu: "మట్టి ఆరోగ్యం మరియు దిగుబడి కోసం వ్యూహాత్మక పంట భ్రమణ",
    duration: "2 hours",
    price: "₹1,000",
    icon: RotateCcw,
    available: true
  },
  {
    title: "Seed Quality Assessment",
    titleTelugu: "విత్తన నాణ్యత అంచనా",
    description: "Testing and verification of seed quality and viability",
    descriptionTelugu: "విత్తన నాణ్యత మరియు జీవనశీలత పరీక్ష మరియు ధృవీకరణ",
    duration: "1 hour",
    price: "₹500",
    icon: ShieldCheck,
    available: true
  },
  {
    title: "Live Video Consultation",
    titleTelugu: "ప్రత్యక్ష వీడియో సలహా",
    description: "Instant expert guidance on seed planning queries",
    descriptionTelugu: "విత్తన ప్రణాళిక ప్రశ్నలపై తక్షణ నిపుణుల మార్గదర్శనం",
    duration: "30 minutes",
    price: "₹400",
    icon: Video,
    available: true
  }
];

// Sample video data
const sampleVideos = [
  {
    title: "SeedPlanner Demo Overview",
    titleTelugu: "విత్తన ప్లానర్ డెమో ప్రదర్శన",
    duration: "3:45",
    type: "demo" as const
  },
  {
    title: "Crop Selection Tutorial",
    titleTelugu: "పంట ఎంపిక ట్యుటోరియల్",
    duration: "8:20",
    type: "tutorial" as const
  },
  {
    title: "Success Story: Cotton Farmer",
    titleTelugu: "విజయ కథ: పత్తి రైతు",
    duration: "5:15",
    type: "case-study" as const
  }
];

interface SeedPlannerPageProps {
  onCropPlanningClick?: () => void;
  onProcurementClick?: () => void;
  onAquaGuideClick?: () => void;
}

// Crop icon mapper based on crop name
const getCropIcon = (cropName: string): string => {
  const name = cropName.toLowerCase();
  const iconMap: Record<string, string> = {
    rice: '🌾',
    wheat: '🌾',
    maize: '🌽',
    corn: '🌽',
    cotton: '🌱',
    sugarcane: '🎋',
    chickpea: '🫘',
    pigeonpea: '🫘',
    jute: '🌿',
    mungbean: '🫘',
    soybean: '🫘',
    groundnut: '🥜',
    lentil: '🫘',
    coffee: '☕',
    tea: '🍵',
    coconut: '🥥',
    banana: '🍌',
    mango: '🥭',
    apple: '🍎',
    grapes: '🍇',
    pomegranate: '🍎',
    papaya: '🍈',
    watermelon: '🍉',
    tomato: '🍅',
    potato: '🥔',
    onion: '🧅',
    garlic: '🧄',
    chili: '🌶️',
    pepper: '🫑',
    beans: '🫘',
    peas: '🫛',
    orange: '🍊',
    lemon: '🍋',
    grape: '🍇',
    pineapple: '🍍',
    strawberry: '🍓',
  };
  
  // Try exact match
  if (iconMap[name]) return iconMap[name];
  
  // Try partial match
  for (const [key, icon] of Object.entries(iconMap)) {
    if (name.includes(key) || key.includes(name)) return icon;
  }
  
  // Default
  return '🌱';
};

export default function SeedPlannerPage({
  onCropPlanningClick,
  onProcurementClick,
  onAquaGuideClick
}: SeedPlannerPageProps = {}) {

  // Logged-in user id (loaded from session/local storage or URL)
  const [userId, setUserId] = useState<string | null>(null);

  console.log('userId in seed planner page', userId);

  // Plot selection state (we'll fetch plots from backend and user selects one)
  const [plots, setPlots] = useState<Array<{id:string,name:string,area?:number}>>([]);
  const [selectedPlotId, setSelectedPlotId] = useState<string | null>(null);

  const [isOnboardingOpen, setIsOnboardingOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState<string | null>(null);
  const [recommendedCrops, setRecommendedCrops] = useState<any[]>([]);
  const [currentConditions, setCurrentConditions] = useState<{ temperature?: number; humidity?: number; description?: string; rainfall?: string } | null>(null);
  
  // Input Analysis Data from backend (soil data from form submission + weather from API)
  const [submittedSoilData, setSubmittedSoilData] = useState<any>(null);
  const [lastPlotRecommendationRaw, setLastPlotRecommendationRaw] = useState<any>(null);

  // AgriCopilot booking state
  const [availableCopilots, setAvailableCopilots] = useState<any[]>([]);
  const [selectedCopilot, setSelectedCopilot] = useState<any>(null);
  const [selectedSlot, setSelectedSlot] = useState<any>(null);
  const [taskDescription, setTaskDescription] = useState('');
  const [taskType, setTaskType] = useState('crop_consulting');
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [lastBooking, setLastBooking] = useState<any>(null);
  const [myBookings, setMyBookings] = useState<any[]>([]);
  const [showMyBookings, setShowMyBookings] = useState(false);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlots, setSelectedSlots] = useState<any[]>([]);
  const [bookingMode, setBookingMode] = useState<'single' | 'multiple' | 'fullday'>('single');
  const [timeFilter, setTimeFilter] = useState<'all' | 'morning' | 'afternoon' | 'evening'>('all');

  const effectRan = useRef(false);

  // Helper function to get authentication token from tab-isolated sessionStorage (tagged)
  const getAuthToken = (): string | null => {
    if (typeof window === 'undefined') return null;
    
    // First try tab-isolated token with tagged key format
    const tabId = sessionStorage.getItem('_agri_tab_id');
    console.log("🔑 [SeedPlanner] Tab ID for token retrieval:", tabId);
    
    if (tabId) {
      // Build the exact key we're looking for
      // NOTE: tabId might already include "tab_" prefix, so construct key carefully
      const expectedKey = `access_token__${tabId}`;
      console.log("🔑 [SeedPlanner] Looking for key:", expectedKey);
      
      // Try the correct tab-isolated key format (double underscore)
      const tabToken = sessionStorage.getItem(expectedKey);
      console.log("🔑 [SeedPlanner] Tab-isolated access_token found:", tabToken ? "yes (✓)" : "no (✗)");
      
      if (tabToken) {
        console.log("🔑 [SeedPlanner] ✅ Successfully retrieved token from tab-isolated key!");
        return tabToken;
      }
      
      // Debug: Log all sessionStorage keys to understand structure
      console.log("🔑 [SeedPlanner] DEBUG - All sessionStorage keys with 'access_token':");
      for (let i = 0; i < sessionStorage.length; i++) {
        const key = sessionStorage.key(i);
        if (key && key.includes('access_token')) {
          const value = sessionStorage.getItem(key);
          console.log(`  - ${key}: ${value ? '(token found)' : '(empty)'}`);
        }
      }
    }
    
    // Fallback to standard keys in sessionStorage only
    console.log("🔑 [SeedPlanner] Attempting fallback token retrieval...");
    const fallbackToken = (
      sessionStorage.getItem('access_token') ||
      sessionStorage.getItem('token') ||
      sessionStorage.getItem('authToken')
    );
    console.log("🔑 [SeedPlanner] Fallback token found:", fallbackToken ? "yes (⚠️ using fallback)" : "no");
    return fallbackToken;
  };

  // Helper: Extract user id from sessionStorage and URL only (NO localStorage)
  const resolveUserId = (): string | null => {
    try {
      if (typeof window === 'undefined') return null;
      
      console.log("🔑 [resolveUserId] Starting resolution...");
      
      // FIRST: Try to get userId from tagged user object (NEW PRIORITY)
      const tabId = sessionStorage.getItem('_agri_tab_id');
      if (tabId) {
        console.log("🔑 [resolveUserId] Found tabId:", tabId);
        const taggedUserKey = `user__${tabId}`;
        console.log("🔑 [resolveUserId] Checking for tagged user object:", taggedUserKey);
        const taggedUserStr = sessionStorage.getItem(taggedUserKey);
        if (taggedUserStr) {
          try {
            const userObj = JSON.parse(taggedUserStr);
            const userId = userObj?.id || userObj?.user_id;
            if (userId) {
              console.log(`🔑 [resolveUserId] ✅ RESOLVED from tagged user object [${taggedUserKey}]:`, userId);
              return userId;
            }
          } catch (e) {
            console.log(`🔑 [resolveUserId] Failed to parse ${taggedUserKey}:`, e);
          }
        }
      }
      
      const tryKeys = (keys: string[]) => {
        console.log("🔑 [resolveUserId] Trying direct keys:", keys);
        for (const k of keys) {
          const v = sessionStorage.getItem(k);
          if (v) {
            console.log(`🔑 [resolveUserId] ✅ Found in sessionStorage[${k}]:`, v);
            return v;
          } else {
            console.log(`🔑 [resolveUserId] sessionStorage[${k}]: NOT FOUND`);
          }
        }
        return null;
      };
      
      // Direct keys first - sessionStorage only
      const direct = tryKeys(['user_id','userId','farmer_id','farmerId']);
      if (direct) {
        console.log("🔑 [resolveUserId] ✅ RESOLVED from direct keys:", direct);
        return direct;
      }
      
      // Try user objects - sessionStorage only
      console.log("🔑 [resolveUserId] Trying user objects...");
      const objectKeys = ['currentUser','user','loggedInUser'];
      for (const ok of objectKeys) {
        const raw = sessionStorage.getItem(ok);
        console.log(`🔑 [resolveUserId] sessionStorage[${ok}]:`, raw ? "EXISTS" : "NOT FOUND");
        if (raw) {
          try {
            const obj = JSON.parse(raw);
            const candidate = obj?.id || obj?.user_id || obj?.farmer_id || obj?.user?.id || obj?.user?.user_id;
            if (typeof candidate === 'string' && candidate.length > 0) {
              console.log(`🔑 [resolveUserId] ✅ RESOLVED from ${ok} object:`, candidate);
              return candidate;
            }
          } catch (e) {
            console.log(`🔑 [resolveUserId] Failed to parse ${ok}:`, e);
          }
        }
      }
      
      // URL fallback
      console.log("🔑 [resolveUserId] Checking URL parameters...");
      const url = new URL(window.location.href);
      const qp = url.searchParams.get('user_id') || url.searchParams.get('userId') || url.searchParams.get('farmer_id');
      if (qp) {
        console.log("🔑 [resolveUserId] ✅ RESOLVED from URL params:", qp);
        return qp;
      }
      
      console.log("🔑 [resolveUserId] ❌ FAILED - No userId found anywhere!");
      return null;
    } catch (e) {
      console.error("🔑 [resolveUserId] ERROR:", e);
      return null;
    }
  };

  // Load user id and plots on mount
  useEffect(() => {
    if (effectRan.current === true) {
      return;
    }
    
    // Debug: Log all sessionStorage contents
    console.log("🔍 [SeedPlanner Init] ========== SESSION STORAGE CONTENTS ==========");
    for (let i = 0; i < sessionStorage.length; i++) {
      const key = sessionStorage.key(i);
      if (key) {
        const value = sessionStorage.getItem(key);
        console.log(`  ${key}: ${value ? value.substring(0, 50) + (value.length > 50 ? '...' : '') : '(empty)'}`);
      }
    }
    console.log("🔍 [SeedPlanner Init] ========== END SESSION STORAGE ==========");
    
    // Debug: Log all localStorage contents (for comparison)
    console.log("🔍 [SeedPlanner Init] ========== LOCAL STORAGE CONTENTS ==========");
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key) {
        const value = localStorage.getItem(key);
        console.log(`  ${key}: ${value ? value.substring(0, 50) + (value.length > 50 ? '...' : '') : '(empty)'}`);
      }
    }
    console.log("🔍 [SeedPlanner Init] ========== END LOCAL STORAGE ==========");
    
    // Resolve user id from storage/URL
    console.log("🔍 [SeedPlanner Init] Attempting to resolve userId...");
    const uid = resolveUserId();
    console.log("🔍 [SeedPlanner Init] Resolved userId:", uid || "NULL ❌");
    
    if (uid) {
      console.log("✅ [SeedPlanner Init] Setting userId state to:", uid);
      setUserId(uid);
    } else {
      console.log("⚠️ [SeedPlanner Init] No userId found! Plots will not load.");
    }
    
    // Attempt token retrieval at init
    console.log("🔍 [SeedPlanner Init] Attempting token retrieval...");
    const token = getAuthToken();
    console.log("🔍 [SeedPlanner Init] Token retrieved:", token ? "✅ YES" : "❌ NO");
    
    // Listen for storage changes (set by login flow on /farmer)
    const onStorage = () => {
      console.log("🔍 [SeedPlanner] Storage event detected!");
      const nu = resolveUserId();
      console.log("🔍 [SeedPlanner] New userId from storage event:", nu || "NULL");
      if (nu && nu !== userId) {
        console.log("✅ [SeedPlanner] Updating userId to:", nu);
        setUserId(nu);
      }
    };
    window.addEventListener('storage', onStorage);
    
    // Do NOT fetch unified latest on mount; show nothing until plot is selected
    // But do prepare plots once userId is available
    console.log("🔍 [SeedPlanner Init] Mount complete - waiting for userId to load plots");
    
    return () => {
      effectRan.current = true;
      try { window.removeEventListener('storage', onStorage); } catch {}
    };
  }, []);

  const fetchLatestByPlot = async (plotId: string) => {
    try {
      const res = await fetch(`${API_BASE_URL}/recommendations/latest/by-plot/${encodeURIComponent(plotId)}`);
      if (!res.ok) {
        setLastPlotRecommendationRaw(null);
        // No data for this plot
        setRecommendedCrops([]);
        setSubmittedSoilData(null);
        setCurrentConditions(null);
        return;
      }
      const data = await res.json();
      console.log('Response: ',data)
      if (data.status === 'success') {
        setLastPlotRecommendationRaw(data);
        hydrateFromBackend(data);
        if (data.input_data?.soil_health) setSubmittedSoilData(data.input_data.soil_health);
        const cur = data.weather_insights?.current;
        if (cur) setCurrentConditions({ ...cur, description: cur.description || cur.weather_description || '—' });
      } else {
        setLastPlotRecommendationRaw(null);
        setRecommendedCrops([]);
        setSubmittedSoilData(null);
        setCurrentConditions(null);
      }
    } catch {
      setLastPlotRecommendationRaw(null);
      setRecommendedCrops([]);
      setSubmittedSoilData(null);
      setCurrentConditions(null);
    }
  };

  // When plot selection changes, fetch latest stored recommendation for that plot
  useEffect(() => {
    if (selectedPlotId) {
      fetchLatestByPlot(selectedPlotId);
    } else {
      // Clear UI if no plot is selected
      setRecommendedCrops([]);
      setSubmittedSoilData(null);
      setCurrentConditions(null);
    }
  }, [selectedPlotId]);

  const fetchPlots = async (explicitUserId?: string) => {
    try {
      const uid = explicitUserId ?? userId;
      if (!uid) return;
      const token = getAuthToken();
      console.log("🌾 [SeedPlanner] Fetching plots for userId:", uid, "with token:", token ? "✓" : "✗");
      const res = await fetch(`${API_BASE_URL}/plots?user_id=${encodeURIComponent(uid)}`, {
        headers: token ? { 'Authorization': `Bearer ${token}` } : {}
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data && data.plots) setPlots(data.plots);
    } catch (e) { console.warn('Could not load plots', e); }
  };

  // When userId becomes available, load plots
  useEffect(() => {
    console.log("📊 [SeedPlanner] userId effect triggered, current userId:", userId || "NULL");
    if (userId) {
      console.log("📊 [SeedPlanner] ✅ userId available, fetching plots for:", userId);
      fetchPlots(userId);
    } else {
      console.log("📊 [SeedPlanner] ⚠️ userId is null/undefined, clearing plots");
      setPlots([]);
    }
  }, [userId]);

  const hydrateFromBackend = (data: any) => {
    try {
      const rec = data?.recommendations;

      // Map crops: primary + up to 2 alternatives
      const primary = rec?.primary_crop;
      const alts = Array.isArray(rec?.alternative_crops) ? rec.alternative_crops.slice(0, 2) : [];

      const toCard = (c: any) => {
        const cropName = (c?.name || '').toString();
        const confidenceValue = c?.confidence ?? 0;
        const suitabilityPct = Math.round(confidenceValue * 100) / 100;
        // Support robust property extraction for different crop JSONs
        const cropLifecycle = c.crop_lifecycle || {};
        const investmentRoi = c.investment_roi || {};
        const yieldEstimation = c.yield_estimation || {};
        const marketInfo = c.market_information || {};
        let investmentStr = c?.investment || investmentRoi?.total_investment || investmentRoi?.investment || '—';
        if (typeof investmentStr === 'string') {
          const parenEnd = investmentStr.indexOf(')');
          if (parenEnd !== -1) investmentStr = investmentStr.slice(0, parenEnd + 1);
        }
        let profitStr = c?.expected_profit || investmentRoi?.net_profit || investmentRoi?.expected_profit || '—';
        if (typeof profitStr === 'string') {
          const consMatch = profitStr.match(/Conservative: *([₹,0-9]+)/i);
          if (consMatch) profitStr = consMatch[1];
        }
        let roiStr = c?.roi || investmentRoi?.roi_percentage || '—';
        if (typeof roiStr === 'string') {
          const roiMatch = roiStr.match(/Conservative:\s*([0-9.]+)%/i);
          if (roiMatch) roiStr = `${roiMatch[1]}%`;
        }
        return {
          name: cropName.toUpperCase(),
          icon: getCropIcon(cropName),
          confidence: isFinite(suitabilityPct) ? suitabilityPct : 0,
          suitabilityGrade: c?.suitability || '—',
          advantages: Array.isArray(c?.advantages) ? c.advantages : [],
          variety: c?.variety || '—',
          expectedYield:
            c?.expected_yield ||
            yieldEstimation?.yield_per_hectare ||
            yieldEstimation?.total_yield ||
            marketInfo?.expected_yield ||
            '—',
          investment: investmentStr,
          expectedProfit: profitStr,
          roi: roiStr,
          seedRate: c?.seed_rate || cropLifecycle?.seed_rate || '—',
          sowingWindow: c?.sowing_window || cropLifecycle?.sowing_window || '—',
          durationDays: c?.duration_days || cropLifecycle?.duration_days || '—',
          riskLevel: c?.risk_level || investmentRoi?.risk_factors || '—',
          reasoning: c?.reasoning || '',
          currentPrice: marketInfo?.current_price || '—',
          priceTrend: marketInfo?.price_trend || '—',
          calendar: c?.calendar || cropLifecycle || {},
          inputBOM: c?.input_bom || c?.bom || [],
        };
      };

      const cards: any[] = [];
      if (primary?.name) cards.push(toCard(primary));
      alts.forEach((a: any) => cards.push(toCard(a)));
      if (cards.length) setRecommendedCrops(cards);
    } catch { }
  };

  const handleNavigation = (type: string) => {  
    console.log(`🚀 Button clicked: ${type}`);
    switch (type) {
      case 'CropPlanning':
        console.log('✅ Calling onCropPlanningClick');
        onCropPlanningClick?.();
        break;
      case 'Procurement':
        console.log('✅ Calling onProcurementClick');
        onProcurementClick?.();
        break;
      case 'aqua guide':
        console.log('✅ Calling onAquaGuideClick');
        onAquaGuideClick?.();
        break;
      default:
        console.log(`❌ Navigation to ${type} not implemented`);
    }
  };

  // Fetch recommendations for a selected plot (calls backend that builds payload from DB)
  const fetchRecommendationsForPlot = async (plotId: string) => {
    setIsSubmitting(true);
    setSubmissionError(null);
    try {
      const res = await fetch(`${API_BASE_URL}/recommendations/plot/${encodeURIComponent(plotId)}`, {
        method: 'POST'
      });
      if (!res.ok) {
        const txt = await res.text();
        throw new Error(txt || 'Failed to fetch recommendations for plot');
      }
      // After recompute, load the latest for this plot only
      await fetchLatestByPlot(plotId);
    } catch (e: any) {
      console.error('Error fetching plot recommendations', e);
      setSubmissionError(e?.message || 'Failed to fetch recommendations');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCropSelection = async (cropName: string) => {
    try {
      if (!selectedPlotId) return;
      // Persist selection for sowing flow
      const raw = lastPlotRecommendationRaw;
      const recId = raw?.recommendation_id || null;
      const season = raw?.input_data?.season || submittedSoilData?.season || null;
      // Find raw crop object by name
      const primary = raw?.recommendations?.primary_crop;
      const alts = Array.isArray(raw?.recommendations?.alternative_crops) ? raw.recommendations.alternative_crops : [];
      const target = [primary, ...alts].find((c: any) => (c?.name || '').toLowerCase() === (cropName || '').toLowerCase());
      const crop_snapshot = target || null;
      const input_bom = (target?.input_bom || target?.bom) || null;
      const crop_calendar = (target?.calendar || target?.crop_lifecycle) || null;
      
      // Save plot for next page
      try { sessionStorage.setItem('selectedPlotId', selectedPlotId); } catch {}
      
      // Store crop selection for ProcurementManager
      if (crop_snapshot) {
        const cropSelectionData = {
          crop_name: crop_snapshot.name || cropName,
          variety: crop_snapshot.variety || null,
          season: season,
          plot_id: selectedPlotId,
          quantity_needed: crop_snapshot.quantity || null,
          recommendation_id: recId
        };
        
        try {
          localStorage.setItem('selected_crop', JSON.stringify(cropSelectionData));
          console.log('🌾 Crop selection saved for procurement:', cropSelectionData);
        } catch (e) {
          console.warn('Failed to save crop selection to localStorage', e);
        }
        
        // Call sowing select
        await fetch(`${API_BASE_URL}/select`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            user_id: userId,
            plot_id: selectedPlotId,
            season,
            recommendation_id: recId,
            crop_name: crop_snapshot.name,
            crop_snapshot,
            input_bom,
            crop_calendar
          })
        });
      }
    } catch (e) {
      console.warn('Failed to persist crop selection', e);
    }
    // Navigate to Procurement
    handleNavigation('Procurement');
  };

  // Fetch available AgriCopilots with detailed slots
  const fetchAvailableCopilots = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/agri-copilots/available`);
      if (!res.ok) throw new Error('Failed to fetch copilots');
      const data = await res.json();
      if (data.status === 'success') {
        setAvailableCopilots(data.copilots || []);
      }
    } catch (e) {
      console.error('Error fetching copilots:', e);
    }
  };

  // Fetch detailed availability for a specific copilot
  const fetchCopilotAvailability = async (copilotId: string) => {
    try {
      setLoadingSlots(true);
      const res = await fetch(`${API_BASE_URL}/agri-copilots/${copilotId}/availability`);
      if (!res.ok) throw new Error('Failed to fetch availability');
      const data = await res.json();
      if (data.status === 'success') {
        return data.slots || [];
      }
      return [];
    } catch (e) {
      console.error('Error fetching copilot availability:', e);
      return [];
    } finally {
      setLoadingSlots(false);
    }
  };

  // Open booking modal for a given copilot (used by both main page and sidepeek)
  const handleViewSlotsAndBook = async (copilot: any) => {
    setSelectedCopilot(copilot);
    const slots = await fetchCopilotAvailability(copilot.id);
    setSelectedCopilot({ ...copilot, available_slots: slots });
    setShowBookingModal(true);
  };

  // Fetch farmer's bookings
  const fetchMyBookings = async () => {
    if (!userId) return;
    
    try {
      const res = await fetch(`${API_BASE_URL}/farmer/${userId}/copilot-bookings`);
      if (!res.ok) throw new Error('Failed to fetch bookings');
      const data = await res.json();
      if (data.status === 'success') {
        setMyBookings(data.bookings || []);
        setShowMyBookings(true);
      }
    } catch (e) {
      console.error('Error fetching bookings:', e);
    }
  };

  // Helper: Filter slots by time of day
  const filterSlotsByTime = (slots: any[]) => {
    if (timeFilter === 'all') return slots;
    
    return slots.filter((slot: any) => {
      const time = slot.slot_time || slot.time;
      const hour = parseInt(time.split(':')[0]);
      
      if (timeFilter === 'morning') return hour >= 6 && hour < 12;
      if (timeFilter === 'afternoon') return hour >= 12 && hour < 17;
      if (timeFilter === 'evening') return hour >= 17 && hour < 21;
      return true;
    });
  };

  // Helper: Toggle slot selection for multiple booking
  const toggleSlotSelection = (slot: any, dateKey: string) => {
    if (bookingMode === 'single') {
      setSelectedSlot({...slot, date: dateKey, time: slot.slot_time || slot.time});
      setSelectedSlots([{...slot, date: dateKey, time: slot.slot_time || slot.time}]);
    } else if (bookingMode === 'fullday') {
      // Full day mode: Select all available slots for this date
      const allSlotsForDate = selectedCopilot.available_slots.filter((s: any) => {
        const sDate = s.slot_date || s.date;
        return sDate === dateKey && !s.is_booked;
      });
      
      const slotsWithDate = allSlotsForDate.map((s: any) => ({
        ...s,
        date: dateKey,
        time: s.slot_time || s.time
      }));
      
      setSelectedSlots(slotsWithDate);
      if (slotsWithDate.length > 0) {
        setSelectedSlot(slotsWithDate[0]);
      }
    } else {
      // Multiple mode: Toggle individual slots
      const slotWithDate = {...slot, date: dateKey, time: slot.slot_time || slot.time};
      const isSelected = selectedSlots.some(s => s.id === slot.id);
      
      if (isSelected) {
        setSelectedSlots(selectedSlots.filter(s => s.id !== slot.id));
      } else {
        setSelectedSlots([...selectedSlots, slotWithDate]);
      }
      
      // Update selectedSlot to the first selected slot
      if (selectedSlots.length > 0 || !isSelected) {
        setSelectedSlot(isSelected ? selectedSlots[0] : slotWithDate);
      }
    }
  };

  // Helper: Check if slot is selected
  const isSlotSelected = (slotId: number) => {
    return selectedSlots.some(s => s.id === slotId);
  };

  // Book a copilot slot and create farm planning request
  const handleBookCopilot = async () => {
    if (!selectedCopilot || !selectedSlot || !userId || !taskDescription) {
      alert('Please fill in all required fields');
      return;
    }

    if (taskDescription.length < 20) {
      alert('Please provide a detailed description (minimum 20 characters)');
      return;
    }

    try {
      setIsSubmitting(true);
      
      // Step 1: Book the slot
      const bookingRes = await fetch(`${API_BASE_URL}/agri-copilots/book-slot`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          copilot_id: selectedCopilot.id,
          farmer_id: userId,
          slot_date: selectedSlot.date,
          slot_time: selectedSlot.time,
          task_description: taskDescription,
          task_type: taskType,
          plot_id: selectedPlotId
        })
      });

      if (!bookingRes.ok) throw new Error('Failed to book slot');
      const bookingData = await bookingRes.json();
      
      if (bookingData.success) {
        // Store booking details for display
        setLastBooking(bookingData.booking);
        
        // Step 2: Create farm planning request
        const requestRes = await fetch(`${API_BASE_URL}/farm-planning/requests`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            farmer_id: userId,
            farmer_name: 'Farmer', // You can get this from user context
            plot_id: selectedPlotId || 'N/A',
            agri_copilot_id: selectedCopilot.id,
            requested_date: selectedSlot.date,
            activity: taskType,
            description: taskDescription,
            urgency: 'medium',
            crop_type: 'General'
          })
        });

        if (requestRes.ok) {
          const requestData = await requestRes.json();
          console.log('Farm planning request created:', requestData);
        }

        setBookingSuccess(true);
        setShowBookingModal(false);
        // Refresh copilots list
        fetchAvailableCopilots();
        // Reset form
        setSelectedCopilot(null);
        setSelectedSlot(null);
        setSelectedSlots([]);
        setTaskDescription('');
        setTaskType('soil_testing');
        setBookingMode('single');
        
        // Auto-hide success message after 10 seconds
        setTimeout(() => {
          setBookingSuccess(false);
          setLastBooking(null);
        }, 10000);
      }
    } catch (e: any) {
      alert(e.message || 'Failed to book consultation');
    } finally {
      setIsSubmitting(false);
    }
  };



  return (
    <div className="min-h-screen field-gradient">
      {/* Soil Data Input Section */}
      <div className="max-w-6xl mx-auto mt-6 mb-6 p-4 bg-white rounded-lg shadow border border-border">
        <h2 className="text-xl font-bold mb-2">Select Plot for Recommendations</h2>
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

          <div>
            <Button
              className="agri-button-primary w-full md:w-auto px-6"
              onClick={() => selectedPlotId && fetchRecommendationsForPlot(selectedPlotId)}
              disabled={!selectedPlotId || isSubmitting}
            >
              {isSubmitting ? 'Processing...' : 'Get Recommendation'}
            </Button>
          </div>
        </div>

        {/* Error Message */}
        {submissionError && (
          <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-red-600">{submissionError}</p>
          </div>
        )}
      </div>
      <AgriChatAgent />
      <AgriAIPilotSidePeek
        agentType="SeedPlanner"
        agentName="Seed Planning"
        agentNameTelugu="విత్తన ప్రణాళిక"
        services={seedPlannerServices}
        copilots={availableCopilots}
        onRefreshCopilots={fetchAvailableCopilots}
        onViewSlotsAndBook={handleViewSlotsAndBook}
      />
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Input Analysis Section - Only show after submission */}
        {submittedSoilData && (
          <div className="mb-8 p-6 bg-gradient-to-r from-green-50 to-blue-50 rounded-xl border border-green-200/50 shadow-sm">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Brain className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-800">Input Analysis</h2>
                <p className="text-sm text-gray-600">ఇన్‌పుట్ విశ్లేషణ</p>
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 auto-rows-fr">
              {/* Soil Analysis Card */}
              <Card className="border-0 shadow-md bg-white/80 backdrop-blur-sm">
                <CardContent className="p-4 h-full flex flex-col">
                  <div className="flex items-center gap-2 mb-4">
                    <div className="p-1.5 bg-green-100 rounded-lg">
                      <Leaf className="w-4 h-4 text-green-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-800">Soil Analysis</h3>
                      <p className="text-xs text-gray-500">మట్టి విశ్లేషణ</p>
                    </div>
                  </div>
                  
                  <div className="flex-1 space-y-3">
                    {/* pH Level */}
                    <div className="bg-gray-50 rounded-lg p-3">
                      <div className="flex justify-between items-start mb-1">
                        <span className="text-xs text-gray-500">pH Level</span>
                        <span className="text-xs text-gray-500">Region</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <div className="flex items-center gap-2">
                          <span className="text-lg font-bold text-gray-800">{submittedSoilData.ph}</span>
                          <Badge 
                            variant={submittedSoilData.ph >= 6.0 && submittedSoilData.ph <= 7.5 ? "default" : "secondary"} 
                            className="text-xs px-2 py-0.5"
                          >
                            {submittedSoilData.ph >= 6.0 && submittedSoilData.ph <= 7.5 ? 'Optimal' : submittedSoilData.ph < 6.0 ? 'Acidic' : 'Alkaline'}
                          </Badge>
                        </div>
                        <div className="text-right">
                          <p className="font-medium text-gray-800">{submittedSoilData.region}</p>
                          <Badge variant="outline" className="text-xs mt-1">{submittedSoilData.season}</Badge>
                        </div>
                      </div>
                    </div>

                    {/* NPK Values */}
                    <div className="space-y-2">
                      <div className="flex justify-between items-center py-1">
                        <span className="text-sm font-medium text-gray-700">Nitrogen (N)</span>
                        <span className="text-sm text-gray-600">{submittedSoilData.n} kg/ha</span>
                      </div>
                      <div className="flex justify-between items-center py-1">
                        <span className="text-sm font-medium text-gray-700">Phosphorus (P)</span>
                        <span className="text-sm text-gray-600">{submittedSoilData.p} kg/ha</span>
                      </div>
                      <div className="flex justify-between items-center py-1">
                        <span className="text-sm font-medium text-gray-700">Potassium (K)</span>
                        <span className="text-sm text-gray-600">{submittedSoilData.k} kg/ha</span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
              {/* Weather Forecast Card */}
              <Card className="border-0 shadow-md bg-white/80 backdrop-blur-sm">
                <CardContent className="p-4 h-full flex flex-col">
                  <div className="flex items-center gap-2 mb-6">
                    <div className="p-1.5 bg-blue-100 rounded-lg">
                      <CloudRain className="w-4 h-4 text-blue-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-800">Weather Forecast</h3>
                      <p className="text-xs text-gray-500">వాతావరణ అంచనా</p>
                    </div>
                  </div>
                  
                  <div className="flex-1 space-y-4">
                    {/* Rainfall */}
                    <div className="bg-blue-50 rounded-lg p-3 border border-blue-100">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Droplets className="w-5 h-5 text-blue-500" />
                          <span className="text-sm font-medium text-gray-700">Rainfall</span>
                        </div>
                        <span className="text-lg font-bold text-blue-600">{currentConditions?.rainfall || '3.2 mm'}</span>
                      </div>
                    </div>
                    
                    {/* Temperature */}
                    <div className="bg-red-50 rounded-lg p-3 border border-red-100">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Thermometer className="w-5 h-5 text-red-500" />
                          <span className="text-sm font-medium text-gray-700">Temperature</span>
                        </div>
                        <span className="text-lg font-bold text-red-600">
                          {typeof currentConditions?.temperature === 'number' ? `${currentConditions.temperature}°C` : '30.5°C'}
                        </span>
                      </div>
                    </div>

                    {/* Humidity */}
                    <div className="bg-gray-50 rounded-lg p-3 border border-gray-100">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Cloud className="w-5 h-5 text-gray-500" />
                          <span className="text-sm font-medium text-gray-700">Humidity</span>
                        </div>
                        <span className="text-lg font-bold text-gray-600">
                          {typeof currentConditions?.humidity === 'number' ? `${currentConditions.humidity}%` : '65%'}
                        </span>
                      </div>
                    </div>

                    {/* Weather Condition */}
                    <div className="bg-green-50 rounded-lg p-3 border border-green-100">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-5 h-5 text-green-500" />
                          <span className="text-sm font-medium text-gray-700">Weather</span>
                        </div>
                        <span className="text-lg font-bold text-green-600">{currentConditions?.description || 'Clear'}</span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              {/* Recommendations Card */}
              <Card className="border-0 shadow-md bg-white/80 backdrop-blur-sm">
                <CardContent className="p-4 h-full flex flex-col">
                  <div className="flex items-center gap-2 mb-4">
                    <div className="p-1.5 bg-orange-100 rounded-lg">
                      <Sprout className="w-4 h-4 text-orange-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-800">Recommendations</h3>
                      <p className="text-xs text-gray-500">సిఫార్సులు</p>
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    {recommendedCrops.length > 0 ? (
                      <>
                        {/* Best Match */}
                        <div className="bg-green-50 rounded-lg p-3 border border-green-200">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-lg">{recommendedCrops[0]?.icon}</span>
                            <span className="text-xs font-medium text-green-700">Best Match:</span>
                          </div>
                          <p className="font-semibold text-green-800 mb-1">{recommendedCrops[0]?.name}</p>
                          <p className="text-xs text-green-600">Confidence: {recommendedCrops[0]?.confidence}</p>
                        </div>
                        
                        {/* Alternatives */}
                        {recommendedCrops.length > 1 && (
                          <div className="space-y-2">
                            <p className="text-xs font-medium text-gray-600">Alternatives:</p>
                            <div className="space-y-1">
                              {recommendedCrops.slice(1, 3).map((crop, idx) => (
                                <div key={crop.name + idx} className="flex items-center justify-between bg-gray-50 rounded px-3 py-2">
                                  <div className="flex items-center gap-2">
                                    <span className="text-sm">{crop.icon}</span>
                                    <span className="text-sm font-medium text-gray-700">{crop.name}</span>
                                  </div>
                                  <span className="text-xs text-gray-500">{crop.confidence}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="bg-gray-50 rounded-lg p-3 text-center">
                        <p className="text-sm text-gray-500">Submit soil data to see recommendations</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Season & Region Card */}
              <Card className="border-0 shadow-md bg-white/80 backdrop-blur-sm">
                <CardContent className="p-4 h-full flex flex-col">
                  <div className="flex items-center gap-2 mb-4">
                    <div className="p-1.5 bg-purple-100 rounded-lg">
                      <Target className="w-4 h-4 text-purple-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-800">Season & Region</h3>
                      <p className="text-xs text-gray-500">సీజన్ మరియు ప్రాంతం</p>
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    <div className="bg-green-50 rounded-lg p-3 border border-green-200">
                      <p className="text-xs font-medium text-green-700 mb-1">Season</p>
                      <p className="font-semibold text-green-800">{submittedSoilData.season}</p>
                    </div>
                    
                    <div className="bg-blue-50 rounded-lg p-3 border border-blue-200">
                      <p className="text-xs font-medium text-blue-700 mb-1">Region</p>
                      <p className="font-semibold text-blue-800">{submittedSoilData.region}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}


        {/* Top Three Crop Recommendations */}
        {recommendedCrops.length > 0 && (
          <div className="mb-8 p-6 bg-gradient-to-r from-emerald-50 to-blue-50 rounded-2xl border border-emerald-200/50 shadow-lg">
            <div className="flex items-center gap-3 mb-8">
              <div className="p-3 bg-emerald-500 rounded-xl shadow-md">
                <Sprout className="w-8 h-8 text-white" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-800">Recommended Crops for Your Plot</h2>
                <p className="text-sm text-gray-600">మీ ప్లాట్ కోసం సిఫార్సు చేయబడిన పంటలు</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {recommendedCrops.slice(0, 3).map((crop, index) => (
                <div key={index} className="relative">
                  <Card className={`h-full transition-all duration-300 hover:scale-[1.02] hover:shadow-xl ${
                    index === 0 
                      ? 'border-2 border-emerald-300 bg-gradient-to-br from-emerald-50 to-green-50' 
                      : 'border border-gray-200 bg-white/90 backdrop-blur-sm'
                  }`}>
                    {/* Ranking Badge */}
                    <div className={`absolute -top-3 -right-3 w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-sm shadow-lg ${
                      index === 0 ? 'bg-emerald-500' : index === 1 ? 'bg-blue-500' : 'bg-orange-500'
                    }`}>
                      #{index + 1}
                    </div>

                    {/* Best Match Badge for Top Crop */}
                    {index === 0 && (
                      <div className="absolute -top-2 left-4 z-10">
                        <Badge className="bg-emerald-500 text-white px-3 py-1 text-xs font-semibold shadow-md">
                          <Star className="w-3 h-3 mr-1 fill-current" />
                          Best Match
                        </Badge>
                      </div>
                    )}

                    <CardContent className="p-6 h-full flex flex-col">
                      {/* Crop Header */}
                      <div className="text-center mb-6">
                        <div className="text-6xl mb-3">{crop.icon}</div>
                        <h3 className="text-xl font-bold text-gray-800 mb-1">{crop.name}</h3>
                        {crop.variety && crop.variety !== '—' && (
                          <p className="text-sm text-gray-600 mb-2">Variety: <span className="font-medium">{crop.variety}</span></p>
                        )}
                        <div className="flex items-center justify-center gap-2">
                          <Badge className={`${
                            index === 0 ? 'bg-emerald-100 text-emerald-700 border-emerald-300' : 'bg-blue-100 text-blue-700 border-blue-300'
                          }`}>
                            {crop.suitabilityGrade}
                          </Badge>
                          <span className="text-lg font-bold text-gray-700">{crop.confidence}</span>
                        </div>
                      </div>

                      {/* Key Metrics */}
                      <div className="space-y-4 mb-6 flex-grow">
                        {/* Duration & Season */}
                        <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                          <div className="grid grid-cols-2 gap-3">
                            <div className="text-center">
                              <p className="text-xs text-gray-500 mb-1 font-medium">Duration</p>
                              <p className="font-bold text-gray-800 text-sm">{crop.durationDays}</p>
                            </div>
                            <div className="text-center border-l border-gray-300 pl-3">
                              <p className="text-xs text-gray-500 mb-1 font-medium">Season</p>
                              <p className="font-bold text-gray-800 text-sm">{submittedSoilData?.season ?? '—'}</p>
                            </div>
                          </div>
                        </div>

                        {/* Financial Metrics */}
                        <div className="bg-green-50 rounded-lg p-3 border border-green-200">
                          <div className="space-y-2.5">
                            <div className="flex justify-between items-center">
                              <span className="text-xs text-green-700 font-medium">Expected Yield</span>
                              <span className="font-semibold text-green-800 text-sm">{crop.expectedYield}</span>
                            </div>
                            <div className="border-t border-green-200 pt-2">
                              <div className="flex justify-between items-center">
                                <span className="text-xs text-green-700 font-medium">Investment</span>
                                <span className="font-semibold text-green-800 text-sm">{crop.investment}</span>
                              </div>
                            </div>
                            <div className="border-t border-green-200 pt-2">
                              <div className="flex justify-between items-center">
                                <span className="text-xs text-green-700 font-medium">Expected Profit</span>
                                <span className="font-bold text-green-900 text-sm">{crop.expectedProfit}</span>
                              </div>
                            </div>
                            {crop.roi && crop.roi !== '—' && (
                              <div className="border-t border-green-200 pt-2">
                                <div className="flex justify-between items-center">
                                  <span className="text-xs text-green-700 font-medium">ROI</span>
                                  <span className="font-bold text-green-900 text-sm bg-green-200 px-2 py-1 rounded">{crop.roi}</span>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Why This Crop - Categorized */}
                        <div className="bg-blue-50 rounded-lg p-3 border border-blue-200">
                          <p className="text-xs font-semibold text-blue-800 mb-2">Why this crop?</p>
                          <div className="space-y-2 max-h-20 overflow-y-auto scrollbar-thin scrollbar-thumb-blue-300 scrollbar-track-blue-100">
                            {(Array.isArray(crop.advantages) && crop.advantages.length) ? (
                              crop.advantages.map((reason: string, idx: number) => (
                                <div key={idx} className="flex items-start gap-2 mb-1">
                                  <span className="w-2 h-2 bg-blue-500 rounded-full mt-1.5 flex-shrink-0"></span>
                                  <span className="text-xs text-blue-700 leading-relaxed">{reason.trim()}</span>
                                </div>
                              ))
                            ) : crop.reasoning ? (
                              (() => {
                                // Parse the pre-formatted reasoning text from backend
                                const parseReasoning = (text: string) => {
                                  const categories = {
                                    soil: [] as string[],
                                    weather: [] as string[],
                                    market: [] as string[],
                                    overall: [] as string[]
                                  };
                                  
                                  // Split by bullet points and newlines, then filter out empty strings
                                  const bulletPoints = text.split(/•\s*/)
                                    .map(s => s.replace(/\n/g, ' ').trim())
                                    .filter(s => s.length > 0);
                                  
                                  bulletPoints.forEach(point => {
                                    const cleanPoint = point.replace(/\.\.$/, '.').trim(); // Remove double dots
                                    
                                    if (/^soil:/i.test(cleanPoint)) {
                                      categories.soil.push(cleanPoint);
                                    } else if (/^weather:/i.test(cleanPoint)) {
                                      categories.weather.push(cleanPoint);
                                    } else if (/^market:/i.test(cleanPoint)) {
                                      categories.market.push(cleanPoint);
                                    } else if (/^overall:/i.test(cleanPoint)) {
                                      categories.overall.push(cleanPoint);
                                    }
                                  });
                                  
                                  return categories;
                                };

                                const categorized = parseReasoning(crop.reasoning);

                                return (
                                  <div className="space-y-2">
                                    {categorized.soil.length > 0 && (
                                      <div>
                                        <p className="text-xs font-semibold text-green-700 mb-1">🌱 Soil:</p>
                                        {categorized.soil.map((point: string, idx: number) => (
                                          <div key={`soil-${idx}`} className="flex items-start gap-2 mb-1">
                                            <span className="text-green-600 mt-0.5 font-bold">•</span>
                                            <span className="text-xs text-blue-700 leading-relaxed">{point}</span>
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                    
                                    {categorized.weather.length > 0 && (
                                      <div>
                                        <p className="text-xs font-semibold text-blue-700 mb-1">☀️ Weather:</p>
                                        {categorized.weather.map((point: string, idx: number) => (
                                          <div key={`weather-${idx}`} className="flex items-start gap-2 mb-1">
                                            <span className="text-blue-600 mt-0.5 font-bold">•</span>
                                            <span className="text-xs text-blue-700 leading-relaxed">{point}</span>
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                    
                                    {categorized.market.length > 0 && (
                                      <div>
                                        <p className="text-xs font-semibold text-orange-700 mb-1">💰 Market:</p>
                                        {categorized.market.map((point: string, idx: number) => (
                                          <div key={`market-${idx}`} className="flex items-start gap-2 mb-1">
                                            <span className="text-orange-600 mt-0.5 font-bold">•</span>
                                            <span className="text-xs text-blue-700 leading-relaxed">{point}</span>
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                    
                                    {categorized.overall.length > 0 && (
                                      <div>
                                        <p className="text-xs font-semibold text-purple-700 mb-1">📊 Overall:</p>
                                        {categorized.overall.map((point: string, idx: number) => (
                                          <div key={`overall-${idx}`} className="flex items-start gap-2 mb-1">
                                            <span className="text-purple-600 mt-0.5 font-bold">•</span>
                                            <span className="text-xs text-blue-700 leading-relaxed">{point}</span>
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                );
                              })()
                            ) : (
                              <div>
                                <div className="flex items-center gap-1 mb-1">
                                  <span className="text-xs font-semibold text-purple-700">📊 Overall:</span>
                                </div>
                                <div className="flex items-start gap-2 ml-2">
                                  <span className="w-1.5 h-1.5 bg-purple-500 rounded-full mt-1.5 flex-shrink-0"></span>
                                  <span className="text-xs text-blue-700">Optimal match for current conditions</span>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Sowing Information */}
                        {(crop.seedRate && crop.seedRate !== '—') || (crop.sowingWindow && crop.sowingWindow !== '—') ? (
                          <div className="bg-orange-50 rounded-lg p-3 border border-orange-200">
                            <p className="text-xs font-semibold text-orange-800 mb-2">Sowing Information</p>
                            <div className="space-y-2">
                              {crop.seedRate && crop.seedRate !== '—' && (
                                <div className="flex justify-between items-center">
                                  <span className="text-xs text-orange-700 font-medium">Seed Rate</span>
                                  <span className="font-semibold text-orange-800 text-sm">{crop.seedRate}</span>
                                </div>
                              )}
                              {crop.sowingWindow && crop.sowingWindow !== '—' && (
                                <div className="border-t border-orange-200 pt-2">
                                  <p className="text-xs text-orange-700 font-medium mb-1">Sowing Window</p>
                                  <p className="font-semibold text-orange-800 text-sm leading-relaxed">{crop.sowingWindow}</p>
                                </div>
                              )}
                            </div>
                          </div>
                        ) : null}
                      </div>

                      {/* Action Button */}
                      <Button 
                        className={`w-full font-semibold transition-all duration-300 ${
                          index === 0 
                            ? 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-md hover:shadow-lg' 
                            : 'bg-white hover:bg-gray-50 text-gray-700 border-2 border-gray-300 hover:border-gray-400'
                        }`}
                        onClick={() => handleCropSelection(crop.name)}
                      >
                        {index === 0 ? '✨ Select Best Crop' : `Select ${crop.name}`}
                      </Button>
                    </CardContent>
                  </Card>
                </div>
              ))}
            </div>

            {/* Summary Stats */}
            <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white/80 backdrop-blur-sm rounded-lg p-4 text-center border border-gray-200">
                <p className="text-2xl font-bold text-emerald-600">{recommendedCrops.length}</p>
                <p className="text-sm text-gray-600">Crops Analyzed</p>
              </div>
              <div className="bg-white/80 backdrop-blur-sm rounded-lg p-4 text-center border border-gray-200">
                <p className="text-2xl font-bold text-blue-600">
                  {recommendedCrops[0]?.confidence || '0.91'}
                </p>
                <p className="text-sm text-gray-600">Best Match Score</p>
              </div>
              <div className="bg-white/80 backdrop-blur-sm rounded-lg p-4 text-center border border-gray-200">
                <p className="text-2xl font-bold text-orange-600">
                  {submittedSoilData?.season || 'Kharif'}
                </p>
                <p className="text-sm text-gray-600">Season</p>
              </div>
            </div>
          </div>
        )}

        {/* SeedPlanner Feature Navigation */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8 max-w-4xl mx-auto">
          <Card className="agri-card hover:scale-105 transition-transform duration-300">
            <CardContent className="p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-3 bg-primary/10 rounded-lg">
                  <Brain className="w-8 h-8 text-primary" />
                </div>
                <div>
                  <h3 className="text-lg font-bold">AI Crop Planning</h3>
                  <p className="text-accent font-semibold">కృత్రిమ మేధ పంట ప్రణాళిక</p>
                </div>
              </div>

              <p className="text-sm text-muted-foreground mb-4">
                Get AI-powered crop recommendations based on soil health, weather patterns, and historical data
              </p>

              <div className="space-y-2 mb-4">
                <div className="flex items-center gap-2 text-xs">
                  <span className="w-2 h-2 bg-primary rounded-full"></span>
                  <span>Soil & Weather Analysis</span>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="w-2 h-2 bg-primary rounded-full"></span>
                  <span>Crop Calendar & Input BOM</span>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="w-2 h-2 bg-primary rounded-full"></span>
                  <span>HITL Gates for Approvals</span>
                </div>
              </div>

              <Button
                className="agri-button-primary w-full"
                onClick={() => handleNavigation('CropPlanning')}
              >
                Start AI Planning
              </Button>
            </CardContent>
          </Card>

          <Card className="agri-card hover:scale-105 transition-transform duration-300">
            <CardContent className="p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-3 bg-success/10 rounded-lg">
                  <ShoppingCart className="w-8 h-8 text-success" />
                </div>
                <div>
                  <h3 className="text-lg font-bold">Seed Procurement</h3>
                  <p className="text-accent font-semibold">విత్తన సేకరణ</p>
                </div>
              </div>

              <p className="text-sm text-muted-foreground mb-4">
                Find suppliers, compare prices, manage RFQs, and track orders with GST compliance
              </p>

              <div className="space-y-2 mb-4">
                <div className="flex items-center gap-2 text-xs">
                  <span className="w-2 h-2 bg-success rounded-full"></span>
                  <span>Supplier Comparison</span>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="w-2 h-2 bg-success rounded-full"></span>
                  <span>RFQ & Bidding System</span>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="w-2 h-2 bg-success rounded-full"></span>
                  <span>Order & Invoice Tracking</span>
                </div>
              </div>

              <Button
                className="agri-button-secondary w-full"
                onClick={() => handleNavigation('Procurement')}
              >
                Manage Procurement
              </Button>
            </CardContent>
          </Card>

        </div>

        {/* Quick Access Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
          <Card className="agri-card">
            <CardContent className="p-6">
              <h3 className="text-lg font-bold mb-3">Seed Suppliers | విత్తన సరఫరాదారులు</h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center p-3 border border-border rounded-lg">
                  <div>
                    <p className="font-semibold">Mahyco Seeds</p>
                    <p className="text-xs text-muted-foreground">Certified Dealer</p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => console.log('📞 Contact Mahyco Seeds clicked')}
                  >
                    Contact
                  </Button>
                </div>
                <div className="flex justify-between items-center p-3 border border-border rounded-lg">
                  <div>
                    <p className="font-semibold">Rasi Seeds</p>
                    <p className="text-xs text-muted-foreground">Local Supplier</p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => console.log('📞 Contact Rasi Seeds clicked')}
                  >
                    Contact
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="agri-card">
            <CardContent className="p-6">
              <h3 className="text-lg font-bold mb-3">Government Schemes | ప్రభుత్వ పథకాలు</h3>
              <div className="space-y-3">
                <div className="p-3 bg-primary/10 rounded-lg border border-primary/20">
                  <p className="font-semibold text-sm">PM-KISAN Scheme</p>
                  <p className="text-xs">₹6,000 annual support</p>
                </div>
                <div className="p-3 bg-success/10 rounded-lg border border-success/20">
                  <p className="font-semibold text-sm">Crop Insurance</p>
                  <p className="text-xs">Premium support available</p>
                </div>
                <div className="p-3 bg-accent/10 rounded-lg border border-accent/20">
                  <p className="font-semibold text-sm">Seed Subsidy</p>
                  <p className="text-xs">Up to 50% subsidy on certified seeds</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* AgriCopilot Booking Section */}
        <div className="mt-8 mb-8">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-blue-500 rounded-xl shadow-md">
                <User className="w-8 h-8 text-white" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-800">Book AgriCopilot Consultation</h2>
                <p className="text-sm text-gray-600">కృషి సలహాదారుని బుక్ చేయండి</p>
              </div>
            </div>
            <div className="flex gap-3">
              <Button 
                onClick={fetchMyBookings}
                variant="outline"
                className="border-blue-500 text-blue-600 hover:bg-blue-50"
              >
                <Calendar className="w-4 h-4 mr-2" />
                My Bookings
              </Button>
              <Button 
                onClick={fetchAvailableCopilots}
                className="agri-button-primary"
              >
                View Available Copilots
              </Button>
            </div>
          </div>

          {/* Success Message with Booking Details */}
          {bookingSuccess && lastBooking && (
            <Card className="mb-6 border-2 border-green-500 shadow-lg">
              <CardContent className="p-6">
                <div className="flex items-start gap-4">
                  <div className="p-3 bg-green-500 rounded-full">
                    <CheckCircle2 className="w-8 h-8 text-white" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-xl font-bold text-green-800 mb-2">
                      🎉 Booking Confirmed!
                    </h3>
                    <p className="text-sm text-gray-600 mb-4">
                      Your consultation has been scheduled successfully. The AgriCopilot will contact you soon.
                    </p>
                    
                    {/* Booking Details Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-white rounded-lg p-4 border">
                      <div className="space-y-3">
                        <div>
                          <p className="text-xs text-gray-500 font-medium">AgriCopilot</p>
                          <p className="font-semibold text-gray-800">{lastBooking.copilot_name}</p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-500 font-medium">Contact</p>
                          <p className="text-sm text-gray-700">{lastBooking.copilot_phone}</p>
                          <p className="text-sm text-gray-700">{lastBooking.copilot_email}</p>
                        </div>
                      </div>
                      
                      <div className="space-y-3">
                        <div>
                          <p className="text-xs text-gray-500 font-medium">Appointment</p>
                          <p className="font-semibold text-gray-800">
                            📅 {new Date(lastBooking.date).toLocaleDateString('en-IN', { 
                              weekday: 'long', 
                              year: 'numeric', 
                              month: 'long', 
                              day: 'numeric' 
                            })}
                          </p>
                          <p className="text-sm text-gray-700">⏰ {lastBooking.time}</p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-500 font-medium">Task</p>
                          <p className="text-sm text-gray-700">{lastBooking.task_type}</p>
                        </div>
                      </div>
                    </div>
                    
                    {/* Task Description */}
                    <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
                      <p className="text-xs text-blue-600 font-medium mb-1">Task Description</p>
                      <p className="text-sm text-gray-700">{lastBooking.task_description}</p>
                    </div>
                    
                    {/* Status Badge */}
                    <div className="mt-4 flex items-center gap-2">
                      <Badge className="bg-green-500 text-white">
                        ✓ {lastBooking.status.toUpperCase()}
                      </Badge>
                      <span className="text-xs text-gray-500">
                        Booked at {new Date(lastBooking.booked_at).toLocaleTimeString()}
                      </span>
                    </div>
                  </div>
                  
                  {/* Close Button */}
                  <button
                    onClick={() => {
                      setBookingSuccess(false);
                      setLastBooking(null);
                    }}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    ✕
                  </button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* My Bookings Section */}
          {showMyBookings && (
            <Card className="mb-6">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <Calendar className="w-6 h-6" />
                    My Bookings ({myBookings.length})
                  </CardTitle>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowMyBookings(false)}
                  >
                    ✕ Close
                  </Button>
                </div>
                <CardDescription>
                  Your scheduled consultations with AgriCopilots
                </CardDescription>
              </CardHeader>
              <CardContent>
                {myBookings.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <Calendar className="w-16 h-16 mx-auto mb-4 opacity-50" />
                    <p>No bookings yet. Book your first consultation!</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {myBookings.map((booking) => {
                      const bookingDate = new Date(booking.date);
                      const isUpcoming = bookingDate > new Date();
                      const daysUntil = Math.ceil((bookingDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
                      
                      return (
                        <Card key={booking.slot_id} className={`border-l-4 ${
                          isUpcoming ? 'border-l-blue-500' : 'border-l-gray-400'
                        }`}>
                          <CardContent className="p-5">
                            <div className="flex items-start justify-between mb-4">
                              <div className="flex items-center gap-3">
                                <div className="w-14 h-14 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center text-white text-xl font-bold shadow-md">
                                  {booking.copilot_name.charAt(0)}
                                </div>
                                <div>
                                  <h4 className="font-bold text-lg text-gray-800">{booking.copilot_name}</h4>
                                  <div className="flex items-center gap-2 text-sm text-gray-600">
                                    <span>📞 {booking.copilot_phone}</span>
                                  </div>
                                  <div className="text-xs text-gray-500 mt-1">
                                    ✉️ {booking.copilot_email}
                                  </div>
                                </div>
                              </div>
                              
                              <div className="text-right">
                                <Badge className={`${
                                  isUpcoming ? 'bg-blue-500' : 'bg-gray-400'
                                } text-white px-3 py-1`}>
                                  {isUpcoming ? 'Upcoming' : 'Completed'}
                                </Badge>
                                {isUpcoming && daysUntil <= 7 && (
                                  <p className="text-xs text-orange-600 mt-1 font-medium">
                                    {daysUntil === 0 ? 'Today!' : daysUntil === 1 ? 'Tomorrow' : `In ${daysUntil} days`}
                                  </p>
                                )}
                              </div>
                            </div>
                            
                            {/* Booking Details Grid */}
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-3 bg-gray-50 rounded-lg mb-3">
                              <div>
                                <p className="text-xs text-gray-500 font-medium mb-1">📅 Date</p>
                                <p className="text-sm font-semibold text-gray-800">
                                  {bookingDate.toLocaleDateString('en-IN', {
                                    weekday: 'short',
                                    month: 'short',
                                    day: 'numeric',
                                    year: 'numeric'
                                  })}
                                </p>
                              </div>
                              <div>
                                <p className="text-xs text-gray-500 font-medium mb-1">⏰ Time</p>
                                <p className="text-sm font-semibold text-gray-800">{booking.time}</p>
                              </div>
                              <div>
                                <p className="text-xs text-gray-500 font-medium mb-1">🌾 Task Type</p>
                                <p className="text-sm font-semibold text-gray-800">{booking.task_type || 'Consultation'}</p>
                              </div>
                            </div>
                            
                            {/* Task Description */}
                            {booking.task_description && (
                              <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                                <p className="text-xs text-blue-600 font-medium mb-1">📝 Task Description</p>
                                <p className="text-sm text-gray-700">{booking.task_description}</p>
                              </div>
                            )}
                            
                            {/* Booking Info */}
                            {booking.booked_at && (
                              <div className="mt-3 pt-3 border-t flex items-center justify-between text-xs text-gray-500">
                                <span>Booked on: {new Date(booking.booked_at).toLocaleDateString('en-IN')}</span>
                                <span>ID: #{booking.slot_id}</span>
                              </div>
                            )}
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Available Copilots Grid (now moved into sidepeek for SeedPlanner) */}

          {/* Booking Modal */}
          {showBookingModal && selectedCopilot && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
              <Card className="max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <User className="w-6 h-6" />
                    Book Consultation with {selectedCopilot.name}
                  </CardTitle>
                  <CardDescription>
                    Select a time slot and describe your requirements
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Copilot Info Summary */}
                  <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center text-white text-xl font-bold">
                        {selectedCopilot.name.charAt(0)}
                      </div>
                      <div>
                        <h4 className="font-bold text-gray-800">{selectedCopilot.name}</h4>
                        <p className="text-sm text-gray-600">{selectedCopilot.city}, {selectedCopilot.state}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-blue-700">
                      <Clock className="w-4 h-4" />
                      <span>{selectedCopilot.available_slots?.length || 0} time slots available</span>
                    </div>
                  </div>

                  {/* Booking Mode & Filters */}
                  <div className="space-y-3">
                    {/* Booking Mode Toggle */}
                    <div className="p-3 bg-gradient-to-r from-blue-50 via-purple-50 to-orange-50 rounded-lg border">
                      <div className="mb-2">
                        <label className="text-sm font-semibold text-gray-800">Booking Mode</label>
                        <p className="text-xs text-gray-600">
                          {bookingMode === 'single' 
                            ? 'Select one slot (1 hour)' 
                            : bookingMode === 'multiple'
                            ? 'Select multiple consecutive slots'
                            : 'Book entire day (all available slots)'}
                        </p>
                      </div>
                      <div className="flex gap-2 flex-wrap">
                        <button
                          onClick={() => {
                            setBookingMode('single');
                            if (selectedSlots.length > 0) {
                              setSelectedSlot(selectedSlots[0]);
                              setSelectedSlots([selectedSlots[0]]);
                            }
                          }}
                          className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                            bookingMode === 'single'
                              ? 'bg-blue-500 text-white shadow-md'
                              : 'bg-white text-gray-700 hover:bg-gray-100 border'
                          }`}
                        >
                          ⏱️ Single Slot
                        </button>
                        <button
                          onClick={() => setBookingMode('multiple')}
                          className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                            bookingMode === 'multiple'
                              ? 'bg-purple-500 text-white shadow-md'
                              : 'bg-white text-gray-700 hover:bg-gray-100 border'
                          }`}
                        >
                          🕐 Multiple Slots
                        </button>
                        <button
                          onClick={() => setBookingMode('fullday')}
                          className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                            bookingMode === 'fullday'
                              ? 'bg-orange-500 text-white shadow-md'
                              : 'bg-white text-gray-700 hover:bg-gray-100 border'
                          }`}
                        >
                          📅 Full Day
                        </button>
                      </div>
                    </div>

                    {/* Time Filter */}
                    <div className="flex items-center gap-2 overflow-x-auto pb-2">
                      <span className="text-sm font-medium text-gray-700 whitespace-nowrap">Time:</span>
                      {[
                        { value: 'all', label: 'All Day', icon: '🌅' },
                        { value: 'morning', label: 'Morning (6AM-12PM)', icon: '🌄' },
                        { value: 'afternoon', label: 'Afternoon (12PM-5PM)', icon: '☀️' },
                        { value: 'evening', label: 'Evening (5PM-9PM)', icon: '🌆' }
                      ].map((filter) => (
                        <button
                          key={filter.value}
                          onClick={() => setTimeFilter(filter.value as 'all' | 'morning' | 'afternoon' | 'evening')}
                          className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
                            timeFilter === filter.value
                              ? 'bg-blue-500 text-white shadow-md'
                              : 'bg-white text-gray-700 hover:bg-gray-100 border'
                          }`}
                        >
                          {filter.icon} {filter.label}
                        </button>
                      ))}
                    </div>

                    {/* Selected Slots Summary */}
                    {selectedSlots.length > 0 && (
                      <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm font-semibold text-green-800">
                              ✓ {selectedSlots.length} slot{selectedSlots.length > 1 ? 's' : ''} selected
                            </p>
                            <p className="text-xs text-green-600">
                              Total duration: {selectedSlots.length} hour{selectedSlots.length > 1 ? 's' : ''}
                            </p>
                          </div>
                          <button
                            onClick={() => {
                              setSelectedSlots([]);
                              setSelectedSlot(null);
                            }}
                            className="text-xs text-red-600 hover:text-red-800 font-medium"
                          >
                            Clear All
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Available Slots */}
                  <div>
                    <label className="block text-sm font-medium mb-2 flex items-center gap-2">
                      <Calendar className="w-4 h-4" />
                      Select Time Slot{bookingMode === 'multiple' ? 's' : ''} *
                    </label>
                    {loadingSlots ? (
                      <div className="text-center py-8">
                        <Clock className="w-12 h-12 mx-auto mb-2 animate-spin text-blue-500" />
                        <p className="text-gray-600">Loading available slots...</p>
                      </div>
                    ) : selectedCopilot.available_slots && selectedCopilot.available_slots.length > 0 ? (
                      <div className="max-h-96 overflow-y-auto border rounded-lg p-3 bg-gray-50">
                        {/* Group slots by date */}
                        {(() => {
                          // Group slots by date
                          const slotsByDate: { [key: string]: any[] } = {};
                          selectedCopilot.available_slots.forEach((slot: any) => {
                            const slotDate = slot.slot_date || slot.date;
                            if (!slotsByDate[slotDate]) {
                              slotsByDate[slotDate] = [];
                            }
                            slotsByDate[slotDate].push(slot);
                          });
                          
                          // Sort dates
                          const sortedDates = Object.keys(slotsByDate).sort();
                          
                          return sortedDates.map((dateKey) => {
                            const dateSlots = filterSlotsByTime(slotsByDate[dateKey]);
                            if (dateSlots.length === 0) return null; // Skip dates with no slots after filtering
                            
                            const availableCount = dateSlots.filter((s: any) => !s.is_booked).length;
                            const dateObj = new Date(dateKey);
                            
                            return (
                              <div key={dateKey} className="mb-4 last:mb-0">
                                {/* Date Header */}
                                <div className="flex items-center justify-between mb-2 pb-2 border-b">
                                  <div>
                                    <h4 className="font-bold text-gray-800">
                                      📅 {dateObj.toLocaleDateString('en-IN', {
                                        weekday: 'long',
                                        month: 'long',
                                        day: 'numeric',
                                        year: 'numeric'
                                      })}
                                    </h4>
                                    <p className="text-xs text-gray-600">
                                      {availableCount} of {dateSlots.length} slots available
                                    </p>
                                  </div>
                                </div>
                                
                                {/* Time Slots for this date */}
                                <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
                                  {dateSlots.map((slot: any) => {
                                    const slotTime = slot.slot_time || slot.time;
                                    const isSelected = isSlotSelected(slot.id);
                                    return (
                                      <button
                                        key={slot.id}
                                        onClick={() => toggleSlotSelection(slot, dateKey)}
                                        disabled={slot.is_booked}
                                        className={`p-2 rounded-lg border-2 text-sm transition-all ${
                                          slot.is_booked
                                            ? 'border-gray-300 bg-gray-200 opacity-60 cursor-not-allowed'
                                            : isSelected
                                            ? bookingMode === 'fullday'
                                              ? 'border-orange-500 bg-orange-50 shadow-md ring-2 ring-orange-200'
                                              : bookingMode === 'multiple'
                                              ? 'border-purple-500 bg-purple-50 shadow-md ring-2 ring-purple-200'
                                              : 'border-green-500 bg-green-50 shadow-md ring-2 ring-green-200'
                                            : 'border-blue-200 bg-white hover:border-blue-400 hover:bg-blue-50 hover:shadow'
                                        }`}
                                      >
                                        <div className="flex items-center justify-center gap-1">
                                          <Clock className="w-3 h-3" />
                                          <span className="font-medium">{slotTime}</span>
                                        </div>
                                        {slot.is_booked && (
                                          <div className="text-xs text-red-600 mt-1">Booked</div>
                                        )}
                                        {isSelected && (
                                          <div className={`text-xs mt-1 font-semibold ${
                                            bookingMode === 'fullday' 
                                              ? 'text-orange-600' 
                                              : bookingMode === 'multiple' 
                                              ? 'text-purple-600' 
                                              : 'text-green-600'
                                          }`}>
                                            ✓ Selected
                                          </div>
                                        )}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          });
                        })()}
                      </div>
                    ) : (
                      <div className="text-center py-8 text-gray-500 border rounded-lg">
                        <Calendar className="w-12 h-12 mx-auto mb-2 opacity-50" />
                        <p className="font-medium">No slots available</p>
                        <p className="text-sm">Please try another copilot or contact support.</p>
                      </div>
                    )}
                  </div>

                  {/* Plot Selection */}
                  <div>
                    <label className="block text-sm font-medium mb-2 flex items-center gap-2">
                      <MapPin className="w-4 h-4" />
                      Select Plot (Optional)
                    </label>
                    <select
                      value={selectedPlotId || ''}
                      onChange={(e) => setSelectedPlotId(e.target.value || null)}
                      className="w-full border rounded-lg px-3 py-2 bg-white"
                    >
                      <option value="">-- Select a plot --</option>
                      {plots.map(p => (
                        <option key={p.id} value={p.id}>
                          {p.name}{p.area ? ` — ${p.area} acres` : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Task Type */}
                  <div>
                    <label className="block text-sm font-medium mb-2 flex items-center gap-2">
                      <Sprout className="w-4 h-4" />
                      Task Type *
                    </label>
                    <select
                      value={taskType}
                      onChange={(e) => setTaskType(e.target.value)}
                      className="w-full border rounded-lg px-3 py-2 bg-white"
                    >
                      <option value="soil_testing">🧪 Soil Testing & Analysis</option>
                      <option value="crop_consulting">🌾 Crop Selection Consulting</option>
                      <option value="pest_control">🐛 Pest & Disease Management</option>
                      <option value="irrigation_planning">💧 Irrigation System Planning</option>
                      <option value="fertilizer_recommendation">🌱 Fertilizer Recommendation</option>
                      <option value="seed_selection">🌰 Seed Selection & Quality Check</option>
                      <option value="harvest_planning">🚜 Harvest Planning</option>
                      <option value="weather_advisory">🌤️ Weather Advisory</option>
                      <option value="general_consultation">💬 General Farm Consultation</option>
                    </select>
                  </div>

                  {/* Task Description */}
                  <div>
                    <label className="block text-sm font-medium mb-2 flex items-center gap-2">
                      <FileText className="w-4 h-4" />
                      Describe Your Requirements *
                    </label>
                    <textarea
                      value={taskDescription}
                      onChange={(e) => setTaskDescription(e.target.value)}
                      placeholder="Please describe in detail what you need help with... Include any specific concerns or questions."
                      className="w-full border rounded-lg px-3 py-2 min-h-[120px] resize-none"
                      required
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Minimum 20 characters required
                    </p>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-3 pt-4">
                    <Button
                      onClick={() => {
                        setShowBookingModal(false);
                        setSelectedCopilot(null);
                        setSelectedSlot(null);
                        setTaskDescription('');
                      }}
                      variant="outline"
                      className="flex-1"
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={handleBookCopilot}
                      disabled={!selectedSlot || !taskDescription || taskDescription.length < 20 || isSubmitting}
                      className="flex-1 agri-button-primary"
                    >
                      {isSubmitting ? (
                        <>
                          <Clock className="w-4 h-4 mr-2 animate-spin" />
                          Booking...
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-4 h-4 mr-2" />
                          Confirm Booking
                        </>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>

        {/* Expert Services Card */}
        <Card className="agri-card mt-8 bg-gradient-to-r from-primary/5 to-accent/5 border-primary/20">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl flex items-center justify-center gap-2">
              <Sprout className="w-8 h-8 text-primary" />
              Need Expert Seed Planning? | నిపుణుల విత్తన ప్రణాళిక అవసరమా?
            </CardTitle>
            <CardDescription className="text-lg">
              Connect with certified Agri AI Pilots for professional seed selection and planning
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <div className="mb-6">
              <Image
                src="/seed-planting-realistic.jpg"
                alt="Professional seed planning service"
                width={800}
                height={400}
                className="w-full rounded-lg"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <div className="p-4 bg-card rounded-lg border">
                <div className="text-2xl font-bold text-primary">18+</div>
                <div className="text-sm text-muted-foreground">Seed Planning Experts</div>
              </div>
              <div className="p-4 bg-card rounded-lg border">
                <div className="text-2xl font-bold text-success">AI</div>
                <div className="text-sm text-muted-foreground">Powered Recommendations</div>
              </div>
              <div className="p-4 bg-card rounded-lg border">
                <div className="text-2xl font-bold text-accent">2.1km</div>
                <div className="text-sm text-muted-foreground">Nearest Expert Distance</div>
              </div>
            </div>

            <Button
              size="lg"
              className="agri-button-primary px-8 py-4 text-lg"
              onClick={() => {
                console.log('👨‍🌾 Expert appointment button clicked');
                setIsOnboardingOpen(true);
              }}
            >
              <Sprout className="w-5 h-5 mr-2" />
              Appoint Your Seed Expert | మీ విత్తన నిపుణుడిని నియమించండి
            </Button>
          </CardContent>
        </Card>

        {/* Video Section */}
        {AgentVideoSection && (
          <AgentVideoSection
            agentName="SeedPlanner"
            agentNameTelugu="విత్తన ప్లానింగ్"
            videos={sampleVideos}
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
        .agri-button-secondary {
          background: linear-gradient(to right, var(--secondary), var(--secondary-foreground));
          color: white;
          transition: all 0.3s ease;
        }
        .agri-button-secondary:hover {
          opacity: 0.9;
          transform: translateY(-1px);
        }
        .agri-button-tertiary {
          background: linear-gradient(to right, var(--accent), var(--accent-foreground));
          color: white;
          transition: all 0.3s ease;
        }
        .agri-button-tertiary:hover {
          opacity: 0.9;
          transform: translateY(-1px);
        }
        .soil-data-card input {
          border: 1px solid #e5e7eb;
        }
        /* Custom scrollbar for crop reasoning */
        .scrollbar-thin::-webkit-scrollbar {
          width: 4px;
        }
        .scrollbar-thumb-blue-300::-webkit-scrollbar-thumb {
          background-color: #93c5fd;
          border-radius: 2px;
        }
        .scrollbar-track-blue-100::-webkit-scrollbar-track {
          background-color: #dbeafe;
          border-radius: 2px;
        }
      `}</style>
    </div>
  );
}
