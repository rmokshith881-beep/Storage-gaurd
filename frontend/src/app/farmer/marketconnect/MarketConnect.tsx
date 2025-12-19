import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { Badge } from "../ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../ui/dialog";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import CropBidding from "./CropBidding"; 
import { 
  ArrowLeft, 
  ArrowRight, 
  ShoppingCart, 
  TrendingUp, 
  Globe, 
  IndianRupee, 
  PlayCircle,
  Users, 
  FileText, 
  Award, 
  DollarSign,
  Video,
  AlertCircle,
  Package,
  Camera,
  Cpu,
  Eye,
  Brain,
  Scan,
  Activity,
  Zap,
  Gauge,
  Star,
  Loader2,
  Receipt,
  FileCheck,
  Smartphone,
  Cloud,
  BarChart3,
  MapPin,
  Truck,
  Shield
} from "lucide-react";
import AgriChatAgent from "../AgriChatAgent";
import AgentVideoSection from "../AgentVideoSection";
import AgriAIPilotSidePeek from "../AgriAIPilotSidePeek";
import CommodityMarketBoard from "./CommodityMarketBoard";

import ShoppingCartSidebar from "./ShoppingCartSidebar";
import { ShoppingCartProvider } from "./ShoppingCartContext";
import NCDXLiveBoard from "./NCDXLiveBoard";

// API Configuration
const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000';

// Interface for inventory analysis items
interface InventoryAnalysisItem {
  id: string;
  crop: string;
  variety: string;
  quantity: string;
  grade: string;
  harvest_date: string;
  storage_location: string;
  temperature: string;
  humidity: string;
  status: string;
  defects_count: number;
  recommendation: string;
  estimated_value: string;
  quality_score: number;
  certifications: string[];
  // Additional quality parameters (optional)
  micronaire?: string;
  staple_length?: string;
  moisture_content?: string;
  protein_content?: string;
  oil_content?: string;
}

