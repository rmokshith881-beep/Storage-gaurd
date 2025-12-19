import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { Badge } from "../ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";
import { Progress } from "../ui/progress";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useQuery, useQueryClient } from '@tanstack/react-query'; 
import { 
  Tractor, 
  Calendar, 
  Users, 
  Phone, 
  PlayCircle,
  Settings, 
  Package, 
  Warehouse, 
  Camera,
  Cpu,
  Cloud,
  MapPin,
  FileCheck,
  Eye,
  TrendingUp,
  Brain,
  Leaf
} from "lucide-react";



import AgriChatAgent from "../AgriChatAgent";
import AgentVideoSection from "../AgentVideoSection";
import AgriAIPilotSidePeek from "../AgriAIPilotSidePeek";

// Batch Creation Form Component
const BatchCreationForm = () => {
  const [formData, setFormData] = useState({
    product: "",
    quantity: "",
    qualityGrade: "",
    farmSource: "",
    currentStage: "",
    location: "",
    expectedCompletion: "",
    status: "examined"
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000';

  // Helper: Get farmer headers for API requests
  const _getFarmerHeaders = () => {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json",
    };
    try {
      if (typeof window !== "undefined") {
        const fid = localStorage.getItem("farmer_id");
        const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
        if (fid && uuidRe.test(fid)) headers["X-Farmer-Id"] = fid;
        const plotId = localStorage.getItem("agri_aquaguide_selected_field");
        if (plotId && uuidRe.test(plotId)) headers["X-Plot-Id"] = plotId;
      }
    } catch (_e) {
      console.warn("Failed to set farmer headers:", _e);
    }
    return headers;
  };

  // Helper: Extract user id from storage/URL/common user objects/JWT token (similar to other components)
  const resolveUserId = (): string | null => {
    try {
      if (typeof window === 'undefined') return null;
      const tryKeys = (keys: string[]) => {
        for (const k of keys) {
          const v = sessionStorage.getItem(k) || localStorage.getItem(k);
          if (v) {
            // Clean quotes if present
            const cleaned = v.replace(/^["']|["']$/g, '').trim();
            if (cleaned) return cleaned;
          }
        }
        return null;
      };
      // Direct keys first
      const direct = tryKeys(['user_id','userId','farmer_id','farmerId', 'id']);
      if (direct) return direct;
      
      // Try JWT token decoding (like other components)
      const tokenKeys = ['access_token', 'token', 'authToken', 'jwt', 'id_token'];
      for (const key of tokenKeys) {
        const token = tryKeys([key]);
        if (token && token.includes('.')) {
          try {
            const parts = token.split('.');
            if (parts.length === 3) {
              const decoded = JSON.parse(atob(parts[1]));
              const userId = decoded.sub || decoded.user_id || decoded.id || decoded.uid || decoded.farmer_id;
              if (userId) {
                console.log('✅ Found user ID from JWT token:', userId);
                return String(userId);
              }
            }
          } catch (_e) {
            // Decoding failed, continue
          }
        }
      }
      
      // Try user objects
      const objectKeys = ['currentUser','user','loggedInUser', 'userData', 'auth'];
      for (const ok of objectKeys) {
        const raw = sessionStorage.getItem(ok) || localStorage.getItem(ok);
        if (raw) {
          try {
            const obj = JSON.parse(raw);
            const candidate = obj?.id || obj?.user_id || obj?.farmer_id || obj?.userId || obj?.user?.id || obj?.user?.user_id;
            if (typeof candidate === 'string' && candidate.length > 0) {
              console.log(`✅ Found user ID from ${ok} object:`, candidate);
              return candidate;
            }
          } catch {}
        }
      }
      // URL fallback
      const url = new URL(window.location.href);
      const qp = url.searchParams.get('user_id') || url.searchParams.get('userId') || url.searchParams.get('farmer_id');
      if (qp) return qp;
      return null;
    } catch (_e) {
      console.error('Error resolving user ID:', _e);
      return null;
    }
  };

  const getFarmerId = () => {
    return resolveUserId();
  };

  const getPlotId = () => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("agri_aquaguide_selected_field");
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      const farmerId = getFarmerId();
      const plotId = getPlotId();

      // Debug logging
      console.log('🔍 HarvestBot - Farmer ID lookup:', {
        farmerId,
        plotId,
        storageKeys: typeof window !== 'undefined' ? {
          localStorage: Object.keys(localStorage).filter(k => k.toLowerCase().includes('user') || k.toLowerCase().includes('farmer')),
          sessionStorage: Object.keys(sessionStorage).filter(k => k.toLowerCase().includes('user') || k.toLowerCase().includes('farmer'))
        } : null
      });

      if (!farmerId) {
        // Provide more helpful error message
        const errorMsg = "Farmer ID not found. Please ensure you are logged in. " +
          "If you are logged in, try refreshing the page or logging in again.";
        setError(errorMsg);
        setLoading(false);
        return;
      }

      // Validate UUID format
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(farmerId)) {
        console.error('❌ Invalid farmer ID format:', farmerId);
        throw new Error(`Invalid farmer ID format: ${farmerId}. Please login again.`);
      }

      // Validate plot_id format if provided (but allow null)
      let validatedPlotId: string | null = null;
      if (plotId) {
        const cleanedPlotId = plotId.trim().replace(/^["']|["']$/g, ''); // Remove quotes if present
        if (cleanedPlotId && uuidRegex.test(cleanedPlotId)) {
          validatedPlotId = cleanedPlotId;
        } else {
          console.warn('⚠️ Invalid plot_id format, will send null:', plotId);
          // Don't throw error, just log warning and send null
        }
      }

      console.log('✅ Valid farmer ID found:', farmerId);
      console.log('📍 Plot ID:', validatedPlotId || 'None (batch will be created without plot association)');

      const batchData = {
        farmer_id: farmerId,
        plot_id: validatedPlotId || null,
        status: formData.status,
        metadata_json: {
          product: formData.product,
          quantity: formData.quantity,
          quality_grade: formData.qualityGrade,
          farm_source: formData.farmSource,
          current_stage: formData.currentStage,
          location: formData.location,
          expected_completion: formData.expectedCompletion
        }
      };

      // Get auth token for Authorization header (fallback for backend)
      const getAuthToken = (): string | null => {
        try {
          if (typeof window === 'undefined') return null;
          const tryKeys = (keys: string[]) => {
            for (const k of keys) {
              const v = sessionStorage.getItem(k) || localStorage.getItem(k);
              if (v) return v;
            }
            return null;
          };
          const direct = tryKeys(['access_token', 'token', 'authToken', 'jwt', 'id_token']);
          if (direct) return direct.startsWith('Bearer ') ? direct : `Bearer ${direct}`;
          const objectKeys = ['auth', 'currentUser', 'user'];
          for (const ok of objectKeys) {
            const raw = sessionStorage.getItem(ok) || localStorage.getItem(ok);
            if (raw) {
              try {
                const obj = JSON.parse(raw);
                const t = obj?.access_token || obj?.token || obj?.jwt || obj?.user?.access_token;
                if (typeof t === 'string' && t.length > 0) return t.startsWith('Bearer ') ? t : `Bearer ${t}`;
              } catch {}
            }
          }
        } catch {}
        return null;
      };

      const authToken = getAuthToken();
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'X-Farmer-Id': farmerId
      };
      
      // Add Authorization header if token is available (backend can use this as fallback)
      if (authToken) {
        headers['Authorization'] = authToken;
      }

      const response = await fetch(`${API_BASE_URL}/api/processing-hub/batches`, {
        method: 'POST',
        headers,
        body: JSON.stringify(batchData)
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ detail: response.statusText }));
        const errorMessage = errorData.detail || errorData.message || `Failed to create batch: ${response.statusText}`;
        
        // Handle plot not found error: automatically retry without plot_id
        if (response.status === 404 && (errorMessage.includes("Plot with ID") || errorMessage.includes("Plot not found"))) {
          console.warn('⚠️ Plot not found, clearing invalid plot_id from localStorage and retrying without plot association...');
          
          // Clear invalid plot_id from localStorage
          if (typeof window !== "undefined") {
            localStorage.removeItem("agri_aquaguide_selected_field");
          }
          
          // Retry without plot_id
          const retryBatchData = {
            ...batchData,
            plot_id: null
          };
          
          const retryResponse = await fetch(`${API_BASE_URL}/api/processing-hub/batches`, {
            method: 'POST',
            headers,
            body: JSON.stringify(retryBatchData)
          });
          
          if (!retryResponse.ok) {
            const retryErrorData = await retryResponse.json().catch(() => ({ detail: retryResponse.statusText }));
            const retryErrorMessage = retryErrorData.detail || retryErrorData.message || `Failed to create batch: ${retryResponse.statusText}`;
            throw new Error(retryErrorMessage);
          }
          
          // Success on retry - return the result
          const retryResult = await retryResponse.json();
          console.log('✅ Batch created successfully without plot association:', retryResult);
          setSuccess(true);
          
          // Reset form after successful submission
          setTimeout(() => {
            setFormData({
              product: "",
              quantity: "",
              qualityGrade: "",
              farmSource: "",
              currentStage: "",
              location: "",
              expectedCompletion: "",
              status: "examined"
            });
            setSuccess(false);
          }, 3000);
          
          console.log('Batch created with status:', retryResult.status, 'Batch code:', retryResult.batch_code);
          return; // Exit early since we already handled the success case
        }
        
        // Provide more specific error messages for other cases
        if (response.status === 404) {
          if (errorMessage.includes("Farmer not found") || errorMessage.includes("Farmer with ID")) {
            throw new Error("Your farmer account was not found. Please contact support or try logging in again.");
          } else {
            throw new Error(errorMessage);
          }
        } else if (response.status === 400) {
          throw new Error(`Invalid request: ${errorMessage}`);
        } else if (response.status === 403) {
          throw new Error(`Permission denied: ${errorMessage}`);
        } else {
          throw new Error(errorMessage);
        }
      }

      const result = await response.json();
      console.log('Batch created successfully:', result);
      setSuccess(true);
      
      // Reset form after successful submission
      setTimeout(() => {
        setFormData({
          product: "",
          quantity: "",
          qualityGrade: "",
          farmSource: "",
          currentStage: "",
          location: "",
          expectedCompletion: "",
          status: "examined"
        });
        setSuccess(false);
      }, 3000);
      
      // Suggest user to refresh processing hub
      console.log('Batch created with status:', result.status, 'Batch code:', result.batch_code);

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create batch');
      console.error('Batch creation error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <Card className="p-6">
      <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
        <Package className="w-5 h-5 text-primary" />
        Create Harvest Batch | పంట బ్యాచ్ సృష్టించండి
      </h3>
      
      {error && (
        <div className="mb-4 p-3 bg-destructive/10 border border-destructive rounded-lg text-destructive text-sm">
          <p className="font-semibold mb-1">Error:</p>
          <p>{error}</p>
          {getFarmerId() && (
            <p className="mt-2 text-xs opacity-75">
              Debug: Farmer ID found: {getFarmerId()?.substring(0, 8)}...
            </p>
          )}
          {!getFarmerId() && (
            <p className="mt-2 text-xs opacity-75">
              Debug: No farmer ID found in storage. Please check:
              <br />- localStorage: farmer_id, user_id, userId
              <br />- sessionStorage: farmer_id, user_id, userId
              <br />- URL parameters: ?farmer_id=...
            </p>
          )}
        </div>
      )}
      
      {success && (
        <div className="mb-4 p-3 bg-success/10 border border-success rounded-lg text-success text-sm">
          Batch created successfully!
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Left Column */}
          <div className="space-y-4">
            <div>
              <Label htmlFor="product">Product *</Label>
              <Input
                id="product"
                value={formData.product}
                onChange={(e) => handleChange("product", e.target.value)}
                placeholder="e.g., Basmati Rice"
                required
              />
            </div>
            <div>
              <Label htmlFor="quantity">Quantity *</Label>
              <Input
                id="quantity"
                value={formData.quantity}
                onChange={(e) => handleChange("quantity", e.target.value)}
                placeholder="e.g., 500 kg"
                required
              />
            </div>
            <div>
              <Label htmlFor="qualityGrade">Quality Grade *</Label>
              <Select value={formData.qualityGrade} onValueChange={(value) => handleChange("qualityGrade", value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select grade" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Grade A">Grade A</SelectItem>
                  <SelectItem value="Grade B">Grade B</SelectItem>
                  <SelectItem value="Grade C">Grade C</SelectItem>
                  <SelectItem value="Premium">Premium</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Middle Column */}
          <div className="space-y-4">
            <div>
              <Label htmlFor="farmSource">Farm Source *</Label>
              <Input
                id="farmSource"
                value={formData.farmSource}
                onChange={(e) => handleChange("farmSource", e.target.value)}
                placeholder="e.g., Farm #RF001 - Guntur"
                required
              />
            </div>
            <div>
              <Label htmlFor="currentStage">Current Stage *</Label>
              <Select value={formData.currentStage} onValueChange={(value) => handleChange("currentStage", value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select stage" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Quality Check">Quality Check</SelectItem>
                  <SelectItem value="Milling">Milling</SelectItem>
                  <SelectItem value="Processing">Processing</SelectItem>
                  <SelectItem value="Packaging">Packaging</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="location">Location *</Label>
              <Input
                id="location"
                value={formData.location}
                onChange={(e) => handleChange("location", e.target.value)}
                placeholder="e.g., Processing Unit B"
                required
              />
            </div>
          </div>

          {/* Right Column */}
          <div className="space-y-4">
            <div>
              <Label htmlFor="expectedCompletion">Expected Completion</Label>
              <Input
                id="expectedCompletion"
                type="date"
                value={formData.expectedCompletion}
                onChange={(e) => handleChange("expectedCompletion", e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="status">Status *</Label>
              <Select value={formData.status} onValueChange={(value) => handleChange("status", value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="examined">Examined</SelectItem>
                  <SelectItem value="in_processing">In Processing</SelectItem>
                  <SelectItem value="ready_for_packaging">Ready for Packaging</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setFormData({
                product: "",
                quantity: "",
                qualityGrade: "",
                farmSource: "",
                currentStage: "",
                location: "",
                expectedCompletion: "",
                status: "examined"
              });
              setError(null);
            }}
          >
            Reset
          </Button>
          <Button type="submit" disabled={loading} className="agri-button-primary">
            {loading ? "Creating..." : "Create Batch"}
          </Button>
        </div>
      </form>
    </Card>
  );
};

const HarvestBot = () => {
  const _router = useRouter();
  const queryClient = useQueryClient();
  const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000';

  // Helper: Get farmer headers for API requests
  const _getFarmerHeaders = () => {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json",
    };
    try {
      if (typeof window !== "undefined") {
        const fid = localStorage.getItem("farmer_id");
        const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
        if (fid && uuidRe.test(fid)) headers["X-Farmer-Id"] = fid;
        const plotId = localStorage.getItem("agri_aquaguide_selected_field");
        if (plotId && uuidRe.test(plotId)) headers["X-Plot-Id"] = plotId;
      }
    } catch (_e) {
      console.warn("Failed to set farmer headers:", _e);
    }
    return headers;
  };

  // Get selected plot ID and clean it (remove quotes if present)
  const rawPlotId = typeof window !== 'undefined' 
    ? localStorage.getItem('agri_aquaguide_selected_field') 
    : null;
  const selectedPlotId = rawPlotId ? rawPlotId.replace(/^["']|["']$/g, '') : null;

  // Fetch harvest readiness data from database via API
  const { data: harvestReadinessData, isLoading: _isLoadingHarvestData } = useQuery({
    queryKey: ['harvest-readiness', selectedPlotId || 'latest'],
    queryFn: async () => {
      try {
        // Try to fetch from database first
        const endpoint = selectedPlotId 
          ? `${API_BASE_URL}/api/harvest-readiness/plot/${selectedPlotId}`
          : `${API_BASE_URL}/api/harvest-readiness/latest`;
        
        const response = await fetch(endpoint, {
          headers: _getFarmerHeaders(),
        });

        if (response.ok) {
          const data = await response.json();
          if (data) {
            // Store in cache for quick access with both keys
            if (selectedPlotId) {
              queryClient.setQueryData(['harvest-readiness', selectedPlotId], data);
            }
            queryClient.setQueryData(['harvest-readiness-latest'], data);
            // Also store with plot_id from data if available
            if (data.plot_id) {
              queryClient.setQueryData(['harvest-readiness', data.plot_id], data);
            }
            console.log('✅ Harvest readiness data fetched from database:', data);
            return data;
          }
          // If response.ok but no data, return null explicitly
          console.log('⚠️ No harvest readiness data found in database');
          return null;
        } else if (response.status === 404) {
          // No data found, return null but keep cache
          console.log('⚠️ Harvest readiness not found (404), checking cache...');
          const cachedData = selectedPlotId 
            ? queryClient.getQueryData<any>(['harvest-readiness', selectedPlotId])
            : queryClient.getQueryData<any>(['harvest-readiness-latest']);
          return cachedData ?? null;
        }
        
        // For other errors, fallback to cache
        console.warn(`⚠️ Failed to fetch harvest readiness (${response.status}), using cache`);
        const cachedData = selectedPlotId 
          ? queryClient.getQueryData<any>(['harvest-readiness', selectedPlotId])
          : queryClient.getQueryData<any>(['harvest-readiness-latest']);
        return cachedData ?? null;
      } catch (error) {
        console.warn('❌ Error fetching harvest readiness from database:', error);
        // Fallback to cache (but ensure we return null if cache is also undefined)
        const cachedData = selectedPlotId 
          ? queryClient.getQueryData<any>(['harvest-readiness', selectedPlotId])
          : queryClient.getQueryData<any>(['harvest-readiness-latest']);
        if (cachedData) {
          console.log('✅ Using cached harvest readiness data');
        }
        return cachedData ?? null;
      }
    },
    enabled: true,
    staleTime: 5 * 60 * 1000, // 5 minutes - data doesn't change frequently
    gcTime: 30 * 60 * 1000, // Keep in cache for 30 minutes
    refetchInterval: 2 * 60 * 1000, // Refresh every 2 minutes (less aggressive)
    refetchOnWindowFocus: true, // Refetch when user returns to tab
    refetchOnMount: true, // Always refetch on mount
  });

  // Use data from database (or cache fallback)
  const displayHarvestData = harvestReadinessData;

  const harvestBotServices = [
    {
      title: "AI Harvest Analysis",
      titleTelugu: "AI పంట కోత విశ్లేషణ",
      description: "Computer vision analysis of crop readiness",
      descriptionTelugu: "పంట సిద్ధత యొక్క కంప్యూటర్ విజన్ విశ్లేషణ",
      duration: "Real-time",
      price: "₹200/scan",
      icon: Cpu,
      available: true
    },
    {
      title: "Smart Harvest Timing",
      titleTelugu: "స్మార్ట్ కోత సమయం",
      description: "Weather-aligned optimal harvest recommendations",
      descriptionTelugu: "వాతావరణంతో అనుసంధానించబడిన అనుకూల కోత సిఫార్సులు",
      duration: "24/7 monitoring",
      price: "₹1,500/month",
      icon: Brain,
      available: true
    },
    {
      title: "Quality Prediction AI",
      titleTelugu: "నాణ్యత అంచనా AI",
      description: "AI-powered crop quality and yield prediction",
      descriptionTelugu: "AI-శక్తితో పంట నాణ్యత మరియు దిగుబడి అంచనా",
      duration: "Instant",
      price: "₹500/analysis",
      icon: Eye,
      available: true
    },
    {
      title: "Equipment Selection Guide",
      titleTelugu: "పరికరాల ఎంపిక గైడ్",
      description: "Best harvesting equipment selection for your crop",
      descriptionTelugu: "మీ పంటకు అత్యుత్తమ పంటకోత పరికరాల ఎంపిక",
      duration: "1.5 hours",
      price: "₹800",
      icon: Settings,
      available: true
    },
    {
      title: "Post-Harvest Management",
      titleTelugu: "పంట కోత తర్వాత నిర్వహణ",
      description: "Complete post-harvest handling and processing",
      descriptionTelugu: "సంపూర్ణ పంట కోత తర్వాత నిర్వహణ మరియు ప్రాసెసింగ్",
      duration: "2 hours",
      price: "₹1,000",
      icon: Package,
      available: true
    },
    {
      title: "Storage Solutions",
      titleTelugu: "నిల్వ పరిష్కారాలు",
      description: "Effective crop storage and facility planning",
      descriptionTelugu: "ప్రభావవంతమైన పంట నిల్వ మరియు సౌకర్య ప్రణాళిక",
      duration: "2-3 hours",
      price: "₹1,200",
      icon: Warehouse,
      available: true
    }
  ];

  const harvestCalendar = [
    { 
      crop: "Cotton", 
      area: "12.5 acres", 
      expectedDate: "April 15-25", 
      status: "ready", 
      yield: "18-22 quintals",
      telugu: "పత్తి"
    },
    { 
      crop: "Soybean", 
      area: "8.2 acres", 
      expectedDate: "April 20-30", 
      status: "monitoring", 
      yield: "12-15 quintals",
      telugu: "సోయాబీన్"
    }
  ];

  const machinery = [
    {
      type: "Cotton Picker",
      telugu: "పత్తి పిక్కర్",
      operator: "Ravi Kumar",
      phone: "+91 98765 43210",
      rate: "₹2,500/acre",
      availability: "Available",
      distance: "3.2 km",
      rating: 4.8
    },
    {
      type: "Combine Harvester", 
      telugu: "కంబైన్ హార్వెస్టర్",
      operator: "Suresh Agri Services",
      phone: "+91 87654 32109", 
      rate: "₹2,000/acre",
      availability: "Booked till Apr 18",
      distance: "5.8 km",
      rating: 4.6
    },
    {
      type: "Tractor + Trailer",
      telugu: "ట్రాక్టర్ + ట్రైలర్",
      operator: "Mahesh Transport",
      phone: "+91 76543 21098",
      rate: "₹800/trip",
      availability: "Available",
      distance: "2.1 km", 
      rating: 4.7
    }
  ];

  const laborTeams = [
    {
      leader: "Lakshmi Team",
      telugu: "లక్ష్మి బృందం",
      workers: 15,
      experience: "8+ years",
      rate: "₹400/person/day",
      specialty: "Cotton picking",
      phone: "+91 65432 10987",
      rating: 4.9,
      insurance: "Yes",
      certifications: ["Organic Handling", "Safety Training"]
    },
    {
      leader: "Ramesh Labor Group",
      telugu: "రమేష్ కార్మిక బృందం", 
      workers: 12,
      experience: "5+ years",
      rate: "₹350/person/day",
      specialty: "General harvest",
      phone: "+91 54321 09876",
      rating: 4.6,
      insurance: "Yes",
      certifications: ["Basic Training"]
    }
  ];

  const cvDetectionData = {
    pestDetection: [
      { pest: "Bollworm", confidence: 87, severity: "Medium", location: "Field A-3", recommendation: "Apply Bt spray within 24hrs" },
      { pest: "Aphids", confidence: 94, severity: "High", location: "Field B-1", recommendation: "Neem oil treatment recommended" }
    ],
    diseaseDetection: [
      { disease: "Leaf Curl", confidence: 91, severity: "High", location: "Field A-2", recommendation: "Immediate fungicide application" },
      { disease: "Root Rot", confidence: 76, severity: "Medium", location: "Field C-1", recommendation: "Improve drainage, reduce watering" }
    ],
    qualityAnalysis: {
      ripeness: "85% ready",
      moisture: "12.3%",
      color: "Optimal",
      size: "Grade A",
      defects: "2% (acceptable)"
    }
  };

  const weatherData = {
    current: { temp: "28°C", humidity: "65%", wind: "8 km/h" },
    forecast: [
      { day: "Today", condition: "Sunny", harvestScore: 95 },
      { day: "Tomorrow", condition: "Partly Cloudy", harvestScore: 88 },
      { day: "Day 3", condition: "Light Rain", harvestScore: 45 }
    ]
  };

  const vendorMarketplace = [
    {
      category: "Drone Spraying",
      vendors: [
        { name: "SkyAgri Drones", rating: 4.8, price: "₹800/acre", availability: "Available", sla: "Same day", distance: "12 km" },
        { name: "AeroFarm Solutions", rating: 4.6, price: "₹750/acre", availability: "Tomorrow", sla: "24 hours", distance: "8 km" }
      ]
    },
    {
      category: "Tractor Services",
      vendors: [
        { name: "Mahindra Rental", rating: 4.9, price: "₹1,500/day", availability: "Available", sla: "2 hours", distance: "5 km" },
        { name: "Agri Equipment Hub", rating: 4.7, price: "₹1,200/day", availability: "Booked", sla: "Next day", distance: "15 km" }
      ]
    },
    {
      category: "Storage Solutions",
      vendors: [
        { name: "ColdChain Pro", rating: 4.9, price: "₹5,000/MT", availability: "Available", sla: "Immediate", distance: "25 km" },
        { name: "AgroStore Solutions", rating: 4.5, price: "₹3,500/MT", availability: "Available", sla: "Same day", distance: "18 km" }
      ]
    }
  ];

  const proofOfDelivery = [
    {
      service: "Combine Harvester",
      vendor: "Suresh Agri Services",
      timestamp: "2024-01-15 14:30",
      location: "12.9716°N, 77.5946°E",
      photos: ["Before", "During", "After"],
      receipt: "INV-2024-001",
      rating: 4.8,
      status: "Completed"
    }
  ];

  return (
    <div className="min-h-screen field-gradient">
      <AgriChatAgent />
      <AgriAIPilotSidePeek
        agentType="HarvestBot"
        agentName="HarvestBot"
        agentNameTelugu="హార్వెస్ట్‌బాట్"
        services={harvestBotServices}
      />

      <div className="max-w-7xl mx-auto px-1 py-2">
        {/* AI Computer Vision Detection Section */}
        <Card className="agri-card mb-8">
          <div className="p-6">
            <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
              <Camera className="w-6 h-6 text-primary" />
              AI Computer Vision Detection | AI కంప్యూటర్ విజన్ గుర్తింపు
            </h2>
            
            <Tabs defaultValue="pest-disease" className="w-full">
              <TabsList className="grid grid-cols-5 w-full">
                <TabsTrigger value="pest-disease">Ready To Harvest</TabsTrigger>
                <TabsTrigger value="quality">Quality Analysis</TabsTrigger>
                <TabsTrigger value="batch">Batch</TabsTrigger>
                <TabsTrigger value="weather">Weather Impact</TabsTrigger>
                <TabsTrigger value="marketplace">Vendor Services</TabsTrigger>
              </TabsList>

              <TabsContent value="pest-disease" className="space-y-4">
                {displayHarvestData ? (
                  <div className="space-y-4">
                    {/* Harvest Readiness Header */}
                    <div className="p-4 border border-primary/30 rounded-lg bg-gradient-to-r from-primary/10 to-success/10">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="text-xl font-bold flex items-center gap-2">
                          <Package className="w-6 h-6 text-primary" />
                          Harvest Readiness Analysis | పంట సిద్ధత విశ్లేషణ
                        </h3>
                        <Badge className="bg-success text-success-foreground text-lg px-4 py-2">
                          {displayHarvestData.harvest_readiness_percent}% Ready
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        Analysis Confidence: {displayHarvestData.confidence_score}% | 
                        Analyzed: {new Date(displayHarvestData.analysis_timestamp).toLocaleString()}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Crop Details */}
                      <Card className="p-4 border border-border rounded-lg bg-gradient-field">
                        <h3 className="font-semibold mb-3 flex items-center gap-2">
                          <Leaf className="w-4 h-4 text-primary" />
                          Crop Details | పంట వివరాలు
                        </h3>
                        <div className="space-y-2">
                          <div className="flex justify-between">
                            <span className="text-sm text-muted-foreground">Crop Type:</span>
                            <span className="font-semibold">{displayHarvestData.crop_details?.type || 'N/A'}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-sm text-muted-foreground">Variety:</span>
                            <span className="font-semibold">{displayHarvestData.crop_details?.variety || 'N/A'}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-sm text-muted-foreground">Growth Stage:</span>
                            <span className="font-semibold">{displayHarvestData.crop_details?.stage || 'N/A'}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-sm text-muted-foreground">Area:</span>
                            <span className="font-semibold">
                              {displayHarvestData.crop_details?.area_acres 
                                ? `${displayHarvestData.crop_details.area_acres} acres`
                                : displayHarvestData.land_details?.area?.value 
                                  ? `${displayHarvestData.land_details.area.value} ${displayHarvestData.land_details.area.unit}`
                                  : 'N/A'}
                            </span>
                          </div>
                          {displayHarvestData.crop_details?.planting_date && (
                            <div className="flex justify-between">
                              <span className="text-sm text-muted-foreground">Planting Date:</span>
                              <span className="font-semibold">
                                {new Date(displayHarvestData.crop_details.planting_date).toLocaleDateString()}
                              </span>
                            </div>
                          )}
                        </div>
                      </Card>

                      {/* Land Details */}
                      <Card className="p-4 border border-border rounded-lg bg-gradient-field">
                        <h3 className="font-semibold mb-3 flex items-center gap-2">
                          <MapPin className="w-4 h-4 text-primary" />
                          Land Details | భూమి వివరాలు
                        </h3>
                        <div className="space-y-2">
                          <div className="flex justify-between">
                            <span className="text-sm text-muted-foreground">Plot Name:</span>
                            <span className="font-semibold">{displayHarvestData.land_details?.plot_name || 'N/A'}</span>
                          </div>
                          {displayHarvestData.land_details?.location && (
                            <>
                              {displayHarvestData.land_details.location.village && (
                                <div className="flex justify-between">
                                  <span className="text-sm text-muted-foreground">Village:</span>
                                  <span className="font-semibold">{displayHarvestData.land_details.location.village}</span>
                                </div>
                              )}
                              {displayHarvestData.land_details.location.district && (
                                <div className="flex justify-between">
                                  <span className="text-sm text-muted-foreground">District:</span>
                                  <span className="font-semibold">{displayHarvestData.land_details.location.district}</span>
                                </div>
                              )}
                            </>
                          )}
                          {displayHarvestData.land_details?.soil_type && (
                            <div className="flex justify-between">
                              <span className="text-sm text-muted-foreground">Soil Type:</span>
                              <span className="font-semibold">{displayHarvestData.land_details.soil_type}</span>
                            </div>
                          )}
                        </div>
                      </Card>
                    </div>

                    {/* Harvest Readiness Progress */}
                    <Card className="p-4 border border-success/30 rounded-lg bg-success/5">
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <h3 className="font-semibold flex items-center gap-2">
                            <TrendingUp className="w-5 h-5 text-success" />
                            Harvest Readiness | పంట సిద్ధత
                          </h3>
                          <span className="text-2xl font-bold text-success">
                            {displayHarvestData.harvest_readiness_percent}%
                          </span>
                        </div>
                        <Progress 
                          value={displayHarvestData.harvest_readiness_percent} 
                          className="h-4"
                        />
                        <div className="flex items-center gap-2 mt-2">
                          {displayHarvestData.harvest_readiness_percent >= 90 && (
                            <Badge className="bg-success text-success-foreground">
                              ✓ Ready to Harvest Now
                            </Badge>
                          )}
                          {displayHarvestData.harvest_readiness_percent >= 80 && displayHarvestData.harvest_readiness_percent < 90 && (
                            <Badge className="bg-warning text-warning-foreground">
                              ⏱ Almost Ready (1-3 days)
                            </Badge>
                          )}
                          {displayHarvestData.harvest_readiness_percent < 80 && (
                            <Badge variant="secondary">
                              ⏳ Still Maturing
                            </Badge>
                          )}
                        </div>
                      </div>
                    </Card>

                    {/* Action Buttons */}
                    <div className="flex gap-2">
                      <Button 
                        className="agri-button-primary"
                        onClick={() => {
                          // Navigate to batch creation tab
                          const batchTab = document.querySelector('[value="batch"]') as HTMLElement;
                          if (batchTab) batchTab.click();
                        }}
                      >
                        <Package className="w-4 h-4 mr-2" />
                        Create Harvest Batch
                      </Button>
                      <Button variant="outline">
                        <Calendar className="w-4 h-4 mr-2" />
                        Schedule Harvest
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="text-center p-8 border border-border rounded-lg bg-gradient-field">
                    <Package className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                    <h3 className="font-semibold mb-2">No Harvest Readiness Data Available</h3>       
                  </div>
                )}
              </TabsContent>

              <TabsContent value="quality" className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="p-4 border border-border rounded-lg bg-gradient-field">
                    <h3 className="font-semibold mb-4">Quality Metrics</h3>
                    <div className="space-y-3">
                      {Object.entries(cvDetectionData.qualityAnalysis).map(([key, value]) => (
                        <div key={key} className="flex justify-between">
                          <span className="capitalize text-muted-foreground">{key.replace(/([A-Z])/g, ' $1')}</span>
                          <span className="font-medium">{value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  
                  <div className="p-4 border border-border rounded-lg bg-gradient-field">
                    <h3 className="font-semibold mb-4">AI Recommendations</h3>
                    <div className="space-y-2">
                      <p className="text-sm">✓ Optimal harvest window: Next 5-7 days</p>
                      <p className="text-sm">✓ Expected yield: 18-22 quintals/acre</p>
                      <p className="text-sm">⚠ Monitor moisture levels daily</p>
                      <p className="text-sm">✓ Grade A quality achievable</p>
                    </div>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="batch" className="space-y-4">
                <BatchCreationForm />
              </TabsContent>

              <TabsContent value="weather" className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 border border-border rounded-lg bg-gradient-field">
                    <h3 className="font-semibold mb-3 flex items-center gap-2">
                      <Cloud className="w-4 h-4 text-primary" />
                      Current Conditions
                    </h3>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span>Temperature:</span>
                        <span className="font-medium">{weatherData.current.temp}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Humidity:</span>
                        <span className="font-medium">{weatherData.current.humidity}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Wind Speed:</span>
                        <span className="font-medium">{weatherData.current.wind}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="p-4 border border-border rounded-lg bg-gradient-field">
                    <h3 className="font-semibold mb-3">Harvest Score Forecast</h3>
                    {weatherData.forecast.map((day, index) => (
                      <div key={index} className="flex justify-between items-center mb-2">
                        <span className="text-sm">{day.day}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-sm">{day.condition}</span>
                          <Progress value={day.harvestScore} className="w-20 h-2" />
                          <span className="text-xs font-medium">{day.harvestScore}%</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="marketplace" className="space-y-4">
                {vendorMarketplace.map((category, index) => (
                  <div key={index} className="p-4 border border-border rounded-lg bg-gradient-field">
                    <h3 className="font-semibold mb-3">{category.category}</h3>
                    <div className="space-y-3">
                      {category.vendors.map((vendor, vIndex) => (
                        <div key={vIndex} className="flex justify-between items-center p-3 bg-background/50 rounded-lg">
                          <div>
                            <p className="font-medium">{vendor.name}</p>
                            <p className="text-sm text-muted-foreground">{vendor.distance} away</p>
                          </div>
                          <div className="text-right">
                            <p className="font-semibold">{vendor.price}</p>
                            <p className="text-xs text-muted-foreground">{vendor.rating} ⭐ | SLA: {vendor.sla}</p>
                            <Badge variant={vendor.availability === "Available" ? "default" : "secondary"} className="mt-1">
                              {vendor.availability}
                            </Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </TabsContent>
            </Tabs>
          </div>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Harvest Calendar & Planning */}
          <div className="lg:col-span-2 space-y-6">
            <Card className="agri-card">
              <div className="p-6">
                <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-primary" />
                  Harvest Calendar | కోత క్యాలెండర్
                </h2>
                
                <div className="space-y-4">
                  {harvestCalendar.map((item, index) => (
                    <div key={index} className={`p-4 rounded-lg border ${
                      item.status === 'ready' 
                        ? 'bg-success/10 border-success/20' 
                        : 'bg-warning/10 border-warning/20'
                    }`}>
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h3 className="font-semibold text-lg">{item.crop}</h3>
                          <p className="text-accent font-medium">{item.telugu}</p>
                          <p className="text-sm text-muted-foreground">{item.area}</p>
                        </div>
                        <Badge 
                          variant={item.status === 'ready' ? 'default' : 'secondary'}
                          className={item.status === 'ready' ? 'bg-success text-success-foreground' : ''}
                        >
                          {item.status === 'ready' ? '✓ Ready to Harvest' : '⏱ Monitoring'}
                        </Badge>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <p className="text-muted-foreground">Expected Date</p>
                          <p className="font-semibold">{item.expectedDate}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Expected Yield</p>
                          <p className="font-semibold">{item.yield}</p>
                        </div>
                      </div>
                      
                      {item.status === 'ready' && (
                        <div className="mt-3 flex gap-2">
                          <Button size="sm" className="agri-button-primary">
                            Book Machinery
                          </Button>
                          <Button size="sm" variant="outline">
                            Schedule Labor
                          </Button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </Card>

            <Card className="agri-card">
              <div className="p-6">
                <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                  <Tractor className="w-5 h-5 text-primary" />
                  Harvest Machinery Booking
                </h2>
                
                <div className="mb-6">
                  <div className="relative">
                    <img 
                      src="/harvesting-realistic.jpg" 
                      alt="Large harvesting combine machine in wheat field"
                      className="w-full h-48 object-cover rounded-lg"
                    />
                    
                    <div className="absolute inset-0 flex items-center justify-center bg-black/30 rounded-lg">
                      <Button 
                        size="lg" 
                        className="bg-white/90 hover:bg-white text-black"
                      >
                        <PlayCircle className="w-6 h-6 mr-2" />
                        Watch Live Demo
                      </Button>
                    </div>
                  </div>
                </div>
                
                <div className="space-y-4">
                  {machinery.map((machine, index) => (
                    <div key={index} className="p-4 border border-border rounded-lg hover:shadow-md transition-shadow">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h3 className="font-semibold">{machine.type}</h3>
                          <p className="text-sm text-accent font-medium">{machine.telugu}</p>
                          <p className="text-sm text-muted-foreground">{machine.operator}</p>
                        </div>
                        <div className="text-right">
                          <Badge 
                            variant={machine.availability === 'Available' ? 'default' : 'secondary'}
                            className={machine.availability === 'Available' ? 'bg-success text-success-foreground' : ''}
                          >
                            {machine.availability}
                          </Badge>
                          <p className="text-xs text-muted-foreground mt-1">{machine.rating} ⭐</p>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4 text-sm mb-3">
                        <div>
                          <p className="text-muted-foreground">Rate</p>
                          <p className="font-semibold">{machine.rate}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Distance</p>
                          <p className="font-semibold">{machine.distance}</p>
                        </div>
                      </div>
                      
                      <div className="flex gap-2">
                        <Button 
                          size="sm" 
                          className={machine.availability === 'Available' ? 'agri-button-primary' : 'agri-button-secondary'} 
                          disabled={machine.availability !== 'Available'}
                        >
                          {machine.availability === 'Available' ? 'Book Now' : 'Join Waitlist'}
                        </Button>
                        <Button size="sm" variant="outline">
                          <Phone className="w-3 h-3 mr-1" />
                          Call
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          </div>

          {/* Labor Booking & Status */}
          <div className="space-y-6">
            <Card className="agri-card">
              <div className="p-6">
                <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                  <Users className="w-5 h-5 text-primary" />
                  Labor Teams
                </h2>
                
                <div className="space-y-4">
                  {laborTeams.map((team, index) => (
                    <div key={index} className="p-4 border border-border rounded-lg">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h3 className="font-semibold">{team.leader}</h3>
                          <p className="text-sm text-accent font-medium">{team.telugu}</p>
                          <p className="text-xs text-muted-foreground">{team.specialty}</p>
                        </div>
                        <Badge className="bg-success text-success-foreground">Available</Badge>
                      </div>
                      
                         <div className="space-y-2 text-sm mb-3">
                         <div className="flex justify-between">
                           <span>Workers:</span>
                           <span className="font-semibold">{team.workers}</span>
                         </div>
                         <div className="flex justify-between">
                           <span>Experience:</span>
                           <span className="font-semibold">{team.experience}</span>
                         </div>
                         <div className="flex justify-between">
                           <span>Rate:</span>
                           <span className="font-semibold">{team.rate}</span>
                         </div>
                         <div className="flex justify-between">
                           <span>Rating:</span>
                           <span className="font-semibold">{team.rating} ⭐</span>
                         </div>
                         <div className="flex justify-between">
                           <span>Insurance:</span>
                           <Badge variant="default" className="bg-success text-success-foreground">{team.insurance}</Badge>
                         </div>
                       </div>
                       
                       <div className="mb-3">
                         <p className="text-xs text-muted-foreground mb-1">Certifications:</p>
                         <div className="flex flex-wrap gap-1">
                           {team.certifications.map((cert, cIndex) => (
                             <Badge key={cIndex} variant="outline" className="text-xs">{cert}</Badge>
                           ))}
                         </div>
                       </div>
                      
                      <div className="flex gap-2">
                        <Button size="sm" className="agri-button-primary">
                          Book Team
                        </Button>
                        <Button size="sm" variant="outline">
                          <Phone className="w-3 h-3 mr-1" />
                          Call
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </Card>

            <Card className="agri-card">
              <div className="p-6">
                <h2 className="text-xl font-bold mb-4">Harvest Summary</h2>
                
                <div className="space-y-4">
                  <div className="text-center p-4 bg-gradient-field rounded-lg border border-primary/20">
                    <div className="text-2xl font-bold text-primary">20.7 Acres</div>
                    <p className="text-sm font-semibold">Total Area Ready</p>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-3">
                    <div className="text-center p-3 bg-success/10 rounded-lg">
                      <p className="text-lg font-bold text-success">₹45,000</p>
                      <p className="text-xs">Estimated Revenue</p>
                    </div>
                    <div className="text-center p-3 bg-warning/10 rounded-lg">
                      <p className="text-lg font-bold text-warning">₹8,500</p>
                      <p className="text-xs">Harvest Costs</p>
                    </div>
                  </div>
                </div>
              </div>
            </Card>

            <Card className="agri-card">
              <div className="p-6">
                <h2 className="text-xl font-bold mb-4">Quick Actions</h2>
                
                <div className="space-y-3">
                  <Button className="w-full agri-button-primary">
                    <Calendar className="w-4 h-4 mr-2" />
                    Schedule Full Harvest
                  </Button>
                  
                  <Button className="w-full agri-button-secondary">
                    <Tractor className="w-4 h-4 mr-2" />
                    Emergency Machinery
                  </Button>
                  
                  <Button className="w-full" variant="outline">
                    <Users className="w-4 h-4 mr-2" />
                    Labor Coordinator
                  </Button>
                  
                  <Button className="w-full" variant="outline">
                    <Eye className="w-4 h-4 mr-2" />
                    AI Quality Scan
                  </Button>
                </div>
              </div>
            </Card>

            <Card className="agri-card">
              <div className="p-6">
                <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                  <FileCheck className="w-5 h-5 text-primary" />
                  Proof of Delivery
                </h2>
                
                {proofOfDelivery.map((pod, index) => (
                  <div key={index} className="p-3 border border-border rounded-lg bg-gradient-field">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <p className="font-semibold text-sm">{pod.service}</p>
                        <p className="text-xs text-muted-foreground">{pod.vendor}</p>
                      </div>
                      <Badge className="bg-success text-success-foreground">{pod.status}</Badge>
                    </div>
                    
                    <div className="text-xs text-muted-foreground space-y-1">
                      <p>Time: {pod.timestamp}</p>
                      <p>Location: {pod.location}</p>
                      <p>Photos: {pod.photos.join(", ")}</p>
                      <p>Receipt: {pod.receipt}</p>
                      <p>Rating: {pod.rating} ⭐</p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
        
        <AgentVideoSection
          agentName="HarvestBot"
          agentNameTelugu="కోత యంత్రం"
          videos={[
            {
              title: "Automated Harvesting Operations",
              titleTelugu: "స్వయంచాలిత కోత కార్యకలాపాలు", 
              duration: "12:50",
              type: "demo"
            },
            {
              title: "Harvest Planning & Coordination",
              titleTelugu: "కోత ప్రణాళిక & సమన్వయం",
              duration: "10:35",
              type: "tutorial"
            },
            {
              title: "50% Time Reduction in Harvesting",
              titleTelugu: "కోతలో 50% సమయం ఆదా",
              duration: "8:10",
              type: "case-study"
            }
          ]}
        />
      </div>
      
    </div>
  );
};

export default HarvestBot;