"use client";
import React, { useState, useRef, useCallback, useEffect, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from "../ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Badge } from "../ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";
import { Progress } from "../ui/progress";
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { useRouter } from "next/navigation"; 
import { 
  ArrowLeft, 
  ArrowRight, 
  Shield, 
  Camera, 
  AlertTriangle, 
  Users, 
  Upload,
  Bug, 
  Microscope, 
  Zap,
  Calendar,
  Video,
  AlertCircle,
  MapPin,
  Star,
  Clock,
  TrendingUp,
  CheckCircle,
  FileText,
  Truck,
  ShoppingCart,
  Phone,
  Eye,
  Target,
  Droplets,
  ThermometerSun,
  Wind,
  CloudRain,
  Gauge,
  Loader2,
  X
} from "lucide-react";
import AgriAgentsSidebar from "../AgriAgentsSidebar";
import PageHeader from "../PageHeader";
import AgriChatAgent from "../AgriChatAgent";
import AgentVideoSection from "../AgentVideoSection";
import AgriAIPilotSidePeek from "../AgriAIPilotSidePeek";


// Types for API responses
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
  saved_image?: {
    path?: string | null;
    trace_id?: string;
    original_filename?: string | null;
    sha256?: string;
  };
  detection?: {
    diagnosis?: string;
    category?: string;
    confidence?: number;
    severity?: number; // 0-100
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
      safety_notes?: string[];
      recommended_application_method?: string;
      estimated_treatment_cost_inr?: number;
    } | null;
    error?: string;
  };
  classification: {
    predicted_class: string;
    confidence: number;
    top_predictions: Array<{class: string, confidence: number}>;
    model_info: any;
  };
  llm_responses: Record<string, {
    response: string;
    provider: string;
    model_name: string;
    confidence: number;
    tokens_used: number;
    response_time: number;
    error?: string;
    metadata: any;
  }>;
  agent_decision: {
    selected_provider: string;
    selected_response: string;
    confidence: number;
    reasoning: string;
    metadata: any;
  };
  response_analysis: Record<string, {final_score: number}>;
  training: {
    enabled: boolean;
    label_used: string;
    user_provided_label: boolean;
    queued_for_training: boolean;
    chaining_mode: boolean;
  };
  flow_mode: string;
}