// Get tab ID for sessionStorage isolation
const getTabId = (): string => {
  if (typeof window === 'undefined') return '';
  let tabId = sessionStorage.getItem('_agri_tab_id');
  if (!tabId) {
    tabId = `tab_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    sessionStorage.setItem('_agri_tab_id', tabId);
  }
  return tabId;
};

// Get Bearer token from tab-isolated sessionStorage
function getAuthToken(): string | null {
  try {
    if (typeof window === 'undefined') return null;
    const tabId = getTabId();
    let token = sessionStorage.getItem(`access_token__${tabId}`);
    if (!token) {
      token = sessionStorage.getItem('access_token');
    }
    if (token && !token.startsWith('Bearer ')) {
      return `Bearer ${token}`;
    }
    return token;
  } catch (e) {
    console.error('❌ [MarketConnect] Error retrieving token:', e);
    return null;
  }
}

// API function to get inventory analysis
async function getInventoryAnalysis(farmerId: string): Promise<InventoryAnalysisItem[]> {
  try {
    const token = getAuthToken();
    const headers = new Headers({ 'Content-Type': 'application/json' });
    if (token) headers.set('Authorization', token);
    
    console.log('🔑 [MarketConnect] Inventory token status:', token ? '✓' : '✗');
    console.log('📍 [MarketConnect] Fetching inventory for farmer:', farmerId);

    const response = await fetch(`${API_BASE}/storage-guard/inventory-analysis?farmer_id=${farmerId}`, {
      method: 'GET',
      headers,
    });

    if (response.ok) {
      const data = await response.json();
      console.log('📦 [MarketConnect] Raw inventory data:', data);
      console.log('📊 [MarketConnect] Data type:', Array.isArray(data) ? 'Array' : typeof data);
      console.log('📊 [MarketConnect] Data length:', Array.isArray(data) ? data.length : 'N/A');
      
      // Handle different response formats
      if (Array.isArray(data)) {
        console.log('✅ [MarketConnect] Returning array data with', data.length, 'items');
        return data;
      } else if (data && Array.isArray(data.data)) {
        console.log('✅ [MarketConnect] Returning data.data with', data.data.length, 'items');
        return data.data;
      } else if (data && Array.isArray(data.storage_jobs)) {
        console.log('✅ [MarketConnect] Returning data.storage_jobs with', data.storage_jobs.length, 'items');
        return data.storage_jobs;
      } else {
        console.warn('⚠️ [MarketConnect] Unexpected data format:', typeof data, data);
        return [];
      }
    } else {
      const errorText = await response.text();
      console.error('❌ [MarketConnect] Failed to fetch inventory analysis. Status:', response.status);
      console.error('❌ [MarketConnect] Error response:', errorText);
      return [];
    }
  } catch (error) {
    console.error('❌ [MarketConnect] Error fetching inventory analysis:', error);
    return [];
  }
}

// API function to get price recommendation
async function getPriceRecommendation(inspectionId: string, farmerId: string): Promise<any> {
  try {
    const token = getAuthToken();
    const headers = new Headers({ 'Content-Type': 'application/json' });
    if (token) headers.set('Authorization', token);

    console.log('🔑 [MarketConnect] Price recommendation token status:', token ? '✓' : '✗');

    const response = await fetch(`${API_BASE}/storage-guard/recommend-price?inspection_id=${inspectionId}&farmer_id=${farmerId}`, {
      method: 'POST',
      headers,
    });

    if (response.ok) {
      const data = await response.json();
      console.log('✅ [MarketConnect] Price recommendation loaded with token:', token ? '✓' : '✗');
      return data;
    } else {
      const error = await response.json();
      console.error('❌ [MarketConnect] Failed to get price recommendation:', error);
      // Handle error.detail which can be a string or array of validation errors
      let errorMessage = 'Failed to get recommendation';
      if (typeof error.detail === 'string') {
        errorMessage = error.detail;
      } else if (Array.isArray(error.detail)) {
        errorMessage = error.detail.map((e: any) => e.msg || JSON.stringify(e)).join(', ');
      } else if (error.detail && typeof error.detail === 'object') {
        errorMessage = JSON.stringify(error.detail);
      }
      return { success: false, recommendation: { error: errorMessage } };
    }
  } catch (error) {
    console.error('❌ [MarketConnect] Error fetching price recommendation:', error);
    throw error;
  }
}

// Function to get current user ID from localStorage/sessionStorage
function getCurrentUserId(): string | null {
  const tabid = getTabId();
  const userStr = sessionStorage.getItem(`user__${tabid}`);

  if (!userStr) return null;

  const user = JSON.parse(userStr);  // convert string → object
  return user.id ?? null;
}

console.log('🔍 [MarketConnect] Current user ID from sessionStorage:', getCurrentUserId());

const MarketConnect = () => {
  const router = useRouter();
  
  // State for dynamic inventory data
  const [inventoryDetails, setInventoryDetails] = useState<InventoryAnalysisItem[]>([]);
  const [isLoadingInventory, setIsLoadingInventory] = useState(true);
  const [inventoryError, setInventoryError] = useState<string | null>(null);

  // Get current logged-in farmer ID
  const [farmerId, setFarmerId] = useState<string | null>(null);
  
  // Price recommendation state
  const [priceRecommendation, setPriceRecommendation] = useState<any>(null);
  const [loadingPriceFor, setLoadingPriceFor] = useState<string | null>(null);
  const [priceError, setPriceError] = useState<string | null>(null);
  const [showPriceModal, setShowPriceModal] = useState(false);
  const [recommendedPricesForListing, setRecommendedPricesForListing] = useState<any>(null);
  
  // Inventory pagination state
  const [currentInventoryPage, setCurrentInventoryPage] = useState(0);

  // Get farmer ID on component mount
  useEffect(() => {
    const userId = getCurrentUserId();
    if (userId) {
      setFarmerId(userId);
      console.log('✅ Found farmer ID:', userId);
    } else {
      console.warn('⚠️ No farmer ID found - user may not be logged in');
      setInventoryError('Please log in to view inventory data');
      setIsLoadingInventory(false);
    }
  }, []);

  // Initialize selectedTransaction with default location
  useEffect(() => {
    if (farmerId && !selectedTransaction) {
      setSelectedTransaction({
        id: `transaction_${farmerId}`,
        location: {
          state: 'Andhra Pradesh',
          city: 'Hyderabad'
        },
        user_id: farmerId
      });
    }
  }, [farmerId]);
  
  // Handler for price recommendation
  const handleRecommendPrice = async (item: InventoryAnalysisItem) => {
    if (!farmerId) {
      setPriceError('Please log in to get price recommendations');
      return;
    }
    
    setLoadingPriceFor(item.id);
    setPriceError(null);
    
    try {
      console.log('🎯 Fetching price recommendation for:', item.crop, '(ID:', item.id, ')');
      const result = await getPriceRecommendation(item.id, farmerId);
      
      if (result.success && result.recommendation) {
        setPriceRecommendation(result.recommendation);
        setShowPriceModal(true);
        console.log('✅ Price recommendation received:', result.recommendation);
      } else {
        const errorMsg = result.recommendation?.error || result.error || 'Failed to get price recommendation';
        setPriceError(typeof errorMsg === 'string' ? errorMsg : JSON.stringify(errorMsg));
      }
    } catch (error: any) {
      console.error('Failed to get price recommendation:', error);
      const errorMsg = error.message || error.toString() || 'Failed to fetch price recommendation';
      setPriceError(typeof errorMsg === 'string' ? errorMsg : JSON.stringify(errorMsg));
    } finally {
      setLoadingPriceFor(null);
    }
  };

  // Fetch inventory data when farmer ID is available
  useEffect(() => {
    if (!farmerId) return;

    const fetchInventoryData = async () => {
      try {
        setIsLoadingInventory(true);
        setInventoryError(null);
        console.log('🔍 Fetching inventory data for farmer:', farmerId);
        
        const data = await getInventoryAnalysis(farmerId);
        setInventoryDetails(data);
        
        if (data.length === 0) {
          console.log('ℹ️ No inventory data found for farmer:', farmerId);
        } else {
          console.log('✅ Loaded', data.length, 'inventory items for farmer:', farmerId);
        }
      } catch (error) {
        console.error('Failed to fetch inventory data:', error);
        setInventoryError('Failed to load inventory data');
        // Fallback to static data if API fails
        setInventoryDetails(staticInventoryDetails);
      } finally {
        setIsLoadingInventory(false);
      }
    };

    fetchInventoryData();
  }, [farmerId]);

  // Static fallback data (original inventoryDetails)
  const staticInventoryDetails: InventoryAnalysisItem[] = [
    {
      id: "static-1",
      crop: "Cotton",
      variety: "Bt Cotton (BG-II)",
      quantity: "250 quintals",
      grade: "Middling",
      harvest_date: "Dec 15, 2024",
      storage_location: "Warehouse A - Bay 3",
      temperature: "25°C",
      humidity: "62%",
      status: "Ready for Sale",
      defects_count: 2,
      recommendation: "Maintain current storage conditions",
      estimated_value: "₹15,50,000",
      quality_score: 85,
      certifications: ["Organic Certificate", "BCI Certificate"],
      micronaire: "4.2",
      staple_length: "28.5mm"
    },
    {
      id: "static-2",
      crop: "Soybean",
      variety: "JS 335",
      quantity: "180 quintals",
      grade: "FAQ Grade",
      harvest_date: "Nov 28, 2024",
      storage_location: "Silo C - Compartment 2",
      temperature: "20°C", 
      humidity: "58%",
      status: "Ready for Sale",
      defects_count: 1,
      recommendation: "Good storage conditions, ready for market",
      estimated_value: "₹4,56,000",
      quality_score: 90,
      certifications: ["Organic Certificate", "Non-GMO Certificate", "Export Quality"],
      moisture_content: "11.5%",
      protein_content: "42.3%",
      oil_content: "19.8%"
    }
  ];

  const marketConnectServices = [
    {
      title: "AI Price Prediction",
      titleTelugu: "AI ధర అంచనా",
      description: "Machine learning powered price forecasting",
      descriptionTelugu: "మెషిన్ లెర్నింగ్ శక్తితో ధర అంచనా",
      duration: "Real-time",
      price: "₹300/analysis",
      icon: Brain,
      available: true
    },
    {
      title: "Market Trend Analysis",
      titleTelugu: "మార్కెట్ ట్రెండ్ విశ్లేషణ",
      description: "Expert insights on market trends and demand patterns",
      descriptionTelugu: "మార్కెట్ ట్రెండ్లు మరియు డిమాండ్ నమూనాలపై నిపుణుల అంతర్దృష్టి",
      duration: "1.5 hours",
      price: "₹700",
      icon: TrendingUp,
      available: true
    },
    {
      title: "Smart Contract Farming",
      titleTelugu: "స్మార్ట్ కాంట్రాక్ట్ వ్యవసాయం",
      description: "AI-powered contract farming opportunities",
      descriptionTelugu: "AI-శక్తితో కాంట్రాక్ట్ వ్యవసాయ అవకాశాలు",
      duration: "2-3 hours",
      price: "₹1,500",
      icon: FileText,
      available: true
    },
    {
      title: "Buyer Connection Network",
      titleTelugu: "కొనుగోలుదారుల కనెక్షన్ నెట్‌వర్క్",
      description: "AI-matched verified buyers and dealers",
      descriptionTelugu: "AI-మ్యాచ్ చేయబడిన ధృవీకరించబడిన కొనుగోలుదారులు",
      duration: "Instant matching",
      price: "₹1,000",
      icon: Users,
      available: true
    },
    {
      title: "Quality Certification Hub",
      titleTelugu: "నాణ్యత ధృవీకరణ కేంద్రం",
      description: "Complete quality certification and compliance",
      descriptionTelugu: "సంపూర్ణ నాణ్యత ధృవీకరణ మరియు సమ్మతి",
      duration: "1-2 hours",
      price: "₹800",
      icon: Award,
      available: true
    },
    {
      title: "Live Video Consultation",
      titleTelugu: "ప్రత్యక్ష వీడియో సలహా",
      description: "Instant expert guidance on market queries",
      descriptionTelugu: "మార్కెట్ ప్రశ్నలపై తక్షణ నిపుణుల మార్గదర్శనం",
      duration: "30 minutes",
      price: "₹400",
      icon: Video,
      available: true
    }
  ];

  const mandiRates = [
    { market: "Warangal Mandi", crop: "Cotton", rate: "₹6,200/quintal", change: "+2.3%", telugu: "వరంగల్ మండి" },
    { market: "Hyderabad APMC", crop: "Cotton", rate: "₹6,350/quintal", change: "+1.8%", telugu: "హైదరాబాద్ APMC" },
    { market: "Nizamabad Mandi", crop: "Soybean", rate: "₹4,800/quintal", change: "-0.5%", telugu: "నిజామాబాద్ మండి" },
    { market: "Karimnagar Market", crop: "Maize", rate: "₹2,100/quintal", change: "+3.2%", telugu: "కరీంనగర్ మార్కెట్" }
  ];

  const buyerBids = [
    {
      buyer: "AgriCorpIndia Ltd",
      crop: "Cotton",
      quantity: "500 quintals", 
      rate: "₹6,400/quintal",
      quality: "A Grade",
      location: "Hyderabad",
      delivery: "Farm pickup",
      status: "active",
      expires: "5 days"
    },
    {
      buyer: "Textile Mills Union",
      crop: "Cotton",
      quantity: "300 quintals",
      rate: "₹6,250/quintal", 
      quality: "B Grade",
      location: "Mumbai",
      delivery: "Ex-warehouse",
      status: "negotiable",
      expires: "3 days"
    },
    {
      buyer: "Export House Ltd",
      crop: "Cotton",
      quantity: "1000 quintals",
      rate: "₹6,100/quintal",
      quality: "Any Grade", 
      location: "Coimbatore",
      delivery: "Ex-farm",
      status: "bulk_order",
      expires: "7 days"
    }
  ];

  const exportOffers = [
    {
      importer: "Bangladesh Textile Corp",
      crop: "Cotton",
      quantity: "2000 quintals",
      rate: "₹6,800/quintal",
      port: "Kolkata",
      incoterm: "FOB",
      quality: "Middling",
      payment: "LC at sight"
    },
    {
      importer: "Vietnam Mills Ltd",
      crop: "Cotton",
      quantity: "1500 quintals", 
      rate: "₹6,950/quintal",
      port: "Chennai",
      incoterm: "CIF",
      quality: "Strict Middling",
      payment: "CAD"
    }
  ];

  const qualityCertificates = [
    {
      type: "Organic Certification",
      issuer: "APEDA",
      number: "NPOP/NAB/001/2024",
      validUntil: "March 2025",
      crops: ["Cotton", "Soybean"],
      status: "Valid"
    },
    {
      type: "Export Quality Certificate", 
      issuer: "EIC (Export Inspection Council)",
      number: "EIC/AGR/789/2024",
      validUntil: "June 2025",
      crops: ["Cotton", "Soybean"],
      status: "Valid"
    },
    {
      type: "Phytosanitary Certificate",
      issuer: "Plant Quarantine Station",
      number: "PQS/HYD/456/2024", 
      validUntil: "Feb 2025",
      crops: ["Cotton"],
      status: "Valid"
    },
    {
      type: "Non-GMO Certificate",
      issuer: "Biotech Consortium India",
      number: "BCIL/NGO/123/2024",
      validUntil: "April 2025", 
      crops: ["Soybean"],
      status: "Valid"
    }
  ];

  const weatherImpact = {
    currentConditions: "Favorable", 
    temperature: "28°C / 18°C",
    humidity: "72%",
    rainfall: "2mm (last 24hrs)",
    forecast: [
      { day: "Today", condition: "Partly Cloudy", impact: "Neutral" },
      { day: "Tomorrow", condition: "Clear Sky", impact: "Positive" },  
      { day: "Day 3", condition: "Light Rain", impact: "Caution" }
    ],
    marketImpact: "Current weather conditions are favorable for harvesting and transportation. Expected price stability with slight upward trend due to quality crop conditions."
  };

  const aiMarketAnalysis = {
    pricePredicition: {
      cotton: { current: "₹6,200", predicted: "₹6,450", confidence: 87, trend: "upward" },
      soybean: { current: "₹4,800", predicted: "₹4,950", confidence: 82, trend: "upward" },
      maize: { current: "₹2,100", predicted: "₹2,050", confidence: 78, trend: "downward" }
    },
    marketSentiment: "Bullish",
    demandSupply: { demand: "High", supply: "Moderate", ratio: 1.3 },
    recommendation: "Favorable time to sell cotton and soybean. Consider holding maize for better prices."
  };

  // Vendor Services State - Dynamic from Backend
  const [vendorsByServiceType, setVendorsByServiceType] = useState<any>({});
  const [isLoadingVendors, setIsLoadingVendors] = useState(false);
  const [vendorError, setVendorError] = useState<string | null>(null);
  const [selectedTransaction, setSelectedTransaction] = useState<any>(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedVendor, setSelectedVendor] = useState<any>(null);
  const [paymentData, setPaymentData] = useState<any>(null);
  const [bookingServiceType, setBookingServiceType] = useState<any>(null);
  const [bookedServices, setBookedServices] = useState<any>({});
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);

  // Fetch vendors from backend
  const fetchVendorsForService = async (serviceType: string) => {
    const transaction = selectedTransaction as any;
    if (!transaction?.location) {
      setVendorError('Transaction location not available');
      return;
    }

    setIsLoadingVendors(true);
    setVendorError(null);

    try {
      console.log('🔍 Fetching vendors:', {
        serviceType,
        state: transaction.location?.state,
        city: transaction.location?.city
      });

      const params = new URLSearchParams();
      params.append('service_type', serviceType);
      params.append('state', transaction.location?.state || '');
      params.append('city', transaction.location?.city || '');
      params.append('include_unverified', 'true');

      const token = getAuthToken();
      const url = `${API_BASE}/api/crop-bidding/vendors/available?${params}`;

      console.log('📡 [MarketConnect] API URL:', url);
      console.log('🔑 [MarketConnect] Token status:', token ? '✓' : '✗');

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': token } : {}),
        },
      });

      console.log('✅ Response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ Error response:', errorText);
        throw new Error(`Failed to fetch vendors: ${response.status} ${response.statusText}`);
      }

      const vendors = await response.json();
      console.log('📦 Vendors received:', vendors?.length || 0, vendors);
      
      setVendorsByServiceType({
        ...vendorsByServiceType,
        [serviceType]: vendors || []
      });

      if (!vendors || vendors.length === 0) {
        setVendorError(`No ${serviceType} vendors found in ${transaction.location?.city}, ${transaction.location?.state}`);
      }
    } catch (error: any) {
      console.error('❌ Error fetching vendors:', error);
      setVendorError(`Error: ${error?.message || 'Unknown error'}`);
    } finally {
      setIsLoadingVendors(false);
    }
  };

  // Book vendor service and create Razorpay order
  const handleBookVendorService = async (vendor: any, serviceType: string, amount: number) => {
    if (!selectedTransaction?.id) {
      setVendorError('Transaction not selected');
      return;
    }

    setIsProcessingPayment(true);
    setVendorError(null);

    try {
      // ✅ Get token from tab-isolated sessionStorage
      const token = getAuthToken();
      
      console.log('🔑 [MarketConnect] Payment token status:', token ? '✓' : '✗');
      
      if (!token) {
        setVendorError('Authentication required. Please log in again.');
        setIsProcessingPayment(false);
        return;
      }

      // ✅ Use transaction ID as-is (no prefix removal needed now)
      const transactionId = selectedTransaction.id;
      
      console.log('📋 Transaction ID:', transactionId);
      console.log('📋 Vendor ID:', vendor.id);

      // ✅ Prepare payload
      const payload = {
        vendor_id: String(vendor.id),
        service_type: String(serviceType).toLowerCase(),
        price: Number(amount),
        scheduled_date: null,
        details: {
          vendor_name: vendor.business_name || vendor.name,
          service_type: serviceType,
          rating: vendor.rating || 0,
        }
      };

      console.log('📤 Final payload being sent:', JSON.stringify(payload, null, 2));

      const response = await fetch(
        `${API_BASE}/api/crop-bidding/transactions/${transactionId}/vendor-services`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify(payload)
        }
      );

      console.log('📡 Response status:', response.status);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ detail: 'Unknown error' }));
        console.error('❌ API Error:', errorData);
        
        const errorMessage = 
          typeof errorData.detail === 'string' 
            ? errorData.detail 
            : Array.isArray(errorData.detail)
            ? errorData.detail.map((e: any) => e.msg || JSON.stringify(e)).join(', ')
            : JSON.stringify(errorData);
        
        throw new Error(`Booking failed: ${errorMessage}`);
      }

      const paymentResponse = await response.json();
      console.log('✅ Booking successful:', paymentResponse);
      
      setPaymentData(paymentResponse);
      setSelectedVendor(vendor);
      setBookingServiceType(serviceType);
      setShowPaymentModal(true);

      // ✅ Initialize Razorpay
      if ((window as any).Razorpay && paymentResponse.payment) {
        const options = {
          key: paymentResponse.payment.key,
          amount: paymentResponse.payment.amount_paise,
          currency: paymentResponse.payment.currency,
          order_id: paymentResponse.payment.order_id,
          receipt: paymentResponse.payment.order_id,
          description: paymentResponse.payment.description,
          customer_notification: true,
          prefill: paymentResponse.payment.prefill,
          handler: async (response: any) => {
            console.log('💳 Payment successful:', response);
            // ✅ Pass the clean transaction ID
            await verifyPayment(paymentResponse.service.id, response, transactionId);
          },
          modal: {
            ondismiss: () => {
              console.log('❌ Payment modal closed by user');
              setShowPaymentModal(false);
              setVendorError('Payment cancelled');
            }
          },
          theme: {
            color: paymentResponse.payment.theme.color
          }
        };

        console.log('🎯 Opening Razorpay with options:', options);
        const rzp = new (window as any).Razorpay(options);
        rzp.open();
      } else {
        console.error('❌ Razorpay not loaded or missing payment data');
        setVendorError('Payment gateway not available');
      }
    } catch (error: any) {
      console.error('❌ Error booking vendor service:', error);
      setVendorError(error?.message || 'Unknown error occurred');
    } finally {
      setIsProcessingPayment(false);
    }
  };

  // Verify Razorpay payment
  const verifyPayment = async (serviceId: string, razorpayResponse: any, transactionId?: string) => {
    if (!selectedTransaction?.id && !transactionId) {
      console.error('❌ No transaction ID');
      return;
    }

    try {
      const txId = transactionId || selectedTransaction.id;

      const token = getAuthToken();
      
      console.log('🔑 [MarketConnect] Payment verification token status:', token ? '✓' : '✗');
      
      if (!token) {
        setVendorError('Authentication required for payment verification');
        return;
      }

      console.log('✅ [MarketConnect] Verifying payment:', {
        transactionId: txId,
        serviceId,
        orderId: razorpayResponse.razorpay_order_id,
        paymentId: razorpayResponse.razorpay_payment_id
      });

      const response = await fetch(
        `${API_BASE}/api/crop-bidding/transactions/${txId}/vendor-services/${serviceId}/verify-payment`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify({
            razorpay_order_id: razorpayResponse.razorpay_order_id,
            razorpay_payment_id: razorpayResponse.razorpay_payment_id,
            razorpay_signature: razorpayResponse.razorpay_signature
          })
        }
      );

      if (!response.ok) {
        const error = await response.json();
        console.error('❌ Verification error:', error);
        throw new Error(error.detail || 'Payment verification failed');
      }

      const result = await response.json();
      console.log('✅ Payment verified:', result);
      
      setBookedServices({
        ...bookedServices,
        [serviceId]: {
          ...selectedVendor,
          status: 'completed',
          paymentId: razorpayResponse.razorpay_payment_id,
          bookingTime: new Date().toISOString()
        }
      });

      setShowPaymentModal(false);
      alert('✅ Vendor service booking confirmed! Payment completed successfully.');
      setVendorError(null);
    } catch (error: any) {
      console.error('❌ Payment verification error:', error);
      setVendorError(error?.message || 'Payment verification failed. Please try again.');
    }
  };

  const traceabilityData = [
    {
      product: "Cotton Bales",
      batchId: "CT-2024-001",
      origin: "Farm A-12, Warangal",
      harvest: "Dec 15, 2024",
      processing: "Ginning completed",
      quality: "Grade A, 28.5mm staple",
      blockchain: "0x7d8f3a...9c2e1b",
      certifications: ["Organic", "BCI"]
    }
  ];

  return (
    <ShoppingCartProvider>
        <AgriChatAgent />
        <AgriAIPilotSidePeek
          agentType="MarketConnect"
          agentName="MarketConnect"
          agentNameTelugu="మార్కెట్ కనెక్ట్"
          services={marketConnectServices}
        />

        <div className="min-h-screen">
          
            <div className="flex-1">
              
            </div>
            <div className="fixed top-4 right-4 z-50">
              <ShoppingCartSidebar />
            </div>
          

          <div className="container mx-auto max-w-full px-2 sm:px-4 lg:px-6 py-6 space-y-8">
            {/* Market Data Tabs - Agriculture Commodity Exchange & NCDEX Live */}
            <Card className="agri-card shadow-sm hover:shadow-md transition-shadow">
              <div className="p-6">
                <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
                  <BarChart3 className="w-6 h-6 text-primary" />
                  Market Data & Commodity Prices | మార్కెట్ డేటా & వస్తువుల ధరలు
                </h2>
                
                <Tabs defaultValue="ncdex" className="w-full">
                  <TabsList className="grid grid-cols-2 w-full">
                    <TabsTrigger value="ncdex" className="flex items-center gap-2">
                      <Activity className="w-4 h-4" />
                      NCDEX Live Prices
                    </TabsTrigger>
                    <TabsTrigger value="agmarknet" className="flex items-center gap-2">
                      <TrendingUp className="w-4 h-4" />
                      Agriculture Commodity Mandi Prices
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="ncdex" className="mt-6">
                    <div className="mb-4">
                      <h3 className="text-lg font-semibold mb-2">NCDEX - National Commodity & Derivatives Exchange</h3>
                      <p className="text-sm text-muted-foreground">
                        Live futures prices from India's leading commodity derivatives exchange
                      </p>
                    </div>
                    <NCDXLiveBoard />
                  </TabsContent>

                  <TabsContent value="agmarknet" className="mt-6">
                    <div className="mb-4">
                      <h3 className="text-lg font-semibold mb-2">Agriculture Commodity Mandi Prices</h3>
                      <p className="text-sm text-muted-foreground">
                        Real-time market prices from Agricultural Produce Market Committee (APMC) yards across India
                      </p>
                    </div>
                    <CommodityMarketBoard />
                  </TabsContent>
                </Tabs>
              </div>
            </Card>

            {/* Detailed Inventory Section */}
            <Card className="agri-card shadow-sm hover:shadow-md transition-shadow">
              <div className="p-6">
                <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
                  <Package className="w-6 h-6 text-primary" />
                  Detailed Inventory Analysis | వివరణాత్మక జాబితా విశ్లేషణ
                  {isLoadingInventory && (
                    <span className="ml-2 text-sm text-muted-foreground">(Loading...)</span>
                  )}
                </h2>
                
                {inventoryError && (
                  <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <p className="text-yellow-800 text-sm">
                      ⚠️ {inventoryError}. Showing demo data.
                    </p>
                  </div>
                )}
                
                {inventoryDetails.length === 0 && !isLoadingInventory ? (
                  <div className="text-center py-8">
                    <Package className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">No inventory data available. Start by uploading crop images for analysis.</p>
                  </div>
                ) : (
                  <div className="relative">
                    {/* Horizontal Scroll Container - Shows exactly 3 cards */}
                    <div 
                      id="inventory-scroll-container"
                      className="flex gap-6 overflow-x-auto pb-4 scroll-smooth snap-x snap-mandatory touch-pan-x cursor-grab active:cursor-grabbing"
                      style={{ 
                        scrollbarWidth: 'none',
                        msOverflowStyle: 'none',
                      }}
                      onScroll={(e) => {
                        const container = e.currentTarget;
                        const page = Math.round(container.scrollLeft / container.clientWidth);
                        setCurrentInventoryPage(page);
                      }}
                    >
                      <style jsx>{`
                        #inventory-scroll-container::-webkit-scrollbar {
                          display: none;
                        }
                      `}</style>
                      {inventoryDetails.map((item, index) => (
                    <div key={index} className="min-w-[calc(33.333%-16px)] max-w-[calc(33.333%-16px)] flex-shrink-0 p-6 border border-border rounded-lg bg-gradient-field shadow-sm hover:shadow-lg transition-all snap-start">
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <h3 className="text-lg font-bold">{item.crop}</h3>
                          <p className="text-sm text-accent font-medium">{item.variety}</p>
                          <Badge variant="outline" className="mt-1">{item.grade}</Badge>
                        </div>
                        <div className="text-right">
                          <p className="text-2xl font-bold text-primary">{item.quantity}</p>
                          <p className="text-sm text-muted-foreground">{item.status}</p>
                        </div>
                      </div>
                      
                      <div className="space-y-4 text-sm">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <p className="text-muted-foreground">Harvest Date</p>
                            <p className="font-semibold">{item.harvest_date}</p>
                          </div>
                          <div>
                            <p className="text-muted-foreground">Storage</p>
                            <p className="font-semibold">{item.storage_location}</p>
                          </div>
                        </div>
                        
                        {item.micronaire && (
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <p className="text-muted-foreground">Micronaire</p>
                              <p className="font-semibold">{item.micronaire}</p>
                            </div>
                            <div>
                              <p className="text-muted-foreground">Staple Length</p>
                              <p className="font-semibold">{item.staple_length}</p>
                            </div>
                          </div>
                        )}
                        
                        {item.moisture_content && (
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <p className="text-muted-foreground">Moisture</p>
                              <p className="font-semibold">{item.moisture_content}</p>
                            </div>
                            <div>
                              <p className="text-muted-foreground">Protein</p>
                              <p className="font-semibold">{item.protein_content}</p>
                            </div>
                          </div>
                        )}
                        
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <p className="text-muted-foreground">Temperature</p>
                            <p className="font-semibold">{item.temperature}</p>
                          </div>
                          <div>
                            <p className="text-muted-foreground">Humidity</p>
                            <p className="font-semibold">{item.humidity}</p>
                          </div>
                        </div>
                        
                        <div className="pt-3 border-t">
                          <p className="text-muted-foreground mb-2">Certifications</p>
                          <div className="flex flex-wrap gap-1">
                            {item.certifications.map((cert, certIndex) => (
                              <Badge key={certIndex} variant="secondary" className="text-xs">
                                {cert}
                              </Badge>
                            ))}
                          </div>
                        </div>
                        
                        <div className="pt-3 border-t">
                          <div className="flex justify-between items-center">
                            <span className="text-muted-foreground">Estimated Value</span>
                            <span className="text-lg font-bold text-primary">{item.estimated_value}</span>
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex gap-2 mt-4">
                        <Button 
                          size="sm" 
                          className="agri-button-primary"
                          onClick={() => handleRecommendPrice(item)}
                          disabled={loadingPriceFor === item.id}
                        >
                          {loadingPriceFor === item.id ? (
                            <>
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              Analyzing...
                            </>
                          ) : (
                            <>
                              <TrendingUp className="w-4 h-4 mr-2" />
                              Recommend Price
                            </>
                          )}
                        </Button>
                        <Button size="sm" variant="outline">
                          Quality Report
                        </Button>
                      </div>
                    </div>
                      ))}
                    </div>

                    {/* Pagination Dots with Active State */}
                    {inventoryDetails.length > 3 && (
                      <div className="mt-6">
                        <div className="flex justify-center items-center gap-2 mb-2">
                          {Array.from({ length: Math.ceil(inventoryDetails.length / 3) }).map((_, pageIndex) => {
                            const isActive = currentInventoryPage === pageIndex;
                            const startItem = pageIndex * 3 + 1;
                            const endItem = Math.min((pageIndex + 1) * 3, inventoryDetails.length);
                            
                            return (
                              <button
                                key={pageIndex}
                                onClick={() => {
                                  const container = document.getElementById('inventory-scroll-container');
                                  if (container) {
                                    const scrollAmount = pageIndex * container.clientWidth;
                                    container.scrollTo({ left: scrollAmount, behavior: 'smooth' });
                                    setCurrentInventoryPage(pageIndex);
                                  }
                                }}
                                className={`group relative transition-all ${
                                  isActive 
                                    ? 'w-8 h-2.5 bg-emerald-600' 
                                    : 'w-2.5 h-2.5 bg-emerald-300 hover:bg-emerald-500 hover:scale-125'
                                } rounded-full`}
                                aria-label={`Go to page ${pageIndex + 1}`}
                                title={`Page ${pageIndex + 1} (Items ${startItem}-${endItem})`}
                              >
                                {/* Tooltip on hover */}
                                <span className="absolute -top-8 left-1/2 -translate-x-1/2 px-2 py-1 bg-gray-800 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                                  Page {pageIndex + 1}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                        {/* Swipe instruction */}
                        <p className="text-center text-xs text-muted-foreground mt-2">
                          👆 Click dots to navigate
                        </p>
                      </div>
                    )}
                  </div>
                )}
                
                {/* Price Error Alert */}
                {priceError && (
                  <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                    <p className="text-red-800 text-sm flex items-center gap-2">
                      <AlertCircle className="w-4 h-4" />
                      {priceError}
                    </p>
                  </div>
                )}
              </div>
            </Card>

            {/* Price Recommendation Modal */}
            <Dialog open={showPriceModal} onOpenChange={setShowPriceModal}>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-primary" />
                    AI Price Recommendation | AI ధర సూచన
                  </DialogTitle>
                  <DialogDescription>
                    Based on historical market data, quality analysis, and current market trends
                  </DialogDescription>
                </DialogHeader>
                
                {priceRecommendation && (
                  <div className="space-y-4">
                    {/* Confidence Badge */}
                    <div className="flex items-center gap-2">
                      <Badge 
                        variant={priceRecommendation.confidence_level === 'high' ? 'default' : 'secondary'}
                        className="text-sm"
                      >
                        {priceRecommendation.confidence_level === 'high' ? '✓ High' : 
                         priceRecommendation.confidence_level === 'medium' ? '◐ Medium' : '○ Low'} Confidence
                      </Badge>
                      {priceRecommendation.price_trend && (
                        <Badge 
                          variant="outline"
                          className={priceRecommendation.price_trend === 'rising' ? 'text-green-600 border-green-600' : 
                                     priceRecommendation.price_trend === 'falling' ? 'text-red-600 border-red-600' : ''}
                        >
                          {priceRecommendation.price_trend === 'rising' ? '📈' : 
                           priceRecommendation.price_trend === 'falling' ? '📉' : '➡️'} 
                          {priceRecommendation.price_trend.toUpperCase()}
                        </Badge>
                      )}
                    </div>
                    
                    {/* Price Recommendations */}
                    <div className="bg-gradient-to-br from-primary/5 to-primary/10 rounded-lg p-6 space-y-4">
                      <div className="flex justify-between items-center pb-3 border-b">
                        <span className="text-sm text-muted-foreground">Recommended Base Price</span>
                        <span className="text-2xl font-bold text-primary">
                          ₹{priceRecommendation.recommended_base_price?.toLocaleString() || 'N/A'}/quintal
                        </span>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-xs text-muted-foreground mb-1">Minimum Acceptable</p>
                          <p className="text-lg font-semibold">
                            ₹{priceRecommendation.min_acceptable_price?.toLocaleString() || 'N/A'}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground mb-1">Maximum Asking</p>
                          <p className="text-lg font-semibold">
                            ₹{priceRecommendation.max_asking_price?.toLocaleString() || 'N/A'}
                          </p>
                        </div>
                      </div>
                      
                      {priceRecommendation.quality_premium_percent !== undefined && (
                        <div className="flex justify-between items-center pt-3 border-t">
                          <span className="text-sm text-muted-foreground">Your Quality Premium</span>
                          <span className="text-lg font-semibold text-green-600">
                            +{priceRecommendation.quality_premium_percent.toFixed(1)}%
                          </span>
                        </div>
                      )}
                    </div>
                    
                    {/* AI Reasoning */}
                    {(priceRecommendation.reasoning_points || priceRecommendation.reasoning) && (
                      <div className="p-4 bg-muted/50 rounded-lg">
                        <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
                          <Brain className="w-4 h-4" />
                          AI Analysis
                        </h4>
                        {priceRecommendation.reasoning_points && Array.isArray(priceRecommendation.reasoning_points) ? (
                          <ul className="space-y-2">
                            {priceRecommendation.reasoning_points.map((point: string, idx: number) => (
                              <li key={idx} className="text-sm text-muted-foreground flex items-start gap-2">
                                <span className="text-primary font-bold mt-0.5">•</span>
                                <span className="flex-1">{point}</span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-sm text-muted-foreground">
                            {priceRecommendation.reasoning}
                          </p>
                        )}
                      </div>
                    )}
                    
                    {/* Data Sources */}
                    {priceRecommendation.data_sources && priceRecommendation.data_sources.length > 0 && (
                      <div className="p-4 bg-muted/30 rounded-lg">
                        <h4 className="text-xs font-semibold mb-2 text-muted-foreground">Data Sources</h4>
                        <div className="flex flex-wrap gap-2">
                          {priceRecommendation.data_sources.map((source: string, idx: number) => (
                            <Badge key={idx} variant="outline" className="text-xs">
                              {source}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    {/* Action Buttons */}
                    <div className="flex gap-2 pt-4">
                      <Button 
                        className="flex-1 agri-button-primary"
                        onClick={() => {
                          // Pass recommended prices to CropBidding component
                          setRecommendedPricesForListing({
                            basePrice: priceRecommendation.recommended_base_price,
                            minPrice: priceRecommendation.min_acceptable_price,
                            qualityPremium: priceRecommendation.quality_premium_percent
                          });
                          // Close this modal
                          setShowPriceModal(false);
                          // Scroll to CropBidding section
                          setTimeout(() => {
                            const biddingSection = document.getElementById('crop-bidding-section');
                            if (biddingSection) {
                              biddingSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
                            }
                          }, 100);
                        }}
                      >
                        Create Listing with This Price
                      </Button>
                      <Button variant="outline" onClick={() => setShowPriceModal(false)}>
                        Close
                      </Button>
                    </div>
                  </div>
                )}
                
                {!priceRecommendation && (
                  <div className="py-8 text-center text-muted-foreground">
                    <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4" />
                    Analyzing market data...
                  </div>
                )}
              </DialogContent>
            </Dialog>

            {/* Crop Bidding Section - MOVED FROM AI SECTION */}
            <Card id="crop-bidding-section" className="agri-card shadow-sm hover:shadow-md transition-shadow">
              <div className="p-6">
                <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
                  <Package className="w-6 h-6 text-primary" />
                  Crop Bidding Management | పంట వేల నిర్వహణ
                </h2>
                <CropBidding recommendedPrices={recommendedPricesForListing} />
              </div>
            </Card>







          {/* AI Market Intelligence & Analytics */}
          <Card className="agri-card shadow-sm hover:shadow-md transition-shadow">
            <div className="p-6">
              <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
                <Brain className="w-6 h-6 text-primary" />
                AI Market Intelligence & Analytics | AI మార్కెట్ ఇంటెలిజెన్స్
              </h2>
              
              <Tabs defaultValue="price-prediction" className="w-full">
                <TabsList className="grid grid-cols-4 w-full">
                  <TabsTrigger value="price-prediction">Price Prediction</TabsTrigger>
                  <TabsTrigger value="vendor-services">Vendor Services</TabsTrigger>
                  <TabsTrigger value="traceability">Traceability</TabsTrigger>
                  <TabsTrigger value="analytics">Market Analytics</TabsTrigger>
                </TabsList>

                <TabsContent value="price-prediction" className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {Object.entries(aiMarketAnalysis.pricePredicition).map(([crop, data]) => (
                      <div key={crop} className="p-5 border border-border rounded-lg bg-gradient-to-br from-background to-muted/20 shadow-sm hover:shadow-md transition-shadow">
                        <h3 className="font-semibold mb-4 capitalize flex items-center gap-2">
                          <TrendingUp className={`w-4 h-4 ${data.trend === 'upward' ? 'text-success' : 'text-destructive'}`} />
                          {crop}
                        </h3>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span>Current:</span>
                            <span className="font-medium">{data.current}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Predicted:</span>
                            <span className={`font-medium ${data.trend === 'upward' ? 'text-success' : 'text-destructive'}`}>
                              {data.predicted}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>Confidence:</span>
                            <span className="font-medium">{data.confidence}%</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  <div className="p-4 border border-border rounded-lg bg-gradient-field">
                    <h3 className="font-semibold mb-2">AI Recommendation</h3>
                    <p className="text-sm">{aiMarketAnalysis.recommendation}</p>
                    <div className="mt-3 flex gap-4 text-sm">
                      <span>Market Sentiment: <Badge className="bg-success text-success-foreground">{aiMarketAnalysis.marketSentiment}</Badge></span>
                      <span>Demand/Supply Ratio: <span className="font-medium">{aiMarketAnalysis.demandSupply.ratio}</span></span>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="vendor-services" className="space-y-6">
                  {/* Location Filter Section */}
                  <div className="p-4 bg-gradient-to-r from-primary/5 to-primary/10 rounded-lg border border-primary/20">
                    <h3 className="font-semibold mb-4 flex items-center gap-2">
                      <MapPin className="w-5 h-5 text-primary" />
                      Search by Location
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="text-sm font-medium mb-2 block">State</label>
                        <input
                          type="text"
                          value={selectedTransaction?.location?.state || ''}
                          onChange={(e) => setSelectedTransaction({
                            ...selectedTransaction,
                            location: { ...selectedTransaction?.location, state: e.target.value }
                          })}
                          placeholder="e.g., Andhra Pradesh"
                          className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium mb-2 block">City</label>
                        <input
                          type="text"
                          value={selectedTransaction?.location?.city || ''}
                          onChange={(e) => setSelectedTransaction({
                            ...selectedTransaction,
                            location: { ...selectedTransaction?.location, city: e.target.value }
                          })}
                          placeholder="e.g., Hyderabad"
                          className="w-full px-3 py-2 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium mb-2 block">&nbsp;</label>
                        <Button
                          onClick={() => {
                            setVendorsByServiceType({});
                            setVendorError(null);
                          }}
                          variant="outline"
                          className="w-full"
                        >
                          Reset Filters
                        </Button>
                      </div>
                    </div>
                  </div>

                  {vendorError && (
                    <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                      <p className="text-red-800 text-sm">⚠️ {vendorError}</p>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {(['transport', 'packaging', 'storage'] as const).map((serviceType) => (
                      <Card 
                        key={serviceType} 
                        className="p-4 cursor-pointer hover:shadow-md transition-shadow hover:bg-primary/5 border-2 border-transparent hover:border-primary" 
                        onClick={() => {
                          console.log('🔍 Fetching vendors for:', serviceType);
                          fetchVendorsForService(serviceType);
                        }}
                      >
                        <div className="flex items-center gap-2 mb-2">
                          {serviceType === 'transport' && <Truck className="w-5 h-5 text-primary" />}
                          {serviceType === 'packaging' && <Scan className="w-5 h-5 text-primary" />}
                          {serviceType === 'storage' && <Package className="w-5 h-5 text-primary" />}
                          <h3 className="font-semibold text-sm">
                            {serviceType === 'transport' && 'Transportation'}
                            {serviceType === 'packaging' && 'Packaging Services'}
                            {serviceType === 'storage' && 'Storage Solutions'}
                          </h3>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {vendorsByServiceType[serviceType]?.length > 0 
                            ? `${vendorsByServiceType[serviceType].length} vendors found` 
                            : 'Click to load vendors'}
                        </p>
                        {isLoadingVendors && !vendorsByServiceType[serviceType] && (
                          <div className="mt-2 flex items-center gap-2">
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span className="text-xs">Loading...</span>
                          </div>
                        )}
                        {vendorsByServiceType[serviceType]?.length > 0 && (
                          <div className="mt-2 text-xs text-primary font-medium">✅ Ready to view</div>
                        )}
                      </Card>
                    ))}
                  </div>

                  {/* Displayed Vendors for Selected Service Type */}
                  {Object.entries(vendorsByServiceType).map(([serviceType, vendors]: [string, any]) => (
                    vendors && (vendors as any[]).length > 0 && (
                      <div key={serviceType} className="p-5 border border-border rounded-lg bg-gradient-to-br from-background to-muted/20 shadow-sm hover:shadow-md transition-shadow">
                        <h3 className="font-semibold mb-4 flex items-center gap-2">
                          {serviceType === 'transport' && <Truck className="w-5 h-5 text-primary" />}
                          {serviceType === 'packaging' && <Scan className="w-5 h-5 text-primary" />}
                          {serviceType === 'storage' && <Package className="w-5 h-5 text-primary" />}
                          {serviceType === 'transport' && 'Transportation Services'}
                          {serviceType === 'packaging' && 'Packaging Services'}
                          {serviceType === 'storage' && 'Storage Solutions'}
                          <Badge variant="outline" className="ml-auto">{(vendors as any[]).length} available</Badge>
                        </h3>
                        <div className="space-y-4">
                          {(vendors as any[]).map((vendor: any) => (
                            <div key={vendor.id} className="p-4 bg-background/50 rounded-lg border border-border/50 hover:border-primary/50 transition-colors">
                              <div className="flex justify-between items-start mb-3">
                                <div>
                                  <p className="font-semibold text-base">{vendor.business_name}</p>
                                  <p className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
                                    <MapPin className="w-4 h-4" />
                                    {vendor.address?.city || 'N/A'}, {vendor.address?.state || 'N/A'}
                                  </p>
                                </div>
                                <Badge className="bg-primary text-primary-foreground">
                                  {vendor.rating ? `${vendor.rating.toFixed(1)}` : 'New'} ⭐
                                </Badge>
                              </div>
                              
                              <div className="grid grid-cols-2 gap-4 mb-4 text-sm">
                                <div>
                                  <span className="text-muted-foreground">Phone:</span>
                                  <p className="font-medium">{vendor.phone || 'N/A'}</p>
                                </div>
                                <div>
                                  <span className="text-muted-foreground">Email:</span>
                                  <p className="font-medium text-xs">{vendor.email || 'N/A'}</p>
                                </div>
                              </div>

                              <div className="flex gap-2">
                                <Button
                                  size="sm"
                                  onClick={() => handleBookVendorService(vendor, serviceType, 500)}
                                  disabled={isProcessingPayment}
                                  className="flex-1 gap-2"
                                >
                                  {isProcessingPayment ? (
                                    <>
                                      <Loader2 className="w-4 h-4 animate-spin" />
                                      Processing...
                                    </>
                                  ) : (
                                    <>
                                      <ShoppingCart className="w-4 h-4" />
                                      Book Service
                                    </>
                                  )}
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => window.open(`tel:${vendor.phone}`)}
                                  className="gap-2"
                                >
                                  <Smartphone className="w-4 h-4" />
                                  Call
                                </Button>
                              </div>

                              {bookedServices[vendor.id] && (
                                <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-lg">
                                  <p className="text-green-800 text-sm font-medium flex items-center gap-2">
                                    <FileCheck className="w-4 h-4" />
                                    ✅ Service Booked - Payment: {bookedServices[vendor.id].paymentId?.substring(0, 8)}...
                                  </p>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )
                  ))}

                  {Object.keys(vendorsByServiceType).length === 0 && !isLoadingVendors && (
                    <div className="text-center py-12 border border-dashed border-border rounded-lg bg-muted/30">
                      <Truck className="w-16 h-16 text-muted-foreground mx-auto mb-4 opacity-50" />
                      <p className="text-muted-foreground font-medium mb-2">No vendors loaded yet</p>
                      <p className="text-sm text-muted-foreground mb-4">👆 Click a service category above to view available vendors in {selectedTransaction?.location?.state || 'Andhra Pradesh'}, {selectedTransaction?.location?.city || 'Hyderabad'}</p>
                      <Button 
                        variant="outline" 
                        onClick={() => {
                          console.log('📍 Vendor search ready for:', selectedTransaction?.location);
                        }}
                        disabled
                      >
                        Waiting for service selection...
                      </Button>
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="traceability" className="space-y-6">
                  {traceabilityData.map((item, index) => (
                    <div key={index} className="p-5 border border-border rounded-lg bg-gradient-to-br from-background to-muted/20 shadow-sm hover:shadow-md transition-shadow">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h3 className="font-semibold flex items-center gap-2">
                            <Shield className="w-4 h-4 text-primary" />
                            {item.product}
                          </h3>
                          <p className="text-sm text-muted-foreground">Batch ID: {item.batchId}</p>
                        </div>
                        <Badge className="bg-success text-success-foreground">Verified</Badge>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-6 text-sm mb-4">
                        <div>
                          <span className="text-muted-foreground">Origin:</span>
                          <p className="font-medium">{item.origin}</p>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Harvest:</span>
                          <p className="font-medium">{item.harvest}</p>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Processing:</span>
                          <p className="font-medium">{item.processing}</p>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Quality:</span>
                          <p className="font-medium">{item.quality}</p>
                        </div>
                      </div>
                      
                      <div className="text-xs text-muted-foreground mb-2">
                        Blockchain Hash: {item.blockchain}
                      </div>
                      
                      <div className="flex flex-wrap gap-1">
                        {item.certifications.map((cert, cIndex) => (
                          <Badge key={cIndex} variant="outline" className="text-xs">{cert}</Badge>
                        ))}
                      </div>
                    </div>
                  ))}
                </TabsContent>

                <TabsContent value="analytics" className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="p-4 border border-border rounded-lg bg-gradient-to-br from-background to-muted/20">
                      <h3 className="font-semibold mb-4 flex items-center gap-2">
                        <BarChart3 className="w-4 h-4 text-primary" />
                        Market Performance
                      </h3>
                      <div className="space-y-3">
                        <div className="flex justify-between">
                          <span>Weekly Growth:</span>
                          <span className="font-medium text-success">+12.3%</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Trading Volume:</span>
                          <span className="font-medium">2,450 quintals</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Active Buyers:</span>
                          <span className="font-medium">156</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Success Rate:</span>
                          <span className="font-medium">94.7%</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="p-4 border border-border rounded-lg bg-gradient-to-br from-background to-muted/20">
                      <h3 className="font-semibold mb-4 flex items-center gap-2">
                        <Eye className="w-4 h-4 text-primary" />
                        Smart Insights
                      </h3>
                      <div className="space-y-2 text-sm">
                        <p>✓ Cotton prices expected to rise 8-10% next week</p>
                        <p>⚠ Soybean supply shortage anticipated</p>
                        <p>✓ Export demand increasing for organic products</p>
                        <p>📈 New buyer registrations up 25%</p>
                      </div>
                    </div>
                  </div>
                </TabsContent>
              </Tabs>
            </div>
          </Card>
        </div>

        <AgentVideoSection
          agentName="Market Intelligence & Price Discovery"
          agentNameTelugu="మార్కెట్ ఇంటెలిజెన్స్ & ధర కనుగొనడం"
          videos={[
            {
              title: "Smart Price Discovery Using AI",
              titleTelugu: "AI ఉపయోగించి స్మార్ట్ ధర కనుగొనడం",
              duration: "12:45",
              type: "tutorial"
            },
            {
              title: "Direct Buyer Connection Success",
              titleTelugu: "ప్రత్యక్ష కొనుగోలుదారు కనెక్షన్ విజయం",
              duration: "8:20",
              type: "case-study"
            },
            {
              title: "Export Market Opportunities",
              titleTelugu: "ఎగుమతి మార్కెట్ అవకాశాలు",
              duration: "15:30",
              type: "tutorial"
            },
            {
              title: "Quality Certification Process",
              titleTelugu: "నాణ్యత ధృవీకరణ ప్రక్రియ",
              duration: "10:15",
              type: "tutorial"
            },
            {
              title: "Price Negotiation Techniques",
              titleTelugu: "ధర కనుగొనడం & చర్చలు",
              duration: "8:40",
              type: "tutorial"
            },
            {
              title: "25% Better Prices for Farmers",
              titleTelugu: "రైతులకు 25% మెరుగైన ధరలు", 
              duration: "9:30",
              type: "case-study"
            }
          ]}
        />
        </div>
      
    </ShoppingCartProvider>
  );
};

export default MarketConnect;