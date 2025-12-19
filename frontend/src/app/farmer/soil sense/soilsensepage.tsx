'use client';
/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable no-unused-vars */

import { useState, useEffect, useRef } from 'react';
import { Button } from "../ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import { Progress } from "../ui/progress";
import { Badge } from "../ui/badge";
import Image from "next/image";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000';

// Helper function to get authentication token from tab-isolated sessionStorage
const getAuthToken = (): string | null => {
  if (typeof window === 'undefined') return null;
  
  // Get tab ID for sessionStorage isolation
  const tabId = sessionStorage.getItem('_agri_tab_id');
  
  if (tabId) {
    // Try tab-isolated token first (double underscore format)
    const tabToken = sessionStorage.getItem(`access_token__${tabId}`);
    if (tabToken) {
      return tabToken;
    }
  }
  
  // Fallback to standard keys in sessionStorage only
  return (
    sessionStorage.getItem('access_token') ||
    sessionStorage.getItem('token') ||
    sessionStorage.getItem('authToken') ||
    null
  );
};

// Debug function to log all authentication-related sessionStorage keys
const debugAuthTokens = () => {
  if (typeof window === 'undefined') return;
  
  console.log("🔍 [SoilSense Auth Debug] All sessionStorage keys:");
  const authKeys = [];
  for (let i = 0; i < sessionStorage.length; i++) {
    const key = sessionStorage.key(i);
    if (key && (key.includes('token') || key.includes('_agri') || key.includes('auth'))) {
      const value = sessionStorage.getItem(key);
      authKeys.push(`${key}: ${value ? '(present)' : '(null)'}`);
    }
  }
  
  if (authKeys.length === 0) {
    console.log("🔍 [SoilSense Auth Debug] No authentication keys found in sessionStorage");
  } else {
    authKeys.forEach(keyInfo => console.log(`🔍 [SoilSense Auth Debug] ${keyInfo}`));
  }
  
  const currentToken = getAuthToken();
  console.log(`🔍 [SoilSense Auth Debug] Current token result: ${currentToken ? 'Found token' : 'No token'}`);
  
  // Check if token might be expired by trying to decode it
  if (currentToken) {
    try {
      const payload = JSON.parse(atob(currentToken.split('.')[1]));
      const exp = payload.exp * 1000; // Convert to milliseconds
      const now = Date.now();
      const timeLeft = exp - now;
      
      if (timeLeft < 0) {
        console.warn(`🔍 [SoilSense Auth Debug] ⚠️ Token is expired by ${Math.abs(timeLeft / 1000 / 60).toFixed(1)} minutes`);
      } else {
        console.log(`🔍 [SoilSense Auth Debug] ✅ Token valid for ${(timeLeft / 1000 / 60).toFixed(1)} more minutes`);
      }
    } catch (e) {
      console.warn("🔍 [SoilSense Auth Debug] ⚠️ Could not decode token:", e);
    }
  }
};
import { 
  ArrowLeft, 
  ArrowRight, 
  TestTube, 
  Beaker, 
  TrendingUp, 
  Droplets, 
  FileCheck,
  Video,
  Upload,
  X,
  Camera
} from "lucide-react";

// Import components
import AgentVideoSection from "../AgentVideoSection";
import AgriAIPilotSidePeek from "../AgriAIPilotSidePeek";
import AgriChatAgent from "../AgriChatAgent";
import AgriPilotOnboarding from "../../components/AgriPilotOnboarding";
import CompanyListingPage from "./CompanyListingPage";

// Debug utilities (available in browser console as debugAuth() and testApiCall())
import './authDebug';

// Define services array
const soilSenseServices = [
  {
    title: "Soil Testing Consultation",
    titleTelugu: "మట్టి పరీక్ష సలహా",
    description: "Professional soil sample collection and analysis",
    descriptionTelugu: "వృత్తిపరమైన మట్టి నమూనా సేకరణ మరియు విశ్లేషణ",
    duration: "2-3 hours",
    price: "₹1,000",
    icon: TestTube,
    available: true
  },
  {
    title: "pH Level Analysis",
    titleTelugu: "పిహెచ్ స్థాయి విశ్లేషణ",
    description: "Detailed pH testing and correction guidance",
    descriptionTelugu: "వివరణాత్మక పిహెచ్ పరీక్ష మరియు దిద్దుబాటు మార్గదర్శనం",
    duration: "1 hour",
    price: "₹600",
    icon: Beaker,
    available: true
  },
  {
    title: "Nutrient Deficiency Assessment",
    titleTelugu: "పోషకాహార లోపం అంచనా",
    description: "Identify missing nutrients and supplementation plan",
    descriptionTelugu: "తప్పిపోయిన పోషకాలను గుర్తించి అనుపూరక ప్రణాళిక",
    duration: "1-2 hours",
    price: "₹800",
    icon: TrendingUp,
    available: true
  },
  {
    title: "Soil Health Improvement Guide",
    titleTelugu: "మట్టి ఆరోగ్య మెరుగుదల గైడ్",
    description: "Complete soil health enhancement strategies",
    descriptionTelugu: "పూర్తి మట్టి ఆరోగ్య మెరుగుదల వ్యూహాలు",
    duration: "2 hours",
    price: "₹1,200",
    icon: FileCheck,
    available: true
  },
  {
    title: "Organic Matter Management",
    titleTelugu: "సేంద్రీయ పదార్థాల నిర్వహణ",
    description: "Expert guidance on organic matter enhancement",
    descriptionTelugu: "సేంద్రీయ పదార్థాల మెరుగుదలపై నిపుణుల మార్గదర్శనం",
    duration: "1.5 hours",
    price: "₹700",
    icon: Droplets,
    available: true
  },
  {
    title: "Live Video Consultation",
    titleTelugu: "ప్రత్యక్ష వీడియో సలహా",
    description: "Instant expert guidance on soil health queries",
    descriptionTelugu: "మట్టి ఆరోగ్య ప్రశ్నలపై తక్షణ నిపుణుల మార్గదర్శనం",
    duration: "30 minutes",
    price: "₹400",
    icon: Video,
    available: true
  }
];

const soilData = [
  { parameter: "pH Level", value: 6.8, ideal: "6.0-7.5", status: "good", telugu: "pH స్థాయి" },
  { parameter: "Nitrogen (N)", value: 65, ideal: "60-80", status: "good", telugu: "నత్రజని" },
  { parameter: "Phosphorus (P)", value: 45, ideal: "40-60", status: "good", telugu: "భాస్వరం" },
  { parameter: "Potassium (K)", value: 280, ideal: "250-400", status: "good", telugu: "పొటాష్" },
  { parameter: "Organic Matter", value: 2.1, ideal: "2.0-4.0", status: "good", telugu: "సేంద్రీయ పదార్థం" },
  { parameter: "Moisture", value: 18, ideal: "15-25", status: "good", telugu: "తేమ" },
];

interface SoilSensePageProps {
  onTestRequestClick?: () => void;
  onDroneScheduleClick?: () => void;
  onHealthCardClick?: () => void;
  onLabIntegrationClick?: () => void;
}