const CropShield = () => {
  const router = useRouter();
  const queryClient = useQueryClient();
  
  // State management - removed localStorage logic, using React Query
  const [error, setError] = useState<string | null>(null);
  const [selectedLLM, setSelectedLLM] = useState<string>("gemini-2.5-flash");
  // Initialize plot ID from localStorage if available
  const [selectedPlotId, setSelectedPlotId] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('agri_aquaguide_selected_field') || 
             localStorage.getItem('plot_id') || 
             localStorage.getItem('plotId') || 
             '';
    }
    return '';
  });
  const [enableTraining] = useState(true);
  const [debugMode] = useState(false);
  
  // Treatment Scheduling state
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [selectedIssueForSchedule, setSelectedIssueForSchedule] = useState<DetectionResult | null>(null);
  const [scheduleDate, setScheduleDate] = useState('');
  const [scheduleTime, setScheduleTime] = useState('09:00');
  const [scheduleNotes, setScheduleNotes] = useState('');
  const [isScheduling, setIsScheduling] = useState(false);

  // Expert Advice state
  const [showExpertModal, setShowExpertModal] = useState(false);
  const [selectedIssueForExpert, setSelectedIssueForExpert] = useState<DetectionResult | null>(null);
  const [availableExperts, setAvailableExperts] = useState<any[]>([]);
  const [loadingExperts, setLoadingExperts] = useState(false);
  
  // Copilot Booking state
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [selectedCopilot, setSelectedCopilot] = useState<any>(null);
  const [copilotSlots, setCopilotSlots] = useState<any[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<{date: string, time: string} | null>(null);
  const [bookingNotes, setBookingNotes] = useState('');
  const [isBooking, setIsBooking] = useState(false);
  
  // Emergency Treatment state
  const [showEmergencyModal, setShowEmergencyModal] = useState(false);
  const [selectedIssueForEmergency, setSelectedIssueForEmergency] = useState<DetectionResult | null>(null);
  const [emergencyCopilots, setEmergencyCopilots] = useState<any[]>([]);
  const [loadingEmergencyCopilots, setLoadingEmergencyCopilots] = useState(false);
  const [selectedEmergencyCopilot, setSelectedEmergencyCopilot] = useState<any>(null);
  const [emergencySlots, setEmergencySlots] = useState<any[]>([]);
  const [loadingEmergencySlots, setLoadingEmergencySlots] = useState(false);
  const [selectedEmergencySlot, setSelectedEmergencySlot] = useState<{date: string, time: string} | null>(null);
  const [emergencyNotes, setEmergencyNotes] = useState('');
  const [isBookingEmergency, setIsBookingEmergency] = useState(false);
  
  // Unified inputs: capture (camera) and gallery; both accept images and videos
  const galleryInputRef = useRef<HTMLInputElement>(null);
  // Combined capture for platforms that support both image+video in one picker
  const captureInputRef = useRef<HTMLInputElement>(null);
  // Dedicated captures for iOS fallback (photo vs video)
  const captureImageInputRef = useRef<HTMLInputElement>(null);
  const captureVideoInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [showCaptureChoice, setShowCaptureChoice] = useState(false);
  // Live camera capture (getUserMedia)
  const [showCamera, setShowCamera] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const liveVideoRef = useRef<HTMLVideoElement>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const cameraInitAttemptsRef = useRef<number>(0);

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
      // Prefer back camera when available; omit audio to reduce permission friction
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
        // Retry with simplest constraint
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

  // API Configuration
  const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000';

  // AquaGuide API prefix
  const AQUAGUIDE_API_PREFIX = `${API_BASE_URL.replace(/\/$/, '')}/api/aquaguide`;

  const isValidUUID = (id?: string) => {
    if (!id || typeof id !== 'string') return false;
    return /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(id);
  };

  // React Query for persisted uploaded image data
  const { data: uploadedImageData } = useQuery<{file: File | null, preview: string | null}>({
    queryKey: ['cropshield-uploaded-image'],
    queryFn: () => ({ file: null, preview: null }),
    staleTime: Infinity, // Never goes stale - persists across navigation
    gcTime: Infinity, // Never garbage collected
  });

  const uploadedImage = uploadedImageData?.file ?? null;
  const imagePreview = uploadedImageData?.preview ?? null;

  // React Query for persisted uploaded video data
  const { data: uploadedVideoData } = useQuery<{file: File | null, preview: string | null}>({
    queryKey: ['cropshield-uploaded-video'],
    queryFn: () => ({ file: null, preview: null }),
    staleTime: Infinity,
    gcTime: Infinity,
  });
  const uploadedVideo = uploadedVideoData?.file ?? null;
  const videoPreview = uploadedVideoData?.preview ?? null;

  // Helper to map icon names to icon components
  const getIconComponent = (iconName: string) => {
    const iconMap: Record<string, any> = {
      Bug, Microscope, Zap, Shield, Calendar, Video,
      Camera, AlertTriangle, Upload, Users, AlertCircle,
      MapPin, Star, Clock, TrendingUp, CheckCircle,
      FileText, Truck, ShoppingCart, Phone, Eye,
      Target, Droplets, ThermometerSun, Wind, CloudRain,
      Gauge, Loader2, X, ArrowLeft, ArrowRight
    };
    return iconMap[iconName] || Bug; // Default to Bug icon
  };

  // Helper to parse structured fields from the LLM free-text response
  const parseFieldsFromLLM = (text: string) => {
    const out: Partial<DetectionResult> & {
      severity?: DetectionResult['severity'] | 'unknown';
    } = {};
    const pick = (re: RegExp) => {
      const m = text.match(re);
      return m ? (m[1] || m[0]).toString().trim() : undefined;
    };
    // Treatment
    out.treatment = pick(/(?:treatment|recommended\s*treatment|apply|use)[:\s-]*([^\n.]+)[\n.]?/i);
    if (!out.treatment) {
      const firstSentence = text.split(/[.!?]/)[0];
      out.treatment = firstSentence?.slice(0, 140).trim();
    }
    // Cost like ₹1200/acre or cost: 1200 INR/ha
    const costMatch = text.match(/(?:cost\s*[:-]?\s*)?(?:₹|rs.?|inr)\s*([0-9][0-9,]*)(?:\s*\/?\s*(acre|ac|hectare|ha))?/i);
    if (costMatch) {
      const val = costMatch[1].replace(/,/g, '');
      const unit = (costMatch[2] || '').toLowerCase();
      const normUnit = unit === 'ac' ? 'acre' : (unit === 'ha' ? 'hectare' : unit);
      out.cost = `₹${val}${normUnit ? `/${normUnit}` : ''}`;
    }
    // Urgency like 'within 3 days' or 'urgency: 5 days'
    const urg = pick(/(?:urgency|within|in)[:\s-]*([0-9]+\s*(?:hours?|days?))/i);
    if (urg) out.urgency = urg;
    // Buffer zone like '5m from water sources' or 'buffer: 10 m'
    const buffer = pick(/(?:buffer\s*(?:zone|distance)?|away\s*from)[:\s-]*([0-9]+(?:\.[0-9]+)?\s*(?:m|meters?|cm|ft|feet|km)[^.,;]*)/i);
    if (buffer) out.bufferZone = buffer;
    // Safety period like '7 days pre-harvest' or 'PHI: 14 days'
    const safety = pick(/(?:safety\s*period|pre\s*-?harvest|phi)[:\s-]*([0-9]+\s*(?:days?|hours?).*?(?:harvest)?)?/i);
    if (safety) out.safetyPeriod = safety;
    // Affected area like '15%' or 'affected area: 20%' or '2 acres'
    const affectedMatch = text.match(/(?:affected\s*(?:area|portion|zone)?|damage(?:d)?)[:\s-]*([0-9]+(?:\.[0-9]+)?\s*(?:%|percent|acres?|hectares?|ha))/i);
    if (affectedMatch) {
      out.affectedArea = affectedMatch[1].trim();
    }
    // Weather risk like 'high wind risk' or 'weather: favorable' or 'avoid rain'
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
    // Severity if present in text
    const sev = pick(/severity[:\s-]*(high|medium|low)/i);
    if (sev) out.severity = sev.toLowerCase() as any;
    return out;
  };

  // Helper function to parse LLM response and extract detection information dynamically
  const parseLLMResponseToDetectionResult = (response: AnalysisResponse): DetectionResult[] => {
    const results: DetectionResult[] = [];
    
    // Extract main classification
    const classification = response.classification;
  // Use agent decision confidence instead of classification confidence for better accuracy
  const confidence = Math.round(response.agent_decision.confidence * 100);
    
    // Determine if it's a pest or disease based on the class name
    const isPest = classification.predicted_class.toLowerCase().includes('pest') || 
                   classification.predicted_class.toLowerCase().includes('worm') ||
                   classification.predicted_class.toLowerCase().includes('aphid') ||
                   classification.predicted_class.toLowerCase().includes('beetle');
    
    const isDisease = classification.predicted_class.toLowerCase().includes('disease') ||
                      classification.predicted_class.toLowerCase().includes('blight') ||
                      classification.predicted_class.toLowerCase().includes('virus') ||
                      classification.predicted_class.toLowerCase().includes('fungus');
    
    const type: "pest" | "disease" = isPest ? "pest" : isDisease ? "disease" : "disease";
    
    // Prefer structured guidance when available, else parse free text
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
    // Fallback to detection cost if guidance didn't provide, still LLM provided
    if (!dyn.cost && typeof response.detection?.estimated_treatment_cost_inr === 'number') {
      dyn.cost = `₹${response.detection.estimated_treatment_cost_inr}`;
    }
    // If LLM didn't supply severity, compute from confidence as a deterministic fallback
    const dynSev = (dyn.severity as unknown as string) || '';
    // Prefer numeric detection.severity (0-100) if present
    const sevScore = typeof response.detection?.severity === 'number' ? response.detection.severity : undefined;
    const severity: DetectionResult['severity'] = (dynSev === 'high' || dynSev === 'medium' || dynSev === 'low')
      ? (dynSev as DetectionResult['severity'])
      : (typeof sevScore === 'number' ? (sevScore >= 80 ? 'high' : sevScore >= 60 ? 'medium' : 'low') : (confidence > 80 ? 'high' : confidence > 60 ? 'medium' : 'low'));
    
    // Generate Telugu translation for common terms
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


    // Add top predictions as additional results if confidence is high enough
    if (classification.top_predictions && classification.top_predictions.length > 1) {
      classification.top_predictions.slice(1, 3).forEach((pred, index) => {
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

  const cleanLLMLine = (line: string) =>
    line
      .replace(/^[•\-\u2022]\s*/, '')
      .replace(/\*/g, '')
      .replace(/\s+/g, ' ')
      .trim();

  const isInlineHeading = (line: string) => {
    const trimmed = line.trim();
    if (!trimmed) return false;
    if (trimmed.length > 80) return false;
    if (/[.!?]/.test(trimmed)) return false;
    if (/^\d/.test(trimmed)) return false;
    return /[:：]$/.test(trimmed) || /^[A-Za-z][\w\s/\-()&,]+$/.test(trimmed);
  };

  const formatInlineHeading = (line: string) => line.replace(/[:：]$/, '').trim();
  const isItalicNote = (line: string) => /^\(.*\)$/.test(line.trim());
  const stripParentheses = (line: string) => line.replace(/^\((.*)\)$/, '$1').trim();

  interface BulletGroup {
    title?: string;
    headingLabel?: string;
    headingIcon?: string;
    points: string[];
    italicNotes: string[];
  }

  const buildBulletGroups = (bullets: string[], sectionIndex: number): BulletGroup[] => {
    const groups: BulletGroup[] = [];
    let subCounter = 0;
    let currentGroup: BulletGroup | null = null;

    // Get professional icon based on section and sub-section index
    const getSectionIcon = (sectionIdx: number, subIdx: number): string => {
      const icons = ['CheckCircle', 'Target', 'Shield', 'AlertTriangle', 'Info', 'Lightbulb'];
      return icons[(sectionIdx + subIdx) % icons.length];
    };

    const startGroup = (title?: string) => {
      if (currentGroup && (currentGroup.title || currentGroup.points.length || currentGroup.italicNotes.length)) {
        groups.push(currentGroup);
      }
      currentGroup = {
        title,
        headingLabel: undefined, // Remove numbered labels
        headingIcon: title ? getSectionIcon(sectionIndex, ++subCounter) : undefined,
        points: [],
        italicNotes: [],
      };
    };

    bullets.forEach((bullet) => {
      if (isInlineHeading(bullet)) {
        startGroup(formatInlineHeading(bullet));
      } else {
        if (!currentGroup) startGroup(undefined);
        const group = currentGroup;
        if (!group) return; // safeguard
        if (isItalicNote(bullet)) {
          group.italicNotes.push(stripParentheses(bullet));
        } else {
          group.points.push(bullet);
        }
      }
    });

    if (currentGroup !== null) {
      const finalGroup: BulletGroup = currentGroup;
      if (finalGroup.title || finalGroup.points.length || finalGroup.italicNotes.length) {
        groups.push(finalGroup);
      }
    }

    return groups;
  };

  const splitTextIntoPoints = (text: string) => {
    if (!text) return [];
    return text
      .replace(/\r/g, ' ')
      .split(/(?<=\.|!|\?)\s+/)
      .map((fragment) => cleanLLMLine(fragment))
      .filter(Boolean);
  };

  const normalizeRecommendationMarkdown = (text?: string) => {
    if (!text) return '';
    return text
      .replace(/\r/g, '')
      .replace(/(\r?\n)?\s*\*\s+/g, '\n• ')
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/\*(.*?)\*/g, '$1')
      .replace(/_{2,}(.*?)_{2,}/g, '$1')
      .trim();
  };

  const parseAiRecommendationSections = (text?: string) => {
    const normalized = normalizeRecommendationMarkdown(text);
    if (!normalized) return [];
    const segments = normalized.match(/(?:\d+\.\s[\s\S]*?)(?=(\n\d+\.)|$)/g) || [normalized];
    return segments.map((segment, index) => {
      const trimmed = segment.trim();
      const withoutNumber = trimmed.replace(/^\d+\.\s*/, '').trim();
      const colonIndex = withoutNumber.indexOf(':');
      const title = colonIndex !== -1 && colonIndex < 120
        ? withoutNumber.slice(0, colonIndex).trim() || `Recommendation ${index + 1}`
        : `Recommendation ${index + 1}`;
      const body = colonIndex !== -1 ? withoutNumber.slice(colonIndex + 1).trim() : withoutNumber;
      const rawLines = body.split(/\n+/).map((line) => line.trim()).filter(Boolean);
      const cleanedLines = rawLines.map((line) => cleanLLMLine(line)).filter(Boolean);
      const bulletLines = rawLines.some((line) => /^•\s*/.test(line))
        ? rawLines
            .map((line) => cleanLLMLine(line.replace(/^•\s*/, '')))
            .filter(Boolean)
        : cleanedLines.length > 0
        ? cleanedLines
        : splitTextIntoPoints(body);
      return {
        title,
        bullets: bulletLines,
      };
    });
  };

  const toReadablePoints = (text?: string) => splitTextIntoPoints(normalizeRecommendationMarkdown(text));

  const stripInlineMarkdown = (text?: string) =>
    normalizeRecommendationMarkdown(text)
      .replace(/\n+/g, ' ')
      .trim();

  // Track analyzing state in React Query cache - persists across navigation
  const { data: isAnalyzingState } = useQuery<boolean>({
    queryKey: ['cropshield-analyzing-state'],
    queryFn: () => false,
    staleTime: Infinity,
    gcTime: Infinity,
  });

  // React Query for analysis results - CropShield only (separate from NutriDose)
  const { data: analysisData, isLoading: isAnalyzing } = useQuery<AnalysisResponse | null>({
    queryKey: ['cropshield-analysis'],
    queryFn: () => null, // Data set by mutation
    enabled: false, // Don't auto-fetch, controlled by mutation
    staleTime: 30 * 60 * 1000, // 30 minutes
    gcTime: 60 * 60 * 1000, // 1 hour cache
  });

  // React Query mutation for analyzing images
  const analyzeMutation = useMutation({
    mutationFn: async (file: File) => {
      // Set analyzing state to true - persists across navigation
      queryClient.setQueryData(['cropshield-analyzing-state'], true);
      
      const formData = new FormData();
      formData.append('image', file);
      formData.append('llm_providers', selectedLLM);
      formData.append('enable_training', enableTraining.toString());
      formData.append('debug', debugMode.toString());
      formData.append('chain_mode', 'false');
      formData.append('run_parallel_tests', 'true');
      
      // Add plot_id if selected
      if (selectedPlotId) {
        formData.append('plot_id', selectedPlotId);
      }

      const response = await fetch(`${API_BASE_URL}/analyze-plant`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`Analysis failed: ${response.statusText}`);
      }

      return response.json() as Promise<AnalysisResponse>;
    },
    onSuccess: (data) => {
      // Update the query cache with new data - CropShield only (not shared with NutriDose)
      queryClient.setQueryData(['cropshield-analysis'], data);
      
      // Also store in a summary format for easy consumption
      const detectionSummary = {
        predicted_class: data?.classification?.predicted_class,
        confidence: data?.classification?.confidence ?? data?.agent_decision?.confidence,
        selected_provider: data?.agent_decision?.selected_provider,
        detection: data?.detection,
        guidance: data?.guidance,
        timestamp: data?.timestamp,
      };
      queryClient.setQueryData(['cropshield-summary'], detectionSummary);
      
      // Clear analyzing state - analysis complete
      queryClient.setQueryData(['cropshield-analyzing-state'], false);
      
      setError(null);
    },
    onError: (err: Error) => {
      // Clear analyzing state - analysis failed
      queryClient.setQueryData(['cropshield-analyzing-state'], false);
      
      setError(err.message || 'Failed to analyze image');
      console.error('Analysis error:', err);
    },
  });

  // Derive detection results from analysis data
  const detectionResults = analysisData ? parseLLMResponseToDetectionResult(analysisData) : [];
  const analysisResponse = analysisData;
  const aiRecommendationSections = useMemo(
    () => parseAiRecommendationSections(analysisResponse?.agent_decision?.selected_response),
    [analysisResponse?.agent_decision?.selected_response]
  );

  // Handle image upload - persist to React Query cache
  const handleImageUpload = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file');
      return;
    }

    setError(null);

    // Clear previous video from cache to avoid conflicting previews
    queryClient.removeQueries({ queryKey: ['cropshield-uploaded-video'] });

    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      queryClient.setQueryData(['cropshield-uploaded-image'], {
        file,
        preview: dataUrl,
      });
    };
    reader.readAsDataURL(file);
  }, [queryClient]);

  // Handle video upload - persist to React Query cache
  const handleVideoUpload = useCallback((file: File) => {
    if (!file.type.startsWith('video/')) {
      setError('Please select a valid video file');
      return;
    }

    setError(null);

    // Clear previous image from cache to avoid conflicting previews
    queryClient.removeQueries({ queryKey: ['cropshield-uploaded-image'] });

    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      queryClient.setQueryData(['cropshield-uploaded-video'], {
        file,
        preview: dataUrl,
      });
    };
    reader.readAsDataURL(file);
  }, [queryClient]);

  // Extract frame from video at a specific time (in seconds)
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

  // Unified handler for gallery/capture input (accepts image and video)
  const handleMediaSelection = (file: File) => {
    // Clear previous analysis when new input arrives
    queryClient.removeQueries({ queryKey: ['cropshield-analysis'] });
    queryClient.removeQueries({ queryKey: ['cropshield-summary'] });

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

  // Platform helper (basic iOS detection including iPadOS)
  const isIOS = () => {
    if (typeof navigator === 'undefined') return false;
    const ua = navigator.userAgent || '';
    const iOS = /iPad|iPhone|iPod/.test(ua);
    const iPadOS13Up = /Macintosh/.test(ua) && 'ontouchend' in document;
    return iOS || iPadOS13Up;
  };

  const onUploadClick = () => {
    // Try to open real camera first using getUserMedia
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
        // Fallback to input-based capture (works well on mobile)
        if (isIOS()) setShowCaptureChoice(true);
        else captureInputRef.current?.click();
      }
    };
    tryOpenCamera();
  };

  // Analyze image with backend API using React Query mutation
  const analyzeImage = async () => {
    if (!uploadedImage) {
      setError('Please upload an image first');
      return;
    }

    try {
      await analyzeMutation.mutateAsync(uploadedImage);
    } catch (err) {
      // Error handling done in mutation onError
      console.error('Analysis error:', err);
    }
  };

  // Analyze video by extracting a frame and sending as image
  const analyzeVideo = async () => {
    if (!uploadedVideo) {
      setError('Please upload a video first');
      return;
    }

    setError(null);
    queryClient.setQueryData(['cropshield-analyzing-state'], true);
    try {
      const frameBlob = await extractFrameFromVideo(uploadedVideo, 1);
      const frameFile = new File([frameBlob], 'video-frame.jpg', { type: 'image/jpeg' });
      await analyzeMutation.mutateAsync(frameFile);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to analyze video');
    } finally {
      queryClient.setQueryData(['cropshield-analyzing-state'], false);
    }
  };

  // Clear uploaded image and results
  const clearImage = () => {
    setError(null);
    
    // Clear all CropShield data from React Query cache
    // Explicitly reset to nulls to force UI update
    queryClient.setQueryData(['cropshield-uploaded-image'], { file: null, preview: null });
    queryClient.setQueryData(['cropshield-uploaded-video'], { file: null, preview: null });
    queryClient.setQueryData(['cropshield-analysis'], null);
    queryClient.setQueryData(['cropshield-summary'], null);
    queryClient.setQueryData(['cropshield-analyzing-state'], false); // Reset analyzing state
    
    if (galleryInputRef.current) galleryInputRef.current.value = '';
    if (captureInputRef.current) captureInputRef.current.value = '';
    if (captureImageInputRef.current) captureImageInputRef.current.value = '';
    if (captureVideoInputRef.current) captureVideoInputRef.current.value = '';
    // Stop any preview video playback
    if (videoRef.current) {
      try { videoRef.current.pause(); } catch {}
      videoRef.current.removeAttribute('src');
      videoRef.current.load();
    }
    // Ensure camera overlay is closed and stream stopped
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(t => t.stop());
      mediaStreamRef.current = null;
    }
    // Close any capture selectors
    setShowCaptureChoice(false);
    setShowCamera(false);
  };

  // Handle treatment scheduling submission
  const handleScheduleTreatment = async () => {
    if (!selectedIssueForSchedule || !scheduleDate || !selectedPlotId) return;
    
    try {
      setIsScheduling(true);
      const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
      const userId = typeof window !== 'undefined' ? localStorage.getItem('farmer_id') : null;
      
      if (!userId) {
        alert('Please login to schedule treatment');
        return;
      }
      
      const scheduledDateTime = new Date(`${scheduleDate}T${scheduleTime}`);
      
      const scheduleData = {
        plot_id: selectedPlotId,
        farmer_id: userId,
        scheduled_date: scheduledDateTime.toISOString(),
        treatment_type: selectedIssueForSchedule.type === 'pest' ? 'pesticide' : 'fungicide',
        target_issue: selectedIssueForSchedule.name,
        severity_level: selectedIssueForSchedule.severity.toUpperCase(),
        treatment_products_json: {
          treatment: selectedIssueForSchedule.treatment,
          recommended_by: analysisData?.agent_decision?.selected_provider
        },
        application_method: analysisData?.guidance?.parsed?.recommended_application_method || 'spray',
        buffer_zone_meters: selectedIssueForSchedule.bufferZone ? parseFloat(selectedIssueForSchedule.bufferZone.match(/\d+/)?.[0] || '0') : null,
        preharvest_interval_days: selectedIssueForSchedule.safetyPeriod ? parseInt(selectedIssueForSchedule.safetyPeriod.match(/\d+/)?.[0] || '0') : null,
        estimated_cost: parseFloat(selectedIssueForSchedule.cost.replace(/[^\d.]/g, '') || '0'),
        notes: scheduleNotes,
        image_analysis_id: analysisData?.saved_image?.trace_id
      };
      
      const response = await fetch(`${API_BASE_URL}/cropshield/schedule-treatment`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify(scheduleData)
      });
      
      if (!response.ok) throw new Error('Failed to schedule treatment');
      
      // Success - close modal and reset
      setShowScheduleModal(false);
      setSelectedIssueForSchedule(null);
      setScheduleDate('');
      setScheduleTime('09:00');
      setScheduleNotes('');
      
      // Show success message
      alert('Treatment scheduled successfully! Your AgriCopilot will be notified.');
    } catch (error) {
      console.error('[CropShield] Error scheduling treatment:', error);
      alert('Failed to schedule treatment. Please try again.');
    } finally {
      setIsScheduling(false);
    }
  };

  // Fetch expert services when expert modal opens
  const fetchExperts = async () => {
    try {
      setLoadingExperts(true);
      const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
      
      // Use the seedplanner endpoint for available copilots
      const response = await fetch(`${API_BASE_URL}/agri-copilots/available?task_type=cropshield`, {
        headers: token ? { 'Authorization': `Bearer ${token}` } : {},
      });
      
      if (!response.ok) {
        console.error('[CropShield] Failed to fetch copilots:', response.status, response.statusText);
        throw new Error('Failed to fetch experts');
      }
      
      const data = await response.json();
      console.log('[CropShield] Copilots response:', data);
      
      // Handle response structure from seedplanner endpoint
      let expertsList: any[] = [];
      if (data.status === 'success' && data.copilots && Array.isArray(data.copilots)) {
        expertsList = data.copilots;
      } else if (Array.isArray(data)) {
        expertsList = data;
      } else if (data.copilots && Array.isArray(data.copilots)) {
        expertsList = data.copilots;
      } else if (data.data && Array.isArray(data.data)) {
        expertsList = data.data;
      }
      
      // Map copilot data to expert format
      const mappedExperts = expertsList.map((copilot: any) => ({
        id: copilot.id,
        name: copilot.name || copilot.full_name,
        full_name: copilot.name || copilot.full_name,
        email: copilot.email,
        phone: copilot.phone,
        specialization: copilot.specialization || 'CropShield Specialist',
        city: copilot.city,
        state: copilot.state,
        photo_url: copilot.photo_url,
        is_verified: copilot.is_verified,
        next_available_date: copilot.next_available_date,
        next_available_time: copilot.next_available_time,
        available_slots_count: copilot.available_slots_count || 0,
        available_slots: copilot.available_slots || [],
        // Additional fields for display
        experience_years: copilot.years_of_experience || copilot.experience_years,
        consultations_count: copilot.consultations_count,
        certifications: copilot.certifications || [],
        bio: copilot.bio || `Expert agricultural consultant specializing in ${copilot.specialization || 'crop protection'}. Available for consultations.`,
        rating: copilot.rating || 4.5
      }));
      
      setAvailableExperts(mappedExperts);
      console.log('[CropShield] Mapped experts:', mappedExperts);
    } catch (error) {
      console.error('[CropShield] Error fetching experts:', error);
      setAvailableExperts([]);
    } finally {
      setLoadingExperts(false);
    }
  };

  // Fetch copilot availability slots
  const fetchCopilotAvailability = async (copilotId: string) => {
    try {
      setLoadingSlots(true);
      const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
      const response = await fetch(`${API_BASE_URL}/agri-copilots/${copilotId}/availability`, {
        headers: token ? { 'Authorization': `Bearer ${token}` } : {},
      });
      
      if (!response.ok) throw new Error('Failed to fetch availability');
      const data = await response.json();
      
      if (data.status === 'success' && data.slots) {
        setCopilotSlots(data.slots);
        return data.slots;
      }
      return [];
    } catch (error) {
      console.error('[CropShield] Error fetching copilot availability:', error);
      return [];
    } finally {
      setLoadingSlots(false);
    }
  };

  // Handle copilot booking
  const handleBookCopilot = async () => {
    if (!selectedCopilot || !selectedSlot) {
      alert('Please select a date and time slot');
      return;
    }

    try {
      setIsBooking(true);
      const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
      const farmerId = typeof window !== 'undefined' ? localStorage.getItem('farmer_id') : null;

      if (!farmerId) {
        alert('Please login to book a copilot');
        return;
      }

      const bookingData = {
        copilot_id: selectedCopilot.id,
        farmer_id: farmerId,
        slot_date: selectedSlot.date,
        slot_time: selectedSlot.time,
        task_type: 'cropshield_consultation',
        issue_description: selectedIssueForExpert ? `${selectedIssueForExpert.name} - ${selectedIssueForExpert.telugu}` : '',
        additional_notes: bookingNotes || ''
      };

      const response = await fetch(`${API_BASE_URL}/agri-copilots/book-slot`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify(bookingData)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to book copilot');
      }

      const result = await response.json();
      
      // Success - close modals and reset
      setShowBookingModal(false);
      setSelectedCopilot(null);
      setSelectedSlot(null);
      setBookingNotes('');
      
      alert('✅ Copilot consultation booked successfully! You will receive a confirmation shortly.');
      
      // Refresh expert list to update availability
      fetchExperts();
    } catch (error) {
      console.error('[CropShield] Error booking copilot:', error);
      alert(error instanceof Error ? error.message : 'Failed to book copilot. Please try again.');
    } finally {
      setIsBooking(false);
    }
  };

  // Open booking modal for a copilot
  const handleOpenBooking = async (copilot: any) => {
    setSelectedCopilot(copilot);
    setShowBookingModal(true);
    setLoadingSlots(true);
    
    // Fetch detailed availability
    const slots = await fetchCopilotAvailability(copilot.id);
    setCopilotSlots(slots);
  };

  // Fetch immediately available copilots for emergency treatment (today's slots only)
  const fetchEmergencyCopilots = async () => {
    try {
      setLoadingEmergencyCopilots(true);
      const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
      
      // Get today's date in YYYY-MM-DD format
      const today = new Date().toISOString().split('T')[0];
      
      // Fetch copilots with today's date filter
      const response = await fetch(`${API_BASE_URL}/agri-copilots/available?task_type=cropshield&date=${today}`, {
        headers: token ? { 'Authorization': `Bearer ${token}` } : {},
      });
      
      if (!response.ok) {
        console.error('[CropShield] Failed to fetch emergency copilots:', response.status, response.statusText);
        // Gracefully degrade: show empty state instead of throwing
        setEmergencyCopilots([]);
        return;
      }
      
      const data = await response.json();
      console.log('[CropShield] Emergency copilots response:', data);
      
      // Handle response structure
      let copilotsList: any[] = [];
      if (data.status === 'success' && data.copilots && Array.isArray(data.copilots)) {
        copilotsList = data.copilots;
      } else if (Array.isArray(data)) {
        copilotsList = data;
      } else if (data.copilots && Array.isArray(data.copilots)) {
        copilotsList = data.copilots;
      } else if (data.data && Array.isArray(data.data)) {
        copilotsList = data.data;
      }
      
      // Filter for copilots with available slots today
      const emergencyAvailable = copilotsList.filter((copilot: any) => {
        return copilot.available_slots && copilot.available_slots.length > 0;
      });
      
      // Map copilot data
      const mappedCopilots = emergencyAvailable.map((copilot: any) => ({
        id: copilot.id,
        name: copilot.name || copilot.full_name,
        full_name: copilot.name || copilot.full_name,
        email: copilot.email,
        phone: copilot.phone,
        specialization: copilot.specialization || 'CropShield Specialist',
        city: copilot.city,
        state: copilot.state,
        photo_url: copilot.photo_url,
        is_verified: copilot.is_verified,
        available_slots_count: copilot.available_slots_count || 0,
        available_slots: copilot.available_slots || [],
        next_available_time: copilot.next_available_time,
      }));
      
      setEmergencyCopilots(mappedCopilots);
      console.log('[CropShield] Emergency available copilots:', mappedCopilots);
    } catch (error) {
      console.error('[CropShield] Error fetching emergency copilots:', error);
      setEmergencyCopilots([]);
    } finally {
      setLoadingEmergencyCopilots(false);
    }
  };

  // Fetch emergency copilot slots (today only)
  const fetchEmergencyCopilotSlots = async (copilotId: string) => {
    try {
      setLoadingEmergencySlots(true);
      const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
      const today = new Date().toISOString().split('T')[0];
      
      const response = await fetch(`${API_BASE_URL}/agri-copilots/${copilotId}/availability?date=${today}`, {
        headers: token ? { 'Authorization': `Bearer ${token}` } : {},
      });
      
      if (!response.ok) throw new Error('Failed to fetch emergency availability');
      const data = await response.json();
      
      if (data.status === 'success' && data.slots) {
        // Filter for today's available slots only
        const todaySlots = data.slots.filter((slot: any) => {
          const slotDate = slot.slot_date || slot.date;
          return slotDate === today && !slot.is_booked;
        });
        setEmergencySlots(todaySlots);
        return todaySlots;
      }
      return [];
    } catch (error) {
      console.error('[CropShield] Error fetching emergency copilot slots:', error);
      return [];
    } finally {
      setLoadingEmergencySlots(false);
    }
  };

  // Handle emergency copilot selection
  const handleSelectEmergencyCopilot = async (copilot: any) => {
    setSelectedEmergencyCopilot(copilot);
    setLoadingEmergencySlots(true);
    
    // Fetch today's available slots
    const slots = await fetchEmergencyCopilotSlots(copilot.id);
    setEmergencySlots(slots);
  };

  // Handle emergency treatment booking
  const handleBookEmergencyTreatment = async () => {
    if (!selectedEmergencyCopilot || !selectedEmergencySlot) {
      alert('Please select a copilot and time slot for emergency treatment');
      return;
    }

    try {
      setIsBookingEmergency(true);
      const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
      const farmerId = typeof window !== 'undefined' ? localStorage.getItem('farmer_id') : null;

      if (!farmerId) {
        alert('Please login to book emergency treatment');
        return;
      }

      const bookingData = {
        copilot_id: selectedEmergencyCopilot.id,
        farmer_id: farmerId,
        slot_date: selectedEmergencySlot.date,
        slot_time: selectedEmergencySlot.time,
        task_type: 'cropshield_emergency',
        issue_description: selectedIssueForEmergency ? `${selectedIssueForEmergency.name} - ${selectedIssueForEmergency.telugu} [EMERGENCY]` : 'Emergency Treatment Required',
        additional_notes: emergencyNotes || 'Emergency treatment - immediate action required'
      };

      const response = await fetch(`${API_BASE_URL}/agri-copilots/book-slot`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify(bookingData)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to book emergency treatment');
      }

      const result = await response.json();
      
      // Success - close modal and reset
      setShowEmergencyModal(false);
      setSelectedIssueForEmergency(null);
      setSelectedEmergencyCopilot(null);
      setSelectedEmergencySlot(null);
      setEmergencyNotes('');
      
      alert('🚨 Emergency treatment booked successfully! The copilot has been notified and will respond immediately.');
    } catch (error) {
      console.error('[CropShield] Error booking emergency treatment:', error);
      alert(error instanceof Error ? error.message : 'Failed to book emergency treatment. Please try again or call directly.');
    } finally {
      setIsBookingEmergency(false);
    }
  };

  // Fetch CropShield services from API (normalize shape and add auth headers)
  const { data: cropShieldServicesRaw } = useQuery({
    queryKey: ['cropshield-services'],
    queryFn: async () => {
      try {
        const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
        const farmerId = typeof window !== 'undefined' ? localStorage.getItem('farmer_id') : null;
        const headers: HeadersInit = {};
        if (token) (headers as any)['Authorization'] = `Bearer ${token}`;
        if (farmerId) (headers as any)['X-Farmer-Id'] = farmerId;
        const response = await fetch(`${API_BASE_URL}/services`, { headers });
        if (!response.ok) throw new Error('Failed to fetch services');
        return response.json();
      } catch (error) {
        // Fallback to default services if API fails
        console.warn('Using fallback services data:', error);
        return [];
      }
    },
    staleTime: 30 * 60 * 1000, // 30 minutes
  });

  // Fetch user plots for dropdown - try both endpoints to get all plots
  const { data: plotsData, error: plotsError, isLoading: isLoadingPlots } = useQuery({
    queryKey: ['user-plots'],
    queryFn: async () => {
      try {
        console.log('🔍 [CropShield] Fetching user plots from backend...');
        
        // Get tab ID for sessionStorage isolation
        let tabId = sessionStorage.getItem('_agri_tab_id');
        if (!tabId) {
          tabId = `tab_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
          sessionStorage.setItem('_agri_tab_id', tabId);
        }
        
        // Get the correct token from tab-isolated sessionStorage
        const token = sessionStorage.getItem(`access_token__${tabId}`) || 
                      sessionStorage.getItem('access_token') ||
                      localStorage.getItem('access_token');
        
        if (!token) {
          console.warn('⚠️ [CropShield] No authentication token found');
          throw new Error('No authentication token found. Please login first.');
        }
        
        console.log('🔑 [CropShield] Using token:', token.substring(0, 20) + '...');
        
        const headers: HeadersInit = {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        };
        
        const allPlots: any[] = [];
        const plotIds = new Set<string>();
        
        // Try soil-sense/plots first
        try {
          console.log('🔍 [CropShield] Fetching plots from:', `${API_BASE_URL}/soil-sense/plots`);
          const response1 = await fetch(`${API_BASE_URL}/soil-sense/plots`, { 
            method: 'GET',
            headers,
            credentials: 'include',
          });
          
          console.log(`📡 [CropShield] Soil-sense response status: ${response1.status} ${response1.statusText}`);
          
          if (response1.status === 401 || response1.status === 403) {
            console.error('❌ [CropShield] Authentication failed for soil-sense/plots');
            // Don't throw here, try the other endpoint
          } else if (response1.ok) {
            const data1 = await response1.json();
            
            // Handle both old format (direct array) and new format (object with plots property)
            let plots1;
            if (Array.isArray(data1)) {
              plots1 = data1;
            } else if (data1.plots && Array.isArray(data1.plots)) {
              plots1 = data1.plots;
            } else {
              console.warn('⚠️ [CropShield] Unexpected response format from soil-sense:', data1);
              plots1 = [];
            }
            
            console.log(`📊 [CropShield] Found ${plots1.length} plots from soil-sense`);
            if (plots1.length > 0) {
              console.log('📋 [CropShield] Sample plot data:', plots1[0]);
            }
            
            plots1.forEach((plot: any) => {
              const plotId = plot.id || plot.plot_id;
              if (plotId && !plotIds.has(String(plotId))) {
                plotIds.add(String(plotId));
                // Normalize plot data structure
                const normalizedPlot = {
                  id: String(plotId),
                  name: plot.name || plot.plot_name || `Plot ${plot.surveyNo || plot.survey_no || plotId.slice(0, 8)}`,
                  plot_name: plot.plot_name || plot.name,
                  survey_no: plot.surveyNo || plot.survey_no,
                  ...plot // Keep all other fields
                };
                allPlots.push(normalizedPlot);
              }
            });
            
            // Log additional info from the structured response
            if (data1.total_count !== undefined) {
              console.log(`📊 [CropShield] Total plots: ${data1.total_count}, User: ${data1.user_context?.farmer_name}`);
            }
          }
        } catch (e: any) {
          console.warn('⚠️ [CropShield] Failed to fetch from soil-sense/plots:', e.message || e);
        }
        
        // Also try land-registration/my-plots to get all plots (including without leases)
        try {
          console.log('🔍 [CropShield] Fetching plots from:', `${API_BASE_URL}/land-registration/my-plots`);
          const response2 = await fetch(`${API_BASE_URL}/land-registration/my-plots`, { 
            method: 'GET',
            headers,
            credentials: 'include',
          });
          
          console.log(`📡 [CropShield] Land-registration response status: ${response2.status} ${response2.statusText}`);
          
          if (response2.status === 401 || response2.status === 403) {
            console.error('❌ [CropShield] Authentication failed for land-registration/my-plots');
            if (allPlots.length === 0) {
              throw new Error('Authentication failed. Please log in again.');
            }
          } else if (response2.ok) {
            const data2 = await response2.json();
            
            // Handle both old format (direct array) and new format (object with plots property)
            let plots2;
            if (Array.isArray(data2)) {
              plots2 = data2;
            } else if (data2.plots && Array.isArray(data2.plots)) {
              plots2 = data2.plots;
            } else {
              console.warn('⚠️ [CropShield] Unexpected response format from land-registration:', data2);
              plots2 = [];
            }
            
            console.log(`📊 [CropShield] Found ${plots2.length} plots from land-registration`);
            if (plots2.length > 0) {
              console.log('📋 [CropShield] Sample plot data:', plots2[0]);
            }
            
            plots2.forEach((plot: any) => {
              const plotId = plot.id || plot.plot_id;
              if (plotId && !plotIds.has(String(plotId))) {
                plotIds.add(String(plotId));
                // Normalize plot data structure
                const normalizedPlot = {
                  id: String(plotId),
                  name: plot.name || plot.plot_name || `Plot ${plot.surveyNo || plot.survey_no || plotId.slice(0, 8)}`,
                  plot_name: plot.plot_name || plot.name,
                  survey_no: plot.surveyNo || plot.survey_no,
                  ...plot // Keep all other fields
                };
                allPlots.push(normalizedPlot);
              }
            });
            
            // Log additional info from the structured response
            if (data2.total_count !== undefined) {
              console.log(`📊 [CropShield] Total plots: ${data2.total_count}, User: ${data2.user_context?.farmer_name}`);
            }
          }
        } catch (e: any) {
          console.warn('⚠️ [CropShield] Failed to fetch from land-registration/my-plots:', e.message || e);
          if (allPlots.length === 0 && e.message?.includes('Authentication')) {
            throw e; // Re-throw auth errors if we have no plots
          }
        }
        
        console.log(`✅ [CropShield] Total unique plots found: ${allPlots.length}`);
        console.log('📋 [CropShield] Final plots array:', allPlots);
        if (allPlots.length > 0) {
          console.log('📋 [CropShield] First plot sample:', allPlots[0]);
        }
        return allPlots;
      } catch (error: any) {
        console.error('❌ Error fetching plots:', error);
        throw error; // Re-throw to let React Query handle it
      }
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: 1, // Retry once on failure
    enabled: typeof window !== 'undefined', // Only run on client side
  });

  // Auto-select first plot if available and none selected
  useEffect(() => {
    if (plotsData && plotsData.length > 0 && !selectedPlotId) {
      setSelectedPlotId(plotsData[0].id);
    }
  }, [plotsData, selectedPlotId]);

  // Store selected plot ID in localStorage so it's available for other components (like NutriDose)
  useEffect(() => {
    if (selectedPlotId) {
      if (typeof window !== 'undefined') {
        localStorage.setItem('agri_aquaguide_selected_field', selectedPlotId);
        localStorage.setItem('plot_id', selectedPlotId);
        localStorage.setItem('plotId', selectedPlotId);
      }
    }
  }, [selectedPlotId]);

  // Fetch weather data from AquaGuide by selected field; no local fallback
  const selectedFieldId = (() => {
    try {
      if (typeof window === 'undefined') return undefined;

      const raw = localStorage.getItem('agri_aquaguide_selected_field');
      if (!raw) return undefined;

      // Try parse JSON (some code stores stringified values)
      let parsed: any = raw;
      try { parsed = JSON.parse(raw); } catch {}

      // If parsed is an object with id, use it
      const candidate = typeof parsed === 'string' ? parsed : (parsed?.id ?? parsed);

      if (isValidUUID(candidate)) return candidate;

      // If it's invalid (e.g., numeric '2'), clear it to avoid backend 400s
      console.warn('Clearing invalid agri_aquaguide_selected_field from localStorage:', candidate);
      localStorage.removeItem('agri_aquaguide_selected_field');
      return undefined;
    } catch (e) {
      return undefined;
    }
  })();

  const { data: weatherData } = useQuery({
    queryKey: ['cropshield-weather', selectedFieldId],
    enabled: !!selectedFieldId,
    queryFn: async () => {
      // Prefer React Query cache from AquaGuide if present
      const cached = queryClient.getQueryData(['aquaguide', 'weather', selectedFieldId!]) as any | undefined;
      if (cached) return cached;

      // Include auth headers required by AquaGuide backend
      const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
      const farmerId = typeof window !== 'undefined' ? localStorage.getItem('farmer_id') : null;
      const headers: HeadersInit = {};
      if (token) (headers as any)['Authorization'] = `Bearer ${token}`;
      if (farmerId) (headers as any)['X-Farmer-Id'] = farmerId;

      const resp = await fetch(`${AQUAGUIDE_API_PREFIX}/weather/${selectedFieldId}`, { headers });
      if (!resp.ok) throw new Error(`Weather fetch failed: ${resp.status}`);
      return resp.json();
    },
    staleTime: 10 * 60 * 1000,
    refetchInterval: 15 * 60 * 1000,
  });

  // Fetch field service vendors from API
  // Note: Backend endpoint /vendors/field-services not implemented yet, using fallback data
  const { data: fieldServiceVendors = [] } = useQuery({
    queryKey: ['cropshield-vendors', analysisData?.classification?.predicted_class],
    queryFn: async () => {
      // TODO: Backend needs to implement /vendors/field-services endpoint
      // For now, return empty array to avoid 422 errors
      console.log('CropShield vendors endpoint not available, using fallback data');
      return [];
    },
    enabled: !!analysisData, // Only fetch when we have analysis data
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Fetch categorized field services (drone, tractor, labor)
  const { data: fieldServices = [] } = useQuery({
    queryKey: ['cropshield-field-services'],
    queryFn: async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/vendors/services-by-category`);
        if (!response.ok) throw new Error('Failed to fetch field services');
        return response.json();
      } catch (error) {
        console.warn('Using fallback field services data:', error);
        return [];
      }
    },
    staleTime: 15 * 60 * 1000, // 15 minutes
  });

  // Fetch treatment history
  const { data: treatmentHistory = [] } = useQuery({
    queryKey: ['cropshield-treatment-history'],
    queryFn: async () => {
      try {
  const response = await fetch(`${API_BASE_URL}/treatment-history`);
        if (!response.ok) throw new Error('Failed to fetch treatment history');
        return response.json();
      } catch (error) {
        console.warn('Using fallback treatment history:', error);
        return [];
      }
    },
    staleTime: 5 * 60 * 1000,
  });

  // Fetch proof of delivery records
  const { data: deliveryProofs = [] } = useQuery({
    queryKey: ['cropshield-delivery-proofs'],
    queryFn: async () => {
      try {
  const response = await fetch(`${API_BASE_URL}/delivery-proofs`);
        if (!response.ok) throw new Error('Failed to fetch delivery proofs');
        return response.json();
      } catch (error) {
        console.warn('Using fallback delivery proofs:', error);
        return [];
      }
    },
    staleTime: 5 * 60 * 1000,
  });

  // Proof of Delivery actions
  const [photoModal, setPhotoModal] = useState<{jobId: string|null, photos: string[]}>({jobId: null, photos: []});
  const openPhotos = async (jobId: string) => {
    try {
      const res = await fetch(`${API_BASE_URL}/delivery-proofs/${jobId}/photos`);
      const data = await res.json();
      setPhotoModal({ jobId, photos: data.photos || [] });
    } catch (e) {
      setPhotoModal({ jobId, photos: [] });
    }
  };
  const viewReceipt = async (jobId: string) => {
    try {
      const res = await fetch(`${API_BASE_URL}/delivery-proofs/${jobId}/receipt`);
      const data = await res.json();
      if (data?.invoice) {
        alert(`Invoice ${data.invoice.invoice_number}\nTotal: ${data.invoice.currency} ${data.invoice.total}`);
      } else {
        alert('No invoice available');
      }
    } catch (e) {
      alert('Failed to load receipt');
    }
  };
  const viewGpsTrack = async (jobId: string) => {
    try {
      const res = await fetch(`${API_BASE_URL}/delivery-proofs/${jobId}/gps-track`);
      const data = await res.json();
      if (data?.track_url) {
        window.open(data.track_url, '_blank');
      } else {
        alert('No GPS track available');
      }
    } catch (e) {
      alert('Failed to load GPS track');
    }
  };

  // Fetch active/ongoing services
  const { data: activeServices = [] } = useQuery({
    queryKey: ['cropshield-active-services'],
    queryFn: async () => {
      try {
  const response = await fetch(`${API_BASE_URL}/active-services`);
        if (!response.ok) throw new Error('Failed to fetch active services');
        return response.json();
      } catch (error) {
        console.warn('Using fallback active services:', error);
        return [];
      }
    },
    staleTime: 2 * 60 * 1000, // 2 minutes - check frequently for status updates
    refetchInterval: 5 * 60 * 1000, // Auto-refresh every 5 minutes
  });

  // Normalize services data to always be an array to prevent runtime map errors
  // Always normalize to array regardless of API payload shape
  const normalizedCropShieldServices = React.useMemo(() => {
    try {
      const src: any = cropShieldServicesRaw as any;
      if (Array.isArray(src)) return src;
      if (src && typeof src === 'object') {
        // Common API shapes: { services: [...] } or { data: [...] }
        const possible = src.services || src.data;
        if (Array.isArray(possible)) return possible;
      }
      return [];
    } catch {
      return [];
    }
  }, [cropShieldServicesRaw]);

  return (
    <>
    <div className="max-w-full mx-auto px-6 py-8">
      <AgriChatAgent />
      <AgriAIPilotSidePeek 
        agentType="CropShield"
        agentName="CropShield"
        agentNameTelugu="పంట రక్షణ"
        services={normalizedCropShieldServices.map((service: any) => ({
          ...service,
          icon: getIconComponent(service.icon || 'Bug')
        }))}
      />
        <Tabs defaultValue="detection" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="detection">AI Detection</TabsTrigger>
            <TabsTrigger value="treatment">Treatment Plans</TabsTrigger>
            <TabsTrigger value="vendors">Field Services</TabsTrigger>
            <TabsTrigger value="monitoring">Monitoring</TabsTrigger>
          </TabsList>

          <TabsContent value="detection" className="space-y-6 mt-6">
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
                        // KEEP camera open for additional captures; do NOT stop tracks
                        // Provide subtle flash feedback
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
                        // Choose a supported mimeType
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
                        // Keep camera open so user can retake; they can close below
                      }}>
                        Stop Recording
                      </Button>
                    )}
                    <Button variant="outline" onClick={() => {
                      // Stop camera and close
                      mediaStreamRef.current?.getTracks().forEach(t => t.stop());
                      mediaStreamRef.current = null;
                      setIsRecording(false);
                      setShowCamera(false);
                    }}>
                      Cancel
                    </Button>
                    <Button variant="secondary" onClick={async () => {
                      // Retake (refresh stream only if missing)
                      if (!mediaStreamRef.current) {
                        try {
                          const stream = await navigator.mediaDevices.getUserMedia({
                            video: { facingMode: { ideal: 'environment' } },
                            audio: true,
                          });
                          mediaStreamRef.current = stream;
                          if (liveVideoRef.current) liveVideoRef.current.srcObject = stream;
                        } catch (err) {
                          setError('Unable to reinitialize camera');
                        }
                      } else {
                        // Just give a quick visual focus indicator
                        const el = liveVideoRef.current;
                        if (el) {
                          el.classList.add('ring-2','ring-primary');
                          setTimeout(() => el.classList.remove('ring-2','ring-primary'), 600);
                        }
                      }
                    }}>
                      Retake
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
                    {/* LLM Model Selection and Plot Selection */}
                    <div className="mb-6 flex items-center gap-4 flex-wrap">
                      {/* <div className="flex items-center gap-2">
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
                      </div> */}
                      <div className="flex items-center gap-2">
                        <label className="text-sm font-medium">Plot:</label>
                        <Select 
                          value={selectedPlotId || undefined} 
                          onValueChange={(value) => {
                            console.log('Plot selected:', value);
                            setSelectedPlotId(value);
                          }}
                          disabled={isLoadingPlots}
                        >
                          <SelectTrigger className="w-64">
                            <SelectValue placeholder={
                              isLoadingPlots 
                                ? "Loading plots..." 
                                : plotsData && Array.isArray(plotsData) && plotsData.length > 0 
                                  ? "Select a plot" 
                                  : plotsError 
                                    ? "Error loading plots" 
                                    : "No plots available"
                            } />
                          </SelectTrigger>
                          <SelectContent>
                            {isLoadingPlots ? (
                              <div className="px-2 py-1.5 text-sm text-muted-foreground flex items-center gap-2">
                                <Loader2 className="w-4 h-4 animate-spin" />
                                Loading plots...
                              </div>
                            ) : plotsData && Array.isArray(plotsData) && plotsData.length > 0 ? (
                              plotsData.map((plot: any) => {
                                // Handle different field name variations from different endpoints
                                const plotName = plot.plot_name || plot.name || `Plot ${plot.survey_no || plot.surveyNo || plot.id?.slice(0, 8) || 'Unknown'}`;
                                const plotId = plot.id || plot.plot_id;
                                if (!plotId) {
                                  console.warn('Plot missing ID:', plot);
                                  return null;
                                }
                                const plotIdString = String(plotId);
                                return (
                                  <SelectItem key={plotIdString} value={plotIdString}>
                                    {plotName}
                                  </SelectItem>
                                );
                              }).filter(Boolean)
                            ) : (
                              <div className="px-2 py-1.5 text-sm text-muted-foreground">
                                {plotsError ? `Error: ${plotsError instanceof Error ? plotsError.message : 'Unknown error'}` : 'No plots available'}
                              </div>
                            )}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    
                    {/* Plot fetch error display */}
                    {plotsError && (
                      <div className="mb-4 p-3 bg-destructive/10 border border-destructive/20 rounded-lg">
                        <p className="text-sm text-destructive font-medium mb-2">
                          Failed to load plots: {plotsError instanceof Error ? plotsError.message : 'Unknown error'}
                        </p>
                        {plotsError instanceof Error && plotsError.message.includes('Authentication') && (
                          <p className="text-xs text-muted-foreground">
                            Please try refreshing the page or logging in again.
                          </p>
                        )}
                      </div>
                    )}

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
                        {/* iOS-specific fallbacks */}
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
                        
                        {detectionResults.map((issue: DetectionResult, index: number) => {
                          const treatmentPoints = toReadablePoints(issue.treatment);
                          const summaryStats = [
                            {
                              label: 'Urgency Window',
                              value: issue.urgency || '—',
                              accent:
                                issue.severity === 'high'
                                  ? 'text-destructive'
                                  : issue.severity === 'medium'
                                  ? 'text-warning'
                                  : 'text-success'
                            },
                            { label: 'Est. Treatment Cost', value: issue.cost || '—' },
                            { label: 'Affected Area', value: issue.affectedArea || '—' },
                            { label: 'Issue Type', value: issue.type === 'pest' ? 'Pest Infestation' : 'Disease' }
                          ];
                          return (
                            <div key={index} className="p-6 border border-border/80 rounded-2xl bg-background/95 shadow-sm">
                              <div className="flex flex-wrap items-start justify-between gap-6 mb-6 pb-6 border-b border-border/50">
                                <div className="flex-1 min-w-0">
                                  <p className="text-xs uppercase tracking-wider text-muted-foreground mb-2 font-semibold letter-spacing-0.5">
                                    {issue.type === 'pest' ? 'Pest Detection' : 'Disease Detection'}
                                  </p>
                                  <div className="flex flex-wrap items-center gap-3 mb-2">
                                    <h4 className="text-2xl font-bold text-foreground flex items-center gap-2.5 tracking-tight">
                                      <AlertTriangle
                                        className={`w-6 h-6 flex-shrink-0 ${
                                          issue.severity === 'high'
                                            ? 'text-destructive'
                                            : issue.severity === 'medium'
                                            ? 'text-warning'
                                            : 'text-success'
                                        }`}
                                      />
                                      <span className="break-words">{issue.name}</span>
                                    </h4>
                                    <Badge
                                      variant={
                                        issue.severity === 'high'
                                          ? 'destructive'
                                          : issue.severity === 'medium'
                                          ? 'default'
                                          : 'secondary'
                                      }
                                      className="text-xs font-semibold px-2.5 py-0.5"
                                    >
                                      {issue.severity}
                                    </Badge>
                                  </div>
                                  <p className="text-sm text-muted-foreground font-medium leading-relaxed">{issue.telugu}</p>
                                </div>
                                <div className="text-right flex-shrink-0">
                                  <p className="text-xs uppercase text-muted-foreground tracking-wider font-semibold mb-1">Confidence</p>
                                  <p className="text-3xl font-bold text-primary tracking-tight">{issue.confidence}%</p>
                                </div>
                              </div>

                              <div className="grid gap-6 md:grid-cols-[1.75fr_1fr]">
                                <div className="space-y-5">
                                  <div className="rounded-2xl border border-primary/20 bg-primary/5 p-5">
                                    <p className="text-xs uppercase text-muted-foreground tracking-wider mb-4 font-semibold">
                                      Recommended Actions
                                    </p>
                                    {treatmentPoints.length > 0 ? (
                                      <div className="space-y-3">
                                        {treatmentPoints.map((point, pointIndex) => (
                                          <div 
                                            key={pointIndex}
                                            className="flex items-start gap-4 p-4 rounded-lg bg-background/60 border border-border/60 hover:bg-background/90 transition-all duration-200 shadow-sm hover:shadow-md"
                                          >
                                            <div className="flex-shrink-0 mt-0.5 w-6 h-6 rounded-full bg-primary/15 flex items-center justify-center ring-2 ring-primary/10">
                                              <CheckCircle className="w-4 h-4 text-primary" strokeWidth={2.5} />
                                            </div>
                                            <p className="flex-1 text-sm text-foreground leading-relaxed text-left font-normal tracking-normal">
                                              {point}
                                            </p>
                                          </div>
                                        ))}
                                      </div>
                                    ) : (
                                      <p className="text-sm text-muted-foreground leading-relaxed text-left">
                                        {issue.treatment || 'Guidance will appear once the AI recommendation is ready.'}
                                      </p>
                                    )}
                                  </div>

                                  <div className="space-y-4">
                                    <div className="grid gap-4 sm:grid-cols-2">
                                      <div className="rounded-xl border border-border/60 bg-background p-5 min-h-[110px] flex flex-col shadow-sm">
                                        <div className="flex items-center gap-2.5 mb-3">
                                          <Target className="w-4 h-4 text-primary flex-shrink-0" />
                                          <p className="text-xs uppercase text-muted-foreground tracking-wider font-semibold">
                                            Buffer Zone
                                          </p>
                                        </div>
                                        <p className="text-sm font-medium text-foreground leading-relaxed flex-1 text-left break-words">
                                          {issue.bufferZone || '—'}
                                        </p>
                                      </div>
                                      <div className="rounded-xl border border-border/60 bg-background p-5 min-h-[110px] flex flex-col shadow-sm">
                                        <div className="flex items-center gap-2.5 mb-3">
                                          <Clock className="w-4 h-4 text-primary flex-shrink-0" />
                                          <p className="text-xs uppercase text-muted-foreground tracking-wider font-semibold">
                                            Safety Period
                                          </p>
                                        </div>
                                        <p className="text-sm font-medium text-foreground leading-relaxed flex-1 text-left break-words">
                                          {issue.safetyPeriod || '—'}
                                        </p>
                                      </div>
                                    </div>
                                    <div className="rounded-xl border border-info/30 bg-info/10 p-5 shadow-sm">
                                      <div className="flex items-center gap-2.5 mb-3">
                                        <CloudRain className="w-4 h-4 text-info flex-shrink-0" />
                                        <p className="text-xs uppercase text-info tracking-wider font-semibold">
                                          Weather Watch
                                        </p>
                                      </div>
                                      <p className="text-sm font-medium text-info leading-relaxed text-left break-words">
                                        {issue.weatherRisk || 'Favorable conditions for application'}
                                      </p>
                                    </div>
                                  </div>
                                </div>

                                <div className="rounded-2xl border border-border/60 bg-gradient-to-br from-background to-muted/30 p-6 space-y-6 shadow-sm">
                                  <div className="text-center space-y-4 pb-4 border-b border-border/50">
                                    <p className="text-xs uppercase text-muted-foreground tracking-wider font-semibold mb-1">Confidence Score</p>
                                    <p className="text-5xl font-bold text-primary tracking-tight">{issue.confidence}%</p>
                                    <Progress value={issue.confidence} className="h-3 bg-muted/50" />
                                  </div>
                                  <div className="space-y-4">
                                    {summaryStats.map((stat) => (
                                      <div key={stat.label} className="flex items-start justify-between gap-4 py-2 border-b border-border/30 last:border-0 last:pb-0">
                                        <span className="text-muted-foreground text-xs uppercase tracking-wide font-semibold text-left leading-tight flex-shrink-0 max-w-[50%]">
                                          {stat.label}
                                        </span>
                                        <span className={`font-semibold text-right text-sm leading-relaxed break-words ${stat.accent ?? 'text-foreground'} flex-1`}>
                                          {stat.value}
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })}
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

          <TabsContent value="treatment" className="space-y-6 mt-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <Card className="agri-card">
                <CardHeader>
                  <CardTitle>Treatment Protocols | చికిత్స ప్రోటోకాల్స్</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {detectionResults.length > 0 ? (
                      <>
                        {detectionResults.map((issue, index) => (
                          <div 
                            key={index}
                            className={`p-4 rounded-lg border ${
                              issue.severity === 'high' ? 'bg-destructive/10 border-destructive/20' :
                              issue.severity === 'medium' ? 'bg-warning/10 border-warning/20' :
                              'bg-success/10 border-success/20'
                            }`}
                          >
                            <h3 className={`font-semibold mb-2 ${
                              issue.severity === 'high' ? 'text-destructive' :
                              issue.severity === 'medium' ? 'text-warning' :
                              'text-success'
                            }`}>
                              {issue.severity === 'high' ? '🚨' : issue.severity === 'medium' ? '⚠️' : '✅'} 
                              {issue.severity === 'high' ? ' Immediate Action Required' :
                               issue.severity === 'medium' ? ' Action Needed' : ' Monitor'}
                            </h3>
                            <p className="text-sm mb-3">
                              {issue.name} ({issue.telugu}) detected with {issue.confidence}% confidence. 
                              {issue.severity === 'high' ? ' Treatment needed within ' + issue.urgency :
                               issue.severity === 'medium' ? ' Action recommended within ' + issue.urgency :
                               ' Monitor and assess severity.'}
                            </p>
                            <div className="space-y-2 text-sm">
                              <div className="flex justify-between">
                                <span>Treatment:</span>
                                <span className="font-semibold">{issue.treatment}</span>
                              </div>
                              <div className="flex justify-between">
                                <span>Cost:</span>
                                <span className="font-semibold">{issue.cost}</span>
                              </div>
                              <div className="flex justify-between">
                                <span>Urgency:</span>
                                <span className="font-semibold">{issue.urgency}</span>
                              </div>
                              <div className="flex justify-between">
                                <span>Buffer Zone:</span>
                                <span className="font-semibold">{issue.bufferZone}</span>
                              </div>
                              <div className="flex justify-between">
                                <span>Safety Period:</span>
                                <span className="font-semibold">{issue.safetyPeriod}</span>
                              </div>
                            </div>
                            <div className="flex gap-2 mt-4">
                              {issue.severity === 'high' && (
                                <Button 
                                  size="sm" 
                                  className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
                                  onClick={() => {
                                    setSelectedIssueForEmergency(issue);
                                    setShowEmergencyModal(true);
                                    fetchEmergencyCopilots();
                                  }}
                                >
                                  🚨 Emergency Treatment
                                </Button>
                              )}
                              {issue.severity === 'medium' && (
                                <Button 
                                  size="sm" 
                                  className="bg-warning hover:bg-warning/90 text-warning-foreground"
                                  onClick={() => {
                                    setSelectedIssueForSchedule(issue);
                                    setShowScheduleModal(true);
                                  }}
                                >
                                  Schedule Treatment
                                </Button>
                              )}
                              <Button 
                                size="sm" 
                                variant="outline"
                                onClick={() => {
                                  setSelectedIssueForExpert(issue);
                                  setShowExpertModal(true);
                                  fetchExperts();
                                }}
                              >
                                Get Expert Advice
                              </Button>
                            </div>
                          </div>
                        ))}
                        
                        {analysisResponse && (
                          <div className="p-5 rounded-2xl border border-info/30 bg-info/5 space-y-4">
                            <div className="flex items-start gap-3">
                              <div className="rounded-full bg-info/20 text-info p-2">
                                <Zap className="w-4 h-4" />
                              </div>
                              <div>
                                <h3 className="text-base font-semibold text-info">AI Recommendation</h3>
                                <p className="text-sm text-muted-foreground">
                                  Generated by {analysisResponse.agent_decision.selected_provider}
                                </p>
                              </div>
                            </div>
                            {aiRecommendationSections.length > 0 ? (
                              <div className="space-y-3">
                                {aiRecommendationSections.map((section, sectionIndex) => (
                                  <div
                                    key={`${section.title}-${sectionIndex}`}
                                    className="rounded-xl border border-border/60 bg-background p-5 shadow-sm"
                                  >
                                    <div className="flex items-center gap-3 mb-4">
                                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary flex-shrink-0">
                                        {sectionIndex === 0 ? (
                                          <Target className="w-4 h-4" strokeWidth={2} />
                                        ) : sectionIndex === 1 ? (
                                          <CheckCircle className="w-4 h-4" strokeWidth={2} />
                                        ) : sectionIndex === 2 ? (
                                          <Shield className="w-4 h-4" strokeWidth={2} />
                                        ) : (
                                          <AlertTriangle className="w-4 h-4" strokeWidth={2} />
                                        )}
                                      </span>
                                      <h4 className="text-base font-semibold text-foreground tracking-tight">{section.title}</h4>
                                    </div>
                                    <div className="space-y-3">
                                      {buildBulletGroups(section.bullets, sectionIndex).map((group: BulletGroup, groupIndex: number) => {
                                        // Map icon string to actual icon component
                                        const getIconComponent = (iconName?: string) => {
                                          if (!iconName) return null;
                                          const iconProps = { className: "w-4 h-4 text-primary", strokeWidth: 2 };
                                          switch (iconName) {
                                            case 'CheckCircle': return <CheckCircle {...iconProps} />;
                                            case 'Target': return <Target {...iconProps} />;
                                            case 'Shield': return <Shield {...iconProps} />;
                                            case 'AlertTriangle': return <AlertTriangle {...iconProps} />;
                                            case 'Info': return <AlertCircle {...iconProps} />;
                                            case 'Lightbulb': return <Zap {...iconProps} />;
                                            default: return <CheckCircle {...iconProps} />;
                                          }
                                        };

                                        return (
                                          <div key={`${section.title}-group-${groupIndex}`} className="space-y-3">
                                            {(group.title || group.headingIcon) && (
                                              <div className="flex items-center gap-3 mb-2">
                                                {group.headingIcon && (
                                                  <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-primary/10 text-primary flex-shrink-0 ring-1 ring-primary/20">
                                                    {getIconComponent(group.headingIcon)}
                                                  </span>
                                                )}
                                                <p className="text-sm font-semibold text-foreground tracking-tight leading-snug">
                                                  {group.title}
                                                </p>
                                              </div>
                                            )}
                                          {group.italicNotes.map((note, noteIdx) => (
                                            <p
                                              key={`${section.title}-group-${groupIndex}-note-${noteIdx}`}
                                              className="text-xs italic text-muted-foreground leading-relaxed text-left pl-2 border-l-2 border-border/30"
                                            >
                                              {note}
                                            </p>
                                          ))}
                                          {group.points.length > 0 && (
                                            <div className="space-y-3">
                                              {group.points.map((point, pointIdx) => (
                                                <div 
                                                  key={`${section.title}-group-${groupIndex}-point-${pointIdx}`} 
                                                  className="flex items-start gap-4 p-4 rounded-lg bg-muted/30 border border-border/50 hover:bg-muted/50 transition-all duration-200 shadow-sm hover:shadow-md"
                                                >
                                                  <div className="flex-shrink-0 mt-0.5 w-6 h-6 rounded-full bg-primary/15 flex items-center justify-center ring-2 ring-primary/10">
                                                    <CheckCircle className="w-4 h-4 text-primary" strokeWidth={2.5} />
                                                  </div>
                                                  <p className="flex-1 text-sm text-foreground leading-relaxed text-left font-normal tracking-normal break-words">
                                                    {point}
                                                  </p>
                                                </div>
                                              ))}
                                            </div>
                                          )}
                                        </div>
                                        );
                                      })}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <p className="text-sm leading-relaxed text-muted-foreground">
                                {stripInlineMarkdown(analysisResponse.agent_decision.selected_response)}
                              </p>
                            )}
                            <div className="grid gap-3 sm:grid-cols-3 text-sm">
                              <div className="rounded-xl border bg-background p-3">
                                <p className="text-xs uppercase text-muted-foreground">Confidence</p>
                                <p className="text-base font-semibold">
                                  {Math.round(analysisResponse.agent_decision.confidence * 100)}%
                                </p>
                              </div>
                              <div className="rounded-xl border bg-background p-3">
                                <p className="text-xs uppercase text-muted-foreground">Provider</p>
                                <p className="text-base font-semibold">
                                  {analysisResponse.agent_decision.selected_provider}
                                </p>
                              </div>
                              <div className="rounded-xl border bg-background p-3">
                                <p className="text-xs uppercase text-muted-foreground">Processing Time</p>
                                <p className="text-base font-semibold">
                                  {typeof analysisResponse.processing_time_seconds === 'number'
                                    ? `${analysisResponse.processing_time_seconds.toFixed(1)}s`
                                    : '—'}
                                </p>
                              </div>
                            </div>
                            {analysisResponse.agent_decision.reasoning && (
                              <div className="rounded-xl border border-dashed border-info/40 bg-info/10 p-3">
                                <p className="text-xs uppercase text-muted-foreground mb-1">Reasoning</p>
                                <p className="text-sm leading-relaxed text-info">
                                  {stripInlineMarkdown(analysisResponse.agent_decision.reasoning)}
                                </p>
                              </div>
                            )}
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="text-center p-4 bg-muted/10 rounded-lg border border-muted/20">
                        <div className="text-lg font-semibold text-muted-foreground">No Treatment Plans Yet</div>
                        <p className="text-sm text-muted-foreground">Upload and analyze an image to get treatment recommendations</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card className="agri-card">
                <CardHeader>
                  <CardTitle>Application Guidelines | అప్లికేషన్ మార్గదర్శకాలు</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="p-4 bg-gradient-field rounded-lg border border-primary/20">
                      <h4 className="font-semibold mb-3">Spray Conditions</h4>
                      <div className="grid grid-cols-2 gap-3 text-sm">
                        <div>
                          <p className="text-muted-foreground">Wind Speed</p>
                          <p className="font-semibold">
                            {weatherData?.current?.windSpeed ?? weatherData?.current?.wind_speed ?? '—'}{(weatherData?.current?.windSpeed || weatherData?.current?.wind_speed) ? ' km/h' : ''}
                          </p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Temperature</p>
                          <p className="font-semibold">
                            {weatherData?.current?.temperature ?? '—'}{weatherData?.current?.temperature != null ? '°C' : ''}
                          </p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Humidity</p>
                          <p className="font-semibold">
                            {weatherData?.current?.humidity ?? '—'}{weatherData?.current?.humidity != null ? '%' : ''}
                          </p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Rain Probability</p>
                          <p className="font-semibold">
                            {weatherData?.current?.rainProbability ?? '—'}{weatherData?.current?.rainProbability != null ? '%' : ''}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <h4 className="font-semibold">Safety Protocols</h4>
                      <div className="space-y-2 text-sm">
                        <div className="flex items-center gap-2">
                          <CheckCircle className="w-4 h-4 text-success" />
                          <span>Wear protective equipment</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <CheckCircle className="w-4 h-4 text-success" />
                          <span>Check wind direction</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <CheckCircle className="w-4 h-4 text-success" />
                          <span>Maintain buffer zones</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <CheckCircle className="w-4 h-4 text-success" />
                          <span>Follow pre-harvest intervals</span>
                        </div>
                      </div>
                    </div>

                    <div className="p-3 bg-info/10 rounded border border-info/20">
                      <h4 className="font-semibold text-sm mb-2">Application Checklist</h4>
                      <div className="space-y-1 text-xs">
                        <div className="flex items-center gap-2">
                          <input type="checkbox" className="rounded" />
                          <span>Equipment calibrated</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <input type="checkbox" className="rounded" />
                          <span>Weather conditions suitable</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <input type="checkbox" className="rounded" />
                          <span>Buffer zones marked</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <input type="checkbox" className="rounded" />
                          <span>Safety gear ready</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="vendors" className="space-y-6 mt-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2">
                <Card className="agri-card">
                  <CardHeader>
                    <CardTitle>Field Services Marketplace | క్షేత్ర సేవల మార్కెట్‌ప్లేస్</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Tabs defaultValue="drone" className="w-full">
                      <TabsList className="grid w-full grid-cols-3">
                        <TabsTrigger value="drone">Drone Services</TabsTrigger>
                        <TabsTrigger value="tractor">Tractor Services</TabsTrigger>
                        <TabsTrigger value="labor">Labor Services</TabsTrigger>
                      </TabsList>

                      {fieldServices.map((service: any, index: number) => (
                        <TabsContent key={index} value={service.category.toLowerCase().split(' ')[0]} className="space-y-4 mt-4">
                          <h3 className="text-lg font-semibold">{service.category}</h3>
                          <div className="space-y-4">
                            {service.providers.map((provider: any, pIndex: number) => (
                              <div key={pIndex} className="p-4 border border-border rounded-lg hover:shadow-md transition-shadow">
                                <div className="flex justify-between items-start mb-3">
                                  <div>
                                    <h4 className="font-semibold">{provider.name}</h4>
                                    <div className="flex items-center gap-2 mt-1">
                                      <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                                      <span className="text-sm">{provider.rating}</span>
                                      <Badge variant="outline">{provider.time}</Badge>
                                    </div>
                                  </div>
                                  <div className="text-right">
                                    <p className="font-bold text-primary">{provider.price}</p>
                                    <Badge className="bg-success text-success-foreground">Available</Badge>
                                  </div>
                                </div>
                                
                                <div className="flex gap-2">
                                  <Button size="sm" className="agri-button-primary flex-1">
                                    <ShoppingCart className="w-4 h-4 mr-2" />
                                    Book Service
                                  </Button>
                                  <Button size="sm" variant="outline">
                                    <Phone className="w-4 h-4" />
                                  </Button>
                                  <Button size="sm" variant="outline">
                                    <Eye className="w-4 h-4" />
                                  </Button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </TabsContent>
                      ))}
                    </Tabs>
                  </CardContent>
                </Card>
              </div>

              <div className="space-y-6">
                <Card className="agri-card">
                  <CardHeader>
                    <CardTitle>Service Request</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div>
                        <label className="text-sm font-medium">Service Type</label>
                        <Select>
                          <SelectTrigger>
                            <SelectValue placeholder="Select service" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="drone">Drone Spray</SelectItem>
                            <SelectItem value="tractor">Tractor Application</SelectItem>
                            <SelectItem value="manual">Manual Labor</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div>
                        <label className="text-sm font-medium">Area (acres)</label>
                        <Input type="number" placeholder="Enter area" />
                      </div>
                      
                      <div>
                        <label className="text-sm font-medium">Urgency</label>
                        <Select>
                          <SelectTrigger>
                            <SelectValue placeholder="Select urgency" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="immediate">Immediate</SelectItem>
                            <SelectItem value="today">Today</SelectItem>
                            <SelectItem value="tomorrow">Tomorrow</SelectItem>
                            <SelectItem value="week">This Week</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div>
                        <label className="text-sm font-medium">Additional Notes</label>
                        <Textarea placeholder="Special requirements..." rows={3} />
                      </div>
                      
                      <Button className="w-full agri-button-primary">
                        <AlertTriangle className="w-4 h-4 mr-2" />
                        Send Emergency Alert
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                <Card className="agri-card">
                  <CardHeader>
                    <CardTitle>Active Services</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3 text-sm">
                      {activeServices.length > 0 ? (
                        activeServices.map((service: any, index: number) => (
                          <div key={index} className={`flex justify-between items-center p-3 rounded ${
                            service.status === 'in-progress' ? 'bg-warning/10' : 
                            service.status === 'completed' ? 'bg-success/10' : 'bg-info/10'
                          }`}>
                            <div>
                              <p className="font-semibold">{service.provider}</p>
                              <p className="text-xs text-muted-foreground">
                                {service.area} • {service.treatment}
                              </p>
                            </div>
                            <Badge className={
                              service.status === 'in-progress' ? 'bg-warning text-warning-foreground' :
                              service.status === 'completed' ? 'bg-success text-success-foreground' :
                              'bg-info text-info-foreground'
                            }>
                              {service.status === 'in-progress' ? 'In Progress' : 
                               service.status === 'completed' ? 'Completed' : service.status}
                            </Badge>
                          </div>
                        ))
                      ) : (
                        <div className="text-center p-6 bg-muted/10 rounded-lg border border-muted/20">
                          <CheckCircle className="w-10 h-10 mx-auto mb-2 text-muted-foreground" />
                          <p className="text-sm text-muted-foreground">No active services</p>
                          <p className="text-xs text-muted-foreground mt-1">
                            Book a service to see it here
                          </p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="monitoring" className="space-y-6 mt-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <Card className="agri-card">
                <CardHeader>
                  <CardTitle>Treatment History | చికిత్స చరిత్ర</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3 text-sm">
                    {treatmentHistory.length > 0 ? (
                      treatmentHistory.map((treatment: any, index: number) => (
                        <div key={index} className={`flex justify-between items-center p-3 rounded ${
                          treatment.status === 'completed' ? 'bg-success/10' : 'bg-muted'
                        }`}>
                          <div>
                            <p className="font-semibold">{treatment.date} - {treatment.treatment}</p>
                            <p className="text-xs text-muted-foreground">
                              {treatment.area} • {treatment.purpose}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {treatment.provider} • {treatment.cost}
                            </p>
                          </div>
                          <div className="text-right">
                            <Badge className={treatment.status === 'completed' ? 'bg-success text-success-foreground' : ''}>
                              {treatment.status === 'completed' ? 'Completed' : treatment.status}
                            </Badge>
                            {treatment.effectiveness && (
                              <p className="text-xs mt-1">{treatment.effectiveness}% effective</p>
                            )}
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-center p-8 bg-muted/10 rounded-lg border border-muted/20">
                        <Clock className="w-12 h-12 mx-auto mb-3 text-muted-foreground" />
                        <p className="text-sm text-muted-foreground">No treatment history available</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Treatment records will appear here after services are completed
                        </p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card className="agri-card">
                <CardHeader>
                  <CardTitle>Proof of Delivery | డెలివరీ రుజువు</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {deliveryProofs.length > 0 ? (
                      deliveryProofs.map((proof: any, index: number) => (
                        <div key={index} className="p-4 border border-border rounded-lg">
                          <div className="flex justify-between items-start mb-3">
                            <div>
                              <h4 className="font-semibold">{proof.date} - {proof.treatment}</h4>
                              <p className="text-sm text-muted-foreground">{proof.provider}</p>
                            </div>
                            <Badge className="bg-success text-success-foreground">
                              {proof.verified ? 'Verified' : 'Pending'}
                            </Badge>
                          </div>
                          
                          <div className="grid grid-cols-2 gap-3 text-sm mb-3">
                            <div>
                              <p className="text-muted-foreground">Start Time</p>
                              <p className="font-semibold">{proof.startTime}</p>
                            </div>
                            <div>
                              <p className="text-muted-foreground">End Time</p>
                              <p className="font-semibold">{proof.endTime}</p>
                            </div>
                            <div>
                              <p className="text-muted-foreground">{proof.gpsLocation ? 'GPS Location' : 'Equipment'}</p>
                              <p className="font-semibold">{proof.gpsLocation || proof.equipment}</p>
                            </div>
                            <div>
                              <p className="text-muted-foreground">Area Covered</p>
                              <p className="font-semibold">{proof.areaCovered}</p>
                            </div>
                          </div>
                          
                          <div className="flex gap-2">
                            <Button size="sm" variant="outline" className="flex-1" onClick={() => openPhotos(proof.job_id)}>
                              <Eye className="w-3 h-3 mr-1" />
                              View Photos {typeof proof.photos === 'number' && proof.photos > 0 ? `(${proof.photos})` : ''}
                            </Button>
                            {proof.gpsLocation ? (
                              <Button size="sm" variant="outline" className="flex-1" onClick={() => viewGpsTrack(proof.job_id)}>
                                <FileText className="w-3 h-3 mr-1" />
                                GPS Track
                              </Button>
                            ) : (
                              <Button size="sm" variant="outline" className="flex-1" onClick={() => viewReceipt(proof.job_id)}>
                                <FileText className="w-3 h-3 mr-1" />
                                Receipt
                              </Button>
                            )}
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-center p-8 bg-muted/10 rounded-lg border border-muted/20">
                        <FileText className="w-12 h-12 mx-auto mb-3 text-muted-foreground" />
                        <p className="text-sm text-muted-foreground">No delivery proofs available</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Delivery records with photos and GPS tracking will appear here
                        </p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
        
        <AgentVideoSection
          agentName="CropShield"
          agentNameTelugu="పంట రక్షణ"
          videos={[
            {
              title: "AI Pest Detection in Action",
              titleTelugu: "AI పెస్ట్ గుర్తింపు ప్రక్రియ",
              duration: "6:50",
              type: "demo"
            },
            {
              title: "Integrated Pest Management",
              titleTelugu: "సమగ్ర కీట నిర్వహణ",
              duration: "13:30",
              type: "tutorial"
            },
            {
              title: "90% Crop Loss Prevention Success",
              titleTelugu: "90% పంట నష్ట నివారణ విజయం",
              duration: "7:20",
              type: "case-study"
            }
          ]}
        />
      </div>
    {/* Schedule Treatment Modal */}
    {showScheduleModal && selectedIssueForSchedule && (
      <div 
        className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 overflow-y-auto" 
        onClick={() => setShowScheduleModal(false)}
      >
        <div 
          className="bg-background rounded-xl w-full max-w-2xl border-2 border-border shadow-2xl my-8 max-h-[90vh] overflow-hidden flex flex-col" 
          onClick={e => e.stopPropagation()}
        >
          {/* Header with border */}
          <div className="p-6 border-b border-border bg-muted/30">
            <div className="flex justify-between items-start gap-4">
              <div className="flex-1">
                <h3 className="text-2xl font-bold mb-1">Schedule Treatment</h3>
                <p className="text-sm text-muted-foreground">Plan treatment application for {selectedIssueForSchedule.name}</p>
              </div>
              <Button 
                size="sm" 
                variant="ghost" 
                className="rounded-full hover:bg-destructive/10 hover:text-destructive"
                onClick={() => setShowScheduleModal(false)}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>
          
          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* Issue Summary */}
            <div className="p-5 bg-gradient-to-br from-primary/5 to-primary/10 rounded-xl border-2 border-primary/30 shadow-sm">
              <div className="flex items-start gap-4 mb-4">
                <div className={`p-2 rounded-lg ${selectedIssueForSchedule.severity === 'high' ? 'bg-destructive/20' : selectedIssueForSchedule.severity === 'medium' ? 'bg-warning/20' : 'bg-success/20'}`}>
                  <AlertTriangle className={`w-6 h-6 ${selectedIssueForSchedule.severity === 'high' ? 'text-destructive' : selectedIssueForSchedule.severity === 'medium' ? 'text-warning' : 'text-success'}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-bold text-lg mb-1 break-words">{selectedIssueForSchedule.name}</h4>
                  <p className="text-sm text-muted-foreground mb-2">{selectedIssueForSchedule.telugu}</p>
                  <Badge className={`${selectedIssueForSchedule.severity === 'high' ? 'bg-destructive' : selectedIssueForSchedule.severity === 'medium' ? 'bg-warning' : 'bg-success'} text-white`}>
                    {selectedIssueForSchedule.severity.toUpperCase()}
                  </Badge>
                </div>
              </div>
              <div className="space-y-2 text-sm border-t border-primary/20 pt-4">
                <div className="flex flex-col gap-1">
                  <span className="font-semibold text-primary">Treatment:</span>
                  <p className="text-foreground leading-relaxed">{selectedIssueForSchedule.treatment.substring(0, 150)}...</p>
                </div>
                {selectedIssueForSchedule.cost && (
                  <div className="flex items-center gap-2 pt-2 border-t border-primary/10">
                    <span className="font-semibold text-primary">Estimated Cost:</span>
                    <span className="text-foreground font-bold">{selectedIssueForSchedule.cost}</span>
                  </div>
                )}
                {selectedIssueForSchedule.bufferZone && (
                  <div className="flex flex-col gap-1 pt-2 border-t border-primary/10">
                    <span className="font-semibold text-primary">Buffer Zone:</span>
                    <p className="text-foreground">{selectedIssueForSchedule.bufferZone}</p>
                  </div>
                )}
                {selectedIssueForSchedule.safetyPeriod && (
                  <div className="flex flex-col gap-1 pt-2 border-t border-primary/10">
                    <span className="font-semibold text-primary">Safety Period:</span>
                    <p className="text-foreground">{selectedIssueForSchedule.safetyPeriod}</p>
                  </div>
                )}
              </div>
            </div>
            
            {/* Schedule Date and Time */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="block text-sm font-semibold">Schedule Date *</label>
                <Input
                  type="date"
                  value={scheduleDate}
                  onChange={(e) => setScheduleDate(e.target.value)}
                  min={new Date().toISOString().split('T')[0]}
                  required
                  className="border-2 focus:border-primary"
                />
              </div>
              <div className="space-y-2">
                <label className="block text-sm font-semibold">Preferred Time *</label>
                <Input
                  type="time"
                  value={scheduleTime}
                  onChange={(e) => setScheduleTime(e.target.value)}
                  required
                  className="border-2 focus:border-primary"
                />
              </div>
            </div>
            
            {/* Selected Plot */}
            <div className="space-y-2">
              <label className="block text-sm font-semibold">Plot</label>
              <Input
                value={Array.isArray(plotsData) ? (plotsData.find((p: any) => p.id === selectedPlotId)?.plot_name || plotsData.find((p: any) => p.id === selectedPlotId)?.name || 'Selected Plot') : 'Selected Plot'}
                disabled
                className="bg-muted/50 border-2 border-border cursor-not-allowed"
              />
            </div>
            
            {/* Additional Notes */}
            <div className="space-y-2">
              <label className="block text-sm font-semibold">Additional Notes (Optional)</label>
              <Textarea
                value={scheduleNotes}
                onChange={(e) => setScheduleNotes(e.target.value)}
                placeholder="Add any special instructions or requirements..."
                rows={4}
                className="border-2 focus:border-primary resize-none"
              />
            </div>
          </div>
          
          {/* Footer with border */}
          <div className="p-6 border-t border-border bg-muted/30 flex gap-3 justify-end">
            <Button 
              variant="outline" 
              onClick={() => setShowScheduleModal(false)}
              className="min-w-[100px]"
            >
              Cancel
            </Button>
            <Button 
              onClick={handleScheduleTreatment}
              disabled={!scheduleDate || isScheduling}
              className="agri-button-primary min-w-[180px]"
            >
              {isScheduling ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Scheduling...
                </>
              ) : (
                <>
                  <Calendar className="w-4 h-4 mr-2" />
                  Schedule Treatment
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    )}

    {/* Emergency Treatment Modal */}
    {showEmergencyModal && selectedIssueForEmergency && (
      <div 
        className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 overflow-y-auto" 
        onClick={() => setShowEmergencyModal(false)}
      >
        <div 
          className="bg-background rounded-xl w-full max-w-4xl border-2 border-destructive shadow-2xl my-8 max-h-[90vh] overflow-hidden flex flex-col" 
          onClick={e => e.stopPropagation()}
        >
          {/* Header with emergency styling */}
          <div className="p-6 border-b border-destructive bg-destructive/10">
            <div className="flex justify-between items-start gap-4">
              <div className="flex-1">
                <h3 className="text-2xl font-bold mb-1 flex items-center gap-2 text-destructive">
                  🚨 Emergency Treatment
                </h3>
                <p className="text-sm text-muted-foreground">Immediate action required for {selectedIssueForEmergency.name}</p>
              </div>
              <Button 
                size="sm" 
                variant="ghost" 
                className="rounded-full hover:bg-destructive/10 hover:text-destructive"
                onClick={() => setShowEmergencyModal(false)}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>
          
          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* Issue Summary */}
            <div className="p-5 bg-gradient-to-br from-destructive/10 to-destructive/5 rounded-xl border-2 border-destructive/30 shadow-sm">
              <div className="flex items-start gap-4 mb-4">
                <div className="p-2 rounded-lg bg-destructive/20">
                  <AlertTriangle className="w-6 h-6 text-destructive" />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-bold text-lg mb-1 break-words text-destructive">{selectedIssueForEmergency.name}</h4>
                  <p className="text-sm text-muted-foreground mb-2">{selectedIssueForEmergency.telugu}</p>
                  <Badge className="bg-destructive text-white">
                    HIGH SEVERITY - IMMEDIATE ACTION REQUIRED
                  </Badge>
                </div>
              </div>
              <div className="space-y-2 text-sm border-t border-destructive/20 pt-4">
                <div className="flex flex-col gap-1">
                  <span className="font-semibold text-destructive">Treatment:</span>
                  <p className="text-foreground leading-relaxed">{selectedIssueForEmergency.treatment.substring(0, 150)}...</p>
                </div>
                {selectedIssueForEmergency.cost && (
                  <div className="flex items-center gap-2 pt-2 border-t border-destructive/10">
                    <span className="font-semibold text-destructive">Estimated Cost:</span>
                    <span className="text-foreground font-bold">{selectedIssueForEmergency.cost}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Available Copilots Today */}
            <div className="space-y-4">
              <div>
                <h4 className="font-bold text-lg mb-2">Immediately Available Copilots</h4>
                <p className="text-sm text-muted-foreground mb-4">Select a copilot available today for emergency treatment</p>
              </div>

              {loadingEmergencyCopilots ? (
                <div className="flex justify-center items-center py-12">
                  <Loader2 className="w-8 h-8 animate-spin text-destructive" />
                  <span className="ml-3 text-muted-foreground">Loading available copilots...</span>
                </div>
              ) : emergencyCopilots.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground border-2 border-dashed border-border rounded-xl">
                  <AlertCircle className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p className="font-semibold">No copilots available today for emergency treatment.</p>
                  <p className="text-sm mt-2">Please try:</p>
                  <ul className="text-sm mt-2 space-y-1">
                    <li>• Call copilots directly for immediate assistance</li>
                    <li>• Check back in a few hours for new availability</li>
                    <li>• Use "Get Expert Advice" for consultation</li>
                  </ul>
                </div>
              ) : (
                <div className="space-y-4">
                  {emergencyCopilots.map((copilot, index) => {
                    const isSelected = selectedEmergencyCopilot?.id === copilot.id;
                    return (
                      <div 
                        key={copilot.id || index} 
                        className={`p-5 border-2 rounded-xl transition-all cursor-pointer ${
                          isSelected 
                            ? 'border-destructive bg-destructive/10 shadow-md' 
                            : 'border-border hover:border-destructive/50 hover:shadow-sm bg-background'
                        }`}
                        onClick={() => handleSelectEmergencyCopilot(copilot)}
                      >
                        <div className="flex items-start gap-4">
                          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-destructive/20 to-destructive/5 flex items-center justify-center flex-shrink-0 border-2 border-destructive/20">
                            <Users className="w-8 h-8 text-destructive" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between mb-2 gap-4">
                              <div className="flex-1 min-w-0">
                                <h5 className="font-bold text-lg mb-1 break-words">{copilot.full_name || copilot.name}</h5>
                                <p className="text-sm text-primary font-medium">{copilot.specialization || 'CropShield Specialist'}</p>
                                {copilot.city && copilot.state && (
                                  <p className="text-xs text-muted-foreground mt-1">{copilot.city}, {copilot.state}</p>
                                )}
                              </div>
                              <Badge className="bg-success text-success-foreground">
                                Available Today
                              </Badge>
                            </div>
                            <div className="flex items-center gap-4 text-xs text-muted-foreground mb-3">
                              <span className="px-2 py-1 bg-muted rounded-md">
                                {copilot.available_slots_count} slots available
                              </span>
                              {copilot.next_available_time && (
                                <span className="px-2 py-1 bg-muted rounded-md">
                                  Next: {copilot.next_available_time}
                                </span>
                              )}
                            </div>
                            {copilot.phone && (
                              <Button 
                                size="sm" 
                                variant="outline"
                                className="border-2"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  window.location.href = `tel:${copilot.phone}`;
                                }}
                              >
                                <Phone className="w-3 h-3 mr-1" />
                                Call Now
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Selected Copilot Time Slots */}
            {selectedEmergencyCopilot && (
              <div className="space-y-4 p-5 bg-muted/30 rounded-xl border-2 border-destructive/20">
                <div>
                  <h4 className="font-bold text-lg mb-2">Available Time Slots Today</h4>
                  <p className="text-sm text-muted-foreground mb-4">Select an immediate time slot for emergency treatment</p>
                </div>

                {loadingEmergencySlots ? (
                  <div className="flex justify-center items-center py-8">
                    <Loader2 className="w-6 h-6 animate-spin text-destructive" />
                    <span className="ml-2 text-muted-foreground">Loading slots...</span>
                  </div>
                ) : emergencySlots.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground border-2 border-dashed border-border rounded-lg">
                    <Clock className="w-10 h-10 mx-auto mb-2 opacity-50" />
                    <p>No slots available for today.</p>
                    <p className="text-sm mt-2">Please call the copilot directly for immediate assistance.</p>
                    {selectedEmergencyCopilot.phone && (
                      <Button 
                        size="sm" 
                        variant="outline" 
                        className="mt-4"
                        onClick={() => window.location.href = `tel:${selectedEmergencyCopilot.phone}`}
                      >
                        <Phone className="w-3 h-3 mr-1" />
                        Call {selectedEmergencyCopilot.full_name || selectedEmergencyCopilot.name}
                      </Button>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                    {emergencySlots.map((slot: any, idx: number) => {
                      const slotTime = slot.slot_time || slot.time;
                      const today = new Date().toISOString().split('T')[0];
                      const isSelected = selectedEmergencySlot?.date === today && selectedEmergencySlot?.time === slotTime;
                      return (
                        <button
                          key={idx}
                          onClick={() => setSelectedEmergencySlot({ date: today, time: slotTime })}
                          className={`p-3 rounded-lg border-2 transition-all text-sm font-medium ${
                            isSelected
                              ? 'bg-destructive text-destructive-foreground border-destructive'
                              : 'bg-background border-border hover:border-destructive/50 hover:bg-destructive/5'
                          }`}
                        >
                          {slotTime}
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Additional Notes */}
                {selectedEmergencySlot && (
                  <div className="space-y-2 mt-4">
                    <label className="block text-sm font-semibold">Emergency Details (Optional)</label>
                    <Textarea
                      value={emergencyNotes}
                      onChange={(e) => setEmergencyNotes(e.target.value)}
                      placeholder="Describe the emergency situation, urgency level, or any critical details..."
                      rows={3}
                      className="border-2 focus:border-destructive resize-none"
                    />
                  </div>
                )}
              </div>
            )}
          </div>
          
          {/* Footer */}
          <div className="p-6 border-t border-destructive bg-destructive/10 flex gap-3 justify-end">
            <Button 
              variant="outline" 
              onClick={() => {
                setShowEmergencyModal(false);
                setSelectedIssueForEmergency(null);
                setSelectedEmergencyCopilot(null);
                setSelectedEmergencySlot(null);
                setEmergencyNotes('');
              }}
              className="min-w-[100px]"
            >
              Cancel
            </Button>
            <Button 
              onClick={handleBookEmergencyTreatment}
              disabled={!selectedEmergencySlot || isBookingEmergency}
              className="bg-destructive hover:bg-destructive/90 text-destructive-foreground min-w-[200px]"
            >
              {isBookingEmergency ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Booking Emergency...
                </>
              ) : (
                <>
                  <AlertTriangle className="w-4 h-4 mr-2" />
                  Book Emergency Treatment
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    )}

    {/* Expert Advice Modal */}
    {showExpertModal && selectedIssueForExpert && (
      <div 
        className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 overflow-y-auto" 
        onClick={() => setShowExpertModal(false)}
      >
        <div 
          className="bg-background rounded-xl w-full max-w-4xl border-2 border-border shadow-2xl my-8 max-h-[90vh] overflow-hidden flex flex-col" 
          onClick={e => e.stopPropagation()}
        >
          {/* Header with border */}
          <div className="p-6 border-b border-border bg-muted/30 sticky top-0 z-10">
            <div className="flex justify-between items-start gap-4">
              <div className="flex-1">
                <h3 className="text-2xl font-bold flex items-center gap-2 mb-1">
                  <Users className="w-6 h-6 text-primary" />
                  Agri AIPilot Expert Services
                </h3>
                <p className="text-sm text-muted-foreground">కృషి ఏఐపైలట్ నిపుణుల సేవలు</p>
              </div>
              <Button 
                size="sm" 
                variant="ghost" 
                className="rounded-full hover:bg-destructive/10 hover:text-destructive"
                onClick={() => setShowExpertModal(false)}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>
          
          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* Issue Context */}
            <div className="p-5 bg-gradient-to-br from-primary/5 to-primary/10 rounded-xl border-2 border-primary/30 shadow-sm">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2 rounded-lg bg-primary/20">
                  <Bug className="w-5 h-5 text-primary" />
                </div>
                <h4 className="font-bold text-lg">Issue Detected:</h4>
              </div>
              <p className="text-xl font-semibold mb-2">{selectedIssueForExpert.name} <span className="text-muted-foreground text-base">({selectedIssueForExpert.telugu})</span></p>
              <p className="text-sm text-muted-foreground">Get personalized guidance from certified agricultural experts specialized in cropshield solutions.</p>
            </div>
            {/* Experts List */}
            {loadingExperts ? (
              <div className="flex justify-center items-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
                <span className="ml-3 text-muted-foreground">Loading experts...</span>
              </div>
            ) : availableExperts.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Users className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>No specialized experts available at the moment.</p>
                <p className="text-sm mt-2">Please try again later or contact support.</p>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="pb-4 border-b border-border">
                  <h4 className="font-bold text-xl mb-1">Specialized CropShield Experts</h4>
                  <p className="text-sm text-muted-foreground">పంట రక్షణ నిపుణులు</p>
                </div>
                {availableExperts.map((expert, index) => (
                  <div key={expert.id || index} className="p-5 border-2 border-border rounded-xl hover:border-primary/50 hover:shadow-md transition-all bg-background">
                    <div className="flex items-start gap-4">
                      <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center flex-shrink-0 border-2 border-primary/20">
                        <Users className="w-8 h-8 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between mb-3 gap-4">
                          <div className="flex-1 min-w-0">
                            <h5 className="font-bold text-lg mb-1 break-words">{expert.full_name || expert.name || 'Expert Consultant'}</h5>
                            <p className="text-sm text-primary font-medium">{expert.specialization || 'CropShield Specialist'}</p>
                          </div>
                          {expert.rating && (
                            <div className="flex items-center gap-1 flex-shrink-0">
                              <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                              <span className="font-semibold">{expert.rating}</span>
                            </div>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground mb-4 leading-relaxed">
                          {expert.bio || 'Get personalized guidance from certified agricultural experts specialized in cropshield solutions.'}
                        </p>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground mb-4">
                          {expert.experience_years && (
                            <span className="px-2 py-1 bg-muted rounded-md">🎓 {expert.experience_years} years experience</span>
                          )}
                          {expert.consultations_count && (
                            <span className="px-2 py-1 bg-muted rounded-md">👥 {expert.consultations_count}+ consultations</span>
                          )}
                          {expert.certifications && Array.isArray(expert.certifications) && expert.certifications.length > 0 && (
                            <span className="px-2 py-1 bg-muted rounded-md">📜 Certified</span>
                          )}
                        </div>
                        <div className="flex gap-2 flex-wrap">
                          {expert.phone && (
                            <Button 
                              size="sm" 
                              variant="outline"
                              className="border-2"
                              onClick={() => {
                                window.location.href = `tel:${expert.phone}`;
                              }}
                            >
                              <Phone className="w-3 h-3 mr-1" />
                              Call Expert
                            </Button>
                          )}
                          <Button 
                            size="sm" 
                            className="agri-button-primary border-2"
                            onClick={() => handleOpenBooking(expert)}
                            disabled={expert.available_slots_count === 0}
                          >
                            <Calendar className="w-3 h-3 mr-1" />
                            {expert.available_slots_count > 0 
                              ? `Book Consultation (${expert.available_slots_count} slots)` 
                              : 'No Slots Available'}
                          </Button>
                          {expert.next_available_date && (
                            <Badge variant="outline" className="text-xs">
                              Next: {new Date(expert.next_available_date).toLocaleDateString()} {expert.next_available_time || ''}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
            {/* Emergency Note */}
            <div className="p-4 bg-info/10 rounded-xl border-2 border-info/30">
              <p className="text-sm text-info flex items-center gap-2 font-medium">
                <AlertCircle className="w-4 h-4" />
                <span>Available 24/7 for emergency support</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    )}

    {/* Copilot Booking Modal */}
    {showBookingModal && selectedCopilot && (
      <div 
        className="fixed inset-0 z-[60] bg-black/80 flex items-center justify-center p-4 overflow-y-auto" 
        onClick={() => {
          setShowBookingModal(false);
          setSelectedCopilot(null);
          setSelectedSlot(null);
          setBookingNotes('');
        }}
      >
        <div 
          className="bg-background rounded-xl w-full max-w-3xl border-2 border-border shadow-2xl my-8 max-h-[90vh] overflow-hidden flex flex-col" 
          onClick={e => e.stopPropagation()}
        >
          {/* Header */}
          <div className="p-6 border-b border-border bg-muted/30">
            <div className="flex justify-between items-start gap-4">
              <div className="flex-1">
                <h3 className="text-2xl font-bold flex items-center gap-2 mb-1">
                  <Calendar className="w-6 h-6 text-primary" />
                  Book Consultation
                </h3>
                <p className="text-sm text-muted-foreground">Select a time slot with {selectedCopilot.full_name || selectedCopilot.name}</p>
              </div>
              <Button 
                size="sm" 
                variant="ghost" 
                className="rounded-full hover:bg-destructive/10 hover:text-destructive"
                onClick={() => {
                  setShowBookingModal(false);
                  setSelectedCopilot(null);
                  setSelectedSlot(null);
                  setBookingNotes('');
                }}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* Copilot Info */}
            <div className="p-5 bg-gradient-to-br from-primary/5 to-primary/10 rounded-xl border-2 border-primary/30">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center flex-shrink-0 border-2 border-primary/20">
                  <Users className="w-8 h-8 text-primary" />
                </div>
                <div className="flex-1">
                  <h4 className="font-bold text-lg">{selectedCopilot.full_name || selectedCopilot.name}</h4>
                  <p className="text-sm text-primary font-medium">{selectedCopilot.specialization || 'CropShield Specialist'}</p>
                  {selectedCopilot.city && selectedCopilot.state && (
                    <p className="text-xs text-muted-foreground mt-1">{selectedCopilot.city}, {selectedCopilot.state}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Issue Context */}
            {selectedIssueForExpert && (
              <div className="p-4 bg-muted/50 rounded-xl border border-border">
                <div className="flex items-center gap-2 mb-2">
                  <Bug className="w-4 h-4 text-primary" />
                  <h4 className="font-semibold text-sm">Consultation For:</h4>
                </div>
                <p className="text-sm">{selectedIssueForExpert.name} <span className="text-muted-foreground">({selectedIssueForExpert.telugu})</span></p>
              </div>
            )}

            {/* Available Slots */}
            <div className="space-y-4">
              <div>
                <h4 className="font-bold text-lg mb-2">Available Time Slots</h4>
                <p className="text-sm text-muted-foreground mb-4">Select a date and time for your consultation</p>
              </div>

              {loadingSlots ? (
                <div className="flex justify-center items-center py-12">
                  <Loader2 className="w-8 h-8 animate-spin text-primary" />
                  <span className="ml-3 text-muted-foreground">Loading available slots...</span>
                </div>
              ) : copilotSlots.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground border-2 border-dashed border-border rounded-xl">
                  <Calendar className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No available slots at the moment.</p>
                  <p className="text-sm mt-2">Please check back later or contact the copilot directly.</p>
                  {selectedCopilot.phone && (
                    <Button 
                      size="sm" 
                      variant="outline" 
                      className="mt-4"
                      onClick={() => window.location.href = `tel:${selectedCopilot.phone}`}
                    >
                      <Phone className="w-3 h-3 mr-1" />
                      Call to Schedule
                    </Button>
                  )}
                </div>
              ) : (
                <div className="space-y-3 max-h-[300px] overflow-y-auto">
                  {/* Group slots by date */}
                  {Object.entries(
                    copilotSlots.reduce((acc: any, slot: any) => {
                      const date = slot.slot_date || slot.date;
                      if (!acc[date]) acc[date] = [];
                      acc[date].push(slot);
                      return acc;
                    }, {})
                  ).map(([date, slots]: [string, any]) => (
                    <div key={date} className="border-2 border-border rounded-xl p-4 bg-muted/20">
                      <h5 className="font-semibold mb-3 text-primary">
                        {new Date(date).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                      </h5>
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                        {slots.map((slot: any, idx: number) => {
                          const slotTime = slot.slot_time || slot.time;
                          const isSelected = selectedSlot?.date === date && selectedSlot?.time === slotTime;
                          return (
                            <button
                              key={idx}
                              onClick={() => setSelectedSlot({ date, time: slotTime })}
                              className={`p-3 rounded-lg border-2 transition-all text-sm font-medium ${
                                isSelected
                                  ? 'bg-primary text-primary-foreground border-primary'
                                  : 'bg-background border-border hover:border-primary/50 hover:bg-primary/5'
                              }`}
                            >
                              {slotTime}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Additional Notes */}
            {selectedSlot && (
              <div className="space-y-2">
                <label className="block text-sm font-semibold">Additional Notes (Optional)</label>
                <Textarea
                  value={bookingNotes}
                  onChange={(e) => setBookingNotes(e.target.value)}
                  placeholder="Add any specific questions or details about your consultation..."
                  rows={3}
                  className="border-2 focus:border-primary resize-none"
                />
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="p-6 border-t border-border bg-muted/30 flex gap-3 justify-end">
            <Button 
              variant="outline" 
              onClick={() => {
                setShowBookingModal(false);
                setSelectedCopilot(null);
                setSelectedSlot(null);
                setBookingNotes('');
              }}
              className="min-w-[100px]"
            >
              Cancel
            </Button>
            <Button 
              onClick={handleBookCopilot}
              disabled={!selectedSlot || isBooking}
              className="agri-button-primary min-w-[180px]"
            >
              {isBooking ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Booking...
                </>
              ) : (
                <>
                  <Calendar className="w-4 h-4 mr-2" />
                  Confirm Booking
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    )}

    {/* Photo modal */}
    {photoModal.jobId && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center" onClick={() => setPhotoModal({jobId:null, photos:[]})}>
          <div className="bg-background p-4 rounded-lg w-[95vw] max-w-3xl border border-border" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-2">
              <h3 className="text-lg font-semibold">Proof Photos</h3>
              <Button size="sm" variant="ghost" onClick={() => setPhotoModal({jobId:null, photos:[]})}>Close</Button>
            </div>
            {photoModal.photos.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 max-h-[70vh] overflow-auto">
                {photoModal.photos.map((url, idx) => (
                  <a key={idx} href={url} target="_blank" rel="noreferrer">
                    <img src={url} alt={`Proof ${idx+1}`} className="w-full h-40 object-cover rounded border border-border" />
                  </a>
                ))}
              </div>
            ) : (
              <div className="text-sm text-muted-foreground">No photos uploaded</div>
            )}
          </div>
        </div>
    )}
  </>
  );
};

export default CropShield;
