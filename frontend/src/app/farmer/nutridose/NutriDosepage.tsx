"use client";

import { Button } from "../ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Progress } from "../ui/progress";
import { Badge } from "../ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";
import { Switch } from "../ui/switch";
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { useRouter, useSearchParams } from "next/navigation"; 
import { 
  ArrowLeft, 
  ArrowRight, 
  Beaker, 
  TrendingUp, 
  Calendar, 
  CheckCircle, 
  PlayCircle,
  Calculator, 
  Leaf, 
  FlaskConical, 
  Clock,
  Video,
  AlertCircle,
  Droplets,
  Thermometer,
  Target,
  Zap,
  ShieldCheck,
  MapPin,
  Star,
  Phone,
  Eye,
  FileText,
  ThermometerSun,
  Wind,
  CloudRain,
  Gauge,
  Package,
  Truck,
  ShoppingCart,
  Camera,
  Upload,
  Microscope,
  Loader2,
  X,
  AlertTriangle
} from "lucide-react";



import AgriChatAgent from "../AgriChatAgent";
import AgentVideoSection from "../AgentVideoSection";
import AgriAIPilotSidePeek from "../AgriAIPilotSidePeek";
import { useEffect, useMemo, useState, useRef, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getDefaultPayload } from "./payload";
import React from "react";
import {
  parseNutrientRecommendations,
  parseFertilizerPlan,
  parseApplicationSchedule,
  parseCostBreakdown
} from "@/utils/llmParser";


// Inline API helpers for NutriDose (no separate service file)
const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";
const FERTILIZER_API_PREFIX = `${API_BASE.replace(/\/$/, '')}/api/fertilizers`;

// Local order form state (initialized later inside component if needed)