export default function SoilSensePage({ 
  onTestRequestClick,
  onDroneScheduleClick,
  onHealthCardClick,
  onLabIntegrationClick 
}: SoilSensePageProps = {}) {
  const [isOnboardingOpen, setIsOnboardingOpen] = useState(false);
  const [currentView, setCurrentView] = useState<'main' | 'land-selection' | 'satellite' | 'satellite-results' | 'history-only' | 'field' | 'drone-lab'>('main');
  const [selectedTestingType, setSelectedTestingType] = useState<'satellite' | 'field' | 'drone-lab' | null>(null);
  const [selectedLandForTesting, setSelectedLandForTesting] = useState<{ 
    id: string; 
    plot_name?: string | null;
    survey_no?: string | null;
    latitude?: number | null;
    longitude?: number | null;
    address?: {
      village?: string | null;
      mandal?: string | null;
      district?: string | null;
      state?: string | null;
    }
  } | null>(null);
  
  // API Integration states
  const [plots, setPlots] = useState<Array<{ 
    id: string; 
    plot_name?: string | null; 
    survey_no?: string | null;
    latitude?: number | null;
    longitude?: number | null;
    address?: {
      village?: string | null;
      mandal?: string | null;
      district?: string | null;
      state?: string | null;
    }
  }>>([]);
  const [loadingPlots, setLoadingPlots] = useState<boolean>(false);
  const [plotsError, setPlotsError] = useState<string | null>(null);
  const [selectedPlotId, setSelectedPlotId] = useState<string | undefined>(undefined);
  const [recommendations, setRecommendations] = useState<Array<{ priority?: string; title: string; description?: string; message?: string; type?: string; action?: string; impact?: string }>>([]);
  const [loadingRecommendations, setLoadingRecommendations] = useState<boolean>(false);
  const [recommendationsError, setRecommendationsError] = useState<string | null>(null);
  const hasInitializedSelection = useRef(false);

  // Search distance for lab testing (keeping for drone+lab functionality)
  const [searchDistance, setSearchDistance] = useState<number>(100);
  
  // Device type for field testing configuration
  const [deviceType, setDeviceType] = useState<string>("soil testing equipment");

  // IoT Vendors state for real API data
  const [iotVendors, setIotVendors] = useState<any[]>([]);
  const [loadingVendors, setLoadingVendors] = useState<boolean>(false);
  const [vendorsError, setVendorsError] = useState<string | null>(null);

  // Lab Vendors state for drone+lab
  const [labVendors, setLabVendors] = useState<any[]>([]);
  const [loadingLabVendors, setLoadingLabVendors] = useState<boolean>(false);
  const [labVendorsError, setLabVendorsError] = useState<string | null>(null);

  // Image Upload Modal state
  const [isImageUploadModalOpen, setIsImageUploadModalOpen] = useState<boolean>(false);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [isImageUploaded, setIsImageUploaded] = useState<boolean>(false);
  const [selectedDistanceRadius, setSelectedDistanceRadius] = useState<number | null>(null);

  // Soil Analysis Results state
  const [soilAnalysisResults, setSoilAnalysisResults] = useState<any | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  
  // Historical analyses state
  const [historicalAnalyses, setHistoricalAnalyses] = useState<any[]>([]);
  const [loadingHistory, setLoadingHistory] = useState<boolean>(false);
  const [showHistory, setShowHistory] = useState<boolean>(false);
  const [allAnalyses, setAllAnalyses] = useState<any[]>([]);  // All analyses across all plots
  const [showAllPlots, setShowAllPlots] = useState<boolean>(false);  // Toggle for viewing all plots

  // Loading state for land selection
  const [loadingLandSelection, setLoadingLandSelection] = useState<string | null>(null);

  // Make debug function globally available for troubleshooting
  useEffect(() => {
    if (typeof window !== 'undefined') {
      (window as any).debugSoilSenseAuth = debugAuthTokens;
      
      // Add backend test function
      (window as any).testSoilAnalysisBackend = async (plotId?: string) => {
        const testPlotId = plotId || selectedLandForTesting?.id || '00a3e806-1b10-49e1-b74f-3f9911dfad79';
        console.log('🧪 [Backend Test] Testing soil analysis endpoints...');
        console.log('🧪 [Backend Test] Plot ID:', testPlotId);
        console.log('🧪 [Backend Test] API Base URL:', API_BASE_URL);
        
        const token = getAuthToken();
        if (!token) {
          console.error('❌ [Backend Test] No token found');
          return;
        }
        
        console.log('🔑 [Backend Test] Token:', token.substring(0, 20) + '...');
        
        // Test primary endpoint
        try {
          const url1 = `${API_BASE_URL}/soil-analysis?plot_id=${encodeURIComponent(testPlotId)}&limit=10`;
          console.log('📡 [Backend Test] Testing primary endpoint:', url1);
          
          const res1 = await fetch(url1, {
            method: 'GET',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json',
            }
          });
          
          console.log('📥 [Backend Test] Primary endpoint status:', res1.status, res1.statusText);
          
          if (res1.ok) {
            const data1 = await res1.json();
            console.log('✅ [Backend Test] Primary endpoint SUCCESS:', data1);
          } else {
            const error1 = await res1.text();
            console.log('❌ [Backend Test] Primary endpoint ERROR:', error1);
          }
        } catch (err) {
          console.error('💥 [Backend Test] Primary endpoint EXCEPTION:', err);
        }
        
        // Test fallback endpoint
        try {
          const url2 = `${API_BASE_URL}/soil-analysis/plot/${encodeURIComponent(testPlotId)}`;
          console.log('📡 [Backend Test] Testing fallback endpoint:', url2);
          
          const res2 = await fetch(url2, {
            method: 'GET',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json',
            }
          });
          
          console.log('📥 [Backend Test] Fallback endpoint status:', res2.status, res2.statusText);
          
          if (res2.ok) {
            const data2 = await res2.json();
            console.log('✅ [Backend Test] Fallback endpoint SUCCESS:', data2);
          } else {
            const error2 = await res2.text();
            console.log('❌ [Backend Test] Fallback endpoint ERROR:', error2);
          }
        } catch (err) {
          console.error('💥 [Backend Test] Fallback endpoint EXCEPTION:', err);
        }
        
        console.log('🧪 [Backend Test] Test complete. Check results above.');
      };
      
      console.log('✅ [SoilSense] Debug functions available:');
      console.log('   - debugSoilSenseAuth() - Check authentication tokens');
      console.log('   - testSoilAnalysisBackend(plotId?) - Test backend endpoints');
    }
  }, [selectedLandForTesting]);

  // Auto-fetch history when entering history-only view
  useEffect(() => {
    if (currentView === 'history-only' && selectedLandForTesting?.id) {
      console.log('🔄 [SoilSense] Auto-fetching history for view change');
      fetchHistoricalAnalyses(selectedLandForTesting.id);
    }
  }, [currentView, selectedLandForTesting?.id]);

  // Fetch available plots for dropdown
  const fetchPlots = async (signal?: AbortSignal) => {
    try {
      setLoadingPlots(true);
      setPlotsError(null);
      
      // Debug authentication tokens
      debugAuthTokens();
      
      // Get the JWT token from sessionStorage (same as LandOnboarding component)
      const token = getAuthToken();
      if (!token) {
        console.error("🔑 [SoilSense] No authentication token found in sessionStorage");
        throw new Error('Authentication token not found. Please log in again.');
      }
      
      console.log("🔑 [SoilSense] Using token for API call:", token.substring(0, 20) + "...");
      
      const base = API_BASE_URL;
      const url = `${base}/soil-sense/plots`;
      console.debug("SoilSensePage: fetching plots from", url);
      
      const res = await fetch(url, { 
        signal,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        }
      });
      
      if (!res.ok) {
        if (res.status === 401) {
          throw new Error('Authentication failed. Please log in again.');
        }
        throw new Error(`Failed to load plots (${res.status})`);
      }
      
      const data = await res.json();
      const list = Array.isArray(data) ? data : [];
      
      // Debug: Log plot data structure
      console.log('📊 [SoilSense] Received plot data:', list.length, 'plots');
      if (list.length > 0) {
        console.log('📊 [SoilSense] Sample plot structure:', JSON.stringify(list[0], null, 2));
        // Check if plots have coordinates
        const plotsWithCoords = list.filter((p: any) => p.latitude && p.longitude);
        console.log(`📊 [SoilSense] Plots with coordinates: ${plotsWithCoords.length}/${list.length}`);
        if (plotsWithCoords.length === 0) {
          console.warn('⚠️ [SoilSense] WARNING: No plots have latitude/longitude data!');
          console.warn('⚠️ [SoilSense] Drone+Lab testing will not work without coordinates');
        }
      }
      
      setPlots(list);
      // Auto-select first available plot if none selected
      if (list.length > 0 && !selectedPlotId && !hasInitializedSelection.current) {
        setSelectedPlotId(list[0].id);
        hasInitializedSelection.current = true;
      }
    } catch (e: any) {
      // Don't log or set error for abort signals (normal in React StrictMode)
      if (e?.name !== "AbortError") {
        console.error("SoilSensePage: failed to fetch plots", e);
        setPlots([]);
        setPlotsError(e?.message || "Failed to load plots");
      }
    } finally {
      setLoadingPlots(false);
    }
  };

  // Fetch recommendations for selected plot
  const fetchRecommendations = async (plotId: string, signal?: AbortSignal) => {
    try {
      setLoadingRecommendations(true);
      setRecommendationsError(null);
      
      // Debug authentication tokens
      debugAuthTokens();
      
      // Get the JWT token from sessionStorage
      const token = getAuthToken();
      if (!token) {
        console.error("🔑 [SoilSense] No authentication token found for recommendations");
        throw new Error('Authentication token not found. Please log in again.');
      }
      
      console.log("🔑 [SoilSense] Using token for recommendations API call:", token.substring(0, 20) + "...");
      
      const base = API_BASE_URL;
      const url = `${base}/soil-sense/recommendations?plot_id=${encodeURIComponent(plotId)}`;
      console.debug("SoilSensePage: fetching recommendations from", url);
      
      const res = await fetch(url, { 
        signal,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        }
      });
      
      if (!res.ok) {
        if (res.status === 401) {
          throw new Error('Authentication failed. Please log in again.');
        }
        throw new Error(`Failed to load recommendations (${res.status})`);
      }
      
      const data = await res.json();
      setRecommendations(Array.isArray(data?.recommendations) ? data.recommendations : []);
    } catch (e: any) {
      console.error("SoilSensePage: recommendations fetch error", e);
      if (e?.name !== "AbortError") {
        setRecommendationsError(e?.message || "Failed to load recommendations");
        setRecommendations([]);
      }
    } finally {
      setLoadingRecommendations(false);
    }
  };

  // Fetch IoT vendors for field testing
  const fetchIoTVendors = async (plotId: string) => {
    try {
      setLoadingVendors(true);
      setVendorsError(null);
      
      // Get the JWT token from sessionStorage (same as other API calls)
      const token = getAuthToken();
      if (!token) {
        throw new Error('Authentication token not found. Please log in again.');
      }
      
      const base = API_BASE_URL;
      const url = `${base}/soil-iot-agent/iot-vendor-list`;
      
      console.debug("SoilSensePage: fetching IoT vendors from", url);
      const requestBody = {
        plot_id: plotId,
        device_type: deviceType,
        max_distance_km: searchDistance
      };

      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(requestBody)
      });

      if (!res.ok) {
        if (res.status === 401) {
          throw new Error('Authentication failed. Please log in again.');
        }
        throw new Error(`Failed to load IoT vendors (${res.status})`);
      }
      
      const data = await res.json();
      
      if (data.success && data.nearest_vendors) {
        setIotVendors(data.nearest_vendors);
        console.log(`Found ${data.nearest_vendors.length} IoT vendors for plot ${plotId}`);
      } else {
        throw new Error(data.error || 'No vendors found');
      }
    } catch (e: any) {
      console.error("SoilSensePage: IoT vendors fetch error", e);
      setVendorsError(e?.message || "Failed to load IoT vendors");
      setIotVendors([]);
    } finally {
      setLoadingVendors(false);
    }
  };

  // Fetch nearest labs for drone+lab testing
  const fetchNearestLabs = async (plotId: string) => {
    try {
      setLoadingLabVendors(true);
      setLabVendorsError(null);
      
      // Get the JWT token from sessionStorage
      const token = getAuthToken();
      if (!token) {
        throw new Error('Authentication token not found. Please log in again.');
      }
      
      const base = API_BASE_URL;
      const url = `${base}/soil-iot-agent/nearest-labs-list`;
      
      console.debug("SoilSensePage: fetching nearest labs from", url);
      const requestBody = {
        plot_id: plotId,
        max_distance_km: searchDistance
      };

      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(requestBody)
      });

      if (!res.ok) {
        if (res.status === 401) {
          throw new Error('Authentication failed. Please log in again.');
        }
        throw new Error(`Failed to load nearest labs (${res.status})`);
      }
      const data = await res.json();
      
      if (data.success && data.nearest_labs) {
        setLabVendors(data.nearest_labs);
        console.log(`Found ${data.nearest_labs.length} nearest labs for plot ${plotId}`);
      } else {
        throw new Error(data.error || 'No labs found');
      }
    } catch (e: any) {
      console.error("SoilSensePage: nearest labs fetch error", e);
      setLabVendorsError(e?.message || "Failed to load nearest labs");
      setLabVendors([]);
    } finally {
      setLoadingLabVendors(false);
    }
  };

  // Fetch nearest labs with auto API for drone+lab company listing
  const fetchNearestLabsAuto = async (plotId: string) => {
    try {
      setLoadingLabVendors(true);
      setLabVendorsError(null);
      
      // Get the JWT token from sessionStorage
      const token = getAuthToken();
      if (!token) {
        throw new Error('Authentication token not found. Please log in again.');
      }
      
      const base = API_BASE_URL;
      const url = `${base}/soil-iot-agent/nearest-labs-list-auto`;
      
      console.debug("SoilSensePage: fetching nearest labs auto from", url);
      const requestBody = {
        plot_id: plotId,
        max_distance_km: searchDistance
      };

      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(requestBody)
      });

      if (!res.ok) {
        if (res.status === 401) {
          throw new Error('Authentication failed. Please log in again.');
        }
        throw new Error(`Failed to load nearest labs auto (${res.status})`);
      }
      const data = await res.json();
      
      if (data.success && data.nearest_labs) {
        setLabVendors(data.nearest_labs);
        console.log(`Found ${data.nearest_labs.length} nearest labs (auto) for plot ${plotId}`);
      } else {
        throw new Error(data.error || 'No labs found');
      }
    } catch (e: any) {
      console.error("SoilSensePage: nearest labs auto fetch error", e);
      setLabVendorsError(e?.message || "Failed to load nearest labs");
      setLabVendors([]);
    } finally {
      setLoadingLabVendors(false);
    }
  };

  // Load plots on component mount
  useEffect(() => {
    const controller = new AbortController();
    fetchPlots(controller.signal);
    return () => controller.abort();
  }, []);

  // Fetch recommendations when plot is selected
  useEffect(() => {
    if (!selectedPlotId) return;
    const controller = new AbortController();
    fetchRecommendations(selectedPlotId, controller.signal);
    return () => controller.abort();
  }, [selectedPlotId]);

  // Fetch nearest labs auto when showing drone+lab company listing
  useEffect(() => {
    if (currentView === 'drone-lab' && selectedLandForTesting && labVendors.length === 0 && !loadingLabVendors) {
      console.log('Drone+Lab company listing view - fetching nearest labs auto');
      fetchNearestLabsAuto(selectedLandForTesting.id);
    }
  }, [currentView, selectedLandForTesting, labVendors.length, loadingLabVendors]);

  // Image upload handlers
  const handleImageSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedImage(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleImageUpload = async () => {
    if (!selectedImage || !selectedLandForTesting) return;
    
    setIsUploading(true);
    setAnalysisError(null);
    
    try {
      // Get authentication token
      const token = getAuthToken();
      if (!token) {
        throw new Error('Authentication token not found. Please log in again.');
      }
      
      console.log('🚀 [SoilSense] Starting soil analysis for plot:', selectedLandForTesting.id);
      console.log('📸 [SoilSense] Image:', selectedImage.name, selectedImage.size, 'bytes');
      
      // Create FormData for multipart/form-data upload
      const formData = new FormData();
      formData.append('file', selectedImage);
      formData.append('plot_id', selectedLandForTesting.id);  // Add plot_id as form data
      
      // Build API URL without query parameters
      const base = API_BASE_URL;
      const url = `${base}/soil-analysis`;
      
      console.log('📡 [SoilSense] Calling API:', url);
      console.log('📋 [SoilSense] Form data - plot_id:', selectedLandForTesting.id);
      
      // Call the soil analysis API
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          // Don't set Content-Type - browser will set it with boundary for FormData
        },
        body: formData
      });
      
      if (!response.ok) {
        if (response.status === 401) {
          throw new Error('Authentication failed. Please log in again.');
        }
        const errorData = await response.json().catch(() => null);
        throw new Error(errorData?.detail || `Analysis failed (${response.status})`);
      }
      
      const results = await response.json();
      console.log('✅ [SoilSense] Analysis successful:', results);
      
      // Store results
      setSoilAnalysisResults(results);
      setIsImageUploaded(true);
      
      // Auto-fetch historical analyses for this plot (with delay to ensure backend saves)
      if (selectedLandForTesting?.id) {
        console.log('📊 [SoilSense] Waiting 5s before fetching historical analyses...');
        console.log('📊 [SoilSense] Will fetch for plot:', selectedLandForTesting.id, selectedLandForTesting.plot_name);
        setTimeout(() => {
          console.log('📊 [SoilSense] Now fetching historical analyses for plot:', selectedLandForTesting.id);
          fetchHistoricalAnalyses(selectedLandForTesting.id);
        }, 5000); // 5 second delay - increased for database replication
      }
      
      // For satellite testing, automatically show results
      if (selectedTestingType === 'satellite') {
        console.log('🛰️ [SoilSense] Satellite analysis complete, showing results');
        alert('✅ Soil analysis completed successfully! View the results below.');
      } else {
        alert('Image uploaded and analyzed successfully!');
      }
      
    } catch (error: any) {
      console.error('❌ [SoilSense] Analysis failed:', error);
      setAnalysisError(error.message || 'Failed to analyze image');
      alert(`Failed to analyze image: ${error.message}`);
    } finally {
      setIsUploading(false);
    }
  };

  const handleCloseImageModal = () => {
    setIsImageUploadModalOpen(false);
    setSelectedImage(null);
    setImagePreview(null);
    setIsUploading(false);
    setIsImageUploaded(false);
    setSelectedDistanceRadius(null);
    setSoilAnalysisResults(null);
    setAnalysisError(null);
  };

  // Fetch ALL soil analyses across all user's plots
  const fetchAllAnalyses = async () => {
    try {
      setLoadingHistory(true);
      
      console.log('🔍 [SoilSense] ========== FETCH ALL ANALYSES START ==========');
      
      const token = getAuthToken();
      if (!token) {
        console.error('❌ [SoilSense] No authentication token');
        throw new Error('Authentication token not found.');
      }
      
      const base = API_BASE_URL;
      
      // Fetch analyses for all plots
      const allPlotAnalyses = [];
      
      // First try to use the new history endpoint
      try {
        const historyUrl = `${base}/soil-analysis/history?limit=50`;
        console.log(`📡 [SoilSense] Trying history endpoint first: ${historyUrl}`);
        
        const historyResponse = await fetch(historyUrl, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          }
        });
        
        if (historyResponse.ok) {
          const historyData = await historyResponse.json();
          
          if (historyData.success && historyData.results && historyData.results.length > 0) {
            const analyses = historyData.results.map((analysis: any) => ({
              analysis_id: analysis.analysis_id,
              soil_test_id: analysis.soil_test_id,
              plot_id: analysis.plot_id,
              plot_name: analysis.plot_name || 'Unknown Plot',
              survey_no: analysis.survey_no || 'N/A',
              soil_type_prediction: analysis.soil_type_prediction,
              ph: analysis.ph,
              nitrogen_N: analysis.nitrogen_N,
              phosphorus_P: analysis.phosphorus_P,
              potassium_K: analysis.potassium_K,
              organic_matter: analysis.organic_matter,
              test_date: analysis.test_date || analysis.timestamp,
              status: analysis.status,
              confidence_scores: analysis.confidence_scores || {
                soil_type: 0,
                ph: 0,
                nitrogen: 0,
                phosphorus: 0,
                potassium: 0,
                organic_matter: 0
              },
              image_metadata: analysis.image_metadata
            }));
            
            allPlotAnalyses.push(...analyses);
            console.log(`✅ [SoilSense] Found ${analyses.length} analyses from history endpoint`);
          }
        } else {
          throw new Error('History endpoint failed');
        }
      } catch (historyError) {
        console.warn('⚠️ [SoilSense] History endpoint failed, falling back to individual plot queries:', historyError);
        
        // Fallback: Fetch analyses for individual plots
        for (const plot of plots) {
          try {
          const url = `${base}/soil-analysis/plot/${encodeURIComponent(plot.id)}`;
          console.log(`📡 [SoilSense] Fetching analyses for plot: ${plot.plot_name || plot.survey_no} (${plot.id})`);
          
          const response = await fetch(url, {
            method: 'GET',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json',
            }
          });
          
          if (response.ok) {
            const data = await response.json();
            
            if (data.soil_tests && data.soil_tests.length > 0) {
              const analyses = data.soil_tests.map((test: any) => ({
                analysis_id: test.id,
                soil_test_id: test.id,
                plot_id: plot.id,
                plot_name: plot.plot_name,
                survey_no: plot.survey_no,
                soil_type_prediction: 'Unknown',
                ph: test.ph_level,
                nitrogen_N: test.nitrogen_content,
                phosphorus_P: test.phosphorus_content,
                potassium_K: test.potassium_content,
                organic_matter: test.organic_matter,
                test_date: test.test_date,
                status: test.status,
                confidence_scores: {
                  soil_type: 0,
                  ph: 0,
                  nitrogen: 0,
                  phosphorus: 0,
                  potassium: 0,
                  organic_matter: 0
                },
                image_metadata: data.soil_images?.find((img: any) => img.analysis_id === test.id)
              }));
              
              allPlotAnalyses.push(...analyses);
              console.log(`✅ [SoilSense] Found ${analyses.length} analyses for ${plot.plot_name || plot.survey_no}`);
            }
          }
          } catch (error) {
            console.warn(`⚠️ [SoilSense] Error fetching analyses for plot ${plot.id}:`, error);
          }
        }
      }
      
      // Sort by date, newest first
      allPlotAnalyses.sort((a, b) => new Date(b.test_date).getTime() - new Date(a.test_date).getTime());
      
      console.log(`✅ [SoilSense] Total analyses found across all plots: ${allPlotAnalyses.length}`);
      setAllAnalyses(allPlotAnalyses);
      console.log('🔍 [SoilSense] ========== FETCH ALL ANALYSES END ==========');
      
    } catch (error: any) {
      console.error('❌ [SoilSense] Failed to fetch all analyses:', error);
      setAllAnalyses([]);
    } finally {
      setLoadingHistory(false);
    }
  };

  // Fetch historical soil analyses for a plot
  const fetchHistoricalAnalyses = async (plotId: string) => {
    try {
      setLoadingHistory(true);
      
      console.log('🔍 [SoilSense] ========== FETCH HISTORY START ==========');
      console.log('📍 [SoilSense] Plot ID:', plotId);
      console.log('⏰ [SoilSense] Timestamp:', new Date().toISOString());
      console.log('🌐 [SoilSense] API Base URL:', API_BASE_URL);
      console.log('🌐 [SoilSense] Environment Variable:', process.env.NEXT_PUBLIC_API_BASE_URL);
      
      const token = getAuthToken();
      if (!token) {
        console.error('❌ [SoilSense] No authentication token');
        throw new Error('Authentication token not found.');
      }
      
      console.log('🔑 [SoilSense] Token present:', token.substring(0, 20) + '...');
      
      const base = API_BASE_URL;
      console.log('🔧 [SoilSense] Base URL being used:', base);
      
      // Try the GET endpoint first
      let url = `${base}/soil-analysis/history?limit=20`;
      
      console.log('📜 [SoilSense] Full URL (History Endpoint):', url);
      console.log('📤 [SoilSense] Request headers:', {
        'Authorization': 'Bearer ' + token.substring(0, 20) + '...',
        'Content-Type': 'application/json'
      });
      
      let response = await fetch(url, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        }
      });
      
      console.log('📥 [SoilSense] Response status:', response.status, response.statusText);
      
      // If GET fails with 404, try the alternative endpoint
      if (!response.ok && response.status === 404) {
        console.warn('⚠️ [SoilSense] History endpoint not found, trying plot-specific endpoint...');
        url = `${base}/soil-analysis/plot/${encodeURIComponent(plotId)}`;
        console.log('📜 [SoilSense] Trying alternative endpoint:', url);
        
        response = await fetch(url, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          }
        });
        
        console.log('📥 [SoilSense] Alternative response status:', response.status, response.statusText);
      }
      
      if (!response.ok) {
        const errorText = await response.text().catch(() => 'Unknown error');
        console.error('❌ [SoilSense] API Error:', response.status, errorText);
        throw new Error(`Failed to fetch history (${response.status})`);
      }
      
      const data = await response.json();
      console.log('📊 [SoilSense] Raw API Response:', JSON.stringify(data, null, 2));
      
      // Handle different response formats
      let analyses = [];
      
      if (data.success && data.results) {
        // Format from GET /soil-analysis/history
        analyses = data.results;
        console.log(`✅ [SoilSense] Found ${data.total_results || analyses.length} historical analyses (history format)`);
        console.log('📋 [SoilSense] Analyses array:', analyses);
        
        // If a specific plot is requested, filter the results (temporarily disabled to show all data)
        // TODO: Re-enable plot filtering once plot_id storage is working
        /*
        if (plotId && plotId !== 'all') {
          const beforeFilter = analyses.length;
          analyses = analyses.filter((analysis: any) => analysis.plot_id === plotId);
          console.log(`🔍 [SoilSense] Filtered from ${beforeFilter} to ${analyses.length} analyses for plot ${plotId}`);
        }
        */
        console.log(`🔍 [SoilSense] Showing all ${analyses.length} analyses (plot filtering temporarily disabled)`);
      } else if (data.soil_tests) {
        // Format from GET /soil-analysis/plot/{plot_id}
        console.log(`🔄 [SoilSense] Converting ${data.soil_tests.length} soil tests to analysis format`);
        console.log('📋 [SoilSense] Raw soil_tests:', data.soil_tests);
        
        analyses = data.soil_tests.map((test: any, index: number) => {
          console.log(`  ↳ Converting test ${index + 1}:`, test);
          return {
            analysis_id: test.id,
            soil_test_id: test.id,
            plot_id: plotId,
            soil_type_prediction: 'Unknown', // This endpoint doesn't return soil type
            ph: test.ph_level,
            nitrogen_N: test.nitrogen_content,
            phosphorus_P: test.phosphorus_content,
            potassium_K: test.potassium_content,
            organic_matter: test.organic_matter,
            test_date: test.test_date,
            status: test.status,
            confidence_scores: {
              soil_type: 0,
              ph: 0,
              nitrogen: 0,
              phosphorus: 0,
              potassium: 0,
              organic_matter: 0
            },
            image_metadata: data.soil_images?.find((img: any) => img.analysis_id === test.id)
          };
        });
        console.log(`✅ [SoilSense] Converted ${analyses.length} soil tests to analysis format`);
        console.log('📋 [SoilSense] Final analyses array:', analyses);
      } else {
        console.warn('⚠️ [SoilSense] No analyses found in response');
        console.warn('⚠️ [SoilSense] Response structure:', Object.keys(data));
      }
      
      // Sort by test_date DESC (newest first) - should already be sorted by backend but ensure
      analyses.sort((a: any, b: any) => {
        const dateA = new Date(a.test_date || a.timestamp || 0).getTime();
        const dateB = new Date(b.test_date || b.timestamp || 0).getTime();
        return dateB - dateA; // Newest first
      });
      
      console.log('💾 [SoilSense] Setting historicalAnalyses state with', analyses.length, 'items (sorted newest first)');
      console.log('📅 [SoilSense] First 3 analyses after sorting:');
      analyses.slice(0, 3).forEach((a: any, i: number) => {
        console.log(`  ${i + 1}. ${new Date(a.test_date || a.timestamp).toLocaleString()} - ${a.soil_type_prediction} - pH ${a.ph}`);
      });
      setHistoricalAnalyses(analyses);
      console.log('🔍 [SoilSense] ========== FETCH HISTORY END ==========');
    } catch (error: any) {
      console.error('❌ [SoilSense] ========== FETCH HISTORY ERROR ==========');
      console.error('❌ [SoilSense] Failed to fetch history:', error);
      console.error('❌ [SoilSense] Error details:', {
        message: error.message,
        stack: error.stack
      });
      
      // Show user-friendly error
      alert(`Unable to load analysis history: ${error.message}\n\nPlease check the console for details.`);
      setHistoricalAnalyses([]);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleContinueToCompanyListing = async () => {
    if (!selectedLandForTesting || !selectedDistanceRadius) {
      alert('Please select a land plot and search distance.');
      return;
    }
    
    // Validate coordinates with detailed error
    if (!selectedLandForTesting.latitude || !selectedLandForTesting.longitude) {
      console.error('❌ [SoilSense] Cannot proceed - missing coordinates');
      console.error('Plot data:', selectedLandForTesting);
      
      alert(
        '❌ Cannot Find Nearby Labs\n\n' +
        'The selected plot does not have GPS coordinates.\n\n' +
        'To use Drone + Lab testing:\n\n' +
        '1. Go back to the main menu\n' +
        '2. Navigate to "Land Mapping"\n' +
        '3. Select your plot: ' + (selectedLandForTesting.plot_name || selectedLandForTesting.survey_no || 'Unknown') + '\n' +
        '4. Use the map to add location (latitude/longitude)\n' +
        '5. Save changes\n' +
        '6. Return to SoilSense and try again\n\n' +
        'Need help? Contact support.'
      );
      return;
    }
    
    console.log('🚀 [SoilSense] Fetching labs with coordinates:', {
      plot_id: selectedLandForTesting.id,
      latitude: selectedLandForTesting.latitude,
      longitude: selectedLandForTesting.longitude,
      distance: selectedDistanceRadius
    });
    
    try {
      // Call the nearest labs API with selected distance
      const token = getAuthToken();
      if (!token) {
        throw new Error('Authentication token not found. Please log in again.');
      }
      
      const base = API_BASE_URL;
      const url = `${base}/soil-iot-agent/nearest-labs-list`;
      
      console.debug("SoilSensePage: calling nearest-labs-list from continue button", url);
      console.debug("Plot coordinates:", selectedLandForTesting.latitude, selectedLandForTesting.longitude);
      
      const requestBody = {
        plot_id: selectedLandForTesting.id,
        max_distance_km: selectedDistanceRadius,
        latitude: selectedLandForTesting.latitude,
        longitude: selectedLandForTesting.longitude
      };

      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(requestBody)
      });

      if (!res.ok) {
        if (res.status === 401) {
          throw new Error('Authentication failed. Please log in again.');
        }
        throw new Error(`Failed to load nearest labs (${res.status})`);
      }
      
      const data = await res.json();
      
      if (data.success && data.nearest_labs && data.nearest_labs.length > 0) {
        setLabVendors(data.nearest_labs);
        console.log(`Found ${data.nearest_labs.length} nearest labs for plot ${selectedLandForTesting.id} within ${selectedDistanceRadius} KM`);
        
        // Close modal and navigate to company listing
        handleCloseImageModal();
        setCurrentView('drone-lab');
      } else if (data.success && data.nearest_labs && data.nearest_labs.length === 0) {
        // Labs list is empty - show message but still navigate
        setLabVendors([]);
        alert(`No labs found within ${selectedDistanceRadius} KM of your location. Try increasing the search radius.`);
        handleCloseImageModal();
        setCurrentView('drone-lab');
      } else {
        throw new Error(data.error || 'Failed to retrieve labs data');
      }
    } catch (error: any) {
      console.error("SoilSensePage: nearest labs API call failed", error);
      alert(`Failed to load nearby labs: ${error.message}\n\nPlease try again or contact support.`);
    }
  };

  // Handle navigation to land selection first
  const handleCompanyListingNavigation = (testingType: 'satellite' | 'field' | 'drone-lab') => {
    setSelectedTestingType(testingType);
    setCurrentView('land-selection');
  };

  const handleLandSelection = async (land: { 
    id: string; 
    plot_name?: string | null;
    survey_no?: string | null;
    latitude?: number | null;
    longitude?: number | null;
    address?: {
      village?: string | null;
      mandal?: string | null;
      district?: string | null;
      state?: string | null;
    }
  }) => {
    console.log('🗺️ [SoilSense] Land selected:', land.plot_name || land.survey_no);
    console.log('🗺️ [SoilSense] Coordinates:', land.latitude, land.longitude);
    
    setSelectedLandForTesting(land);
    
    // Check if coordinates are missing for drone-lab testing
    if (selectedTestingType === 'drone-lab' && (!land.latitude || !land.longitude)) {
      console.error('❌ [SoilSense] Selected plot missing coordinates for drone-lab testing');
      alert(
        '⚠️ Location Data Missing\n\n' +
        `The selected plot "${land.plot_name || land.survey_no || 'Unknown'}" does not have GPS coordinates.\n\n` +
        'Drone + Lab testing requires location data to find nearby labs.\n\n' +
        'Please:\n' +
        '1. Go to Land Mapping\n' +
        '2. Select this plot\n' +
        '3. Add latitude/longitude coordinates\n' +
        '4. Return here and try again'
      );
      return; // Don't proceed
    }
    
    if (selectedTestingType === 'field') {
      // Field testing: Show loading on the specific card and fetch IoT vendors
      setLoadingLandSelection(land.id);
      console.log('Field testing selected - fetching IoT vendors');
      
      try {
        await fetchIoTVendors(land.id);
        setCurrentView(selectedTestingType);
      } catch (error) {
        console.error('Failed to fetch IoT vendors:', error);
        // Handle error if needed
      } finally {
        setLoadingLandSelection(null);
      }
    } else if (selectedTestingType === 'satellite' || selectedTestingType === 'drone-lab') {
      // Satellite and Drone+Lab: Show image upload modal first
      console.log(`${selectedTestingType} testing selected - showing image upload modal`);
      setIsImageUploadModalOpen(true);
    } else {
      // Fallback for any other testing type
      if (selectedTestingType) {
        setCurrentView(selectedTestingType);
      }
    }
  };

  // Handle back navigation from land selection
  const handleBackFromLandSelection = () => {
    setCurrentView('main');
    setSelectedTestingType(null);
    setSelectedLandForTesting(null);
  };

  // Handle booking service
  const handleBookService = (companyId: string, packageId?: string) => {
    console.log('Booking service:', companyId, packageId);
    // Here you would implement the booking logic
    alert(`Booking service for company: ${companyId}`);
  };

  // Handle back navigation
  const handleBackToMain = () => {
    if (currentView === 'land-selection') {
      handleBackFromLandSelection();
    } else {
      // From company listing back to land selection
      setCurrentView('land-selection');
    }
  };

  // Handle different views
  if (currentView === 'land-selection') {
    return (
      <div className="h-full w-full p-6">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-4 mb-4">
            <Button variant="outline" onClick={handleBackFromLandSelection} className="flex items-center gap-2">
              <ArrowLeft className="w-4 h-4" />
              Back to Soil Testing
            </Button>
          </div>
          
          <div className="text-center">
            <h1 className="text-3xl font-bold mb-2">Select Your Land</h1>
            <p className="text-lg text-muted-foreground mb-2">మీ భూమిని ఎంచుకోండి</p>
            <p className="text-base text-accent">
              Choose the land plot for {selectedTestingType === 'satellite' ? 'Satellite Analysis' : 
                                     selectedTestingType === 'field' ? 'Field Testing' : 
                                     'Drone + Lab Analysis'}
            </p>
            
            {/* Field Testing Configuration - Only show for field testing */}
            {selectedTestingType === 'field' && (
              <div className="mt-6 p-6 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl border border-blue-200 shadow-sm">
                <div className="text-center mb-4">
                  <h3 className="text-lg font-semibold text-gray-800 mb-2">
                    🔍 Field Testing Configuration
                  </h3>
                  <p className="text-sm text-gray-600">
                    Configure your device type and search radius for field testing equipment
                  </p>
                </div>
                
                <div className="p-4 bg-white/70 rounded-lg border border-blue-100">
                  <div className="flex flex-col lg:flex-row items-start lg:items-center gap-6">
                    {/* Device Type Selection */}
                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 flex-1">
                      <label className="text-sm font-semibold text-gray-700 whitespace-nowrap">
                        Device Type:
                      </label>
                      <select
                        value={deviceType}
                        onChange={(e) => setDeviceType(e.target.value)}
                        className="flex-1 min-w-[250px] px-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
                      >
                        <option value="soil testing equipment">🌱 Soil Testing Equipment</option>
                        <option value="ph meter">📊 pH Meter</option>
                        <option value="moisture sensor">💧 Moisture Sensor</option>
                        <option value="nutrient analyzer">🧪 Nutrient Analyzer</option>
                        <option value="conductivity meter">⚡ Conductivity Meter</option>
                        <option value="temperature sensor">🌡️ Temperature Sensor</option>
                        <option value="multi parameter tester">🔬 Multi-Parameter Tester</option>
                        <option value="organic matter detector">🍃 Organic Matter Detector</option>
                        <option value="salinity tester">🧂 Salinity Tester</option>
                        <option value="portable lab kit">🎒 Portable Lab Kit</option>
                      </select>
                    </div>
                    
                    {/* Search Radius Selection */}
                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 flex-1">
                      <label className="text-sm font-semibold text-gray-700 whitespace-nowrap">
                        Search Radius:
                      </label>
                      <div className="relative flex-1 max-w-[150px]">
                        <input
                          type="number"
                          min="1"
                          max="500"
                          placeholder="Enter distance"
                          value={searchDistance}
                          onChange={(e) => {
                            const value = parseInt(e.target.value);
                            if (value >= 1 && value <= 500) {
                              setSearchDistance(value);
                            }
                          }}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                        <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-sm text-gray-400 pointer-events-none">
                          KM
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="mt-4 text-center space-y-1">
                  <p className="text-xs text-gray-500">
                    <span className="font-semibold text-blue-600">{deviceType}</span> within <span className="font-semibold text-blue-600">{searchDistance} KM</span>
                  </p>
                  <p className="text-xs text-gray-400">
                    Configuration will be applied when you select a land plot
                  </p>
                </div>
              </div>
            )}
            
            <div className="mt-4 p-4 bg-primary/10 rounded-lg">
              <p className="font-semibold text-primary">
                Found {plots.length} registered land plots in your account
              </p>
            </div>
          </div>
        </div>

        {/* Land Selection Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
          {loadingPlots ? (
            <div className="col-span-full text-center py-8">
              <p className="text-muted-foreground">Loading your land plots...</p>
            </div>
          ) : plotsError ? (
            <div className="col-span-full text-center py-8">
              <p className="text-red-500">Error: {plotsError}</p>
              <Button 
                variant="outline" 
                onClick={() => fetchPlots()} 
                className="mt-2"
              >
                Retry
              </Button>
            </div>
          ) : plots.length === 0 ? (
            <div className="col-span-full text-center py-8">
              <p className="text-muted-foreground">No land plots found. Please register your land first.</p>
            </div>
          ) : (
            plots.map((plot) => (
              <Card 
                key={plot.id} 
                className={`agri-card hover:shadow-xl transition-all duration-300 border-l-4 border-l-primary relative ${
                  loadingLandSelection === plot.id ? 'pointer-events-none' : ''
                }`}
              >
                {/* Loading Overlay */}
                {loadingLandSelection === plot.id && (
                  <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex flex-col items-center justify-center z-10 rounded-lg">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mb-3"></div>
                    <p className="text-sm font-medium text-primary text-center px-4">
                      Searching for the IoT labs for the soil testing
                    </p>
                  </div>
                )}
                
                <CardContent className="p-6">
                  <div className="text-center mb-4">
                    <div className="w-16 h-16 bg-primary/20 rounded-full flex items-center justify-center mx-auto mb-3">
                      <span className="text-2xl">🌾</span>
                    </div>
                    <h3 className="text-xl font-bold">{plot.plot_name || `Plot ${plot.id}`}</h3>
                    <p className="text-sm text-muted-foreground">Survey No: {plot.survey_no}</p>
                    
                    {/* Address Information */}
                    {plot.address && (
                      <div className="mt-2 p-2 bg-muted/30 rounded-lg">
                        <div className="text-xs text-muted-foreground">
                          <span className="font-medium">
                            {[plot.address.village, plot.address.mandal, plot.address.district]
                              .filter(Boolean)
                              .join(', ')}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                  
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Status:</span>
                      <Badge variant="secondary" className="bg-green-100 text-green-800">
                        Active
                      </Badge>
                    </div>
                    
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Testing Type:</span>
                      <Badge variant="outline">
                        {selectedTestingType === 'satellite' ? 'Satellite' : 
                         selectedTestingType === 'field' ? 'Field' : 'Drone+Lab'}
                      </Badge>
                    </div>
                  </div>

                  {/* Device Type Selection - Only show for field testing */}
                  {/* {selectedTestingType === 'field' && (
                    <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
                      <div className="flex flex-col gap-2">
                        <label className="text-sm font-semibold text-gray-700">
                          Device Type:
                        </label>
                        <select
                          value={deviceType}
                          onChange={(e) => setDeviceType(e.target.value)}
                          className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
                        >
                          <option value="soil testing equipment">🌱 Soil Testing Equipment</option>
                          <option value="ph meter">📊 pH Meter</option>
                          <option value="moisture sensor">💧 Moisture Sensor</option>
                          <option value="nutrient analyzer">🧪 Nutrient Analyzer</option>
                          <option value="conductivity meter">⚡ Conductivity Meter</option>
                          <option value="temperature sensor">🌡️ Temperature Sensor</option>
                          <option value="multi parameter tester">🔬 Multi-Parameter Tester</option>
                          <option value="organic matter detector">🍃 Organic Matter Detector</option>
                          <option value="salinity tester">🧂 Salinity Tester</option>
                          <option value="portable lab kit">🎒 Portable Lab Kit</option>
                        </select>
                        <p className="text-xs text-gray-500">
                          Search radius: <span className="font-semibold text-blue-600">{searchDistance} KM</span>
                        </p>
                      </div>
                    </div>
                  )} */}
                  
                  {/* Action Buttons */}
                  <div className="flex gap-3 mt-4">
                    <Button 
                      className="flex-1 agri-button-primary" 
                      disabled={loadingLandSelection === plot.id}
                      onClick={() => handleLandSelection(plot)}
                    >
                      {loadingLandSelection === plot.id ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                          Analyzing...
                        </>
                      ) : (
                        <>
                          <Upload className="w-4 h-4 mr-2" />
                          Select This Land
                        </>
                      )}
                    </Button>
                    
                    <Button 
                      variant="outline"
                      className="flex-1 border-blue-500 text-blue-600 hover:bg-blue-50"
                      onClick={(e) => {
                        e.stopPropagation();
                        console.log('📋 [SoilSense] Loading history for plot:', plot.id);
                        // Set the plot and fetch history
                        setSelectedLandForTesting(plot);
                        fetchHistoricalAnalyses(plot.id);
                        // Navigate to history-only view
                        setCurrentView('history-only');
                      }}
                    >
                      <FileCheck className="w-4 h-4 mr-2" />
                      Previous History
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        {/* Image Upload Modal */}
        {isImageUploadModalOpen && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-4xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              {/* Modal Header */}
              <div className="flex items-center justify-between p-6 border-b border-gray-200">
                <div>
                  <h3 className="text-xl font-bold text-gray-900">Upload Land Image</h3>
                  <p className="text-sm text-gray-600 mt-1">
                    {selectedTestingType === 'satellite' ? 'For Satellite Analysis' : 'For Drone + Lab Analysis'}
                  </p>
                </div>
                <button
                  onClick={handleCloseImageModal}
                  className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                  disabled={isUploading}
                >
                  <X className="w-5 h-5 text-gray-600" />
                </button>
              </div>

              {/* Modal Content */}
              <div className="p-6">
                {/* Selected Land Info */}
                <div className="mb-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
                  <h4 className="font-semibold text-blue-900 mb-2">Selected Land</h4>
                  <p className="text-blue-800">{selectedLandForTesting?.plot_name || `Plot ${selectedLandForTesting?.id}`}</p>
                  
                  {/* Survey Number */}
                  {selectedLandForTesting?.survey_no && (
                    <p className="text-sm text-blue-700 mt-1">
                      <span className="font-medium">Survey No:</span> {selectedLandForTesting.survey_no}
                    </p>
                  )}
                  
                  {/* Address */}
                  {selectedLandForTesting?.address && (
                    <p className="text-sm text-blue-600 mt-1">
                      <span className="font-medium">Location:</span> {[selectedLandForTesting.address.village, selectedLandForTesting.address.mandal, selectedLandForTesting.address.district]
                        .filter(Boolean)
                        .join(', ')}
                    </p>
                  )}
                </div>

                {/* Image Upload Area */}
                <div className="mb-6">
                  {!imagePreview ? (
                    <label className="block cursor-pointer">
                      <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-400 hover:bg-blue-50 transition-colors">
                        <Camera className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                        <h4 className="text-lg font-semibold text-gray-700 mb-2">Upload Land Image</h4>
                        <p className="text-sm text-gray-500 mb-4">
                          Choose an image of your land for {selectedTestingType === 'satellite' ? 'satellite analysis' : 'drone and lab analysis'}
                        </p>
                        <div className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
                          <Upload className="w-4 h-4 mr-2" />
                          Select Image
                        </div>
                      </div>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageSelect}
                        className="hidden"
                        disabled={isUploading}
                      />
                    </label>
                  ) : (
                    <div className="space-y-4">
                      {/* Image Preview */}
                      <div className="relative">
                        <img
                          src={imagePreview}
                          alt="Land preview"
                          className="w-full h-48 object-cover rounded-lg border border-gray-200"
                        />
                        <button
                          onClick={() => {
                            setSelectedImage(null);
                            setImagePreview(null);
                          }}
                          className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"
                          disabled={isUploading}
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      
                      {/* Image Info */}
                      {selectedImage && (
                        <div className="text-sm text-gray-600">
                          <p><span className="font-medium">File:</span> {selectedImage.name}</p>
                          <p><span className="font-medium">Size:</span> {(selectedImage.size / 1024 / 1024).toFixed(2)} MB</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Distance Radius Selector - Only show after image upload for drone+lab */}
                {isImageUploaded && selectedTestingType === 'drone-lab' && (
                  <div className="mb-6 p-4 bg-green-50 rounded-lg border border-green-200">
                    <h4 className="font-semibold text-green-900 mb-3">Select Search Distance</h4>
                    <p className="text-sm text-green-700 mb-4">Choose the radius to search for nearby labs</p>
                    
                    <div className="space-y-2">
                      {[25, 50, 75, 100, 150, 200].map((distance) => (
                        <label key={distance} className="flex items-center cursor-pointer">
                          <input
                            type="radio"
                            name="distanceRadius"
                            value={distance}
                            checked={selectedDistanceRadius === distance}
                            onChange={(e) => setSelectedDistanceRadius(Number(e.target.value))}
                            className="w-4 h-4 text-green-600 border-green-300 focus:ring-green-500"
                          />
                          <span className="ml-3 text-sm text-green-800 font-medium">
                            {distance} KM radius
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex gap-3">
                  <Button
                    variant="outline"
                    onClick={handleCloseImageModal}
                    disabled={isUploading}
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleImageUpload}
                    disabled={!selectedImage || isUploading}
                    className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    {isUploading ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                        Uploading...
                      </>
                    ) : (
                      <>
                        <Upload className="w-4 h-4 mr-2" />
                        Upload
                      </>
                    )}
                  </Button>
                  <Button
                    onClick={async () => {
                      if (!selectedLandForTesting) return;
                      
                      // For satellite testing, show analysis results
                      if (selectedTestingType === 'satellite') {
                        console.log('🛰️ [SoilSense] Showing satellite analysis results');
                        setIsImageUploadModalOpen(false);
                        setCurrentView('satellite-results');
                      }
                      // For drone+lab testing, call the continue handler
                      else if (selectedTestingType === 'drone-lab') {
                        await handleContinueToCompanyListing();
                      } 
                      // For field testing, proceed to company listing
                      else {
                        setIsImageUploadModalOpen(false);
                        if (selectedTestingType) {
                          setCurrentView(selectedTestingType);
                        }
                      }
                    }}
                    disabled={
                      isUploading || 
                      !isImageUploaded || 
                      (selectedTestingType === 'drone-lab' && !selectedDistanceRadius)
                    }
                    className={`flex-1 ${
                      isImageUploaded && (selectedTestingType !== 'drone-lab' || selectedDistanceRadius)
                        ? 'bg-green-600 hover:bg-green-700 text-white' 
                        : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    }`}
                  >
                    <ArrowRight className="w-4 h-4 mr-2" />
                    Continue
                  </Button>
                </div>
                
                {/* Help Text */}
                <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                  <p className="text-xs text-gray-600">
                    💡 <span className="font-medium">Tip:</span> Upload a clear image of your land for better 
                    {selectedTestingType === 'satellite' ? ' satellite analysis accuracy' : ' drone flight planning and lab sample targeting'}.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        <style jsx>{`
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
        `}</style>
      </div>
    );
  }

  // If showing history-only view (no current analysis)
  if (currentView === 'history-only') {
    return (
      <div className="h-full w-full p-6 bg-gradient-to-br from-blue-50 to-indigo-50">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-4">
              <Button variant="outline" onClick={handleBackToMain} className="flex items-center gap-2">
                <ArrowLeft className="w-5 h-5" />
                <span className="font-semibold">Back</span>
              </Button>
              <div>
                <h1 className="text-3xl font-bold text-blue-600">Previous Soil Analysis History</h1>
                <p className="text-muted-foreground">పూర్వ మట్టి విశ్లేషణ చరిత్ర</p>
              </div>
            </div>
            {selectedLandForTesting && (
              <Badge variant="outline" className="text-base px-4 py-2">
                {selectedLandForTesting.plot_name || selectedLandForTesting.survey_no || 'Selected Plot'}
              </Badge>
            )}
          </div>
          
          {/* Toggle between single plot and all plots */}
          <div className="flex gap-3 justify-center items-center">
            <Button
              variant={!showAllPlots ? "default" : "outline"}
              onClick={() => setShowAllPlots(false)}
              className="px-6"
            >
              This Plot Only
            </Button>
            <Button
              variant={showAllPlots ? "default" : "outline"}
              onClick={() => {
                setShowAllPlots(true);
                if (allAnalyses.length === 0) {
                  fetchAllAnalyses();
                }
              }}
              className="px-6 bg-gradient-to-r from-blue-600 to-indigo-600"
            >
              All My Plots ({plots.length} plots)
            </Button>
            
            {/* Refresh Button */}
            <Button
              variant="outline"
              onClick={() => {
                if (showAllPlots) {
                  fetchAllAnalyses();
                } else if (selectedLandForTesting?.id) {
                  fetchHistoricalAnalyses(selectedLandForTesting.id);
                }
              }}
              className="px-4 border-green-500 text-green-700 hover:bg-green-50"
              disabled={loadingHistory}
            >
              {loadingHistory ? (
                <>
                  <div className="w-4 h-4 border-2 border-green-600 border-t-transparent rounded-full animate-spin mr-2"></div>
                  Refreshing...
                </>
              ) : (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  Refresh
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Debug Panel - Shows current state */}
        <Card className="mb-6 bg-gray-50 border-gray-300">
          <CardContent className="p-4">
            <details className="cursor-pointer">
              <summary className="font-semibold text-gray-700 mb-2">🔍 Debug Info (Click to expand)</summary>
              <div className="text-xs space-y-1 mt-3 font-mono bg-white p-3 rounded border">
                <p><strong>Current Plot ID:</strong> {selectedLandForTesting?.id}</p>
                <p><strong>Plot Name:</strong> {selectedLandForTesting?.plot_name || 'N/A'}</p>
                <p><strong>Survey No:</strong> {selectedLandForTesting?.survey_no || 'N/A'}</p>
                <p><strong>View Mode:</strong> {showAllPlots ? 'All Plots' : 'Single Plot'}</p>
                <p><strong>Analyses Count:</strong> {(showAllPlots ? allAnalyses : historicalAnalyses).length}</p>
                <p><strong>Last Fetch:</strong> {new Date().toLocaleTimeString()}</p>
                {soilAnalysisResults && (
                  <>
                    <hr className="my-2" />
                    <p className="text-green-700"><strong>Last Upload:</strong></p>
                    <p>• Time: {new Date(soilAnalysisResults.timestamp).toLocaleString()}</p>
                    <p>• Soil: {soilAnalysisResults.soil_type_prediction}</p>
                    <p>• pH: {soilAnalysisResults.ph}</p>
                    <p>• Plot: {selectedLandForTesting?.plot_name || 'Unknown'}</p>
                  </>
                )}
              </div>
            </details>
          </CardContent>
        </Card>

        {/* Historical Analyses Section */}
        <Card className="border-2 border-blue-200">
          <CardHeader className="bg-gradient-to-r from-blue-50 to-indigo-50">
            <CardTitle className="flex items-center gap-2 text-2xl">
              <FileCheck className="w-6 h-6 text-blue-600" />
              {showAllPlots ? 'All Soil Analyses (All Plots)' : 'Soil Analyses'}
            </CardTitle>
            <CardDescription className="text-base">
              {showAllPlots 
                ? `Showing analyses from all ${plots.length} registered plots`
                : `Complete history for ${selectedLandForTesting?.plot_name || selectedLandForTesting?.survey_no}`
              }
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            {loadingHistory ? (
              <div className="flex items-center justify-center py-12">
                <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                <span className="ml-4 text-lg text-muted-foreground">Loading analysis history...</span>
              </div>
            ) : (showAllPlots ? allAnalyses : historicalAnalyses).length === 0 ? (
              <div className="text-center py-12 bg-yellow-50 rounded-lg border border-yellow-200">
                <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-3xl">📊</span>
                </div>
                <p className="text-lg font-semibold text-yellow-900 mb-2">No previous analyses found</p>
                <p className="text-sm text-yellow-700 mb-4">
                  {showAllPlots 
                    ? 'No soil analysis data available for any of your plots yet.'
                    : `No soil analysis data available for ${selectedLandForTesting?.plot_name || selectedLandForTesting?.survey_no || 'this plot'} yet.`
                  }
                </p>
                
                {/* Helpful suggestion */}
                {!showAllPlots && (
                  <div className="mt-4 p-4 bg-blue-50 rounded border border-blue-200 text-left max-w-lg mx-auto">
                    <p className="font-semibold text-blue-900 mb-2">💡 Tip:</p>
                    <p className="text-sm text-blue-700 mb-3">
                      Try clicking <strong>"All My Plots"</strong> above to see if you have analyses for other plots.
                    </p>
                  </div>
                )}
                
                {/* Debug Info */}
                <div className="mt-4 p-3 bg-white rounded border text-left text-xs max-w-md mx-auto">
                  <p className="font-semibold text-gray-700 mb-2">🔍 Debug Info:</p>
                  <p className="text-gray-600">Plot ID: <span className="font-mono text-xs">{selectedLandForTesting?.id}</span></p>
                  <p className="text-gray-600">Plot Name: {selectedLandForTesting?.plot_name || 'N/A'}</p>
                  <p className="text-gray-600">Survey No: {selectedLandForTesting?.survey_no || 'N/A'}</p>
                  <p className="text-gray-600 mt-2">Check browser console (F12) for API details</p>
                </div>
                
                <div className="flex gap-3 justify-center mt-4">
                  <Button variant="outline" onClick={handleBackToMain}>
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Go Back
                  </Button>
                  {!showAllPlots && (
                    <Button 
                      onClick={() => {
                        setShowAllPlots(true);
                        fetchAllAnalyses();
                      }}
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      View All My Plots
                    </Button>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground mb-4">
                  Found {(showAllPlots ? allAnalyses : historicalAnalyses).length} previous {(showAllPlots ? allAnalyses : historicalAnalyses).length === 1 ? 'analysis' : 'analyses'}
                </p>
                
                {(showAllPlots ? allAnalyses : historicalAnalyses).map((analysis, index) => (
                  <Card key={analysis.analysis_id} className="border-l-4 border-l-blue-500 hover:shadow-lg transition-all duration-200">
                    <CardContent className="p-5">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          {/* Date and Time Header */}
                          <div className="flex items-center gap-3 mb-3 pb-3 border-b">
                            <Badge variant="default" className="bg-blue-600 text-white px-3 py-1">
                              #{index + 1}
                            </Badge>
                            {showAllPlots && analysis.plot_name && (
                              <Badge variant="outline" className="bg-green-50 text-green-700 border-green-300 px-3 py-1">
                                📍 {analysis.plot_name || analysis.survey_no}
                              </Badge>
                            )}
                            <div className="flex-1">
                              <div className="font-semibold text-gray-900">
                                📅 {new Date(analysis.test_date).toLocaleDateString('en-US', { 
                                  weekday: 'long',
                                  year: 'numeric', 
                                  month: 'long', 
                                  day: 'numeric' 
                                })}
                              </div>
                              <div className="text-sm text-muted-foreground mt-1">
                                ⏰ {new Date(analysis.image_metadata?.upload_timestamp || analysis.test_date).toLocaleTimeString('en-US', {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                  second: '2-digit'
                                })}
                              </div>
                            </div>
                          </div>
                          
                          {/* Soil Analysis Details Grid */}
                          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-4 p-4 bg-gradient-to-r from-gray-50 to-blue-50 rounded-lg">
                            <div className="text-center p-3 bg-white rounded border">
                              <div className="text-xs text-muted-foreground mb-1">Soil Type</div>
                              <div className="font-bold text-primary text-xl">{analysis.soil_type_prediction}</div>
                              <div className="text-xs text-green-600 mt-1">
                                {(analysis.confidence_scores?.soil_type * 100).toFixed(0)}% confidence
                              </div>
                            </div>
                            <div className="text-center p-3 bg-white rounded border">
                              <div className="text-xs text-muted-foreground mb-1">pH Level</div>
                              <div className="font-bold text-blue-600 text-xl">{analysis.ph?.toFixed(2)}</div>
                              <div className="text-xs text-gray-500 mt-1">pH units</div>
                            </div>
                            <div className="text-center p-3 bg-white rounded border">
                              <div className="text-xs text-muted-foreground mb-1">Organic Matter</div>
                              <div className="font-bold text-green-600 text-xl">{analysis.organic_matter?.toFixed(2)}%</div>
                              <div className="text-xs text-gray-500 mt-1">percentage</div>
                            </div>
                          </div>

                          {/* NPK Values */}
                          <div className="grid grid-cols-3 gap-4 mt-4">
                            <div className="text-center p-3 bg-yellow-50 rounded border border-yellow-200">
                              <div className="text-xs text-yellow-800 font-semibold mb-1">Nitrogen (N)</div>
                              <div className="font-bold text-yellow-700 text-xl">{analysis.nitrogen_N}</div>
                              <div className="text-xs text-yellow-600 mt-1">mg/kg</div>
                            </div>
                            <div className="text-center p-3 bg-orange-50 rounded border border-orange-200">
                              <div className="text-xs text-orange-800 font-semibold mb-1">Phosphorus (P)</div>
                              <div className="font-bold text-orange-700 text-xl">{analysis.phosphorus_P}</div>
                              <div className="text-xs text-orange-600 mt-1">mg/kg</div>
                            </div>
                            <div className="text-center p-3 bg-purple-50 rounded border border-purple-200">
                              <div className="text-xs text-purple-800 font-semibold mb-1">Potassium (K)</div>
                              <div className="font-bold text-purple-700 text-xl">{analysis.potassium_K}</div>
                              <div className="text-xs text-purple-600 mt-1">mg/kg</div>
                            </div>
                          </div>

                          {/* Image Metadata */}
                          {analysis.image_metadata && (
                            <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground bg-white p-3 rounded border">
                              <span className="text-lg">📸</span>
                              <div className="flex-1">
                                <div className="font-mono text-xs truncate max-w-md">{analysis.image_metadata.filename}</div>
                                <div className="text-xs">
                                  Size: {(analysis.image_metadata.file_size / 1024 / 1024).toFixed(2)} MB • 
                                  Method: {analysis.image_metadata.analysis_method || 'AI Analysis'}
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Analysis ID */}
                          <div className="mt-3 text-xs text-muted-foreground">
                            Analysis ID: <span className="font-mono">{analysis.analysis_id}</span>
                          </div>
                        </div>
                        
                        <Button
                          variant="outline"
                          size="sm"
                          className="ml-4"
                          onClick={() => {
                            setSoilAnalysisResults(analysis);
                            setCurrentView('satellite-results');
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                        >
                          View Full Details
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Back Button */}
        <div className="flex justify-center mt-8">
          <Button variant="outline" onClick={handleBackToMain} size="lg">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Soil Testing
          </Button>
        </div>
      </div>
    );
  }

  // If showing satellite analysis results, render results view
  if (currentView === 'satellite-results' && soilAnalysisResults) {
    return (
      <div className="h-full w-full p-6 bg-gradient-to-br from-green-50 to-blue-50">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <Button variant="outline" onClick={handleBackToMain} className="flex items-center gap-2">
              <ArrowLeft className="w-5 h-5" />
              <span className="font-semibold">Back</span>
            </Button>
            <div>
              <h1 className="text-3xl font-bold text-primary">Soil Analysis Results</h1>
              <p className="text-muted-foreground">మట్టి విశ్లేషణ ఫలితాలు</p>
            </div>
          </div>
          {selectedLandForTesting && (
            <Badge variant="outline" className="text-base px-4 py-2">
              {selectedLandForTesting.plot_name || selectedLandForTesting.survey_no || 'Selected Plot'}
            </Badge>
          )}
        </div>

        {/* Success Banner */}
        <Card className="mb-6 border-2 border-green-500 bg-green-50">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-green-500 rounded-full flex items-center justify-center">
                <span className="text-2xl">✅</span>
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-bold text-green-900 mb-1">Latest Analysis Completed!</h3>
                <p className="text-green-700">
                  AI-powered satellite imagery analysis • {new Date(soilAnalysisResults.timestamp).toLocaleString()}
                </p>
              </div>
              <Badge variant="default" className="bg-blue-600 text-white px-4 py-2">
                NEWEST
              </Badge>
            </div>
            
            {/* Helper message to view in history */}
            <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm text-blue-900">
                💡 <strong>Tip:</strong> To see this analysis in your history, click <strong>"View Previous Data"</strong> below and then click the <strong className="text-green-600">🔄 Refresh</strong> button to load the latest data.
              </p>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* Soil Type Card */}
          <Card className="border-l-4 border-l-primary">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Beaker className="w-6 h-6 text-primary" />
                Soil Type
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-primary mb-2">
                {soilAnalysisResults.soil_type_prediction}
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Badge variant="secondary">
                  Confidence: {(soilAnalysisResults.confidence_scores?.soil_type * 100).toFixed(0)}%
                </Badge>
              </div>
            </CardContent>
          </Card>

          {/* pH Level Card */}
          <Card className="border-l-4 border-l-blue-500">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Droplets className="w-6 h-6 text-blue-500" />
                pH Level
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-blue-600 mb-2">
                {soilAnalysisResults.ph?.toFixed(2)}
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <span>{soilAnalysisResults.units?.ph || 'pH units'}</span>
                <Badge variant="secondary">
                  Confidence: {(soilAnalysisResults.confidence_scores?.ph * 100).toFixed(0)}%
                </Badge>
              </div>
              <Progress 
                value={soilAnalysisResults.ph * 10} 
                className="mt-3 h-2"
              />
            </CardContent>
          </Card>
        </div>

        {/* NPK Nutrients */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="w-6 h-6 text-success" />
              Nutrient Levels (NPK)
            </CardTitle>
            <CardDescription>Essential nutrients for crop growth</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Nitrogen */}
              <div className="text-center p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                <div className="text-sm font-semibold text-yellow-900 mb-2">Nitrogen (N)</div>
                <div className="text-3xl font-bold text-yellow-700 mb-1">
                  {soilAnalysisResults.nitrogen_N}
                </div>
                <div className="text-xs text-yellow-600 mb-2">
                  {soilAnalysisResults.units?.nitrogen_N || 'mg/kg'}
                </div>
                <Badge variant="outline" className="text-xs">
                  {(soilAnalysisResults.confidence_scores?.nitrogen * 100).toFixed(0)}% confidence
                </Badge>
              </div>

              {/* Phosphorus */}
              <div className="text-center p-4 bg-orange-50 rounded-lg border border-orange-200">
                <div className="text-sm font-semibold text-orange-900 mb-2">Phosphorus (P)</div>
                <div className="text-3xl font-bold text-orange-700 mb-1">
                  {soilAnalysisResults.phosphorus_P}
                </div>
                <div className="text-xs text-orange-600 mb-2">
                  {soilAnalysisResults.units?.phosphorus_P || 'mg/kg'}
                </div>
                <Badge variant="outline" className="text-xs">
                  {(soilAnalysisResults.confidence_scores?.phosphorus * 100).toFixed(0)}% confidence
                </Badge>
              </div>

              {/* Potassium */}
              <div className="text-center p-4 bg-purple-50 rounded-lg border border-purple-200">
                <div className="text-sm font-semibold text-purple-900 mb-2">Potassium (K)</div>
                <div className="text-3xl font-bold text-purple-700 mb-1">
                  {soilAnalysisResults.potassium_K}
                </div>
                <div className="text-xs text-purple-600 mb-2">
                  {soilAnalysisResults.units?.potassium_K || 'mg/kg'}
                </div>
                <Badge variant="outline" className="text-xs">
                  {(soilAnalysisResults.confidence_scores?.potassium * 100).toFixed(0)}% confidence
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Analysis Metadata */}
        <Card className="bg-gradient-to-r from-blue-50 to-indigo-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileCheck className="w-6 h-6 text-blue-600" />
              Analysis Details
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <div className="text-muted-foreground mb-1">Analysis ID</div>
                <div className="font-mono text-xs">{soilAnalysisResults.analysis_id?.substring(0, 13)}...</div>
              </div>
              <div>
                <div className="text-muted-foreground mb-1">Plot ID</div>
                <div className="font-mono text-xs">{soilAnalysisResults.plot_id?.substring(0, 13)}...</div>
              </div>
              <div>
                <div className="text-muted-foreground mb-1">Timestamp</div>
                <div className="font-medium">{new Date(soilAnalysisResults.timestamp).toLocaleTimeString()}</div>
              </div>
              <div>
                <div className="text-muted-foreground mb-1">Status</div>
                <Badge variant="default" className="bg-green-600">
                  ✓ Complete
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="flex gap-4 justify-center mt-8 mb-8">
          <Button variant="outline" onClick={handleBackToMain} size="lg">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Soil Testing
          </Button>
          
          {/* Toggle History Button */}
          <Button 
            variant={showHistory ? "default" : "outline"}
            onClick={() => setShowHistory(!showHistory)} 
            size="lg"
            className={showHistory ? "bg-blue-600 hover:bg-blue-700" : ""}
          >
            <FileCheck className="w-4 h-4 mr-2" />
            {showHistory ? 'Hide' : 'View'} Previous Data
            {historicalAnalyses.length > 0 && (
              <Badge variant="secondary" className="ml-2">
                {historicalAnalyses.length}
              </Badge>
            )}
          </Button>
          
          {onHealthCardClick && (
            <Button onClick={onHealthCardClick} size="lg" className="bg-primary">
              <TrendingUp className="w-4 h-4 mr-2" />
              View Soil Health Card
            </Button>
          )}
        </div>

        {/* Historical Analyses Section - Toggleable */}
        {showHistory && (
          <>
            {/* Divider */}
            <div className="border-t-2 border-gray-200 my-8"></div>

            <Card className="border-2 border-blue-200">
          <CardHeader className="bg-gradient-to-r from-blue-50 to-indigo-50">
            <CardTitle className="flex items-center gap-2 text-2xl">
              <FileCheck className="w-6 h-6 text-blue-600" />
              Previous Analysis History
            </CardTitle>
            <CardDescription className="text-base">
              {selectedLandForTesting?.plot_name || selectedLandForTesting?.survey_no} • పూర్వ మట్టి విశ్లేషణలు
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            {loadingHistory ? (
              <div className="flex items-center justify-center py-12">
                <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                <span className="ml-4 text-lg text-muted-foreground">Loading previous data...</span>
              </div>
            ) : historicalAnalyses.length === 0 ? (
              <div className="text-center py-12 bg-yellow-50 rounded-lg border border-yellow-200">
                <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-3xl">📊</span>
                </div>
                <p className="text-lg font-semibold text-yellow-900 mb-2">No previous analyses found</p>
                <p className="text-sm text-yellow-700">This is your first soil analysis for this plot!</p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between mb-4 pb-2 border-b">
                  <p className="text-sm text-muted-foreground">
                    Found <span className="font-bold text-primary">{historicalAnalyses.length}</span> previous analysis record{historicalAnalyses.length !== 1 ? 's' : ''}
                  </p>
                  <Badge variant="secondary">
                    Total: {historicalAnalyses.length + 1} analyses
                  </Badge>
                </div>
                
                {historicalAnalyses.map((analysis, index) => (
                  <Card key={analysis.analysis_id} className="border-l-4 border-l-blue-500 hover:shadow-lg transition-all duration-200">
                    <CardContent className="p-5">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-3">
                            <Badge variant="outline" className="text-sm">
                              #{index + 2} • {new Date(analysis.test_date).toLocaleDateString('en-US', { 
                                year: 'numeric', 
                                month: 'short', 
                                day: 'numeric' 
                              })}
                            </Badge>
                            <span className="text-sm text-muted-foreground">
                              ⏰ {new Date(analysis.image_metadata?.upload_timestamp || analysis.test_date).toLocaleTimeString()}
                            </span>
                          </div>
                          
                          <div className="grid grid-cols-2 md:grid-cols-6 gap-4 mt-4 p-4 bg-gray-50 rounded-lg">
                            <div className="text-center">
                              <div className="text-xs text-muted-foreground mb-1">Soil Type</div>
                              <div className="font-bold text-primary text-lg">{analysis.soil_type_prediction}</div>
                            </div>
                            <div className="text-center">
                              <div className="text-xs text-muted-foreground mb-1">pH Level</div>
                              <div className="font-bold text-blue-600 text-lg">{analysis.ph?.toFixed(2)}</div>
                            </div>
                            <div className="text-center">
                              <div className="text-xs text-muted-foreground mb-1">Nitrogen</div>
                              <div className="font-bold text-yellow-700 text-lg">{analysis.nitrogen_N}</div>
                              <div className="text-xs text-muted-foreground">mg/kg</div>
                            </div>
                            <div className="text-center">
                              <div className="text-xs text-muted-foreground mb-1">Phosphorus</div>
                              <div className="font-bold text-orange-700 text-lg">{analysis.phosphorus_P}</div>
                              <div className="text-xs text-muted-foreground">mg/kg</div>
                            </div>
                            <div className="text-center">
                              <div className="text-xs text-muted-foreground mb-1">Potassium</div>
                              <div className="font-bold text-purple-700 text-lg">{analysis.potassium_K}</div>
                              <div className="text-xs text-muted-foreground">mg/kg</div>
                            </div>
                            <div className="text-center">
                              <div className="text-xs text-muted-foreground mb-1">Confidence</div>
                              <div className="font-bold text-green-700 text-lg">
                                {(analysis.confidence_scores?.soil_type * 100).toFixed(0)}%
                              </div>
                            </div>
                          </div>

                          {analysis.image_metadata && (
                            <div className="mt-3 flex items-center gap-2 text-sm text-muted-foreground bg-white p-2 rounded border">
                              <span>📸</span>
                              <span className="font-mono text-xs">{analysis.image_metadata.filename}</span>
                              <span>•</span>
                              <span>{(analysis.image_metadata.file_size / 1024 / 1024).toFixed(2)} MB</span>
                            </div>
                          )}
                        </div>
                        
                        <Button
                          variant="outline"
                          size="sm"
                          className="ml-4"
                          onClick={() => {
                            setSoilAnalysisResults(analysis);
                            setShowHistory(false);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                        >
                          View Full Details
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
          </>
        )}
      </div>
    );
  }

  // If showing company listing, render that component
  if (currentView === 'satellite' || currentView === 'field' || currentView === 'drone-lab') {
    return (
      <CompanyListingPage
        testingType={currentView}
        selectedLand={selectedLandForTesting}
        onBack={handleBackToMain}
        onBookService={handleBookService}
        onNavigateToHealthCard={onHealthCardClick}
        labVendors={currentView === 'drone-lab' ? labVendors : undefined}
        loadingLabVendors={currentView === 'drone-lab' ? loadingLabVendors : false}
        labVendorsError={currentView === 'drone-lab' ? labVendorsError : null}
        iotVendors={currentView === 'field' ? iotVendors : undefined}
        loadingVendors={currentView === 'field' ? loadingVendors : false}
        vendorsError={currentView === 'field' ? vendorsError : null}
        searchDistance={searchDistance}
        deviceType={currentView === 'field' ? deviceType : undefined}
        plotId={selectedLandForTesting?.id}
      />
    );
  }

  return (
    <div className="h-full w-full">
      <AgriChatAgent />
      <AgriAIPilotSidePeek
        agentType="SoilSense"
        agentName="Soil Testing"
        agentNameTelugu="మట్టి పరీక్ష"
        services={soilSenseServices}
      />
      <div className="p-6 space-y-8">
        {/* Three-Stage Soil Testing Process */}
        <div className="mb-12">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold mb-4">Comprehensive Soil Testing Process</h2>
            <p className="text-lg text-muted-foreground mb-2">పూర్తి మట్టి పరీక్ష ప్రక్రియ</p>
            <p className="text-base text-accent">Advanced three-stage soil analysis for optimal crop cultivation</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Stage 1: Satellite Analysis */}
            <Card 
              className="agri-card cursor-pointer hover:shadow-lg transition-all duration-300"
              onClick={() => handleCompanyListingNavigation('satellite')}
            >
              <CardContent className="p-6">
                <div className="text-center mb-4">
                  <div className="w-16 h-16 bg-primary/20 rounded-full flex items-center justify-center mx-auto mb-3">
                    <span className="text-2xl font-bold text-primary">1</span>
                  </div>
                  <h3 className="text-xl font-bold text-primary">Satellite Analysis</h3>
                  <p className="text-sm text-accent font-medium">ఉపగ్రహ విశ్లేషణ</p>
                </div>
                
                <div className="aspect-video relative rounded-lg overflow-hidden mb-4">
                  <Image 
                    src="/satellite-soil-analysis.jpg"
                    alt="Satellite soil analysis"
                    fill
                    className="object-cover transition-transform duration-300 hover:scale-105"
                  />
                </div>
                
                <div className="space-y-3">
                  <div className="flex items-start gap-2">
                    <div className="w-2 h-2 bg-primary rounded-full mt-2 flex-shrink-0"></div>
                    <div>
                      <h4 className="font-semibold text-sm">Remote Soil Mapping</h4>
                      <p className="text-xs text-muted-foreground">High-resolution satellite imagery for soil health assessment</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start gap-2">
                    <div className="w-2 h-2 bg-primary rounded-full mt-2 flex-shrink-0"></div>
                    <div>
                      <h4 className="font-semibold text-sm">Moisture & Nutrient Zones</h4>
                      <p className="text-xs text-muted-foreground">Identify different soil zones and moisture levels</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start gap-2">
                    <div className="w-2 h-2 bg-primary rounded-full mt-2 flex-shrink-0"></div>
                    <div>
                      <h4 className="font-semibold text-sm">Area Coverage Analysis</h4>
                      <p className="text-xs text-muted-foreground">Complete farm area soil condition overview</p>
                    </div>
                  </div>
                </div>
                
                <div className="mt-4 p-3 bg-primary/10 rounded-lg">
                  <p className="text-sm font-semibold text-primary">✓ Completed: March 12, 2024</p>
                  <p className="text-xs text-muted-foreground">Coverage: 15.5 acres analyzed</p>
                </div>
              </CardContent>
            </Card>

            {/* Stage 2: Portable Testing */}
            <Card 
              className="agri-card cursor-pointer hover:shadow-lg transition-all duration-300"
              onClick={() => handleCompanyListingNavigation('field')}
            >
              <CardContent className="p-6">
                <div className="text-center mb-4">
                  <div className="w-16 h-16 bg-primary/20 rounded-full flex items-center justify-center mx-auto mb-3">
                    <span className="text-2xl font-bold text-primary">2</span>
                  </div>
                  <h3 className="text-xl font-bold text-primary">Field Testing</h3>
                  <p className="text-sm text-primary font-medium">క్షేత్ర పరీక్ష</p>
                </div>
                
                <div className="aspect-video relative rounded-lg overflow-hidden mb-4">
                  <Image 
                    src="/portable-soil-testing.jpg"
                    alt="Portable soil testing equipment"
                    fill
                    className="object-cover transition-transform duration-300 hover:scale-105"
                  />
                </div>
                
                <div className="space-y-3">
                  <div className="flex items-start gap-2">
                    <div className="w-2 h-2 bg-secondary rounded-full mt-2 flex-shrink-0"></div>
                    <div>
                      <h4 className="font-semibold text-sm">Portable pH Meters</h4>
                      <p className="text-xs text-muted-foreground">Real-time soil pH measurement at field level</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start gap-2">
                    <div className="w-2 h-2 bg-secondary rounded-full mt-2 flex-shrink-0"></div>
                    <div>
                      <h4 className="font-semibold text-sm">Nutrient Analyzers</h4>
                      <p className="text-xs text-muted-foreground">NPK levels and micronutrient detection</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start gap-2">
                    <div className="w-2 h-2 bg-secondary rounded-full mt-2 flex-shrink-0"></div>
                    <div>
                      <h4 className="font-semibold text-sm">Moisture Detection</h4>
                      <p className="text-xs text-muted-foreground">Instant soil moisture content analysis</p>
                    </div>
                  </div>
                </div>
                
                <div className="mt-4 p-3 bg-secondary/10 rounded-lg">
                  <p className="text-sm font-semibold text-secondary">⏳ In Progress</p>
                  <p className="text-xs text-muted-foreground">Testing: 25 field locations</p>
                </div>
              </CardContent>
            </Card>

            {/* Stage 3: Drone + Lab Analysis */}
            <Card 
              className="agri-card cursor-pointer hover:shadow-lg transition-all duration-300"
              onClick={() => handleCompanyListingNavigation('drone-lab')}
            >
              <CardContent className="p-6">
                <div className="text-center mb-4">
                  <div className="w-16 h-16 bg-accent/20 rounded-full flex items-center justify-center mx-auto mb-3">
                    <span className="text-2xl font-bold text-accent">3</span>
                  </div>
                  <h3 className="text-xl font-bold text-accent">Drone + Lab Analysis</h3>
                  <p className="text-sm text-accent font-medium">డ్రోన్ + ల్యాబ్ విశ్లేషణ</p>
                </div>
                
                <div className="aspect-video relative rounded-lg overflow-hidden mb-4">
                  <Image 
                    src="/drone-soil-lab-testing.jpg"
                    alt="Drone soil testing and lab analysis"
                    fill
                    className="object-cover transition-transform duration-300 hover:scale-105"
                  />
                </div>
                
                <div className="space-y-3">
                  <div className="flex items-start gap-2">
                    <div className="w-2 h-2 bg-accent rounded-full mt-2 flex-shrink-0"></div>
                    <div>
                      <h4 className="font-semibold text-sm">Precision Soil Spots</h4>
                      <p className="text-xs text-muted-foreground">Drone-guided precise soil sampling locations</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start gap-2">
                    <div className="w-2 h-2 bg-accent rounded-full mt-2 flex-shrink-0"></div>
                    <div>
                      <h4 className="font-semibold text-sm">Professional Lab Testing</h4>
                      <p className="text-xs text-muted-foreground">Comprehensive soil analysis at certified labs</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start gap-2">
                    <div className="w-2 h-2 bg-accent rounded-full mt-2 flex-shrink-0"></div>
                    <div>
                      <h4 className="font-semibold text-sm">Detailed Report</h4>
                      <p className="text-xs text-muted-foreground">Complete soil health analysis and recommendations</p>
                    </div>
                  </div>
                </div>
                
                <div className="mt-4 p-3 bg-accent/10 rounded-lg">
                  <p className="text-sm font-semibold text-accent">📋 Scheduled</p>
                  <p className="text-xs text-muted-foreground">Lab testing: March 18, 2024</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Quick Navigation to SoilSense Features */}
        <div className="mb-12">
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold mb-4">Access SoilSense Features</h2>
            <p className="text-lg text-muted-foreground">సాయిల్‌సెన్స్ ఫీచర్లను యాక్సెస్ చేయండి</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card 
              className="agri-card hover:shadow-lg transition-shadow cursor-pointer border-primary/20"
              onClick={onTestRequestClick}
            >
              <CardContent className="p-6 text-center">
                <TestTube className="w-8 h-8 text-primary mx-auto mb-3" />
                <h3 className="font-bold mb-2">Request Test</h3>
                <p className="text-sm text-accent font-medium mb-2">పరీక్ష అభ్యర్థన</p>
                <p className="text-xs text-muted-foreground">Schedule comprehensive soil & water testing</p>
              </CardContent>
            </Card>
            
            <Card 
              className="agri-card hover:shadow-lg transition-shadow cursor-pointer border-secondary/20"
              onClick={onDroneScheduleClick}
            >
              <CardContent className="p-6 text-center">
                <ArrowRight className="w-8 h-8 text-secondary mx-auto mb-3" />
                <h3 className="font-bold mb-2">Drone Schedule</h3>
                <p className="text-sm text-accent font-medium mb-2">డ్రోన్ షెడ్యూల్</p>
                <p className="text-xs text-muted-foreground">Book precision scanning & sample pickup</p>
              </CardContent>
            </Card>
            
            <Card 
              className="agri-card hover:shadow-lg transition-shadow cursor-pointer border-accent/20"
              onClick={onHealthCardClick}
            >
              <CardContent className="p-6 text-center">
                <TrendingUp className="w-8 h-8 text-accent mx-auto mb-3" />
                <h3 className="font-bold mb-2">Health Card</h3>
                <p className="text-sm text-accent font-medium mb-2">ఆరోగ్య కార్డ్</p>
                <p className="text-xs text-muted-foreground">View historical trends & AI analysis</p>
              </CardContent>
            </Card>
            
            <Card 
              className="agri-card hover:shadow-lg transition-shadow cursor-pointer border-success/20"
              onClick={onLabIntegrationClick}
            >
              <CardContent className="p-6 text-center">
                <Beaker className="w-8 h-8 text-success mx-auto mb-3" />
                <h3 className="font-bold mb-2">Lab Reports</h3>
                <p className="text-sm text-accent font-medium mb-2">ల్యాబ్ రిపోర్ట్లు</p>
                <p className="text-xs text-muted-foreground">Access certified lab results & reports</p>
              </CardContent>
            </Card>
          </div>
        </div>

        

        {/* Expert Services Card */}
        <Card className="agri-card mt-8 bg-gradient-to-r from-primary/5 to-accent/5 border-primary/20">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl flex items-center justify-center gap-2">
              <TestTube className="w-8 h-8 text-primary" />
              Need Expert Soil Analysis? | నిపుణుల మట్టి విశ్లేషణ అవసరమా?
            </CardTitle>
            <CardDescription className="text-lg">
              Connect with certified Agri AI Pilots for professional soil testing and analysis
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <div className="mb-6">
              <Image
                src="/soil-testing-realistic.jpg"
                alt="Professional soil testing service"
                width={800}
                height={400}
                className="w-full rounded-lg"
              />
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <div className="p-4 bg-card rounded-lg border">
                <div className="text-2xl font-bold text-primary">12+</div>
                <div className="text-sm text-muted-foreground">Certified Soil Experts</div>
              </div>
              <div className="p-4 bg-card rounded-lg border">
                <div className="text-2xl font-bold text-success">Lab</div>
                <div className="text-sm text-muted-foreground">Certified Testing</div>
              </div>
              <div className="p-4 bg-card rounded-lg border">
                <div className="text-2xl font-bold text-accent">1.8km</div>
                <div className="text-sm text-muted-foreground">Nearest Expert Distance</div>
              </div>
            </div>

            <Button 
              size="lg" 
              className="agri-button-primary px-8 py-4 text-lg"
              onClick={() => setIsOnboardingOpen(true)}
            >
              <TestTube className="w-5 h-5 mr-2" />
              Appoint Your Soil Expert | మీ మట్టి నిపుణుడిని నియమించండి
            </Button>
          </CardContent>
        </Card>
        
        {/* Video Section */}
        {AgentVideoSection && (
          <AgentVideoSection
            agentName="SoilSense"
            agentNameTelugu="మట్టి విశ్లేషణ"
            videos={[
              {
                title: "Soil Sampling Techniques",
                titleTelugu: "మట్టి నమూనా సేకరణ పద్ధతులు",
                duration: "8:30",
                type: "demo"
              },
              {
                title: "Lab Testing Process",
                titleTelugu: "ప్రయోగశాల పరీక్ష ప్రక్రియ", 
                duration: "12:15",
                type: "tutorial"
              },
              {
                title: "Success Story: 40% Yield Increase",
                titleTelugu: "విజయ కథ: 40% దిగుబడి పెరుగుదల",
                duration: "6:45",
                type: "case-study"
              }
            ]}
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
      `}</style>
    </div>
  );
}