// Helper: Extract user/farmer id from storage/URL/common user objects
const resolveFarmerId = (): string | null => {
  try {
    if (typeof window === 'undefined') return null;
    const tryKeys = (keys: string[]) => {
      for (const k of keys) {
        const v = sessionStorage.getItem(k) || localStorage.getItem(k);
        if (v) {
          // Clean quotes if present
          return v.replace(/^["']|["']$/g, '');
        }
      }
      return null;
    };
    // Direct keys first
    const direct = tryKeys(['farmer_id', 'farmerId', 'user_id', 'userId']);
    if (direct) return direct;
    // Try user objects
    const objectKeys = ['currentUser', 'user', 'loggedInUser'];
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
    const qp = url.searchParams.get('farmer_id') || url.searchParams.get('user_id') || url.searchParams.get('userId');
    if (qp) return qp;
    return null;
  } catch { return null; }
};

// Helper: Extract plot id from storage/URL
const resolvePlotId = (): string | null => {
  try {
    if (typeof window === 'undefined') return null;
    const tryKeys = ['agri_aquaguide_selected_field', 'selected_field', 'plot_id', 'plotId'];
    for (const k of tryKeys) {
      const v = sessionStorage.getItem(k) || localStorage.getItem(k);
      if (v) {
        // Clean quotes if present
        return v.replace(/^["']|["']$/g, '');
      }
    }
    // URL fallback
    const url = new URL(window.location.href);
    const qp = url.searchParams.get('plot_id') || url.searchParams.get('plotId');
    if (qp) return qp;
    return null;
  } catch { return null; }
};

// Build common headers and attach X-Farmer-Id and X-Plot-Id (browser-only)
const getFarmerHeaders = () => {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
  };
  try {
    if (typeof window !== "undefined") {
      const fid = resolveFarmerId();
      const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
      if (fid && uuidRe.test(fid)) headers["X-Farmer-Id"] = fid;
      const plotId = resolvePlotId();
      if (plotId && uuidRe.test(plotId)) headers["X-Plot-Id"] = plotId;
    }
  } catch (e) {
    console.warn("Failed to set farmer headers:", e);
  }
  return headers;
};

type AnalysisPayload = {
  soil_analysis: Record<string, any>;
  crop_info: { species: string; current_stage: string; target_yield: number; planting_date?: string };
  current_nutrients: Record<string, number>;
  deficiencies: string[];
  growth_stage: string;
  target_yield: number;
  farm_context: Record<string, any>;
  user_preferences: Record<string, any>;
  weather_forecast: Array<Record<string, any>>;
};

async function postComprehensiveAnalysis(payload: AnalysisPayload) {
  console.log('🔬 Comprehensive analysis payload:', {
    hasCropShieldData: !!(payload.farm_context?.cropshield_detection || payload.farm_context?.diagnosed_issue),
    cropShieldFields: {
      diagnosed_issue: payload.farm_context?.diagnosed_issue,
      diagnosed_confidence: payload.farm_context?.diagnosed_confidence,
      diagnosed_severity: payload.farm_context?.diagnosed_severity_score,
      buffer_zone: payload.farm_context?.recommended_buffer_zone,
      safety_period: payload.farm_context?.recommended_safety_period
    },
    payload
  });
  
  const plotId = (typeof window !== 'undefined' ? localStorage.getItem('agri_aquaguide_selected_field') : null) || '';
  const plotQS = plotId ? `?plot_id=${encodeURIComponent(plotId)}` : '';
  const res = await fetch(`${API_BASE}/comprehensive-analysis${plotQS}`, {
    method: "POST",
  headers: getFarmerHeaders(),
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    let errorText = '';
    let errorDetail = null;
    
    try {
      // Try to read as text first
      errorText = await res.text();
      // Try to parse as JSON if it looks like JSON
      if (errorText && errorText.trim()) {
        try {
          errorDetail = JSON.parse(errorText);
        } catch {
          // Not JSON, use as plain text
        }
      }
    } catch (textError) {
      // If reading text fails (e.g., response body is empty or invalid),
      // we can't read it again, so use status text
      errorText = res.statusText || `HTTP ${res.status}`;
      console.warn('Could not read error response body, using status text:', textError);
    }
    
    // Extract meaningful error message
    const errorMessage = errorDetail?.detail || 
                        errorDetail?.message || 
                        errorText || 
                        `Analysis failed with status ${res.status}`;
    
    console.error('❌ Comprehensive analysis error:', {
      status: res.status,
      statusText: res.statusText,
      errorText,
      errorDetail,
      message: errorMessage
    });
    
    // Check if it's a Google AI API error (finish_reason 2 = blocked/filtered)
    if (errorMessage.includes('finish_reason') || errorMessage.includes('finishreason') || errorMessage.includes('finish_reason')) {
      throw new Error('AI analysis was blocked or filtered by the AI service. Please try again in a few moments, or contact support if the issue persists.');
    }
    
    throw new Error(errorMessage);
  }
  
  try {
    return await res.json();
  } catch (jsonError) {
    console.error('❌ Failed to parse response as JSON:', jsonError);
    throw new Error('Invalid response format from analysis service');
  }
}

async function postApplicationSchedule(payload: {
  crop_info: AnalysisPayload["crop_info"];
  fertilizer_plan?: any;
  environmental_factors?: any;
}) {
  // Transform payload to match backend ScheduleRequest schema; prefer "+00:00" offset to avoid fromisoformat('Z') issues
  const plantingDateRaw = payload.crop_info.planting_date || new Date().toISOString();
  const plantingDate = new Date(plantingDateRaw).toISOString().replace("Z", "+00:00");

  // Flat schema (ScheduleRequest)
  const planObj = Array.isArray(payload.fertilizer_plan)
    ? { items: payload.fertilizer_plan }
    : (payload.fertilizer_plan || {});

  const flatPayload = {
    farm_crop_id: 1,
    crop_species: payload.crop_info.species || "",
    planting_date: plantingDate,
    current_stage: payload.crop_info.current_stage || "vegetative",
    target_yield: payload.crop_info.target_yield || 5.0,
    nutrient_requirements: planObj,
    weather_forecast: Array.isArray(payload.environmental_factors?.weather_forecast)
      ? payload.environmental_factors.weather_forecast
      : [],
  };

  // Nested schema compatibility (older route impl)
  const nestedCompat = {
    crop_info: {
      species: flatPayload.crop_species,
      current_stage: flatPayload.current_stage,
      planting_date: plantingDate,
      target_yield: flatPayload.target_yield,
    },
    fertilizer_plan: flatPayload.nutrient_requirements,
    environmental_factors: { weather_forecast: flatPayload.weather_forecast },
  };

  const transformedPayload = { ...flatPayload, ...nestedCompat } as any;

  console.log("📅 Application schedule payload:", transformedPayload);

  const plotId2 = (typeof window !== 'undefined' ? localStorage.getItem('agri_aquaguide_selected_field') : null) || '';
  const plotQS2 = plotId2 ? `?plot_id=${encodeURIComponent(plotId2)}` : '';
  const res = await fetch(`${API_BASE}/application-schedule${plotQS2}`, {
    method: "POST",
    headers: getFarmerHeaders(),
    body: JSON.stringify(transformedPayload),
  });
  if (!res.ok) {
    let errorDetail: any = undefined;
    try {
      errorDetail = await res.json();
    } catch {
      try { errorDetail = await res.text(); } catch {}
    }
    console.error("❌ Application schedule error:", {
      status: res.status,
      error: errorDetail,
      payload: transformedPayload,
    });
    throw new Error(`Schedule failed: ${res.status}`);
  }
  return res.json();
}

async function postFertilizerRecommendations(payload: Partial<AnalysisPayload>) {
  const plotId3 = (typeof window !== 'undefined' ? localStorage.getItem('agri_aquaguide_selected_field') : null) || '';
  const plotQS3 = plotId3 ? `?plot_id=${encodeURIComponent(plotId3)}` : '';
  const res = await fetch(`${API_BASE}/fertilizer-recommendations${plotQS3}`, {
    method: "POST",
    headers: getFarmerHeaders(),
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`Recommendations failed: ${res.status}`);
  return res.json();
}

async function postCostAnalysis(payload: {
  fertilizer_plan: any;
  market_prices?: Record<string, number>;
  farm_details?: any;
  user_preferences?: any;
}) {
  // Ensure fertilizer_plan is a valid object (required field)
  if (!payload.fertilizer_plan || typeof payload.fertilizer_plan !== 'object') {
    console.warn('⚠️ No fertilizer plan provided, using empty object');
  }
  
  // Build payload without undefined values (Pydantic doesn't handle them well)
  const transformedPayload: any = {
    fertilizer_plan: Array.isArray(payload.fertilizer_plan)
      ? { items: payload.fertilizer_plan }
      : (payload.fertilizer_plan || {}),
  };
  
  // Only add optional fields if they have values
  if (payload.market_prices) transformedPayload.market_prices = payload.market_prices;
  if (payload.farm_details) transformedPayload.farm_details = payload.farm_details;
  if (payload.user_preferences) transformedPayload.user_preferences = payload.user_preferences;
  
  console.log('💰 Cost analysis payload:', transformedPayload);
  
  const plotId4 = (typeof window !== 'undefined' ? localStorage.getItem('agri_aquaguide_selected_field') : null) || '';
  const plotQS4 = plotId4 ? `?plot_id=${encodeURIComponent(plotId4)}` : '';
  const res = await fetch(`${API_BASE}/cost-analysis${plotQS4}`, {
    method: "POST",
    headers: getFarmerHeaders(),
    body: JSON.stringify(transformedPayload),
  });
  if (!res.ok) {
    let errorDetail: any = undefined;
    try {
      errorDetail = await res.json();
    } catch {
      try { errorDetail = await res.text(); } catch {}
    }
    console.error('❌ Cost analysis error:', {
      status: res.status,
      error: errorDetail,
      payload: transformedPayload,
    });
    throw new Error(`Cost analysis failed: ${res.status}`);
  }
  return res.json();
}

const NutriDose = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  // Read selected AquaGuide field (persisted by AquaGuide UI)
  const selectedFieldId = useMemo(() => {
    try {
      if (typeof window !== 'undefined') {
        const v = localStorage.getItem('agri_aquaguide_selected_field');
        return v || undefined;
      }
    } catch {}
    return undefined;
  }, []);

  // Read AquaGuide data from React Query cache (no network calls)
  const aquaguideDashboard = selectedFieldId
    ? (queryClient.getQueryData(['aquaguide', 'dashboard', selectedFieldId]) as any)
    : undefined;
  const aquaguideWeather = selectedFieldId
    ? (queryClient.getQueryData(['aquaguide', 'weather', selectedFieldId]) as any)
    : undefined;
  const aquaguideSchedules = selectedFieldId
    ? (queryClient.getQueryData(['aquaguide', 'schedules', selectedFieldId]) as any)
    : undefined;

  const nutriDoseServices = [
    {
      title: "Fertilizer Calculation Service",
      titleTelugu: "ఎరువుల గణన సేవ",
      description: "Precise fertilizer quantity calculation for your crop",
      descriptionTelugu: "మీ పంటకు ఖచ్చితమైన ఎరువుల పరిమాణ గణన",
      duration: "1-2 hours",
      price: "₹600",
      icon: Calculator,
      available: true
    },
    {
      title: "Nutrient Management Planning",
      titleTelugu: "పోషకాహార నిర్వహణ ప్రణాళిక",
      description: "Comprehensive nutrient management strategy",
      descriptionTelugu: "సమగ్ర పోషకాహార నిర్వహణ వ్యూహం",
      duration: "2-3 hours",
      price: "₹1,200",
      icon: Leaf,
      available: true
    },
    {
      title: "Organic Fertilizer Guidance",
      titleTelugu: "సేంద్రీయ ఎరువుల మార్గదర్శనం",
      description: "Expert advice on organic fertilizer preparation and use",
      descriptionTelugu: "సేంద్రీయ ఎరువుల తయారీ మరియు వినియోగంపై నిపుణుల సలహా",
      duration: "1.5 hours",
      price: "₹800",
      icon: FlaskConical,
      available: true
    },
    {
      title: "Application Timing & Methods",
      titleTelugu: "వినియోగ సమయం మరియు పద్ధతులు",
      description: "Optimal timing and methods for fertilizer application",
      descriptionTelugu: "ఎరువుల వినియోగానికి అనుకూల సమయం మరియు పద్ధతులు",
      duration: "1 hour",
      price: "₹500",
      icon: Clock,
      available: true
    },
    {
      title: "Soil Nutrient Monitoring",
      titleTelugu: "మట్టి పోషకాహార పర్యవేక్షణ",
      description: "Regular monitoring of soil nutrient levels and adjustments",
      descriptionTelugu: "మట్టిలోని పోషకాహార స్థాయిల క్రమం పర్యవేక్షణ మరియు దిద్దుబాట్లు",
      duration: "2 hours",
      price: "₹1,000",
      icon: TrendingUp,
      available: true
    },
    {
      title: "Live Video Consultation",
      titleTelugu: "ప్రత్యక్ష వీడియో సలహా",
      description: "Instant expert guidance on nutrient management queries",
      descriptionTelugu: "పోషకాహార నిర్వహణ ప్రశ్నలపై తక్షణ నిపుణుల మార్గదర్శనం",
      duration: "30 minutes",
      price: "₹400",
      icon: Video,
      available: true
    }
  ];

  // Dynamic state from backend - removed localStorage, using React Query

  // Fetch CropShield data from shared React Query cache
  // Use queryClient.getQueryData() to read from cache without triggering a fetch
  const cropshieldAnalysis = queryClient.getQueryData(['cropshield-analysis']) as any;
  const cropshieldSummary = queryClient.getQueryData(['cropshield-summary']) as any;

  // Debug: Log CropShield data when available
  useEffect(() => {
    if (cropshieldAnalysis || cropshieldSummary) {
      console.log('🌾 CropShield data loaded in NutriDose:', {
        analysis: cropshieldAnalysis,
        summary: cropshieldSummary
      });
    }
  }, [cropshieldAnalysis, cropshieldSummary]);

  // AI Computer Vision Detection state and handlers
  const [selectedLLM, setSelectedLLM] = useState<string>("gemini-2.5-flash");
  const [error, setError] = useState<string | null>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const captureInputRef = useRef<HTMLInputElement>(null);
  const captureImageInputRef = useRef<HTMLInputElement>(null);
  const captureVideoInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [showCaptureChoice, setShowCaptureChoice] = useState(false);
  const [showCamera, setShowCamera] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const liveVideoRef = useRef<HTMLVideoElement>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const cameraInitAttemptsRef = useRef<number>(0);

  // React Query for persisted uploaded image/video data
  const { data: uploadedImageData } = useQuery<{file: File | null, preview: string | null}>({
    queryKey: ['nutridose-uploaded-image'],
    queryFn: () => ({ file: null, preview: null }),
    staleTime: Infinity,
    gcTime: Infinity,
  });

  const uploadedImage = uploadedImageData?.file ?? null;
  const imagePreview = uploadedImageData?.preview ?? null;

  const { data: uploadedVideoData } = useQuery<{file: File | null, preview: string | null}>({
    queryKey: ['nutridose-uploaded-video'],
    queryFn: () => ({ file: null, preview: null }),
    staleTime: Infinity,
    gcTime: Infinity,
  });

  const uploadedVideo = uploadedVideoData?.file ?? null;
  const videoPreview = uploadedVideoData?.preview ?? null;

  // React Query for analysis results - prioritize NutriDose's own analysis, fallback to CropShield's
  // Use useQuery to make it reactive to cache updates
  // queryFn reads from cache, and React Query will re-render when cache is updated by mutations
  const { data: visionAnalysisData } = useQuery<any>({
    queryKey: ['nutridose-analysis', 'cropshield-analysis'],
    queryFn: () => {
      // Prioritize NutriDose's own analysis, fallback to CropShield's if available
      return queryClient.getQueryData<any>(['nutridose-analysis']) ?? 
             queryClient.getQueryData<any>(['cropshield-analysis']) ?? null;
    },
    staleTime: Infinity,
    gcTime: Infinity,
    // Prevent refetching, but allow reactivity to cache updates
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchInterval: false,
  });
  
  const { data: isAnalyzingState } = useQuery<boolean>({
    queryKey: ['nutridose-analyzing-state'],
    queryFn: () => {
      return queryClient.getQueryData<boolean>(['nutridose-analyzing-state']) ?? false;
    },
    staleTime: Infinity,
    gcTime: Infinity,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchInterval: false,
  });
  
  const isAnalyzing = isAnalyzingState ?? false;

  // Types for detection results
  interface DetectionResult {
    type: "pest" | "disease";
    name: string;
    telugu: string;
    severity: "high" | "medium" | "low";
    confidence: number;
    treatment: string;
    cost: string;
    urgency: string;
    affectedArea: string;
    weatherRisk: string;
    bufferZone: string;
    safetyPeriod: string;
  }

  interface AnalysisResponse {
    status: string;
    timestamp: string;
    processing_time_seconds: number;
    detection?: {
      diagnosis?: string;
      category?: string;
      confidence?: number;
      severity?: number;
      risk_label?: string;
      estimated_treatment_cost_inr?: number;
    };
    guidance?: {
      selected_provider?: string;
      confidence?: number;
      raw?: string;
      parsed?: {
        treatment?: string;
        urgency_window?: string;
        buffer_zone?: string;
        safety_period_preharvest?: string;
        estimated_treatment_cost_inr?: number;
      } | null;
    };
    classification: {
      predicted_class: string;
      confidence: number;
      top_predictions: Array<{class: string, confidence: number}>;
    };
    agent_decision: {
      selected_provider: string;
      selected_response: string;
      confidence: number;
      reasoning: string;
    };
  }

  // Helper to parse LLM response
  const parseFieldsFromLLM = (text: string) => {
    const out: Partial<DetectionResult> & { severity?: DetectionResult['severity'] | 'unknown' } = {};
    const pick = (re: RegExp) => {
      const m = text.match(re);
      return m ? (m[1] || m[0]).toString().trim() : undefined;
    };
    out.treatment = pick(/(?:treatment|recommended\s*treatment|apply|use)[:\s-]*([^\n.]+)[\n.]?/i);
    if (!out.treatment) {
      const firstSentence = text.split(/[.!?]/)[0];
      out.treatment = firstSentence?.slice(0, 140).trim();
    }
    const costMatch = text.match(/(?:cost\s*[:-]?\s*)?(?:₹|rs.?|inr)\s*([0-9][0-9,]*)(?:\s*\/?\s*(acre|ac|hectare|ha))?/i);
    if (costMatch) {
      const val = costMatch[1].replace(/,/g, '');
      const unit = (costMatch[2] || '').toLowerCase();
      const normUnit = unit === 'ac' ? 'acre' : (unit === 'ha' ? 'hectare' : unit);
      out.cost = `₹${val}${normUnit ? `/${normUnit}` : ''}`;
    }
    const urg = pick(/(?:urgency|within|in)[:\s-]*([0-9]+\s*(?:hours?|days?))/i);
    if (urg) out.urgency = urg;
    const buffer = pick(/(?:buffer\s*(?:zone|distance)?|away\s*from)[:\s-]*([0-9]+(?:\.[0-9]+)?\s*(?:m|meters?|cm|ft|feet|km)[^.,;]*)/i);
    if (buffer) out.bufferZone = buffer;
    const safety = pick(/(?:safety\s*period|pre\s*-?harvest|phi)[:\s-]*([0-9]+\s*(?:days?|hours?).*?(?:harvest)?)?/i);
    if (safety) out.safetyPeriod = safety;
    const affectedMatch = text.match(/(?:affected\s*(?:area|portion|zone)?|damage(?:d)?)[:\s-]*([0-9]+(?:\.[0-9]+)?\s*(?:%|percent|acres?|hectares?|ha))/i);
    if (affectedMatch) {
      out.affectedArea = affectedMatch[1].trim();
    }
    const weatherMatch = text.match(/(?:weather|climate|condition(?:s)?)[:\s-]*([^\n.;]{5,60})/i);
    if (weatherMatch) {
      out.weatherRisk = weatherMatch[1].trim();
    } else if (text.toLowerCase().includes('rain')) {
      out.weatherRisk = 'Avoid application during rain';
    } else if (text.toLowerCase().includes('wind')) {
      out.weatherRisk = 'High wind conditions - caution advised';
    } else if (text.toLowerCase().includes('favorable') || text.toLowerCase().includes('ideal')) {
      out.weatherRisk = 'Favorable conditions';
    }
    const sev = pick(/severity[:\s-]*(high|medium|low)/i);
    if (sev) out.severity = sev.toLowerCase() as any;
    return out;
  };

  const parseLLMResponseToDetectionResult = (response: AnalysisResponse): DetectionResult[] => {
    const results: DetectionResult[] = [];
    const classification = response.classification;
    const confidence = Math.round(response.agent_decision.confidence * 100);
    const isPest = classification.predicted_class.toLowerCase().includes('pest') || 
                   classification.predicted_class.toLowerCase().includes('worm') ||
                   classification.predicted_class.toLowerCase().includes('aphid') ||
                   classification.predicted_class.toLowerCase().includes('beetle');
    const isDisease = classification.predicted_class.toLowerCase().includes('disease') ||
                      classification.predicted_class.toLowerCase().includes('blight') ||
                      classification.predicted_class.toLowerCase().includes('virus') ||
                      classification.predicted_class.toLowerCase().includes('fungus');
    const type: "pest" | "disease" = isPest ? "pest" : isDisease ? "disease" : "disease";
    const guided = response.guidance?.parsed || null;
    const llmResponse = response.agent_decision.selected_response || '';
    const dyn = parseFieldsFromLLM(llmResponse);
    if (guided) {
      if (guided.treatment) dyn.treatment = guided.treatment;
      if (guided.urgency_window) dyn.urgency = guided.urgency_window;
      if (guided.buffer_zone) dyn.bufferZone = guided.buffer_zone;
      if (guided.safety_period_preharvest) dyn.safetyPeriod = guided.safety_period_preharvest;
      if (guided.estimated_treatment_cost_inr && !dyn.cost) dyn.cost = `₹${guided.estimated_treatment_cost_inr}`;
    }
    if (!dyn.cost && typeof response.detection?.estimated_treatment_cost_inr === 'number') {
      dyn.cost = `₹${response.detection.estimated_treatment_cost_inr}`;
    }
    const dynSev = (dyn.severity as unknown as string) || '';
    const sevScore = typeof response.detection?.severity === 'number' ? response.detection.severity : undefined;
    const severity: DetectionResult['severity'] = (dynSev === 'high' || dynSev === 'medium' || dynSev === 'low')
      ? (dynSev as DetectionResult['severity'])
      : (typeof sevScore === 'number' ? (sevScore >= 80 ? 'high' : sevScore >= 60 ? 'medium' : 'low') : (confidence > 80 ? 'high' : confidence > 60 ? 'medium' : 'low'));
    const getTeluguName = (englishName: string) => {
      const translations: Record<string, string> = {
        'bollworm': 'పొట్టు పురుగు',
        'aphid': 'చిమ్మటలు',
        'leaf curl': 'ఆకు వంకర',
        'blight': 'అగ్ని',
        'virus': 'వైరస్',
        'fungus': 'పుట్ట',
        'pest': 'కీటకం',
        'disease': 'వ్యాధి'
      };
      for (const [eng, tel] of Object.entries(translations)) {
        if (englishName.toLowerCase().includes(eng)) {
          return tel;
        }
      }
      return englishName;
    };
    results.push({
      type,
      name: classification.predicted_class.replace(/_/g, ' ').toUpperCase(),
      telugu: getTeluguName(classification.predicted_class),
      severity,
      confidence,
      treatment: (dyn.treatment || ''),
      cost: (dyn.cost || ''),
      urgency: (dyn.urgency || ''),
      affectedArea: (dyn.affectedArea || ''),
      weatherRisk: (dyn.weatherRisk || ''),
      bufferZone: (dyn.bufferZone || ''),
      safetyPeriod: (dyn.safetyPeriod || '')
    });
    if (classification.top_predictions && classification.top_predictions.length > 1) {
      classification.top_predictions.slice(1, 3).forEach((pred) => {
        if (pred.confidence > 0.3) {
          results.push({
            type: pred.class.toLowerCase().includes('pest') ? "pest" : "disease",
            name: pred.class.replace(/_/g, ' ').toUpperCase(),
            telugu: getTeluguName(pred.class),
            severity: "low",
            confidence: Math.round(pred.confidence * 100),
            treatment: "",
            cost: "",
            urgency: "",
            affectedArea: "",
            weatherRisk: "",
            bufferZone: "",
            safetyPeriod: ""
          });
        }
      });
    }
    return results;
  };

  // Derive detection results from analysis data
  const detectionResults = visionAnalysisData ? parseLLMResponseToDetectionResult(visionAnalysisData as AnalysisResponse) : [];
  const analysisResponse = visionAnalysisData as AnalysisResponse | null;

  // React Query mutation for analyzing images
  const analyzeMutation = useMutation({
    mutationFn: async (file: File) => {
      queryClient.setQueryData(['nutridose-analyzing-state'], true);
      const formData = new FormData();
      formData.append('image', file);
      formData.append('llm_providers', selectedLLM);
      formData.append('enable_training', 'true');
      formData.append('debug', 'false');
      formData.append('chain_mode', 'false');
      formData.append('run_parallel_tests', 'true');
      const response = await fetch(`${API_BASE}/analyze-plant`, {
        method: 'POST',
        body: formData,
      });
      if (!response.ok) {
        throw new Error(`Analysis failed: ${response.statusText}`);
      }
      return response.json() as Promise<AnalysisResponse>;
    },
    onSuccess: async (data) => {
      // Store NutriDose analysis in its own cache keys (not CropShield's)
      queryClient.setQueryData(['nutridose-analysis'], data);
      const detectionSummary = {
        predicted_class: data?.classification?.predicted_class,
        confidence: data?.classification?.confidence ?? data?.agent_decision?.confidence,
        selected_provider: data?.agent_decision?.selected_provider,
        detection: data?.detection,
        guidance: data?.guidance,
        timestamp: data?.timestamp,
      };
      queryClient.setQueryData(['nutridose-summary'], detectionSummary);
      queryClient.setQueryData(['nutridose-analyzing-state'], false);
      setError(null);

      // Always save harvest readiness data for all plant analyses (healthy or treatment required)
      const confidence = data?.agent_decision?.confidence ?? data?.classification?.confidence ?? 0;
      // Check multiple sources for predicted_class (classification, detection, or agent decision)
      const predictedClassRaw = data?.classification?.predicted_class || 
                                data?.detection?.diagnosis || 
                                '';
      const predictedClass = predictedClassRaw?.toLowerCase() || '';
      const isHealthy = predictedClass === 'healthy' || predictedClass.includes('healthy');
      
      // Debug logging to help troubleshoot
      console.log('🌾 Harvest Readiness Check:', {
        predicted_class_raw: predictedClassRaw,
        predicted_class_lower: predictedClass,
        isHealthy,
        confidence: Math.round(confidence * 100) + '%',
        has_plotId: typeof window !== 'undefined' ? !!localStorage.getItem('agri_aquaguide_selected_field') : false,
        has_farmerId: typeof window !== 'undefined' ? !!localStorage.getItem('farmer_id') : false,
        data_keys: Object.keys(data || {})
      });
      
      // Always save to harvest readiness - whether healthy or treatment required
      try {
        // Get plotId and farmerId from multiple sources (using helper functions)
        const plotId = resolvePlotId();
        const farmerId = resolveFarmerId();

        if (plotId && farmerId) {
            // Fetch plot details
            let plotDetails = null;
            try {
              const plotResponse = await fetch(`${API_BASE}/plots?user_id=${encodeURIComponent(farmerId)}`, {
                headers: getFarmerHeaders(),
              });
              if (plotResponse.ok) {
                const plotsData = await plotResponse.json();
                plotDetails = plotsData.plots?.find((p: any) => p.id === plotId);
              }
            } catch (err) {
              console.warn('Failed to fetch plot details:', err);
            }

            // Calculate harvest readiness % based on confidence and health status
            // For healthy plants: higher readiness (confidence * 120%, min 60%, max 100%)
            // For plants requiring treatment: lower readiness (confidence * 80%, min 30%, max 90%)
            let harvestReadinessPercent: number;
            if (isHealthy) {
              // Healthy plants get higher readiness score (confidence * 1.2, min 60%, max 100%)
              harvestReadinessPercent = Math.min(100, Math.max(60, Math.round(confidence * 120)));
            } else {
              // Plants requiring treatment: lower readiness (confidence * 0.8, min 30%, max 90%)
              harvestReadinessPercent = Math.min(90, Math.max(30, Math.round(confidence * 80)));
            }

            // Get payload from cache (stored by useMemo)
            const currentPayload = queryClient.getQueryData<AnalysisPayload>(['nutridose-default-payload']) || defaultPayload;
            
            // Extract crop details from currentPayload (using type assertion for optional fields)
            const cropInfo = currentPayload?.crop_info as any;
            // Ensure crop type is not empty (required field)
            const cropType = (cropInfo?.species || searchParams?.get("crop") || 'Unknown Crop').trim();
            if (!cropType || cropType === '') {
              console.warn('⚠️ Crop type is missing, using default');
            }
            const cropStage = cropInfo?.current_stage || undefined;
            const cropVariety = cropInfo?.variety || searchParams?.get("variety") || undefined;

            // Prepare harvest readiness data (matching backend HarvestReadinessCreate schema)
            // Remove undefined values to avoid validation errors
            const cropDetails: any = {
              type: cropType,
            };
            if (cropStage && cropStage !== 'Unknown Stage') cropDetails.stage = cropStage;
            if (cropVariety && cropVariety !== 'Unknown Variety') cropDetails.variety = cropVariety;
            // Convert area to float if available
            if (plotDetails?.area?.value) {
              const areaValue = parseFloat(String(plotDetails.area.value));
              if (!isNaN(areaValue) && areaValue > 0) {
                cropDetails.area_acres = areaValue;
              }
            }
            // Ensure planting_date is in ISO format if provided
            if (currentPayload?.crop_info?.planting_date) {
              const plantingDate: any = currentPayload.crop_info.planting_date;
              // If it's already a string, use it; if it's a Date object, convert to ISO
              if (plantingDate instanceof Date) {
                cropDetails.planting_date = plantingDate.toISOString().split('T')[0]; // YYYY-MM-DD format
              } else if (typeof plantingDate === 'string') {
                cropDetails.planting_date = plantingDate;
              }
            }

            const landDetails: any = {};
            if (plotDetails?.name || plotDetails?.plot_name) landDetails.plot_name = plotDetails.name || plotDetails.plot_name;
            if (plotDetails?.location) landDetails.location = plotDetails.location;
            if (plotDetails?.area) landDetails.area = plotDetails.area;
            if (plotDetails?.soil_type) landDetails.soil_type = plotDetails.soil_type;

            const analysisData: any = {};
            if (data?.classification?.predicted_class) analysisData.predicted_class = data.classification.predicted_class;
            if (data?.detection) analysisData.detection = data.detection;
            if (data?.guidance) analysisData.guidance = data.guidance;

            // Validate required fields before creating payload
            if (!plotId || !farmerId) {
              console.error('❌ Cannot save harvest readiness: missing plotId or farmerId', {
                plotId: plotId || 'MISSING',
                farmerId: farmerId || 'MISSING'
              });
              return;
            }

            // Ensure UUIDs are strings (remove quotes if present)
            const cleanPlotId = typeof plotId === 'string' ? plotId.replace(/^["']|["']$/g, '') : String(plotId);
            const cleanFarmerId = typeof farmerId === 'string' ? farmerId.replace(/^["']|["']$/g, '') : String(farmerId);

            // Validate UUID format
            const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
            if (!uuidRegex.test(cleanPlotId)) {
              console.error('❌ Invalid plot_id format:', cleanPlotId);
              return;
            }
            if (!uuidRegex.test(cleanFarmerId)) {
              console.error('❌ Invalid farmer_id format:', cleanFarmerId);
              return;
            }

            // Ensure crop type is not empty
            if (!cropDetails.type || cropDetails.type.trim() === '') {
              console.error('❌ Crop type is required but missing');
              return;
            }

            const harvestReadinessData = {
              plot_id: cleanPlotId,
              farmer_id: cleanFarmerId,
              crop_details: cropDetails,
              land_details: Object.keys(landDetails).length > 0 ? landDetails : undefined,
              harvest_readiness_percent: harvestReadinessPercent,
              confidence_score: Math.round(confidence * 100),
              analysis_data: Object.keys(analysisData).length > 0 ? analysisData : undefined,
            };

            // Log the payload before sending for debugging
            console.log('📤 Sending harvest readiness data to API:', JSON.stringify(harvestReadinessData, null, 2));

            // Save to database via API
            try {
              const saveResponse = await fetch(`${API_BASE}/api/harvest-readiness/`, {
                method: 'POST',
                headers: {
                  ...getFarmerHeaders(),
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify(harvestReadinessData),
              });

              if (saveResponse.ok) {
                const savedData = await saveResponse.json();
                console.log('✅ Harvest readiness data saved to database:', savedData);
                console.log('📊 Saved details:', {
                  id: savedData.id,
                  plot_id: savedData.plot_id,
                  farmer_id: savedData.farmer_id,
                  predicted_class: predictedClass,
                  isHealthy,
                  confidence: Math.round(confidence * 100) + '%',
                  harvest_readiness: harvestReadinessPercent + '%',
                  analysis_timestamp: savedData.analysis_timestamp
                });
                
                // Store in cache with multiple keys for HarvestBot to read
                // Use both the cleaned plotId and the plot_id from saved data
                const savedPlotId = savedData.plot_id || plotId;
                if (savedPlotId) {
                  queryClient.setQueryData(['harvest-readiness', savedPlotId], savedData);
                }
                if (plotId && plotId !== savedPlotId) {
                  queryClient.setQueryData(['harvest-readiness', plotId], savedData);
                }
                queryClient.setQueryData(['harvest-readiness-latest'], savedData);
                
                // Invalidate queries to trigger refetch in HarvestBot
                queryClient.invalidateQueries({ queryKey: ['harvest-readiness'] });
                
                console.log('✅ Cache updated with harvest readiness data');
              } else {
                let errorText = '';
                let errorDetail = null;
                try {
                  // Try to read as JSON first
                  const contentType = saveResponse.headers.get('content-type') || '';
                  if (contentType.includes('application/json')) {
                    errorDetail = await saveResponse.json();
                    errorText = JSON.stringify(errorDetail, null, 2);
                  } else {
                    errorText = await saveResponse.text();
                    try {
                      errorDetail = JSON.parse(errorText);
                    } catch {
                      // Not JSON, keep as text
                    }
                  }
                } catch (err) {
                  errorText = `HTTP ${saveResponse.status}: ${saveResponse.statusText}`;
                  console.error('Error reading response:', err);
                }
                
                // Extract error message from various response formats
                let errorMessage = `HTTP ${saveResponse.status}: ${saveResponse.statusText}`;
                if (errorDetail) {
                  if (Array.isArray(errorDetail)) {
                    // Handle array of errors (e.g., Pydantic validation errors)
                    errorMessage = errorDetail.map((err, idx) => {
                      if (typeof err === 'string') return `[${idx}]: ${err}`;
                      const loc = err.loc ? ` (${err.loc.join('.')})` : '';
                      const msg = err.msg || err.detail || err.message || err.error || JSON.stringify(err);
                      return `[${idx}]${loc}: ${msg}`;
                    }).join('; ');
                  } else if (typeof errorDetail === 'object') {
                    // Handle object with various error properties
                    if (errorDetail.detail) {
                      // FastAPI validation errors often have detail as array
                      if (Array.isArray(errorDetail.detail)) {
                        errorMessage = errorDetail.detail.map((err: any, idx: number) => {
                          const loc = err.loc ? ` (${err.loc.join('.')})` : '';
                          const msg = err.msg || err.detail || JSON.stringify(err);
                          return `[${idx}]${loc}: ${msg}`;
                        }).join('; ');
                      } else {
                        errorMessage = String(errorDetail.detail);
                      }
                    } else {
                      errorMessage = errorDetail.message || 
                                    errorDetail.error || 
                                    (errorDetail.non_field_errors ? errorDetail.non_field_errors.join(', ') : null) ||
                                    errorText ||
                                    errorMessage;
                    }
                  } else if (typeof errorDetail === 'string') {
                    errorMessage = errorDetail;
                  }
                } else if (errorText) {
                  errorMessage = errorText;
                }
                
                console.error('⚠️ Failed to save harvest readiness to database:', errorMessage);
                console.error('📊 Response Status:', saveResponse.status, saveResponse.statusText);
                console.error('📊 Full Error Response:', JSON.stringify({ errorText, errorDetail }, null, 2));
                console.error('📊 Request Payload Sent:', JSON.stringify(harvestReadinessData, null, 2));
                console.error('📊 Endpoint:', `${API_BASE}/api/harvest-readiness/`);
                console.error('📊 Headers Sent:', JSON.stringify({
                  ...getFarmerHeaders(),
                  'Content-Type': 'application/json',
                }, null, 2));
                
                // Still store in cache as fallback with timestamp for HarvestBot to display
                // Add analysis_timestamp to match expected format
                const cacheData = {
                  ...harvestReadinessData,
                  id: `cache-${Date.now()}`,
                  analysis_timestamp: new Date().toISOString(),
                  created_at: new Date().toISOString(),
                  updated_at: new Date().toISOString()
                };
                
                if (plotId && cacheData) {
                  queryClient.setQueryData(['harvest-readiness', plotId], cacheData);
                  console.log('⚠️ Stored harvest readiness in cache as fallback (plotId:', plotId, ')');
                }
                if (cacheData) {
                  queryClient.setQueryData(['harvest-readiness-latest'], cacheData);
                  console.log('⚠️ Stored harvest readiness in cache as fallback (latest)');
                }
              }
            } catch (saveErr) {
              console.error('❌ Error saving harvest readiness to database:', saveErr);
              console.error('📊 Attempted data:', {
                plotId,
                farmerId,
                predicted_class: predictedClass,
                isHealthy,
                confidence: Math.round(confidence * 100) + '%',
                harvest_readiness: harvestReadinessPercent + '%',
                error: saveErr instanceof Error ? saveErr.message : String(saveErr)
              });
              
              // Still store in cache as fallback with timestamp for HarvestBot to display
              const cacheData = {
                ...harvestReadinessData,
                id: `cache-${Date.now()}`,
                analysis_timestamp: new Date().toISOString(),
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
              };
              
              if (plotId && cacheData) {
                queryClient.setQueryData(['harvest-readiness', plotId], cacheData);
                console.log('⚠️ Stored harvest readiness in cache as fallback after error (plotId:', plotId, ')');
              }
              if (cacheData) {
                queryClient.setQueryData(['harvest-readiness-latest'], cacheData);
                console.log('⚠️ Stored harvest readiness in cache as fallback after error (latest)');
              }
            }
        } else {
          // Values not found - provide helpful debugging information
          console.warn('⚠️ Cannot save harvest readiness: missing plotId or farmerId', {
            plotId: plotId || 'missing',
            farmerId: farmerId || 'missing',
            note: 'Please ensure you are logged in and have selected a plot/field',
            checked_sources: {
              localStorage_farmer_id: typeof window !== 'undefined' ? localStorage.getItem('farmer_id') : null,
              localStorage_plot_id: typeof window !== 'undefined' ? localStorage.getItem('agri_aquaguide_selected_field') : null,
              sessionStorage_farmer_id: typeof window !== 'undefined' ? sessionStorage.getItem('farmer_id') : null,
              sessionStorage_plot_id: typeof window !== 'undefined' ? sessionStorage.getItem('agri_aquaguide_selected_field') : null,
              url_params: typeof window !== 'undefined' ? {
                farmer_id: new URL(window.location.href).searchParams.get('farmer_id'),
                plot_id: new URL(window.location.href).searchParams.get('plot_id')
              } : null
            }
          });
        }
      } catch (err) {
        console.error('❌ Failed to store harvest readiness data:', err);
        console.error('📊 Error context:', {
          predicted_class: predictedClass,
          isHealthy,
          confidence: Math.round(confidence * 100) + '%'
        });
      }
    },
    onError: (err: Error) => {
      queryClient.setQueryData(['nutridose-analyzing-state'], false);
      setError(err.message || 'Failed to analyze image');
      console.error('Analysis error:', err);
    },
  });

  // Handle image/video upload
  const handleImageUpload = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file');
      return;
    }
    setError(null);
    queryClient.removeQueries({ queryKey: ['nutridose-uploaded-video'] });
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      queryClient.setQueryData(['nutridose-uploaded-image'], {
        file,
        preview: dataUrl,
      });
    };
    reader.readAsDataURL(file);
  }, [queryClient]);

  const handleVideoUpload = useCallback((file: File) => {
    if (!file.type.startsWith('video/')) {
      setError('Please select a valid video file');
      return;
    }
    setError(null);
    queryClient.removeQueries({ queryKey: ['nutridose-uploaded-image'] });
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      queryClient.setQueryData(['nutridose-uploaded-video'], {
        file,
        preview: dataUrl,
      });
    };
    reader.readAsDataURL(file);
  }, [queryClient]);

  const extractFrameFromVideo = (file: File, timeInSeconds: number): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      const video = document.createElement('video');
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      video.preload = 'metadata';
      video.src = URL.createObjectURL(file);
      video.onloadedmetadata = () => {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        video.currentTime = Math.min(timeInSeconds, Math.max(0, video.duration - 0.1));
      };
      video.onseeked = () => {
        try {
          ctx?.drawImage(video, 0, 0, canvas.width, canvas.height);
          canvas.toBlob((blob) => {
            URL.revokeObjectURL(video.src);
            if (blob) resolve(blob);
            else reject(new Error('Failed to extract frame'));
          }, 'image/jpeg');
        } catch (err) {
          URL.revokeObjectURL(video.src);
          reject(err as Error);
        }
      };
      video.onerror = () => {
        URL.revokeObjectURL(video.src);
        reject(new Error('Failed to load video'));
      };
    });
  };

  const handleMediaSelection = (file: File) => {
    // Clear NutriDose's own analysis cache (not CropShield's)
    queryClient.removeQueries({ queryKey: ['nutridose-analysis'] });
    queryClient.removeQueries({ queryKey: ['nutridose-summary'] });
    if (file.type.startsWith('image/')) {
      handleImageUpload(file);
    } else if (file.type.startsWith('video/')) {
      handleVideoUpload(file);
    } else {
      setError('Please select an image or video file');
    }
  };

  const handleGalleryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleMediaSelection(file);
  };

  const handleCaptureChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleMediaSelection(file);
  };

  const isIOS = () => {
    if (typeof navigator === 'undefined') return false;
    const ua = navigator.userAgent || '';
    const iOS = /iPad|iPhone|iPod/.test(ua);
    const iPadOS13Up = /Macintosh/.test(ua) && 'ontouchend' in document;
    return iOS || iPadOS13Up;
  };

  const onUploadClick = () => {
    const tryOpenCamera = async () => {
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('getUserMedia unavailable');
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: true,
        });
        mediaStreamRef.current = stream;
        if (liveVideoRef.current) {
          liveVideoRef.current.srcObject = stream;
        }
        setShowCamera(true);
      } catch {
        if (isIOS()) setShowCaptureChoice(true);
        else captureInputRef.current?.click();
      }
    };
    tryOpenCamera();
  };

  const analyzeImage = async () => {
    if (!uploadedImage) {
      setError('Please upload an image first');
      return;
    }
    try {
      await analyzeMutation.mutateAsync(uploadedImage);
    } catch (err) {
      console.error('Analysis error:', err);
    }
  };

  const analyzeVideo = async () => {
    if (!uploadedVideo) {
      setError('Please upload a video first');
      return;
    }
    setError(null);
    queryClient.setQueryData(['nutridose-analyzing-state'], true);
    try {
      const frameBlob = await extractFrameFromVideo(uploadedVideo, 1);
      const frameFile = new File([frameBlob], 'video-frame.jpg', { type: 'image/jpeg' });
      await analyzeMutation.mutateAsync(frameFile);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to analyze video');
    } finally {
      queryClient.setQueryData(['nutridose-analyzing-state'], false);
    }
  };

  const clearImage = () => {
    setError(null);
    queryClient.setQueryData(['nutridose-uploaded-image'], { file: null, preview: null });
    queryClient.setQueryData(['nutridose-uploaded-video'], { file: null, preview: null });
    // Clear NutriDose's own analysis cache (not CropShield's)
    queryClient.setQueryData(['nutridose-analysis'], null);
    queryClient.setQueryData(['nutridose-summary'], null);
    queryClient.setQueryData(['nutridose-analyzing-state'], false);
    if (galleryInputRef.current) galleryInputRef.current.value = '';
    if (captureInputRef.current) captureInputRef.current.value = '';
    if (captureImageInputRef.current) captureImageInputRef.current.value = '';
    if (captureVideoInputRef.current) captureVideoInputRef.current.value = '';
    if (videoRef.current) {
      try { videoRef.current.pause(); } catch {}
      videoRef.current.removeAttribute('src');
      videoRef.current.load();
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(t => t.stop());
      mediaStreamRef.current = null;
    }
    setShowCaptureChoice(false);
    setShowCamera(false);
  };

  // Ensure camera stream and attach to video; retry with relaxed constraints if needed
  const ensureCameraStream = async (force: boolean = false) => {
    try {
      const videoEl = liveVideoRef.current;
      if (!force && mediaStreamRef.current && mediaStreamRef.current.active) {
        if (videoEl && videoEl.srcObject !== mediaStreamRef.current) {
          videoEl.srcObject = mediaStreamRef.current as any;
          try { await videoEl.play(); } catch {}
        }
        return;
      }
      if (!navigator.mediaDevices?.getUserMedia) {
        setError('Camera not supported or blocked by browser');
        return;
      }
      const primary: MediaStreamConstraints = { video: { facingMode: { ideal: 'environment' } } } as any;
      const stream = await navigator.mediaDevices.getUserMedia(primary);
      mediaStreamRef.current = stream;
      if (videoEl) {
        videoEl.srcObject = stream as any;
        videoEl.onloadedmetadata = async () => { try { await videoEl.play(); } catch {} };
        try { await videoEl.play(); } catch {}
      }
      setError(null);
      cameraInitAttemptsRef.current = 0;
    } catch (err) {
      cameraInitAttemptsRef.current += 1;
      if (cameraInitAttemptsRef.current <= 2) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ video: true });
          mediaStreamRef.current = stream;
          const videoEl = liveVideoRef.current;
          if (videoEl) {
            videoEl.srcObject = stream as any;
            videoEl.onloadedmetadata = async () => { try { await videoEl.play(); } catch {} };
            try { await videoEl.play(); } catch {}
          }
          setError(null);
          return;
        } catch {}
      }
      setError('Failed to initialize camera. Check permissions and camera availability.');
    }
  };

  // Initialize or reattach stream when modal opens
  useEffect(() => {
    if (showCamera) {
      ensureCameraStream(false);
    } else {
      cameraInitAttemptsRef.current = 0;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showCamera]);

  // If tracks end unexpectedly while modal open, try to recover
  useEffect(() => {
    if (!showCamera || !mediaStreamRef.current) return;
    const stream = mediaStreamRef.current;
    const handleEnded = () => { ensureCameraStream(true); };
    stream.getTracks().forEach(t => t.addEventListener('ended', handleEnded));
    return () => {
      stream.getTracks().forEach(t => t.removeEventListener('ended', handleEnded));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showCamera, mediaStreamRef.current]);

  // Build payload dynamically from overrides, URL params, and CropShield data
  const defaultPayload: AnalysisPayload = useMemo(() => {
    const urlCrop = (searchParams?.get("crop") || "").toLowerCase().trim();
    const urlVariety = searchParams?.get("variety") || undefined;
    // Only pass defined overrides to avoid clearing required fields
  const cropOverrides: any = {};
  // Fallback to a sensible default species to ensure queries run
  const fallbackSpecies = urlCrop || "rice"; // Adjust if you prefer another default
  cropOverrides.species = fallbackSpecies;
    if (urlVariety) cropOverrides.variety = urlVariety;
    
    // Map AquaGuide weather forecast into NutriDose schema, if available
    const mappedWeather: Array<Record<string, any>> = (() => {
      try {
        const fc = aquaguideWeather?.forecast;
        if (!Array.isArray(fc)) return [];
        return fc.map((d: any) => ({
          date: d?.date || '',
          temperature_max: d?.temperature ?? d?.temp ?? 0,
          temperature_min: d?.temperature ?? d?.temp ?? 0,
          humidity: d?.humidity ?? 0,
          rainfall_mm: typeof d?.rainProbability === 'number' ? Math.round((d.rainProbability / 100) * 10) : 0,
          wind_speed_kmh: d?.windSpeed ?? 0,
          conditions: d?.summary || d?.forecast || 'Forecast'
        }));
      } catch {
        return [];
      }
    })();

    // Derive farm context enrichments from AquaGuide dashboard/schedules
    const farmCtxExtras = aquaguideDashboard ? {
      soil_moisture_percent: Math.round(aquaguideDashboard.soilMoisture ?? 0),
      soil_moisture_status: aquaguideDashboard.status || 'optimal',
      total_water_used_liters: aquaguideDashboard.totalWaterUsed ?? 0,
      water_efficiency_rate: aquaguideDashboard.efficiencyRate ?? 0,
      cost_savings_inr: aquaguideDashboard.costSavings ?? 0,
      aquaguide_field_id: selectedFieldId,
      irrigation_schedules: Array.isArray(aquaguideSchedules?.schedules) ? aquaguideSchedules.schedules : (Array.isArray(aquaguideSchedules) ? aquaguideSchedules : []),
    } : {};

    // Include CropShield context if available
    const context = {
      cropshieldAnalysis: cropshieldAnalysis || undefined,
      cropshieldSummary: cropshieldSummary || undefined,
      // AquaGuide context
      weatherForecast: mappedWeather,
      farmContext: farmCtxExtras,
    };
    
  // Provide a default planting_date to avoid schedule parsing issues
    const payload = getDefaultPayload({ 
      crop_info: { ...cropOverrides, planting_date: new Date().toISOString() } as any,
      soil_analysis: { ph: 6.8 } as any,
    } as any, context) as unknown as AnalysisPayload;
    
    // Debug: Log the final payload with CropShield context
    console.log('🔧 NutriDose payload with CropShield context:', {
      payload,
      hasCropShieldData: !!(cropshieldAnalysis || cropshieldSummary),
      farmContext: payload.farm_context
    });
    
    // Store payload in cache for access in mutation callbacks
    queryClient.setQueryData(['nutridose-default-payload'], payload);
    
    return payload;
  }, [searchParams, cropshieldAnalysis, cropshieldSummary, queryClient]);

  // React Query for comprehensive analysis
  const speciesChosen = !!(defaultPayload?.crop_info?.species && defaultPayload.crop_info.species.trim());
  const { data: analysisData, isLoading: analysisLoading, error: analysisError } = useQuery({
    queryKey: ['comprehensive-analysis', defaultPayload],
    queryFn: async () => {
      const a = await postComprehensiveAnalysis(defaultPayload);
      // Backend returns { success, analysis, input_data, metadata }
      const normAnalysis = (a && typeof a === 'object' && 'analysis' in a) ? (a as any).analysis : a;
      
      // Fallback: parse markdown if structured fields are missing
      if (normAnalysis && !normAnalysis.nutrient_recommendations && normAnalysis.llm_recommendations) {
        const parsed = {
          nutrient_recommendations: parseNutrientRecommendations(normAnalysis.llm_recommendations),
          fertilizer_plan: parseFertilizerPlan(normAnalysis.llm_recommendations),
          application_schedule: parseApplicationSchedule(normAnalysis.llm_recommendations),
          cost_analysis: parseCostBreakdown(normAnalysis.llm_recommendations)
        };
        Object.assign(normAnalysis, parsed);
      }
      
      return normAnalysis;
    },
  enabled: speciesChosen,
  staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes (renamed from cacheTime)
  });

  // React Query for fertilizer recommendations
  const { data: recommendationsData, isLoading: recommendationsLoading } = useQuery({
    queryKey: ['fertilizer-recommendations', defaultPayload],
    queryFn: async () => {
      const r = await postFertilizerRecommendations({ ...defaultPayload });
      // Backend returns { success, recommendations: {...}, input_data, metadata }
      const normRecs = (r && typeof r === 'object' && 'recommendations' in r) ? (r as any).recommendations : r;
      
      // Fallback: parse if structured fields missing
      if (normRecs && !normRecs.fertilizer_plan && normRecs.content) {
        const parsed = parseFertilizerPlan(normRecs.content);
        normRecs.fertilizer_plan = parsed;
      }
      
      return normRecs;
    },
  enabled: speciesChosen,
  staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });

  // React Query for application schedule (depends on recommendations)
  const { data: scheduleData, isLoading: scheduleLoading, error: scheduleError } = useQuery({
    queryKey: ['application-schedule', defaultPayload, recommendationsData],
    queryFn: async () => {
      try {
        const fertPlan = (recommendationsData as any)?.fertilizer_plan || (recommendationsData as any)?.plan || undefined;
        const s = await postApplicationSchedule({ 
          crop_info: defaultPayload.crop_info, 
          fertilizer_plan: fertPlan,
          environmental_factors: { weather_forecast: defaultPayload.weather_forecast }
        });
        return s?.schedule || s?.windows || s?.application_windows || s?.application_schedule || [];
      } catch (error) {
        console.error('❌ Schedule query error:', error);
        return []; // Return empty array on error
      }
    },
  enabled: speciesChosen && !!recommendationsData, // Only run when recommendations are available and species chosen
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    retry: 1, // Only retry once
  });

  // React Query for fertilizers list
  const { data: fertilizersData, isLoading: fertilizersLoading, error: fertilizersError } = useQuery({
    queryKey: ['fertilizers-list'],
    queryFn: async () => {
      const res = await fetch(`${FERTILIZER_API_PREFIX}`, { headers: getFarmerHeaders() });
      if (!res.ok) throw new Error(`Failed to load fertilizers: ${res.status}`);
      const j = await res.json();
      // Backend returns ProductsResponse { total, items, limit, offset }
      if (Array.isArray(j)) return j;
      if (j && typeof j === 'object') {
        if (Array.isArray((j as any).items)) return (j as any).items;
        if ((j as any).data) {
          const d = (j as any).data;
          if (Array.isArray(d)) return d;
          if (d && Array.isArray(d.items)) return d.items;
        }
      }
      return [];
    },
    staleTime: 10 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
  });

  // Normalize fertilizers data for UI
  const normalizedFertilizers = useMemo(() => {
    const items = Array.isArray(fertilizersData) ? fertilizersData : [];
    return items.map((f: any, idx: number) => ({
      id: f.id || idx,
      label: f.name || f.product_name || `Fertilizer ${idx + 1}`,
      value: String(f.id || idx),
    }));
  }, [fertilizersData]);

  // Order form state
  const [selectedFertilizerId, setSelectedFertilizerId] = useState<string | null>(null);
  const [orderQuantity, setOrderQuantity] = useState<string>('');
  const [deliveryDateChoice, setDeliveryDateChoice] = useState<string>('');
  const [orderNotes, setOrderNotes] = useState<string>('');
  const [orderFeedback, setOrderFeedback] = useState<string | null>(null);

  const selectedFertilizerLabel = useMemo(() => {
    if (!selectedFertilizerId) return null;
    return normalizedFertilizers.find(f => f.value === selectedFertilizerId)?.label || null;
  }, [selectedFertilizerId, normalizedFertilizers]);

  // React Query for cost analysis (depends on recommendations)
  const { data: costData, isLoading: costLoading, error: costError } = useQuery({
    queryKey: ['cost-analysis', recommendationsData],
    queryFn: async () => {
      try {
        const fertPlan = (recommendationsData as any)?.fertilizer_plan || (recommendationsData as any)?.plan;
        if (!fertPlan) {
          console.warn('⚠️ No fertilizer plan available for cost analysis');
          return null;
        }
        // Provide minimal farm_details to enrich backend cost analysis
        const fd = {
          species: defaultPayload.crop_info.species || undefined,
          current_stage: defaultPayload.crop_info.current_stage,
          planting_date: (defaultPayload.crop_info.planting_date
            ? new Date(defaultPayload.crop_info.planting_date).toISOString()
            : new Date().toISOString()).replace('Z', '+00:00'),
          target_yield: defaultPayload.crop_info.target_yield,
        };
        const c = await postCostAnalysis({ fertilizer_plan: fertPlan, farm_details: fd, user_preferences: {} });
        // Backend returns { success, cost_analysis: {...}, metadata }
        return (c && typeof c === 'object' && 'cost_analysis' in c) ? (c as any).cost_analysis : c;
      } catch (error) {
        console.error('❌ Cost analysis query error:', error);
        return null; // Return null on error
      }
    },
  enabled: speciesChosen && ( !!(recommendationsData as any)?.fertilizer_plan || !!(recommendationsData as any)?.plan ), // Only run when plan is available and species chosen
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    retry: 1, // Only retry once
  });

  // Aggregate loading and error states
  const loading = analysisLoading || recommendationsLoading || scheduleLoading || costLoading;
  const comprehensiveError = analysisError ? (analysisError as Error).message : null;
  
  // Use data from React Query
  const analysis = analysisData;
  const recommendations = recommendationsData;
  const schedule = scheduleData;
  const cost = costData;

  // Helpers to normalize server data to UI cards
  const nutrientRecommendations = useMemo(() => {
    try {
      const items: any[] = [];
      
      // Try structured fields first (from backend parser or analysis)
      const data = analysis || recommendations;
      let recs = data?.nutrient_recommendations || data?.recommendations || data?.nutrients || [];
      
      // If no structured data but we have markdown, parse it
      if (recs.length === 0 && data?.llm_recommendations) {
        recs = parseNutrientRecommendations(data.llm_recommendations);
      }
      
      for (const rec of recs) {
        // Support multiple shapes: {name,current,required,application,cost,timing,status}
        items.push({
          name: rec.name || rec.nutrient || rec.label || "Nutrient",
          telugu: rec.telugu || "",
          current: rec.current ?? rec.current_level ?? 0,
          required: rec.required ?? rec.target_level ?? 1,
          deficiency: typeof rec.deficiency === "number" ? rec.deficiency : Math.max((rec.required ?? 1) - (rec.current ?? 0), 0),
          application: rec.application || rec.product || rec.recommendation || "",
          cost: rec.cost ? `₹${rec.cost}` : (rec.price ? `₹${rec.price}` : ""),
          timing: rec.timing || rec.window || rec.stage_window || "",
          status: rec.status || "moderate",
        });
      }
      return items;
    } catch {
      return [];
    }
  }, [analysis, recommendations]);

  const applicationSchedule = useMemo(() => {
    try {
      // Try direct schedule field first
      let windows = schedule || [];
      
      // Try nested fields if not found
      if (!Array.isArray(windows) || windows.length === 0) {
        const data = analysis || recommendations;
        windows = data?.application_schedule || data?.schedule || data?.application_windows || data?.windows || [];
      }
      
      // If still no schedule but we have fertilizer plan, generate it
      if ((!Array.isArray(windows) || windows.length === 0) && (analysis?.fertilizer_plan || recommendations?.fertilizer_plan)) {
        const plan = analysis?.fertilizer_plan || recommendations?.fertilizer_plan;
        windows = parseApplicationSchedule('', plan);
      }
      
      return (windows as any[]).map((w, idx) => ({
        week: w?.week || idx + 1,
        action: w?.title || w?.action || w?.method || "Application",
        status: w?.status || "scheduled",
        date: w?.optimal_date || w?.date || w?.window || "",
        type: (w?.application_type || w?.type || "").toString().toLowerCase(),
        stage: w?.stage || w?.growth_stage || "",
        weather: w?.weather || w?.weather_conditions || "",
        notes: w?.notes || w?.details || "",
      }));
    } catch {
      return [];
    }
  }, [schedule, analysis, recommendations]);

  // Dynamic vendor data extracted from backend recommendations
  const nutrientVendors = useMemo(() => {
    try {
      // Extract vendor recommendations from analysis/recommendations
      const data = recommendations || analysis;
      const vendors = data?.vendors || data?.suppliers || data?.marketplace || [];
      
      if (vendors.length > 0) {
        return vendors.map((vendor: any, index: number) => ({
          name: vendor.name || vendor.supplier_name || `Vendor ${index + 1}`,
          distance: vendor.distance || vendor.location_distance || "Unknown distance",
          rating: vendor.rating || vendor.score || 4.5,
          speciality: vendor.speciality || vendor.expertise || vendor.category || "General Fertilizers",
          phone: vendor.phone || vendor.contact || "+91 98765 43210",
          services: vendor.services || vendor.offerings || ["Fertilizer Supply", "Consultation"],
          price: vendor.price || vendor.rate || "Contact for pricing",
          availability: vendor.availability || vendor.stock_status || "Available",
          sla: vendor.sla || vendor.delivery_time || "Contact for details",
          certifications: vendor.certifications || vendor.licenses || ["Licensed"],
          experience: vendor.experience || vendor.years_in_business || "Established"
        }));
      }
      
      // If no vendors in backend response, return empty array to show "No vendors found"
      return [];
    } catch {
      return [];
    }
  }, [analysis, recommendations]);

  const weatherImpact = useMemo(() => {
    const w = analysis?.weather || analysis?.weather_forecast?.[0] || {};
    return {
      temperature: w.temperature ?? 0,
      humidity: w.humidity ?? 0,
      windSpeed: w.wind_speed ?? w.windSpeed ?? 0,
      rainfall: w.rain ?? w.rainfall ?? 0,
      uv: w.uv ?? "",
      forecast: w.summary || w.forecast || "",
    };
  }, [analysis]);

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'urgent': return 'destructive';
      case 'moderate': return 'default';
      case 'low': return 'secondary';
      default: return 'outline';
    }
  };

  // ---------------- Orders integration ----------------
  // Build headers and helper
  const placeOrder = async (order: {
    items: Array<{ product_name: string; quantity_kg: number; application_method?: string }>;
    delivery_date?: string;
    delivery_address?: string;
    notes?: string;
  }) => {
    // Attach farmer_id from header if available (server can also infer)
    let farmerId: string | undefined;
    try {
      if (typeof window !== 'undefined') {
        const fid = localStorage.getItem('farmer_id');
        const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
        if (fid && uuidRe.test(fid)) farmerId = fid;
      }
    } catch {}

    const payload: any = {
      farm_id: 1, // If you have actual farm id, replace here
      farmer_id: farmerId,
      items: order.items.map(i => ({
        product_name: i.product_name,
        quantity_kg: Number(i.quantity_kg) || 0,
        application_method: i.application_method || 'mixed',
      })),
    };
    if (order.delivery_date) {
      payload.delivery_date = new Date(order.delivery_date).toISOString().replace('Z', '+00:00');
    }
    if (order.delivery_address) payload.delivery_address = order.delivery_address;
    if (order.notes) payload.notes = order.notes;

    const res = await fetch(`${API_BASE}/orders`, {
      method: 'POST',
      headers: getFarmerHeaders(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      let detail: any = undefined;
      try { detail = await res.json(); } catch { try { detail = await res.text(); } catch {} }
      throw new Error(typeof detail === 'string' ? detail : (detail?.detail || `Order failed: ${res.status}`));
    }
    return res.json();
  };

  // Mutation for placing order
  const orderMutation = useMutation({
    mutationFn: placeOrder,
    onSuccess: async () => {
      // Refresh recent orders on success
      await queryClient.invalidateQueries({ queryKey: ['recent-orders'] });
    },
  });

  // Recent orders query
  const { data: recentOrdersData, isLoading: recentOrdersLoading } = useQuery({
    queryKey: ['recent-orders'],
    queryFn: async () => {
      // Use existing quick-actions endpoint from backend nutrient service
      const res = await fetch(`${API_BASE}/quick-actions/orders`, { headers: getFarmerHeaders() });
      if (!res.ok) throw new Error(`Failed to load recent orders: ${res.status}`);
      const j = await res.json();
      return (j && typeof j === 'object' && 'data' in j) ? (j as any).data : j;
    },
    staleTime: 60_000,
  });

  // Helpers for dynamic rendering of guidance fields from LLM without hardcoded labels
  const formatLabel = (key: string) =>
    key.replace(/[_-]+/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase());
  const renderBufferZone = (bufferZone: any) => {
    if (!bufferZone) return null;
    if (typeof bufferZone === 'string') {
      return (
        <div className="text-xs">
          <p className="font-semibold">{bufferZone}</p>
          <p className="text-muted-foreground">Source: LLM guidance</p>
        </div>
      );
    }
    if (Array.isArray(bufferZone)) {
      return (
        <div className="space-y-1 text-xs">
          {bufferZone.map((item: any, idx: number) => (
            <div key={idx} className="flex items-center gap-2">
              <CheckCircle className="w-3 h-3 text-success" />
              <span>{typeof item === 'string' ? item : JSON.stringify(item)}</span>
            </div>
          ))}
          <p className="text-[10px] text-muted-foreground">Source: LLM guidance</p>
        </div>
      );
    }
    if (typeof bufferZone === 'object') {
      const entries = Object.entries(bufferZone as Record<string, any>);
      return (
        <div className="space-y-1 text-xs">
          {entries.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4">
              <span>{formatLabel(k)}:</span>
              <span className="font-semibold">{typeof v === 'string' ? v : JSON.stringify(v)}</span>
            </div>
          ))}
          <p className="text-[10px] text-muted-foreground">Source: LLM guidance</p>
        </div>
      );
    }
    return null;
  };

  // Parse LLM buffer zone guidance into labeled segments for fixed columns
  const extractBufferSegments = (bufferZone: any) => {
    const result: { water?: string; neighbor?: string; residential?: string; extras: Array<{ label: string; value: string }> } = { extras: [] };
    const toText = (v: any) => (typeof v === 'string' ? v : JSON.stringify(v));
    const assignByKey = (key: string, v: any) => {
      const k = key.toLowerCase();
      if (/water|source|river|canal|pond|stream|lake/.test(k)) {
        result.water = toText(v);
      } else if (/neighbor|neighbour|adjacent|nearby|non[-_ ]?target|crop|boundary|drift/.test(k)) {
        result.neighbor = toText(v);
      } else if (/residential|home|house|dwelling|habitation|school|settlement|human/.test(k)) {
        result.residential = toText(v);
      } else {
        result.extras.push({ label: formatLabel(key), value: toText(v) });
      }
    };
    const assignByText = (text: string) => {
      const t = text.toLowerCase();
      let matched = false;
      if (/water|river|canal|pond|stream|lake/.test(t)) {
        result.water = text;
        matched = true;
      }
      if (/neighbor|neighbour|adjacent|non[-_ ]?target|crop|boundary|drift/.test(t)) {
        result.neighbor = text;
        matched = true;
      }
      if (/residential|home|house|dwelling|habitation|school|settlement|human/.test(t)) {
        result.residential = text;
        matched = true;
      }
      if (!matched) result.extras.push({ label: 'Guidance', value: text });
    };

    if (!bufferZone) return result;
    if (typeof bufferZone === 'string') {
      assignByText(bufferZone);
      return result;
    }
    if (Array.isArray(bufferZone)) {
      for (const item of bufferZone) {
        if (typeof item === 'string') assignByText(item);
        else if (item && typeof item === 'object') {
          for (const [k, v] of Object.entries(item)) assignByKey(k, v);
        } else {
          result.extras.push({ label: 'Guidance', value: toText(item) });
        }
      }
      return result;
    }
    if (typeof bufferZone === 'object') {
      for (const [k, v] of Object.entries(bufferZone)) assignByKey(k, v);
      return result;
    }
    return result;
  };

  const stripMarkdownArtifacts = (text?: string, preserveLineBreaks: boolean = false) => {
    if (!text) return '';
    const normalized = text.replace(/\r/g, '');
    const withoutBullets = normalized.replace(/(\r?\n)?\s*[*-]\s+/g, '\n');
    const withoutBold = withoutBullets
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/\*(.*?)\*/g, '$1');
    const withoutStar = withoutBold.replace(/\*/g, '');
    const cleaned = preserveLineBreaks ? withoutStar : withoutStar.replace(/\s+/g, ' ');
    return cleaned.trim();
  };

  const formatInlineLLMText = (text?: string) => stripMarkdownArtifacts(text, false);
  const formatBlockLLMText = (text?: string) => stripMarkdownArtifacts(text, true);

  return (
    <div className="min-h-screen field-gradient">
      <AgriChatAgent />
      <AgriAIPilotSidePeek
        agentType="NutriDose" 
        agentName="NutriDose"
        agentNameTelugu="పోషకాహార మోతాదు"
        services={nutriDoseServices}
      />
         

      <div className="max-w-7xl mx-auto px-1 py-2">
        {/* CropShield Integration Badge */}
        {(cropshieldAnalysis || cropshieldSummary) && (
          <div className="mb-4 p-3 bg-success/10 border border-success/30 rounded-lg flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-success" />
            <div className="flex-1">
              <p className="font-semibold text-success">CropShield Data Integrated</p>
              <p className="text-xs text-muted-foreground">
                Analysis includes pest/disease detection from CropShield: {
                  String((cropshieldSummary as any)?.predicted_class || 
                  (cropshieldAnalysis as any)?.detection?.diagnosis || 
                  'Issue detected')
                } ({Math.round(((cropshieldSummary as any)?.confidence || 0) * 100)}% confidence)
              </p>
            </div>
          </div>
        )}

        <Tabs defaultValue="nutrition" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="nutrition">Nutrition Analysis</TabsTrigger>
            <TabsTrigger value="plans">Application Plans</TabsTrigger>
            <TabsTrigger value="marketplace">Vendor Marketplace</TabsTrigger>
            <TabsTrigger value="monitoring">Progress Monitoring</TabsTrigger>
          </TabsList>

          <TabsContent value="nutrition" className="space-y-6 mt-6">
            {loading && (
              <div className="p-3 text-sm rounded border border-primary/20 bg-primary/5">Loading nutrient analysis…</div>
            )}
            {comprehensiveError && (
              <div className="p-3 text-sm rounded border border-destructive/20 bg-destructive/5 text-destructive">{comprehensiveError}</div>
            )}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 space-y-6">
                <Card className="agri-card">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <TrendingUp className="w-5 h-5 text-primary" />
                      Nutrient Requirements Analysis
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {/* Weather Impact */}
                    <div className="mb-6 p-4 bg-gradient-field rounded-lg border border-primary/20">
                      <h4 className="font-semibold mb-3 flex items-center gap-2">
                        <ThermometerSun className="w-4 h-4" />
                        Weather Impact on Nutrition
                      </h4>
                      <div className="grid grid-cols-4 gap-4 text-sm">
                        <div className="text-center">
                          <ThermometerSun className="w-6 h-6 mx-auto mb-1 text-primary" />
                          <p className="font-semibold">{weatherImpact.temperature}°C</p>
                          <p className="text-xs text-muted-foreground">Temperature</p>
                        </div>
                        <div className="text-center">
                          <Droplets className="w-6 h-6 mx-auto mb-1 text-blue-500" />
                          <p className="font-semibold">{weatherImpact.humidity}%</p>
                          <p className="text-xs text-muted-foreground">Humidity</p>
                        </div>
                        <div className="text-center">
                          <Wind className="w-6 h-6 mx-auto mb-1 text-green-500" />
                          <p className="font-semibold">{weatherImpact.windSpeed} km/h</p>
                          <p className="text-xs text-muted-foreground">Wind Speed</p>
                        </div>
                        <div className="text-center">
                          <CloudRain className="w-6 h-6 mx-auto mb-1 text-blue-600" />
                          <p className="font-semibold">{weatherImpact.rainfall}mm</p>
                          <p className="text-xs text-muted-foreground">Recent Rain</p>
                        </div>
                      </div>
                      <p className="text-sm mt-3 font-medium text-center text-success">{weatherImpact.forecast}</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {nutrientRecommendations.map((nutrient: any, index: number) => (
                        <div key={index} className="p-4 border border-border rounded-lg bg-muted/30">
                          <div className="flex justify-between items-center mb-3">
                            <div>
                              <h3 className="font-semibold">{nutrient.name}</h3>
                              <p className="text-sm text-accent font-medium">{nutrient.telugu}</p>
                            </div>
                            <Badge variant={getStatusColor(nutrient.status)}>
                              {nutrient.status}
                            </Badge>
                          </div>
                          <div className="space-y-3">
                            <div className="flex justify-between text-sm">
                              <span>Current: {nutrient.current}</span>
                              <span>Required: {nutrient.required}</span>
                            </div>
                            <Progress 
                              value={(nutrient.current / nutrient.required) * 100} 
                              className="h-2"
                            />
                            <div className="text-xs text-destructive font-semibold">
                              Deficiency: {nutrient.deficiency}
                            </div>
                            <div className="p-3 bg-gradient-field rounded border border-primary/20">
                              <p className="font-semibold text-sm">{nutrient.application}</p>
                              <div className="flex justify-between text-xs mt-1">
                                <span>Cost: {nutrient.cost}</span>
                                <span>Apply: {nutrient.timing}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card className="agri-card">
                  <CardHeader>
                    <CardTitle>Smart Recommendations | స్మార్ట్ సిఫార్సులు</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="p-4 bg-primary/10 rounded-lg border border-primary/20">
                        <h4 className="font-semibold text-primary mb-2 flex items-center gap-2">
                          <Zap className="w-4 h-4" />
                          AI-Powered Nutrition Recipe
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                          <div>
                            <p className="text-muted-foreground">Crop Stage</p>
                            <p className="font-semibold">
                              {analysis?.crop_stage || analysis?.growth_stage || defaultPayload.growth_stage} 
                              ({defaultPayload.crop_info.planting_date ? 
                                Math.floor((new Date().getTime() - new Date(defaultPayload.crop_info.planting_date).getTime()) / (1000 * 60 * 60 * 24 * 7)) : 
                                0} weeks)
                            </p>
                          </div>
                          <div>
                            <p className="text-muted-foreground">Weather Suitability</p>
                            <p className={`font-semibold ${
                              (weatherImpact.rainfall < 5 && weatherImpact.windSpeed < 15) ? 'text-success' : 
                              'text-warning'
                            }`}>
                              {(weatherImpact.rainfall < 5 && weatherImpact.windSpeed < 15) ? 'Excellent' : 'Moderate'}
                            </p>
                          </div>
                          <div>
                            <p className="text-muted-foreground">Recommended Action</p>
                            <p className="font-semibold">
                              {formatInlineLLMText(
                                analysis?.recommended_action || recommendations?.primary_recommendation
                              ) || "Apply as per schedule"}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Dynamic fertilizer applications from backend */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {(() => {
                          // Try to get fertilizer plan from multiple sources
                          const plan = recommendations?.fertilizer_plan || 
                                       analysis?.fertilizer_plan || 
                                       (recommendations?.content && parseFertilizerPlan(recommendations.content)) ||
                                       (analysis?.llm_recommendations && parseFertilizerPlan(analysis.llm_recommendations)) ||
                                       [];
                          
                          if (Array.isArray(plan) && plan.length === 0 && (analysis?.llm_recommendations || recommendations?.content)) {
                            return (
                              <div className="md:col-span-2 p-4 bg-muted/30 rounded-lg border border-dashed">
                                <p className="text-sm text-muted-foreground">Using raw LLM plan (parser fallback)</p>
                                <pre className="text-xs whitespace-pre-wrap mt-2 max-h-64 overflow-auto">
                                  {formatBlockLLMText(analysis?.llm_recommendations || recommendations?.content)}
                                </pre>
                              </div>
                            );
                          }

                          return (plan as any[]).slice(0, 2).map((planItem: any, index: number) => (
                          <div key={index} className={`p-4 rounded-lg border ${
                            planItem.type === 'basal' ? 'bg-success/10 border-success/20' : 'bg-warning/10 border-warning/20'
                          }`}>
                            <h4 className={`font-semibold mb-2 ${
                              planItem.type === 'basal' ? 'text-success' : 'text-warning'
                            }`}>
                              {planItem.application_type || planItem.type || `Application ${index + 1}`}
                            </h4>
                            <div className="space-y-2 text-sm">
                              <div className="flex justify-between">
                                <span>{planItem.product_name || 'Product'}:</span>
                                <span className="font-semibold">{planItem.application_rate || planItem.rate || 'As needed'}</span>
                              </div>
                              <div className="flex justify-between">
                                <span>Timing:</span>
                                <span className="font-semibold">{planItem.timing || planItem.application_timing || 'As scheduled'}</span>
                              </div>
                              <div className="flex justify-between">
                                <span>Method:</span>
                                <span className="font-semibold">{planItem.application_method || planItem.method || 'Standard'}</span>
                              </div>
                            </div>
                          </div>
                        ));
                        })() || (
                          // Fallback if no fertilizer plan available
                          <div className="md:col-span-2 p-4 bg-muted/30 rounded-lg text-center">
                            <p className="text-muted-foreground">Detailed fertilizer plan will appear after analysis</p>
                          </div>
                        )}
                      </div>

                      <div className="p-3 bg-info/10 rounded border border-info/20">
                        <h4 className="font-semibold text-sm mb-2 flex items-center gap-2">
                          <ShieldCheck className="w-4 h-4" />
                          Safety Guidelines
                        </h4>
                        <div className="space-y-1 text-xs">
                          {defaultPayload?.farm_context?.recommended_safety_period && (
                            <div className="flex items-center gap-2 mb-1">
                              <CheckCircle className="w-3 h-3 text-success" />
                              <span>Preharvest Interval (PHI): {defaultPayload.farm_context.recommended_safety_period}</span>
                            </div>
                          )}
                          {analysis?.safety_guidelines?.map((guideline: string, index: number) => (
                            <div key={index} className="flex items-center gap-2">
                              <CheckCircle className="w-3 h-3 text-success" />
                              <span>{formatInlineLLMText(guideline)}</span>
                            </div>
                          )) || recommendations?.safety_recommendations?.map((guideline: string, index: number) => (
                            <div key={index} className="flex items-center gap-2">
                              <CheckCircle className="w-3 h-3 text-success" />
                              <span>{formatInlineLLMText(guideline)}</span>
                            </div>
                          )) || (
                            // Default safety guidelines if none provided by backend
                            <>
                              <div className="flex items-center gap-2">
                                <CheckCircle className="w-3 h-3 text-success" />
                                <span>Apply during suitable weather conditions (wind &lt; {15} km/h)</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <CheckCircle className="w-3 h-3 text-success" />
                                <span>Follow recommended buffer zones from water sources</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <CheckCircle className="w-3 h-3 text-success" />
                                <span>Use protective equipment during application</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <CheckCircle className="w-3 h-3 text-success" />
                                <span>Store fertilizers in dry, secure locations</span>
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Nutrition Progress */}
              <div className="space-y-6">
                <Card className="agri-card">
                  <CardHeader>
                    <CardTitle>Nutrition Progress</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="text-center p-4 bg-gradient-field rounded-lg border border-primary/20">
                        <div className="text-3xl font-bold text-primary">
                          {Math.round((analysis?.overall_score ?? analysis?.score ?? analysis?.health_score ?? 0) * 100)}%
                        </div>
                        <p className="text-sm font-semibold">Overall Nutrition Score</p>
                        <p className="text-xs text-muted-foreground">
                          {formatInlineLLMText(analysis?.summary || analysis?.assessment) || "Analysis completed"}
                        </p>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-3">
                        <div className="text-center p-3 bg-success/10 rounded-lg">
                          <p className="text-lg font-bold text-success">
                            {applicationSchedule.filter(s => s.status === 'completed').length}/{applicationSchedule.length}
                          </p>
                          <p className="text-xs">Applications Done</p>
                        </div>
                        <div className="text-center p-3 bg-warning/10 rounded-lg">
                          <p className="text-lg font-bold text-warning">
                            {cost?.total_cost ? `₹${Math.round(cost.total_cost)}` : 
                             cost?.cost_estimate ? `₹${Math.round(cost.cost_estimate)}` : 
                             recommendations?.total_cost ? `₹${Math.round(recommendations.total_cost)}` : 
                             "Calculating..."}
                          </p>
                          <p className="text-xs">Total Investment</p>
                        </div>
                      </div>

                      <div className="space-y-3">
                        <h4 className="font-semibold text-sm">Nutrient Levels</h4>
                        <div className="space-y-2">
                          <div className="flex justify-between items-center">
                            <span className="text-sm">Nitrogen</span>
                            <div className="flex items-center gap-2">
                              {(() => {
                                const val = analysis?.levels?.nitrogen ?? analysis?.nutrient_levels?.nitrogen;
                                const pct = typeof val === 'number' ? Math.round(Math.max(0, Math.min(1, val)) * 100) : null;
                                return (
                                  <>
                                    <Progress value={pct ?? 0} className="w-16 h-2" />
                                    <span className="text-xs font-semibold">{pct !== null ? `${pct}%` : 'N/A'}</span>
                                  </>
                                );
                              })()}
                            </div>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-sm">Phosphorus</span>
                            <div className="flex items-center gap-2">
                              {(() => {
                                const val = analysis?.levels?.phosphorus ?? analysis?.nutrient_levels?.phosphorus;
                                const pct = typeof val === 'number' ? Math.round(Math.max(0, Math.min(1, val)) * 100) : null;
                                return (
                                  <>
                                    <Progress value={pct ?? 0} className="w-16 h-2" />
                                    <span className="text-xs font-semibold">{pct !== null ? `${pct}%` : 'N/A'}</span>
                                  </>
                                );
                              })()}
                            </div>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-sm">Potassium</span>
                            <div className="flex items-center gap-2">
                              {(() => {
                                const val = analysis?.levels?.potassium ?? analysis?.nutrient_levels?.potassium;
                                const pct = typeof val === 'number' ? Math.round(Math.max(0, Math.min(1, val)) * 100) : null;
                                return (
                                  <>
                                    <Progress value={pct ?? 0} className="w-16 h-2" />
                                    <span className="text-xs font-semibold">{pct !== null ? `${pct}%` : 'N/A'}</span>
                                  </>
                                );
                              })()}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="agri-card">
                  <CardHeader>
                    <CardTitle>Quick Actions</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <Button
                        className="w-full agri-button-primary"
                        disabled={loading || !recommendations}
                      >
                        <Package className="w-4 h-4 mr-2" />
                        Order Fertilizers
                      </Button>
                      
                      <Button
                        className="w-full agri-button-secondary"
                        disabled={loading || !recommendations}
                      >
                        <Calendar className="w-4 h-4 mr-2" />
                        Schedule Application
                      </Button>
                      
                      <Button className="w-full" variant="outline">
                        <TrendingUp className="w-4 h-4 mr-2" />
                        Get Soil Test
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="plans" className="space-y-6 mt-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <Card className="agri-card">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-primary" />
                    Application Schedule | అప్లికేషన్ షెడ్యూల్
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {applicationSchedule.map((item, index) => (
                      <div key={index} className={`p-4 rounded-lg border ${
                        item.status === 'completed' 
                          ? 'bg-success/10 border-success/20' 
                          : item.status === 'scheduled'
                          ? 'bg-primary/10 border-primary/20'
                          : 'bg-muted border-border'
                      }`}>
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex items-center gap-4">
                            {item.status === 'completed' ? (
                              <CheckCircle className="w-5 h-5 text-success" />
                            ) : (
                              <div className={`w-5 h-5 rounded-full border-2 ${
                                item.status === 'scheduled' ? 'border-primary' : 'border-muted-foreground'
                              }`} />
                            )}
                            <div>
                              <p className="font-semibold">Week {item.week} - {item.stage}</p>
                              <p className="text-sm text-muted-foreground">{item.action}</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-semibold">{item.date}</p>
                            <Badge 
                              variant={
                                item.status === 'completed' ? 'default' :
                                item.status === 'scheduled' ? 'secondary' : 'outline'
                              }
                              className="text-xs"
                            >
                              {item.status}
                            </Badge>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <p className="text-muted-foreground">Application Type</p>
                            <Badge variant="outline" className="text-xs">
                              {item.type}
                            </Badge>
                          </div>
                          <div>
                            <p className="text-muted-foreground">Weather Status</p>
                            <p className="font-semibold">{item.weather}</p>
                          </div>
                        </div>

                        <div className="mt-3 p-2 bg-info/10 rounded border border-info/20">
                          <p className="text-xs text-info">{item.notes}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card className="agri-card">
                <CardHeader>
                  <CardTitle>Stage-Aligned Nutrition | దశ-సమన్వితమైన పోషణ</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="p-4 bg-gradient-field rounded-lg border border-primary/20">
                      <h4 className="font-semibold mb-3 flex items-center gap-2">
                        <Leaf className="w-4 h-4" />
                        Current Crop Stage: {analysis?.crop_stage || analysis?.growth_stage || defaultPayload.crop_info.current_stage || "Unknown"}
                      </h4>
                      <div className="grid grid-cols-2 gap-3 text-sm">
                        <div>
                          <p className="text-muted-foreground">Days After Sowing</p>
                          <p className="font-semibold">
                            {analysis?.days_after_sowing || 
                             (defaultPayload.crop_info.planting_date ? 
                               Math.floor((new Date().getTime() - new Date(defaultPayload.crop_info.planting_date).getTime()) / (1000 * 60 * 60 * 24)) : 
                               "Unknown")} days
                          </p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Stage Duration</p>
                          <p className="font-semibold">{analysis?.stage_duration || "Ongoing"}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Primary Need</p>
                          <p className="font-semibold">
                            {analysis?.primary_nutrients || 
                             defaultPayload.deficiencies.join(" + ") || 
                             "Balanced nutrition"}
                          </p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Next Stage</p>
                          <p className="font-semibold">{analysis?.next_stage || "Development continues"}</p>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <h4 className="font-semibold">Recommended Protocol</h4>
                      
                      {/* Dynamic protocol from backend recommendations */}
                      {recommendations?.fertilizer_plan?.map((plan: any, index: number) => (
                        <div key={index} className={`p-3 rounded-lg border ${
                          plan.type === 'basal' ? 'bg-success/10 border-success/20' : 
                          plan.type === 'foliar' ? 'bg-info/10 border-info/20' : 
                          'bg-warning/10 border-warning/20'
                        }`}>
                          <h5 className={`font-semibold mb-2 ${
                            plan.type === 'basal' ? 'text-success' : 
                            plan.type === 'foliar' ? 'text-info' : 
                            'text-warning'
                          }`}>
                            {plan.application_type || plan.type || 'Application'}
                          </h5>
                          <div className="space-y-2 text-sm">
                            <div className="flex justify-between">
                              <span>{plan.product_name || plan.fertilizer || 'Product'}:</span>
                              <span className="font-semibold">{plan.application_rate || plan.rate || 'As needed'}</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Application Time:</span>
                              <span className="font-semibold">{plan.timing || plan.application_timing || 'As scheduled'}</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Method:</span>
                              <span className="font-semibold">{plan.application_method || plan.method || 'Standard application'}</span>
                            </div>
                          </div>
                        </div>
                      )) || (
                        // Fallback if no specific fertilizer plan in response
                        <div className="p-3 bg-primary/10 rounded-lg border border-primary/20">
                          <p className="text-sm text-muted-foreground">
                            {formatBlockLLMText(
                              analysis?.recommendations_summary || recommendations?.summary
                            ) || "No specific protocol available. Please refresh analysis."}
                          </p>
                        </div>
                      )}

                    </div>

                    <div className="p-3 bg-destructive/10 rounded border border-destructive/20">
                      <h4 className="font-semibold text-sm mb-2 flex items-center gap-2">
                        <Target className="w-4 h-4" />
                        Buffer Zone Requirements
                      </h4>
                      {(() => {
                        const bz = defaultPayload?.farm_context?.cropshield_guidance?.buffer_zone ??
                                   defaultPayload?.farm_context?.recommended_buffer_zone;
                        if (!bz) {
                          return <p className="text-xs text-muted-foreground">Buffer zone guidance will appear when available.</p>;
                        }
                        const seg = extractBufferSegments(bz);
                        return (
                          <div className="space-y-2">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                              <div>
                                <p className="text-muted-foreground">Water sources</p>
                                <p className="font-semibold break-words">{seg.water || '—'}</p>
                              </div>
                              <div>
                                <p className="text-muted-foreground">Neighboring crops</p>
                                <p className="font-semibold break-words">{seg.neighbor || '—'}</p>
                              </div>
                              <div>
                                <p className="text-muted-foreground">Residential areas</p>
                                <p className="font-semibold break-words">{seg.residential || '—'}</p>
                              </div>
                            </div>
                            {seg.extras.length > 0 && (
                              <div className="text-[11px] space-y-1">
                                {seg.extras.map((e, i) => (
                                  <div key={`${e.label}-${i}`} className="flex items-center gap-2">
                                    <CheckCircle className="w-3 h-3 text-success" />
                                    <span><span className="text-muted-foreground">{e.label}:</span> {e.value}</span>
                                  </div>
                                ))}
                              </div>
                            )}
                            <p className="text-[10px] text-muted-foreground">Source: LLM guidance</p>
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="marketplace" className="space-y-6 mt-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2">
                <Card className="agri-card">
                  <CardHeader>
                    <CardTitle>Fertilizer Marketplace | ఎరువుల మార్కెట్‌ప్లేస్</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {nutrientVendors.length > 0 ? nutrientVendors.map((vendor: any, index: number) => (
                        <div key={index} className="p-4 border border-border rounded-lg hover:shadow-md transition-shadow">
                          <div className="flex justify-between items-start mb-3">
                            <div>
                              <h4 className="font-semibold">{vendor.name}</h4>
                              <div className="flex items-center gap-2 mt-1">
                                <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                                <span className="text-sm">{vendor.rating}</span>
                                <Badge variant="outline">{vendor.experience}</Badge>
                                <MapPin className="w-3 h-3 text-muted-foreground" />
                                <span className="text-xs text-muted-foreground">{vendor.distance}</span>
                              </div>
                              <p className="text-sm text-muted-foreground mt-1">{vendor.speciality}</p>
                            </div>
                            <div className="text-right">
                              <p className="font-bold text-primary">{vendor.price}</p>
                              <Badge className={vendor.availability === 'In Stock' ? 'bg-success text-success-foreground' : 
                                               vendor.availability === 'Available' ? 'bg-primary text-primary-foreground' : 
                                               'bg-warning text-warning-foreground'}>
                                {vendor.availability}
                              </Badge>
                            </div>
                          </div>
                          
                          <div className="grid grid-cols-3 gap-3 mb-3">
                            {vendor.services.map((service: any, sIndex: number) => (
                              <Badge key={sIndex} variant="outline" className="text-xs justify-center">
                                {service}
                              </Badge>
                            ))}
                          </div>

                          <div className="flex items-center justify-between mb-3 text-sm">
                            <div className="flex items-center gap-4">
                              <div>
                                <p className="text-muted-foreground">SLA</p>
                                <p className="font-semibold">{vendor.sla}</p>
                              </div>
                              <div>
                                <p className="text-muted-foreground">Certifications</p>
                                <div className="flex gap-1">
                                  {vendor.certifications.map((cert: any, cIndex: number) => (
                                    <Badge key={cIndex} variant="secondary" className="text-xs">
                                      {cert}
                                    </Badge>
                                  ))}
                                </div>
                              </div>
                            </div>
                          </div>
                          
                          <div className="flex gap-2">
                            <Button size="sm" className="agri-button-primary flex-1">
                              <ShoppingCart className="w-4 h-4 mr-2" />
                              Order Now
                            </Button>
                            <Button size="sm" variant="outline">
                              <Phone className="w-4 h-4" />
                            </Button>
                            <Button size="sm" variant="outline">
                              <Eye className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      )) : (
                        <div className="p-8 text-center bg-muted/30 rounded-lg border border-dashed">
                          <Package className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                          <h3 className="font-semibold mb-2">No Vendors Available</h3>
                          <p className="text-sm text-muted-foreground mb-4">
                            Vendor recommendations will appear based on your location and requirements.
                          </p>
                          <Button variant="outline" size="sm">
                            <MapPin className="w-4 h-4 mr-2" />
                            Find Local Suppliers
                          </Button>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>

              <div className="space-y-6">
                <Card className="agri-card">
                  <CardHeader>
                    <CardTitle>Order Request</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div>
                        <label className="text-sm font-medium">Fertilizer Type</label>
                        <Select
                          disabled={fertilizersLoading || !!fertilizersError || orderMutation.isPending}
                          onValueChange={(v) => setSelectedFertilizerId(v)}
                          value={selectedFertilizerId || ''}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder={fertilizersLoading ? 'Loading...' : (fertilizersError ? 'Failed to load' : 'Select fertilizer')} />
                          </SelectTrigger>
                          <SelectContent>
                            {normalizedFertilizers.length === 0 && !fertilizersLoading && !fertilizersError && (
                              <div className="px-3 py-2 text-sm text-muted-foreground">No fertilizers available</div>
                            )}
                            {normalizedFertilizers.map(item => (
                              <SelectItem key={item.id} value={item.value}>
                                {item.label}
                              </SelectItem>
                            ))}
                            {fertilizersError && (
                              <div className="px-3 py-2 text-sm text-destructive">Failed to load fertilizers</div>
                            )}
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div>
                        <label className="text-sm font-medium">Quantity (bags)</label>
                        <Input
                          type="number"
                          placeholder="Enter quantity"
                          value={orderQuantity}
                          disabled={orderMutation.isPending}
                          onChange={(e) => setOrderQuantity(e.target.value)}
                        />
                        <p className="text-[11px] text-muted-foreground mt-1">Assuming entered value is kg (adjust logic if bags have fixed weight).</p>
                      </div>
                      
                      <div>
                        <label className="text-sm font-medium">Delivery Date</label>
                        <Select
                          value={deliveryDateChoice}
                          onValueChange={(v) => setDeliveryDateChoice(v)}
                          disabled={orderMutation.isPending}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select date" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="today">Today</SelectItem>
                            <SelectItem value="tomorrow">Tomorrow</SelectItem>
                            <SelectItem value="week">This Week</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div>
                        <label className="text-sm font-medium">Special Requirements</label>
                        <Textarea
                          placeholder="Purity, brand preferences..."
                          rows={3}
                          value={orderNotes}
                          disabled={orderMutation.isPending}
                          onChange={(e) => setOrderNotes(e.target.value)}
                        />
                      </div>
                      
                      <Button
                        className="w-full agri-button-primary"
                        disabled={orderMutation.isPending || !selectedFertilizerId || !orderQuantity}
                        onClick={() => {
                          setOrderFeedback(null);
                          try {
                            const qty = parseFloat(orderQuantity);
                            if (!selectedFertilizerLabel || isNaN(qty) || qty <= 0) {
                              setOrderFeedback('Select fertilizer and valid quantity');
                              return;
                            }
                            let deliveryDate: string | undefined;
                            const now = new Date();
                            if (deliveryDateChoice === 'today') deliveryDate = now.toISOString();
                            else if (deliveryDateChoice === 'tomorrow') deliveryDate = new Date(now.getTime() + 24*60*60*1000).toISOString();
                            else if (deliveryDateChoice === 'week') deliveryDate = new Date(now.getTime() + 3*24*60*60*1000).toISOString();
                            orderMutation.mutate({
                              items: [{ product_name: selectedFertilizerLabel, quantity_kg: qty, application_method: 'mixed' }],
                              delivery_date: deliveryDate,
                              notes: orderNotes || undefined,
                            }, {
                              onSuccess: (resp: any) => {
                                setOrderFeedback(`Order created: ${resp?.data?.order_id || 'OK'}`);
                                setOrderQuantity('');
                                setSelectedFertilizerId(null);
                                setDeliveryDateChoice('');
                                setOrderNotes('');
                              },
                              onError: (err: any) => {
                                setOrderFeedback(typeof err?.message === 'string' ? err.message : 'Order failed');
                              }
                            });
                          } catch (e: any) {
                            setOrderFeedback(e?.message || 'Error placing order');
                          }
                        }}
                      >
                        <Package className="w-4 h-4 mr-2" />
                        {orderMutation.isPending ? 'Placing...' : 'Place Order'}
                      </Button>
                      {orderFeedback && (
                        <div className={`text-xs p-2 rounded border ${orderFeedback.startsWith('Order created') ? 'bg-success/10 border-success/30 text-success' : 'bg-destructive/10 border-destructive/30 text-destructive'}`}>
                          {orderFeedback}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>

                <Card className="agri-card">
                  <CardHeader>
                    <CardTitle>Recent Orders</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3 text-sm">
                      {recentOrdersLoading && (
                        <div className="p-3 text-xs rounded bg-muted/30 border">Loading recent orders...</div>
                      )}
                      {!recentOrdersLoading && recentOrdersData && Array.isArray(recentOrdersData) && recentOrdersData.length === 0 && (
                        <div className="p-3 text-xs rounded bg-muted/30 border">No orders yet</div>
                      )}
                      {Array.isArray(recentOrdersData) && recentOrdersData.map((o: any) => (
                        <div key={o.id} className="flex justify-between items-center p-3 rounded border border-border bg-muted/20">
                          <div>
                            <p className="font-semibold">{o.id} • {o.item_count} item(s)</p>
                            <p className="text-[11px] text-muted-foreground">₹{Math.round(o.total_amount || 0)} • {new Date(o.created_at).toLocaleDateString()}</p>
                          </div>
                          <Badge className={
                            o.status === 'delivered' ? 'bg-success text-success-foreground' :
                            o.status === 'shipped' ? 'bg-info text-info-foreground' :
                            o.status === 'pending' ? 'bg-warning text-warning-foreground' : 'bg-primary text-primary-foreground'
                          }>{o.status}</Badge>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="monitoring" className="space-y-6 mt-6">
            {/* Live Camera Modal */}
            {showCamera && (
              <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center">
                <div className="bg-background p-4 rounded-lg w-[95vw] max-w-xl border border-border">
                  <h3 className="text-lg font-semibold mb-2">Camera</h3>
                  <video ref={liveVideoRef} autoPlay playsInline muted className="w-full rounded-md bg-black" />
                  <div className="flex gap-2 justify-between mt-3">
                    <Button className="agri-button-primary" onClick={async () => {
                      try {
                        const videoEl = liveVideoRef.current;
                        if (!videoEl) return;
                        const canvas = document.createElement('canvas');
                        canvas.width = videoEl.videoWidth || 1280;
                        canvas.height = videoEl.videoHeight || 720;
                        const ctx = canvas.getContext('2d');
                        if (!ctx) return;
                        ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
                        const blob: Blob = await new Promise((resolve) => canvas.toBlob(b => resolve(b as Blob), 'image/jpeg', 0.92));
                        const file = new File([blob], 'camera-photo.jpg', { type: 'image/jpeg' });
                        handleImageUpload(file);
                        videoEl.classList.add('animate-pulse');
                        setTimeout(() => videoEl.classList.remove('animate-pulse'), 400);
                      } catch (e) {
                        setError('Failed to capture photo');
                      }
                    }}>
                      Capture Photo
                    </Button>
                    {!isRecording ? (
                      <Button variant="outline" onClick={() => {
                        const stream = mediaStreamRef.current;
                        if (!stream) return;
                        const types = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'];
                        const mime = types.find(t => (window as any).MediaRecorder && (window as any).MediaRecorder.isTypeSupported && (window as any).MediaRecorder.isTypeSupported(t)) || '';
                        const mr = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
                        recordedChunksRef.current = [];
                        mr.ondataavailable = (e: any) => { if (e.data && e.data.size > 0) recordedChunksRef.current.push(e.data); };
                        mr.onstop = async () => {
                          try {
                            const blob = new Blob(recordedChunksRef.current, { type: mr.mimeType || 'video/webm' });
                            const file = new File([blob], 'camera-video.webm', { type: blob.type });
                            handleVideoUpload(file);
                          } catch {
                            setError('Failed to save video');
                          } finally {
                            recordedChunksRef.current = [];
                          }
                        };
                        mediaRecorderRef.current = mr;
                        mr.start();
                        setIsRecording(true);
                      }}>
                        Start Recording
                      </Button>
                    ) : (
                      <Button variant="destructive" onClick={() => {
                        mediaRecorderRef.current?.stop();
                        setIsRecording(false);
                      }}>
                        Stop Recording
                      </Button>
                    )}
                    <Button variant="outline" onClick={() => {
                      mediaStreamRef.current?.getTracks().forEach(t => t.stop());
                      mediaStreamRef.current = null;
                      setIsRecording(false);
                      setShowCamera(false);
                    }}>
                      Cancel
                    </Button>
                    <Button variant="ghost" onClick={() => setShowCamera(false)}>
                      Close
                    </Button>
                  </div>
                </div>
              </div>
            )}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 space-y-6">
              <Card className="agri-card">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Camera className="w-5 h-5 text-primary" />
                      AI Computer Vision Detection
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    {/* LLM Model Selection */}
                    <div className="mb-6 flex items-center gap-4">
                      <label className="text-sm font-medium">AI Model:</label>
                      <Select value={selectedLLM} onValueChange={setSelectedLLM}>
                        <SelectTrigger className="w-48">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="gemini-2.5-flash">Gemini 2.5 Flash</SelectItem>
                          <SelectItem value="gemini-2.0-flash-001">Gemini 2.0 Flash 001</SelectItem>
                          <SelectItem value="gemini-2.5-flash-lite">Gemini 2.5 Flash Lite</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Error Display */}
                    {error && (
                      <div className="mb-4 p-3 bg-destructive/10 border border-destructive/20 rounded-lg">
                        <p className="text-sm text-destructive">{error}</p>
                      </div>
                    )}

                    {/* Image/Video Upload Area */}
                    {!(imagePreview || videoPreview) ? (
                      <div className="border-2 border-dashed border-primary/30 rounded-lg p-8 text-center mb-6 hover:border-primary/50 transition-colors">
                        <Upload className="w-12 h-12 mx-auto mb-4 text-primary" />
                        <h3 className="text-lg font-semibold mb-2">Upload Crop Image or Video</h3>
                        <p className="text-sm text-muted-foreground mb-4">
                          పంట చిత్రం లేదా వీడియోని అప్‌లోడ్ చేయండి | Drag & drop or click to upload
                        </p>
                        <div className="flex gap-2 justify-center flex-wrap relative">
                          <Button 
                            className="agri-button-secondary"
                            onClick={onUploadClick}
                        >
                            <Camera className="w-4 h-4 mr-2" />
                            Upload
                          </Button>
                          <Button 
                            variant="outline"
                            onClick={() => galleryInputRef.current?.click()}
                          >
                            <Upload className="w-4 h-4 mr-2" />
                            Gallery
                          </Button>

                          {showCaptureChoice && (
                            <div className="absolute top-full mt-2 z-10 bg-popover border border-border rounded-md shadow p-2 w-44"
                                 onMouseLeave={() => setShowCaptureChoice(false)}>
                              <button className="w-full text-left text-sm px-2 py-1 hover:bg-accent rounded"
                                      onClick={() => { setShowCaptureChoice(false); captureImageInputRef.current?.click(); }}>
                                Take Photo
                              </button>
                              <button className="w-full text-left text-sm px-2 py-1 hover:bg-accent rounded"
                                      onClick={() => { setShowCaptureChoice(false); captureVideoInputRef.current?.click(); }}>
                                Record Video
                              </button>
                          </div>
                          )}
                          </div>
                        <input
                          ref={captureInputRef}
                          type="file"
                          accept="image/*,video/*"
                          capture="environment"
                          onChange={handleCaptureChange}
                          className="hidden"
                        />
                        <input
                          ref={captureImageInputRef}
                          type="file"
                          accept="image/*"
                          capture="environment"
                          onChange={handleCaptureChange}
                          className="hidden"
                        />
                        <input
                          ref={captureVideoInputRef}
                          type="file"
                          accept="video/*"
                          capture="environment"
                          onChange={handleCaptureChange}
                          className="hidden"
                        />
                        <input
                          ref={galleryInputRef}
                          type="file"
                          accept="image/*,video/*"
                          onChange={handleGalleryChange}
                          className="hidden"
                        />
                        </div>
                    ) : (
                      <div className="mb-6">
                        <div className="relative">
                          {imagePreview ? (
                            <img 
                              src={imagePreview} 
                              alt="Uploaded crop" 
                              className="w-full max-w-md mx-auto rounded-lg border border-border"
                            />
                          ) : (
                            <video
                              ref={videoRef}
                              src={videoPreview || ''}
                              controls
                              className="w-full max-w-md mx-auto rounded-lg border border-border"
                            />
                          )}
                          <Button
                            size="sm"
                            variant="destructive"
                            className="absolute top-2 right-2"
                            onClick={clearImage}
                          >
                            <X className="w-4 h-4" />
                          </Button>
                      </div>
                        <div className="flex gap-2 justify-center mt-4">
                          <Button 
                            onClick={() => (imagePreview ? analyzeImage() : analyzeVideo())}
                            disabled={analyzeMutation.isPending || isAnalyzing || isAnalyzingState}
                            className="agri-button-primary"
                          >
                            {(analyzeMutation.isPending || isAnalyzing || isAnalyzingState) ? (
                              <>
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                Analyzing...
                              </>
                            ) : (
                              <>
                                <Microscope className="w-4 h-4 mr-2" />
                                {imagePreview ? 'Analyze Image' : 'Analyze Video'}
                              </>
                            )}
                          </Button>
                          <Button 
                            variant="outline"
                            onClick={() => galleryInputRef.current?.click()}
                            disabled={isAnalyzing || isAnalyzingState}
                          >
                            <Upload className="w-4 h-4 mr-2" />
                            Change
                          </Button>
                  </div>
                      </div>
                    )}
                    
                    {/* Detection Results */}
                    {detectionResults.length > 0 && (
                      <div className="space-y-4">
                        <h3 className="text-lg font-semibold">Detection Results | గుర్తింపు ఫలితాలు</h3>
                        
                        {analysisResponse && (
                          <div className="mb-4 p-3 bg-info/10 border border-info/20 rounded-lg">
                            <p className="text-sm text-info">
                              <strong>Analysis Time:</strong> {analysisResponse.processing_time_seconds.toFixed(2)}s | 
                              <strong> Selected Provider:</strong> {analysisResponse.agent_decision.selected_provider} | 
                              <strong> Confidence:</strong> {Math.round(analysisResponse.agent_decision.confidence * 100)}%
                            </p>
                          </div>
                        )}
                        
                        {detectionResults.map((issue: DetectionResult, index: number) => (
                          <div key={index} className="p-4 border rounded-lg bg-muted/30">
                            <div className="flex items-start justify-between mb-3">
                              <div>
                                <div className="flex items-center gap-2 mb-1">
                                  <AlertTriangle className={`w-5 h-5 ${
                                    issue.severity === 'high' ? 'text-destructive' : 
                                    issue.severity === 'medium' ? 'text-warning' : 'text-success'
                                  }`} />
                                  <h4 className="font-semibold">{issue.name}</h4>
                                  <Badge 
                                    variant={issue.severity === 'high' ? 'destructive' : 
                                           issue.severity === 'medium' ? 'default' : 'secondary'}
                                  >
                                    {issue.severity}
                                  </Badge>
                              </div>
                                <p className="text-sm text-accent font-medium">{issue.telugu}</p>
                                <p className="text-xs text-muted-foreground mb-2">Confidence: {issue.confidence}%</p>
                                <div className="w-full bg-muted rounded-full h-2">
                                  <div 
                                    className="bg-primary h-2 rounded-full" 
                                    style={{ width: `${issue.confidence}%` }}
                                  />
                            </div>
                              </div>
                            </div>
                            
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm mb-4">
                              <div>
                                <p className="text-muted-foreground">Treatment</p>
                                <p className="font-semibold">{issue.treatment}</p>
                              </div>
                              <div>
                                <p className="text-muted-foreground">Cost</p>
                                <p className="font-semibold">{issue.cost}</p>
                              </div>
                              <div>
                                <p className="text-muted-foreground">Affected Area</p>
                                <p className="font-semibold">{issue.affectedArea}</p>
                              </div>
                              <div>
                                <p className="text-muted-foreground">Urgency</p>
                                <p className="font-semibold text-destructive">{issue.urgency}</p>
                              </div>
                            </div>

                            {/* Safety & Buffer Zone Info */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm bg-warning/10 p-3 rounded border border-warning/20">
                              <div>
                                <p className="text-muted-foreground flex items-center gap-1">
                                  <Target className="w-3 h-3" /> Buffer Zone
                                </p>
                                <p className="font-semibold">{issue.bufferZone}</p>
                            </div>
                              <div>
                                <p className="text-muted-foreground flex items-center gap-1">
                                  <Clock className="w-3 h-3" /> Safety Period
                                </p>
                                <p className="font-semibold">{issue.safetyPeriod}</p>
                          </div>
                            </div>

                            <div className="mt-3 p-2 bg-info/10 rounded border border-info/20">
                              <p className="text-xs text-info flex items-center gap-1">
                                <CloudRain className="w-3 h-3" />
                                Weather Impact: {issue.weatherRisk}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Risk Summary */}
              <div className="space-y-6">
                <Card className="agri-card">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Gauge className="w-5 h-5 text-primary" />
                      Risk Assessment
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {detectionResults.length > 0 ? (
                        <>
                          {(() => {
                            const highRiskCount = detectionResults.filter(r => r.severity === 'high').length;
                            const mediumRiskCount = detectionResults.filter(r => r.severity === 'medium').length;
                            const totalCost = detectionResults.reduce((sum, r) => {
                              try {
                                const numeric = (r.cost || '').toString().replace(/[^0-9]/g, '');
                                const val = parseInt(numeric, 10);
                                return sum + (isNaN(val) ? 0 : val);
                              } catch {
                                return sum;
                              }
                            }, 0);
                            
                            const riskLevel = highRiskCount > 0 ? 'HIGH' : mediumRiskCount > 0 ? 'MEDIUM' : 'LOW';
                            const riskColor = riskLevel === 'HIGH' ? 'text-destructive' : riskLevel === 'MEDIUM' ? 'text-warning' : 'text-success';
                            const riskBg = riskLevel === 'HIGH' ? 'bg-destructive/10 border-destructive/20' : 
                                          riskLevel === 'MEDIUM' ? 'bg-warning/10 border-warning/20' : 'bg-success/10 border-success/20';
                            
                            return (
                              <>
                                <div className={`text-center p-4 rounded-lg border ${riskBg}`}>
                                  <div className={`text-3xl font-bold ${riskColor}`}>{riskLevel}</div>
                                  <p className="text-sm font-semibold">Risk Level</p>
                                  <p className="text-xs text-muted-foreground">
                                    {riskLevel === 'HIGH' ? 'Immediate action required' :
                                     riskLevel === 'MEDIUM' ? 'Action needed within days' : 'Monitor and assess'}
                                  </p>
                                </div>
                                
                                <div className="grid grid-cols-2 gap-3">
                                  <div className="text-center p-3 bg-warning/10 rounded-lg">
                                    <p className="text-lg font-bold text-warning">{detectionResults.length}</p>
                                    <p className="text-xs">Issues Detected</p>
                                  </div>
                                  <div className="text-center p-3 bg-destructive/10 rounded-lg">
                                    <p className="text-lg font-bold text-destructive">₹{totalCost}</p>
                                    <p className="text-xs">Est. Treatment Cost</p>
                                  </div>
                                </div>
                              </>
                            );
                          })()}
                        </>
                      ) : (
                        <div className="text-center p-4 bg-muted/10 rounded-lg border border-muted/20">
                          <div className="text-lg font-semibold text-muted-foreground">No Analysis Yet</div>
                          <p className="text-sm text-muted-foreground">Upload an image to get risk assessment</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
              </div>
            </div>
          </TabsContent>
        </Tabs>
        
        <AgentVideoSection
          agentName="NutriDose"
          agentNameTelugu="పోషక మోతాదు"
          videos={[
            {
              title: "Precision Fertilizer Application",
              titleTelugu: "ఖచ్చితమైన ఎరువుల అప్లికేషన్",
              duration: "9:15",
              type: "demo"
            },
            {
              title: "Nutrient Management Planning",
              titleTelugu: "పోషక నిర్వహణ ప్రణాళిక",
              duration: "14:20",
              type: "tutorial"
            },
            {
              title: "35% Cost Reduction Success Story",
              titleTelugu: "35% వ్యయ తగ్గింపు విజయ కథ",
              duration: "6:25",
              type: "case-study"
            }
          ]}
        />
      
      </div>
    </div>
  );
};

export default NutriDose;
