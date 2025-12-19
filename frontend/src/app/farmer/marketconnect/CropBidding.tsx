'use client';

import React, { useState, useEffect, useRef } from 'react';
import { 
  Plus, Package, TrendingUp, Eye, MessageCircle, IndianRupee, Calendar,
  Edit, Trash2, Clock, Users, Star, CheckCircle, XCircle, AlertTriangle,
  MapPin, Phone, Filter, Search, BarChart3, DollarSign, Hand, ShoppingCart,
  ChevronRight, ChevronDown, ArrowUpRight, ArrowDownRight, Zap, Target,
  List, Repeat, Activity, CheckCircle2, Timer, Ban, Camera, X, Wifi, WifiOff, Sparkles,
  Truck, Loader2
} from 'lucide-react';
import { CreateListingModal, UpdateListingModal, BidResponseModal, VendorServiceModal } from './CropBiddingModals';
import AIRecommendationsModal from './AIRecommendations';
import { useMarketConnectWebSocket } from '@/hooks/useMarketConnectWebSocket';
import { getUser } from '@/lib/auth';

// Custom Dropdown Component
interface DropdownOption {
  value: string;
  label: string;
}

interface CustomDropdownProps {
  value: string;
  onChange: (value: string) => void;
  options: DropdownOption[];
  placeholder: string;
  className?: string;
}

const CustomDropdown: React.FC<CustomDropdownProps> = ({ 
  value, 
  onChange, 
  options, 
  placeholder, 
  className = "" 
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectedOption = options.find(option => option.value === value);

  return (
    <div className={`relative z-40 ${className}`} ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-4 py-3 bg-white border border-emerald-300 rounded-xl shadow-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors text-left flex items-center justify-between text-sm font-medium text-gray-700"
      >
        <span>{selectedOption ? selectedOption.label : placeholder}</span>
        <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>
      
      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-emerald-300 rounded-xl shadow-xl max-h-60 overflow-y-auto">
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => {
                onChange(option.value);
                setIsOpen(false);
              }}
              className="w-full px-4 py-2 text-left text-sm font-medium text-gray-700 hover:bg-emerald-50 hover:text-emerald-700 transition-colors first:rounded-t-xl last:rounded-b-xl"
            >
              {option.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

// Types based on the backend router
interface CropListing {
  id: string;
  crop_type: string;
  variety?: string;
  quantity_available_quintals: number;
  quantity_sold_quintals: number;
  quality_grade: string;
  quality_description?: string;
  base_price_per_quintal: number;
  min_acceptable_price_per_quintal?: number;
  is_price_negotiable: boolean;
  pickup_location: string;
  pickup_latitude?: number;
  pickup_longitude?: number;
  delivery_radius_km: number;
  available_from_date: string;
  available_until_date?: string;
  harvest_date?: string;
  title: string;
  description?: string;
  min_order_quantity_quintals: number;
  max_order_quantity_quintals?: number;
  preferred_payment_terms?: string;
  photos?: string[];
  status: string;
  view_count: number;
  bid_count: number;
  created_at: string;
  updated_at: string;
  farmer_name?: string;
  farmer_phone?: string;
  farmer_location?: string;
  // Marketplace type
  marketplace_type: string; // "buyer" or "consumer"
  // Consumer-specific fields (only used when marketplace_type = "consumer")
  consumer_price_per_kg?: number;
  consumer_max_order_kg?: number;
  consumer_min_order_kg?: number;
  consumer_delivery_available?: boolean;
  consumer_pickup_available?: boolean;
  // Consumer delivery specific fields - using database field names
  delivery_fee?: number;
  delivery_time_slots?: string;
  delivery_days?: string;
}

interface Bid {
  id: string;
  listing_id: string;
  buyer_name?: string;
  buyer_location?: string;
  buyer_phone?: string;
  offered_price_per_quintal: number;
  quantity_requested_quintals: number;
  total_bid_amount: number;
  payment_terms: string;
  pickup_preference: string;
  preferred_pickup_date?: string;
  delivery_address?: string;
  status: string;
  valid_until: string;
  message_to_farmer?: string;
  farmer_response_message?: string;
  counter_offer_price_per_quintal?: number;
  counter_offer_quantity_quintals?: number;
  counter_offer_message?: string;
  counter_offer_expires_at?: string;
  created_at: string;
  crop_type?: string;
  crop_variety?: string;
  listing_title?: string;
}

interface Analytics {
  active_listings: number;
  total_listings: number;
  total_views: number;
  total_bids: number;
  pending_bids: number;
  accepted_bids: number;
  completed_sales: number;
  total_revenue: number;
  average_sale_price: number;
  conversion_rate_percentage: number;
}

interface VendorServiceRequest {
  id: string;
  vendor_id: string;
  vendor_name: string;
  service_type: string;
  status: string;
  payment_status?: string;
  payment?: {
    order_id: string;
    amount: number;
    currency: string;
    key: string;
    name: string;
    description: string;
    prefill: {
      name: string;
      email: string;
      contact: string;
    };
    theme: {
      color: string;
    };
  };
  price: number;
  scheduled_date?: string;
  completed_at?: string;
  details: any;
  created_at: string;
  updated_at: string;
}

interface Vendor {
  id: string;
  business_name: string;
  business_type: string;
  service_type: string;
  rating?: number;
  rating_count: number;
  address: {
    line1: string;
    line2: string;
    city: string;
    state: string;
    postal_code: string;
    country: string;
  };
  phone: string;
  email: string;
}

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000') + '/api/crop-bidding';

interface CropBiddingProps {
  recommendedPrices?: {
    basePrice: number;
    minPrice: number;
    qualityPremium: number;
  } | null;
}

export default function CropBidding({ recommendedPrices }: CropBiddingProps) {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [marketplaceTab, setMarketplaceTab] = useState('buyer'); // New marketplace separator
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  
  // Get user ID for WebSocket connection - memoize to prevent rerenders
  const user = React.useMemo(() => getUser(), []);
  const userId = user?.id || '';
  
  // State for listings (separated by marketplace type)
  const [listings, setListings] = useState<CropListing[]>([]);
  const [buyerListings, setBuyerListings] = useState<CropListing[]>([]);
  const [consumerListings, setConsumerListings] = useState<CropListing[]>([]);
  const [selectedListing, setSelectedListing] = useState<CropListing | null>(null);
  
  // State for bids
  const [bids, setBids] = useState<Bid[]>([]);
  const [selectedBid, setSelectedBid] = useState<Bid | null>(null);
  const [listingBids, setListingBids] = useState<{ [key: string]: Bid[] }>({});
  
  // State for analytics
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  
  // State for cancel functionality
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [listingToCancel, setListingToCancel] = useState<CropListing | null>(null);
  const [cancelLoading, setCancelLoading] = useState(false);
  
  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [showBidModal, setShowBidModal] = useState(false);
  const [showResponseModal, setShowResponseModal] = useState(false);
  const [showAIRecommendations, setShowAIRecommendations] = useState(false);
  
  // Contact modal state
  const [showContactModal, setShowContactModal] = useState(false);
  const [contactInfo, setContactInfo] = useState<{
    name: string;
    phone: string;
    location?: string;
    type: 'farmer' | 'buyer';
    context?: string;
  } | null>(null);

  // Transactions and rating state
  const [transactions, setTransactions] = useState<any[]>([]);
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState<any | null>(null);
  const [ratingData, setRatingData] = useState({ rating: 5, feedback: '' });
  const [hoveredRating, setHoveredRating] = useState(0);
  const [isSubmittingRating, setIsSubmittingRating] = useState(false);

  // Vendor service state
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [vendorServices, setVendorServices] = useState<{ [key: string]: VendorServiceRequest[] }>({});
  const [showVendorModal, setShowVendorModal] = useState(false);
  const [selectedVendor, setSelectedVendor] = useState<Vendor | null>(null);
  const [serviceForm, setServiceForm] = useState({
    vendor_id: '',
    service_type: 'transport',
    price: '',
    scheduled_date: '',
    details: {
      vehicle_type: 'truck' as string,
      capacity_kg: 1000 as number,
      notes: '' as string
    }
  });

  // Modal-specific error states
  const [createModalError, setCreateModalError] = useState('');
  const [updateModalError, setUpdateModalError] = useState('');
  const [responseModalError, setResponseModalError] = useState('');
  
  // Filter states
  const [listingFilters, setListingFilters] = useState({
    status: '',
    crop_type: '',
    sort_by: 'created_at'
  });
  
  const [bidFilters, setBidFilters] = useState({
    status: '',
    sort_by: 'created_at'
  });
  
  // Form states
  const [listingForm, setListingForm] = useState({
    crop_type: '',
    variety: '',
    storage_job_id: undefined as string | undefined, // Link to storage facility
    quantity_available_quintals: '',
    quality_grade: 'premium',
    quality_description: '',
    base_price_per_quintal: '',
    min_acceptable_price_per_quintal: '',
    is_price_negotiable: true,
    pickup_location: '',
    pickup_latitude: '',
    pickup_longitude: '',
    delivery_radius_km: 10,
    available_from_date: '',
    available_until_date: '',
    harvest_date: '',
    title: '',
    description: '',
    min_order_quantity_quintals: '',
    max_order_quantity_quintals: '',
    preferred_payment_terms: 'advance_partial',
    photos: [] as string[],
    // Marketplace type and consumer-specific fields
    marketplace_type: 'buyer',  // Default to buyer marketplace
    consumer_price_per_kg: '',
    consumer_max_order_kg: '',
    consumer_min_order_kg: '1',
    consumer_delivery_available: true,
    consumer_pickup_available: true,
    // Consumer delivery specific fields
    delivery_fee: 0,
    delivery_time_slots: 'morning,evening',
    delivery_days: 'daily'
  });
  
  const [responseForm, setResponseForm] = useState({
    response_type: 'accept',
    counter_price_per_quintal: '',
    counter_quantity_quintals: '',
    message: ''
  });

  // Conversion utilities
  const kgToQuintals = (kg: number): number => kg / 100;
  const quintalsToKg = (quintals: number): number => quintals * 100;
  const formatQuantity = (quintals: number): string => `${quintals.toLocaleString()} quintals`;
  const formatPrice = (pricePerQuintal: number): string => `${formatCurrency(pricePerQuintal)}/quintal`;

  // Marketplace separation utility
  const separateListingsByMarketplace = (allListings: CropListing[]) => {
    const buyer = allListings.filter(listing => listing.marketplace_type === 'buyer');
    const consumer = allListings.filter(listing => listing.marketplace_type === 'consumer');
    setBuyerListings(buyer);
    setConsumerListings(consumer);
    console.log(`📊 Separated listings: ${buyer.length} buyer, ${consumer.length} consumer`);
  };

  const getCurrentMarketplaceListings = (): CropListing[] => {
    return marketplaceTab === 'buyer' ? buyerListings : consumerListings;
  };

  // 🔌 WebSocket Connection for Real-Time Notifications
  // Disable if userId is empty to prevent connection storms
  const { isConnected, isReconnecting } = useMarketConnectWebSocket({
    userId: userId || 'none', // Provide fallback to prevent empty string issues
    onNewBid: (data) => {
      console.log('🔔 New bid received!', data);
      fetchBids();
      setSuccessMessage(`New bid of ₹${data.offered_price}/quintal from ${data.buyer_name} on ${data.listing_title}`);
      setTimeout(() => setSuccessMessage(''), 5000);
    },
    onBidUpdated: (data) => {
      console.log('📝 Bid updated!', data);
      fetchBids();
      setSuccessMessage(`${data.buyer_name} updated their bid: ${data.changes_summary}`);
      setTimeout(() => setSuccessMessage(''), 7000);
    },
    onBidWithdrawn: (data) => {
      console.log('🗑️ Bid withdrawn!', data);
      fetchBids();
      setSuccessMessage(`${data.buyer_name} withdrew their bid of ₹${data.withdrawn_price}/quintal`);
      setTimeout(() => setSuccessMessage(''), 5000);
    },
    onCounterAccepted: (data) => {
      console.log('✅ Counter offer accepted!', data);
      fetchBids();
      fetchListings(); // Refresh to update sold quantities
      setSuccessMessage(`🎉 ${data.buyer_name} accepted your counter offer! Deal closed at ₹${data.agreed_price}/quintal`);
      setTimeout(() => setSuccessMessage(''), 7000);
    },
    onCounterRejected: (data) => {
      console.log('❌ Counter offer rejected!', data);
      fetchBids();
      setSuccessMessage(`${data.buyer_name} rejected your counter offer of ₹${data.rejected_price}/quintal`);
      setTimeout(() => setSuccessMessage(''), 5000);
    },
    onBuyerCounterCounter: (data) => {
      console.log('🔄 Buyer made counter offer!', data);
      fetchBids();
      setSuccessMessage(`${data.buyer_name} countered your ₹${data.your_offer_price}/quintal with ₹${data.buyer_counter_price}/quintal`);
      setTimeout(() => setSuccessMessage(''), 7000);
    },
    onBidStatusUpdate: (data) => {
      console.log('📬 Bid status updated!', data);
      fetchBids();
      const statusText = data.status === 'accepted' ? '✅ accepted' : data.status === 'rejected' ? '❌ rejected' : '🔄 counter-offered';
      setSuccessMessage(`Your bid was ${statusText} by farmer`);
      setTimeout(() => setSuccessMessage(''), 5000);
    },
    onConnect: () => {
      console.log('✅ Real-time notifications enabled');
    },
    onDisconnect: () => {
      console.log('🔌 Real-time notifications disconnected');
    },
    onError: (error) => {
      console.error('❌ WebSocket error:', error);
    },
    autoReconnect: true,
    reconnectInterval: 3000,
    maxReconnectAttempts: 10,
  });

  // Auth helpers
  const getAuthToken = (): string | null => {
    try {
      if (typeof window === 'undefined') return null;
      
      // Get tab ID for sessionStorage isolation
      let tabId = sessionStorage.getItem('_agri_tab_id');
      if (!tabId) {
        tabId = `tab_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        sessionStorage.setItem('_agri_tab_id', tabId);
      }

      // Try tab-isolated key first
      let token = sessionStorage.getItem(`access_token__${tabId}`);
      
      // Fallback to standard sessionStorage key
      if (!token) {
        token = sessionStorage.getItem('access_token');
      }

      if (token) {
        return token.startsWith('Bearer ') ? token : `Bearer ${token}`;
      }

      // Try user object in sessionStorage
      const userStr = sessionStorage.getItem(`user__${tabId}`);
      if (userStr) {
        try {
          const user = JSON.parse(userStr);
          if (user?.access_token) {
            const t = user.access_token;
            return t.startsWith('Bearer ') ? t : `Bearer ${t}`;
          }
        } catch {}
      }

      return null;
    } catch (e) {
      console.error('❌ [CropBidding] Error retrieving token:', e);
      return null;
    }
  };

  const withAuth = (init?: RequestInit): RequestInit => {
    const token = getAuthToken();
    const headers = new Headers(init?.headers || {});
    if (token) headers.set('Authorization', token);
    return {
      ...init,
      headers,
      credentials: 'include' // support cookie/session-based auth too
    };
  };

  // API Functions
  const fetchAnalytics = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/analytics/dashboard`, withAuth());
      if (!response.ok) throw new Error('Failed to fetch analytics');
      
      const data = await response.json();
      setAnalytics(data);
      console.log('✅ Analytics loaded:', data);
    } catch (err) {
      console.error('Failed to fetch analytics:', err);
    }
  };
  
  const fetchListings = async () => {
    setIsLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (listingFilters.status) params.append('status_filter', listingFilters.status);
      
      const response = await fetch(`${API_BASE_URL}/listings?${params}`, withAuth());
      if (!response.ok) throw new Error('Failed to fetch listings');
      
      const data = await response.json();
      setListings(data);
      
      // Separate listings by marketplace type for improved organization
      separateListingsByMarketplace(data);
      
      console.log('✅ Listings loaded:', data.length, 'listings');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch listings');
    } finally {
      setIsLoading(false);
    }
  };
  
  const fetchBids = React.useCallback(async () => {
    console.log('🔄 fetchBids() called - refreshing bids list');
    setIsLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      // Access bidFilters directly from closure - no dependency needed
      if (bidFilters.status) params.append('status_filter', bidFilters.status);
      
      const response = await fetch(`${API_BASE_URL}/bids?${params}`, withAuth());
      if (!response.ok) throw new Error('Failed to fetch bids');
      
      const data = await response.json();
      setBids(data);
      console.log('✅ Bids loaded:', data.length, 'bids - STATE UPDATED');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch bids');
      console.error('❌ fetchBids error:', err);
    } finally {
      setIsLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Empty deps - stable reference
  
  const fetchListingBids = async (listingId: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/listings/${listingId}/bids`, withAuth());
      if (!response.ok) throw new Error('Failed to fetch listing bids');
      
      const data = await response.json();
      setListingBids(prev => ({ ...prev, [listingId]: data }));
    } catch (err) {
      console.error('Failed to fetch listing bids:', err);
    }
  };

  const fetchTransactions = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/transactions`, withAuth());
      if (!response.ok) throw new Error('Failed to fetch transactions');
      
      const data = await response.json();
      setTransactions(data);
      console.log('✅ Transactions loaded:', data.length);
    } catch (err) {
      console.error('Failed to fetch transactions:', err);
    }
  };

  const fetchAvailableVendors = async (serviceType: string, state?: string, city?: string) => {
    try {
      const params = new URLSearchParams();
      params.append('service_type', serviceType);
      if (state) params.append('state', state);
      if (city) params.append('city', city);
      params.append('include_unverified', 'true'); // Include unverified vendors for development
      
      const response = await fetch(`${API_BASE_URL}/vendors/available?${params}`, withAuth());
      if (!response.ok) throw new Error('Failed to fetch vendors');
      
      const data = await response.json();
      setVendors(data);
      console.log('✅ Vendors loaded:', data.length, 'vendors');
      return data;
    } catch (err) {
      console.error('Failed to fetch vendors:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch vendors');
      return [];
    }
  };

  const addVendorService = async (transactionId: string, serviceData: any) => {
    try {
      const response = await fetch(`${API_BASE_URL}/transactions/${transactionId}/vendor-services`, withAuth({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(serviceData)
      }));
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to add vendor service');
      }
      
      const data = await response.json();
      
      // Handle Razorpay payment
      if (data.payment) {
        const options = {
          key: data.payment.key,
          amount: data.payment.amount * 100,
          currency: data.payment.currency,
          name: data.payment.name,
          description: data.payment.description,
          order_id: data.payment.order_id,
          handler: async function(response: any) {
            // Verify payment
            await verifyPayment({
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_signature: response.razorpay_signature
            });
          },
          prefill: data.payment.prefill,
          theme: data.payment.theme
        };
        
        const rzp = new (window as any).Razorpay(options);
        rzp.open();
      }
      
      setSuccessMessage('✅ Vendor service added successfully!');
      setTimeout(() => setSuccessMessage(''), 5000);
      
      // Refresh vendor services for this transaction
      await fetchTransactionVendorServices(transactionId);
      
      return data;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add vendor service');
      throw err;
    }
  };

  const verifyPayment = async (paymentData: any) => {
    try {
      const response = await fetch(`${API_BASE_URL}/verify-payment`, withAuth({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(paymentData)
      }));
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Payment verification failed');
      }
      
      setSuccessMessage('✅ Payment verified successfully!');
      setTimeout(() => setSuccessMessage(''), 5000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment verification failed');
    }
  };

  const fetchTransactionVendorServices = async (transactionId: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/transactions/${transactionId}/vendor-services`, withAuth());
      if (!response.ok) throw new Error('Failed to fetch vendor services');
      
      const data = await response.json();
      setVendorServices(prev => ({ ...prev, [transactionId]: data }));
      console.log('✅ Vendor services loaded:', data.length, 'services');
    } catch (err) {
      console.error('Failed to fetch vendor services:', err);
    }
  };

  const submitRating = async () => {
    if (!selectedTransaction) return;
    
    try {
      setIsSubmittingRating(true);
      const token = getAuthToken();
      if (!token) {
        console.error('❌ [CropBidding] No token found in sessionStorage');
        setError('Please login again');
        setTimeout(() => setError(''), 5000);
        setIsSubmittingRating(false);
        return;
      }
      console.log('✅ [CropBidding] Rating token found:', token ? '✓' : '✗');
      
      const response = await fetch(`${API_BASE_URL}/transactions/${selectedTransaction.id}/rate`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          rating: ratingData.rating,
          feedback: ratingData.feedback || undefined
        })
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to submit rating');
      }
      
      const result = await response.json();
      
      // Show sentiment analysis if available
      if (result.sentiment_analysis) {
        const sentiment = result.sentiment_analysis;
        console.log(`📊 Sentiment Analysis: ${sentiment.sentiment} (${(sentiment.compound_score * 100).toFixed(0)}% confidence)`);
      }
      
      setSuccessMessage(`✅ Rating submitted successfully! Thank you for your feedback.`);
      setTimeout(() => setSuccessMessage(''), 5000);
      
      // Refresh transactions to show updated rating
      await fetchTransactions();
      
      // Close modal and reset state
      setShowRatingModal(false);
      setSelectedTransaction(null);
      setRatingData({ rating: 5, feedback: '' });
      setHoveredRating(0);
      
    } catch (error: any) {
      console.error('Error submitting rating:', error);
      setError(error.message || 'Failed to submit rating');
      setTimeout(() => setError(''), 5000);
    } finally {
      setIsSubmittingRating(false);
    }
  };
  
  const createListing = async () => {
    setIsLoading(true);
    setCreateModalError('');
    
    // Validate minimum order quantity vs available quantity (only for buyer marketplace)
    if (listingForm.marketplace_type === 'buyer') {
      const availableQty = parseFloat(listingForm.quantity_available_quintals);
      const minOrderQty = parseFloat(listingForm.min_order_quantity_quintals);
      
      if (minOrderQty > availableQty) {
        setCreateModalError(`⚠️ Warning: Minimum order quantity (${minOrderQty.toLocaleString()} quintals) is greater than available quantity (${availableQty.toLocaleString()} quintals). Buyers won't be able to place bids. Consider reducing the minimum order quantity.`);
        setIsLoading(false);
        return;
      }
    }
    
    try {
      // Build listing data conditionally based on marketplace type
      const baseListingData = {
        crop_type: listingForm.crop_type,
        title: listingForm.title,
        quality_grade: listingForm.quality_grade,
        is_price_negotiable: listingForm.is_price_negotiable,
        pickup_location: listingForm.pickup_location,
        delivery_radius_km: listingForm.delivery_radius_km,
        available_from_date: listingForm.available_from_date,
        marketplace_type: listingForm.marketplace_type,
        // Storage job link (if selected from storage facility)
        storage_job_id: listingForm.storage_job_id || null,
        // Optional fields
        variety: listingForm.variety || null,
        quality_description: listingForm.quality_description || null,
        available_until_date: listingForm.available_until_date || null,
        harvest_date: listingForm.harvest_date || null,
        description: listingForm.description || null,
        preferred_payment_terms: listingForm.preferred_payment_terms || null,
        photos: listingForm.photos.length > 0 ? listingForm.photos : null,
        pickup_latitude: listingForm.pickup_latitude ? parseFloat(listingForm.pickup_latitude) : null,
        pickup_longitude: listingForm.pickup_longitude ? parseFloat(listingForm.pickup_longitude) : null,
      };

      let listingData;
      
      if (listingForm.marketplace_type === 'consumer') {
        // Consumer marketplace data - include delivery fields
        listingData = {
          ...baseListingData,
          // Consumer-specific fields
          consumer_price_per_kg: parseFloat(listingForm.consumer_price_per_kg),
          consumer_max_order_kg: listingForm.consumer_max_order_kg ? parseFloat(listingForm.consumer_max_order_kg) : null,
          consumer_min_order_kg: listingForm.consumer_min_order_kg ? parseFloat(listingForm.consumer_min_order_kg) : null,
          consumer_delivery_available: listingForm.consumer_delivery_available,
          consumer_pickup_available: listingForm.consumer_pickup_available,
          // Consumer delivery fields - using database field names
          delivery_fee: listingForm.delivery_fee || 0,
          delivery_time_slots: listingForm.delivery_time_slots,
          delivery_days: listingForm.delivery_days
        };
      } else {
        // Buyer marketplace data - exclude delivery fields to prevent backend errors
        listingData = {
          ...baseListingData,
          quantity_available_quintals: parseFloat(listingForm.quantity_available_quintals),
          base_price_per_quintal: parseFloat(listingForm.base_price_per_quintal),
          min_order_quantity_quintals: parseFloat(listingForm.min_order_quantity_quintals),
          max_order_quantity_quintals: listingForm.max_order_quantity_quintals ? parseFloat(listingForm.max_order_quantity_quintals) : null,
          min_acceptable_price_per_quintal: listingForm.min_acceptable_price_per_quintal ? parseFloat(listingForm.min_acceptable_price_per_quintal) : null,
        };
      }
      
      // Debug logging
      console.log('Sending listing data:', JSON.stringify(listingData, null, 2));
      
      const response = await fetch(`${API_BASE_URL}/listings`, withAuth({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(listingData)
      }));
      
      if (!response.ok) {
        const errorData = await response.json();
        console.error('Backend validation error:', errorData);
        throw new Error(errorData.detail || JSON.stringify(errorData) || 'Failed to create listing');
      }
      
      setShowCreateModal(false);
      resetListingForm();
      
      // Refresh data
      fetchListings();
      fetchAnalytics();
      
      // Show success message
      setError('');
      setSuccessMessage('🎉 Crop listing created successfully!');
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      setSuccessMessage('');
      setCreateModalError(err instanceof Error ? err.message : 'Failed to create listing');
    } finally {
      setIsLoading(false);
    }
  };
  
  const updateListing = async () => {
    if (!selectedListing) return;
    
    setIsLoading(true);
    setUpdateModalError('');
    
    // Validate minimum order quantity vs available quantity
    const availableQty = parseFloat(listingForm.quantity_available_quintals);
    const minOrderQty = parseFloat(listingForm.min_order_quantity_quintals);
    
    if (minOrderQty > availableQty) {
      setUpdateModalError(`⚠️ Warning: Minimum order quantity (${minOrderQty.toLocaleString()} quintals) is greater than available quantity (${availableQty.toLocaleString()} quintals). Buyers won't be able to place bids. Consider reducing the minimum order quantity.`);
      setIsLoading(false);
      return;
    }
    
    try {
      // Build update data conditionally based on marketplace type
      let updateData;
      
      if (listingForm.marketplace_type === 'consumer') {
        // Consumer marketplace update data - simplified
        updateData = {
          crop_type: listingForm.crop_type,
          variety: listingForm.variety || undefined,
          quality_grade: listingForm.quality_grade,
          title: listingForm.title,
          description: listingForm.description || undefined,
          pickup_location: listingForm.pickup_location,
          available_from_date: listingForm.available_from_date,
          available_until_date: listingForm.available_until_date || undefined,
          is_price_negotiable: listingForm.is_price_negotiable,
          // Consumer-specific fields only
          consumer_price_per_kg: parseFloat(listingForm.consumer_price_per_kg),
          consumer_max_order_kg: listingForm.consumer_max_order_kg ? parseFloat(listingForm.consumer_max_order_kg) : undefined,
          consumer_min_order_kg: listingForm.consumer_min_order_kg ? parseFloat(listingForm.consumer_min_order_kg) : undefined,
          // Delivery options - using database field names
          delivery_fee: listingForm.delivery_fee || 0,
          delivery_time_slots: listingForm.delivery_time_slots,
          delivery_days: listingForm.delivery_days
        };
      } else {
        // Buyer marketplace update data - exclude delivery fields
        updateData = {
          crop_type: listingForm.crop_type,
          variety: listingForm.variety || undefined,
          quantity_available_quintals: parseFloat(listingForm.quantity_available_quintals),
          quality_grade: listingForm.quality_grade,
          quality_description: listingForm.quality_description || undefined,
          base_price_per_quintal: parseFloat(listingForm.base_price_per_quintal),
          min_acceptable_price_per_quintal: listingForm.min_acceptable_price_per_quintal ? parseFloat(listingForm.min_acceptable_price_per_quintal) : undefined,
          is_price_negotiable: listingForm.is_price_negotiable,
          pickup_location: listingForm.pickup_location,
          pickup_latitude: listingForm.pickup_latitude ? parseFloat(listingForm.pickup_latitude) : undefined,
          pickup_longitude: listingForm.pickup_longitude ? parseFloat(listingForm.pickup_longitude) : undefined,
          delivery_radius_km: listingForm.delivery_radius_km,
          available_from_date: listingForm.available_from_date,
          available_until_date: listingForm.available_until_date || undefined,
          harvest_date: listingForm.harvest_date || undefined,
          title: listingForm.title,
          description: listingForm.description || undefined,
          min_order_quantity_quintals: parseFloat(listingForm.min_order_quantity_quintals),
          max_order_quantity_quintals: listingForm.max_order_quantity_quintals ? parseFloat(listingForm.max_order_quantity_quintals) : undefined,
          preferred_payment_terms: listingForm.preferred_payment_terms || undefined,
          photos: listingForm.photos.length > 0 ? listingForm.photos : undefined,
          marketplace_type: listingForm.marketplace_type
        };
      }
      
      const response = await fetch(`${API_BASE_URL}/listings/${selectedListing.id}`, withAuth({
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updateData)
      }));
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to update listing');
      }
      
      const responseData = await response.json();
      
      setShowUpdateModal(false);
      
      // Refresh data
      fetchListings();
      fetchAnalytics();
      
      // Show success message (with validation warning if applicable)
      setError('');
      if (responseData.needs_attention) {
        setSuccessMessage(`✅ Listing updated! ${responseData.warning}`);
        setTimeout(() => setSuccessMessage(''), 7000); // Longer display for warning
      } else {
        setSuccessMessage('✅ Listing updated successfully!');
        setTimeout(() => setSuccessMessage(''), 3000);
      }
    } catch (err) {
      setSuccessMessage('');
      setUpdateModalError(err instanceof Error ? err.message : 'Failed to update listing');
    } finally {
      setIsLoading(false);
    }
  };
  
  const respondToBid = async () => {
    if (!selectedBid) return;
    
    setIsLoading(true);
    setResponseModalError('');
    try {
      // Clean the data based on response type
      const cleanedData: any = {
        response_type: responseForm.response_type,
        message: responseForm.message || null
      };
      
      // Only include counter offer fields if response type is 'counter'
      if (responseForm.response_type === 'counter') {
        if (responseForm.counter_price_per_quintal) {
          cleanedData.counter_price_per_quintal = parseFloat(responseForm.counter_price_per_quintal);
        }
        if (responseForm.counter_quantity_quintals) {
          cleanedData.counter_quantity_quintals = parseFloat(responseForm.counter_quantity_quintals);
        }
      }
      
      console.log('Sending bid response data:', JSON.stringify(cleanedData, null, 2));
      
      const response = await fetch(`${API_BASE_URL}/bids/${selectedBid.id}/respond`, withAuth({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cleanedData)
      }));
      
      if (!response.ok) {
        const errorData = await response.json();
        console.error('Backend bid response error:', errorData);
        throw new Error(errorData.detail || JSON.stringify(errorData) || 'Failed to respond to bid');
      }
      
      setShowResponseModal(false);
      setResponseForm({
        response_type: 'accept',
        counter_price_per_quintal: '',
        counter_quantity_quintals: '',
        message: ''
      });
      
      // Refresh data
      fetchBids();
      fetchListings();
      fetchAnalytics();
      
      // Show success message
      setError('');
      setSuccessMessage('📝 Response sent successfully!');
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      setSuccessMessage('');
      setResponseModalError(err instanceof Error ? err.message : 'Failed to respond to bid');
    } finally {
      setIsLoading(false);
    }
  };

  // Cancel listing function
  const cancelListing = async () => {
    if (!listingToCancel) return;
    
    setCancelLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/listings/${listingToCancel.id}`, withAuth({
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'cancelled' })
      }));
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to cancel listing');
      }
      
      // Update the listing in local state
      setListings(prevListings => 
        prevListings.map(listing => 
          listing.id === listingToCancel.id 
            ? { ...listing, status: 'cancelled' }
            : listing
        )
      );
      
      // Close modal and reset state
      setShowCancelModal(false);
      setListingToCancel(null);
      
      // Show success message
      setSuccessMessage('Listing cancelled successfully');
      setTimeout(() => setSuccessMessage(''), 3000);
      
      // Refresh data
      fetchAnalytics();
      
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to cancel listing');
      setTimeout(() => setError(''), 5000);
    } finally {
      setCancelLoading(false);
    }
  };

  // Modal helper functions
  const closeCreateModal = () => {
    setShowCreateModal(false);
    setCreateModalError('');
  };

  const closeUpdateModal = () => {
    setShowUpdateModal(false);
    setUpdateModalError('');
  };

  const closeResponseModal = () => {
    setShowResponseModal(false);
    setResponseModalError('');
  };

  // Utility functions
  const formatCurrency = (amount: number) => `₹${amount.toLocaleString('en-IN')}`;
  const formatDate = (dateString: string) => new Date(dateString).toLocaleDateString('en-IN');
  const formatDateTime = (dateString: string) => new Date(dateString).toLocaleString('en-IN');
  
  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'active': return 'text-green-600 bg-green-100';
      case 'partially_sold': return 'text-amber-600 bg-amber-100';
      case 'sold': return 'text-blue-600 bg-blue-100';
      case 'expired': return 'text-orange-600 bg-orange-100';
      case 'cancelled': return 'text-red-600 bg-red-100';
      case 'pending': return 'text-yellow-600 bg-yellow-100';
      case 'accepted': return 'text-green-600 bg-green-100';
      case 'rejected': return 'text-red-600 bg-red-100';
      case 'counter_offered': return 'text-blue-600 bg-blue-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getTransactionStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'completed': return 'text-green-600 bg-green-100';
      case 'in_progress': return 'text-blue-600 bg-blue-100';
      case 'confirmed': return 'text-emerald-600 bg-emerald-100';
      case 'cancelled': return 'text-red-600 bg-red-100';
      case 'disputed': return 'text-orange-600 bg-orange-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };
  
  const resetListingForm = () => {
    setListingForm({
      crop_type: '',
      variety: '',
      storage_job_id: undefined,
      quantity_available_quintals: '',
      quality_grade: 'premium',
      quality_description: '',
      base_price_per_quintal: '',
      min_acceptable_price_per_quintal: '',
      is_price_negotiable: true,
      pickup_location: '',
      pickup_latitude: '',
      pickup_longitude: '',
      delivery_radius_km: 10,
      available_from_date: '',
      available_until_date: '',
      harvest_date: '',
      title: '',
      description: '',
      min_order_quantity_quintals: '',
      max_order_quantity_quintals: '',
      preferred_payment_terms: 'advance_partial',
      photos: [] as string[],
      // Marketplace type and consumer-specific fields
      marketplace_type: 'buyer',  // Default to buyer marketplace
      consumer_price_per_kg: '',
      consumer_max_order_kg: '',
      consumer_min_order_kg: '1',
      consumer_delivery_available: true,
      consumer_pickup_available: true,
      // Consumer delivery specific fields
      delivery_fee: 0,
      delivery_time_slots: 'morning,evening',
      delivery_days: 'daily'
    });
  };

  // Load data on component mount and tab change
  useEffect(() => {
    fetchAnalytics();
    fetchListings();
    fetchBids();
  }, []);
  
  useEffect(() => {
    if (activeTab === 'listings') {
      fetchListings();
    } else if (activeTab === 'bids') {
      fetchBids();
    }
  }, [activeTab, listingFilters, bidFilters]);

  // Handle recommended prices from price recommendation modal
  useEffect(() => {
    if (recommendedPrices) {
      console.log('✅ Received recommended prices:', recommendedPrices);
      
      // Update listing form with recommended prices
      setListingForm(prev => ({
        ...prev,
        base_price_per_quintal: recommendedPrices.basePrice.toString(),
        min_acceptable_price_per_quintal: recommendedPrices.minPrice.toString(),
      }));
      
      // Open create listing modal
      setShowCreateModal(true);
      setActiveTab('listings'); // Switch to listings tab
      
      // Show success message
      setSuccessMessage(`✅ AI recommended prices applied! Base: ₹${recommendedPrices.basePrice.toLocaleString()}, Min: ₹${recommendedPrices.minPrice.toLocaleString()}`);
      setTimeout(() => setSuccessMessage(''), 5000);
    }
  }, [recommendedPrices]);

  // Load vendor services when transactions are fetched
  useEffect(() => {
    if (transactions.length > 0) {
      transactions.forEach(transaction => {
        fetchTransactionVendorServices(transaction.id);
      });
    }
  }, [transactions]);

  return (
    <div>
      {/* Real-time Connection Status Indicator */}
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          {isConnected ? (
            <>
              <Wifi className="w-4 h-4 text-green-500" />
              <span className="text-sm text-green-600">Real-time updates active</span>
            </>
          ) : isReconnecting ? (
            <>
              <WifiOff className="w-4 h-4 text-yellow-500 animate-pulse" />
              <span className="text-sm text-yellow-600">Reconnecting...</span>
            </>
          ) : (
            <>
              <WifiOff className="w-4 h-4 text-gray-400" />
              <span className="text-sm text-gray-500">Offline</span>
            </>
          )}
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="mb-6">
        <div className="flex space-x-4 border-b">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`px-4 py-2 text-sm font-semibold border-b-2 transition-colors ${
              activeTab === 'dashboard'
                ? 'border-primary text-primary'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <BarChart3 className="w-6 h-6 text-primary inline mr-2" />
            Dashboard
          </button>
          <button
            onClick={() => setActiveTab('listings')}
            className={`px-4 py-2 text-sm font-semibold border-b-2 transition-colors ${
              activeTab === 'listings'
                ? 'border-primary text-primary'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <Package className="w-6 h-6 text-primary inline mr-2" />
            My Listings
          </button>
          <button
            onClick={() => setActiveTab('bids')}
            className={`px-4 py-2 text-sm font-semibold border-b-2 transition-colors ${
              activeTab === 'bids'
                ? 'border-primary text-primary'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <MessageCircle className="w-6 h-6 text-primary inline mr-2" />
            Incoming Bids
          </button>
          <button
            onClick={() => {
              setActiveTab('transactions');
              fetchTransactions();
            }}
            className={`px-4 py-2 text-sm font-semibold border-b-2 transition-colors ${
              activeTab === 'transactions'
                ? 'border-primary text-primary'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <ShoppingCart className="w-6 h-6 text-primary inline mr-2" />
            Sales History
          </button>
          <div className="flex-1"></div>
          </div>
        </div>

      {/* Error Messages */}
      {error && (
        <div className="mb-6">
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex items-center">
              <AlertTriangle className="w-6 h-6 text-red-600 mr-3" />
              <div>
                <p className="text-red-800 font-semibold">Error</p>
                <p className="text-red-700 text-sm">{error}</p>
              </div>
              <button 
                onClick={() => setError('')}
                className="ml-auto p-1 text-red-400 hover:text-red-600"
              >
                <XCircle className="w-6 h-6" />
              </button>
            </div>
          </div>
        </div>
      )}

      {successMessage && (
        <div className="mb-6">
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="flex items-center">
              <CheckCircle className="w-6 h-6 text-green-600 mr-3" />
              <div>
                <p className="text-green-800 font-semibold">Success!</p>
                <p className="text-green-700 text-sm">{successMessage}</p>
              </div>
              <button 
                onClick={() => setSuccessMessage('')}
                className="ml-auto p-1 text-green-400 hover:text-green-600"
              >
                <XCircle className="w-6 h-6" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main>
        <div>
          {/* Analytics Dashboard */}
          {activeTab === 'dashboard' && analytics && (
            <div className="space-y-8">
              {/* Key Metrics */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="agri-card">
                  <div className="p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex-shrink-0">
                        <Package className="w-6 h-6 text-primary" />
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium text-gray-600 mb-1">Active Listings</p>
                        <p className="text-3xl font-bold text-gray-900">
                          {analytics?.active_listings || 0}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="agri-card">
                  <div className="p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex-shrink-0">
                        <Clock className="w-6 h-6 text-primary" />
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium text-gray-600 mb-1">Pending Bids</p>
                        <p className="text-3xl font-bold text-gray-900">
                          {analytics?.pending_bids || 0}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="agri-card">
                  <div className="p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex-shrink-0">
                        <TrendingUp className="w-6 h-6 text-primary" />
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium text-gray-600 mb-1">Conversion Rate</p>
                        <p className="text-3xl font-bold text-gray-900">
                          {(analytics?.conversion_rate_percentage || 0).toFixed(1)}%
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="agri-card">
                  <div className="p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex-shrink-0">
                        <IndianRupee className="w-6 h-6 text-primary" />
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium text-gray-600 mb-1">Total Revenue</p>
                        <p className="text-2xl font-bold text-gray-900">
                          {formatCurrency(analytics?.total_revenue || 0)}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Detailed Stats */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="agri-card">
                  <h4 className="text-2xl font-bold text-gray-900 mb-6 flex items-center">
                    <BarChart3 className="w-6 h-6 text-primary mr-2" />
                    Marketplace Performance
                  </h4>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">Total Listings:</span>
                      <span className="font-medium">{analytics?.total_listings || 0}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">Total Views:</span>
                      <span className="font-medium">{(analytics?.total_views || 0).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">Total Bids:</span>
                      <span className="font-medium">{analytics?.total_bids || 0}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">Accepted Bids:</span>
                      <span className="font-medium text-green-600">{analytics?.accepted_bids || 0}</span>
                    </div>
                  </div>
                </div>

                <div className="bg-white shadow-lg rounded-2xl p-6 border border-emerald-200">
                  <h4 className="text-lg font-semibold text-gray-900 mb-6 flex items-center">
                    <DollarSign className="h-5 w-5 mr-2 text-emerald-600" />
                    Sales Summary
                  </h4>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">Completed Sales:</span>
                      <span className="font-medium">{analytics?.completed_sales || 0}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">Average Sale Price:</span>
                      <span className="font-medium">{formatCurrency(analytics?.average_sale_price || 0)}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">Success Rate:</span>
                      <span className="font-medium">{(analytics?.conversion_rate_percentage || 0).toFixed(1)}%</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Listings Management */}
          {activeTab === 'listings' && (
            <div className="space-y-6">
              {/* Marketplace Type Tabs */}
              <div className="agri-card overflow-visible">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center">
                    <Package className="w-6 h-6 text-primary mr-3" />
                    <h3 className="text-2xl font-bold text-gray-900">My Listings</h3>
                  </div>
                  <button
                    onClick={() => setShowCreateModal(true)}
                    className="px-4 py-2 text-sm font-medium bg-primary text-white hover:bg-primary/90 rounded-lg transition-colors"
                  >
                    <Plus className="w-4 h-4 mr-2 inline" />
                    New Listing
                  </button>
                </div>
                
                {/* Marketplace Type Selection */}
                <div className="flex space-x-4 mb-6">
                  <button
                    onClick={() => setMarketplaceTab('buyer')}
                    className={`px-4 py-2 text-sm font-semibold border-b-2 transition-colors ${
                      marketplaceTab === 'buyer'
                        ? 'border-primary text-primary'
                        : 'border-transparent text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    <ShoppingCart className="w-5 h-5 inline mr-2" />
                    Buyer Market ({buyerListings.length})
                  </button>
                  <button
                    onClick={() => setMarketplaceTab('consumer')}
                    className={`px-4 py-2 text-sm font-semibold border-b-2 transition-colors ${
                      marketplaceTab === 'consumer'
                        ? 'border-primary text-primary'
                        : 'border-transparent text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    <Users className="w-5 h-5 inline mr-2" />
                    Consumer Market ({consumerListings.length})
                  </button>
                </div>
              </div>
              {/* Filters */}
              <div className="agri-card overflow-visible">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center">
                    <Filter className="w-6 h-6 text-primary mr-3" />
                    <h3 className="text-2xl font-bold text-gray-900">
                      Filter {marketplaceTab === 'buyer' ? 'Buyer' : 'Consumer'} Listings
                    </h3>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 overflow-visible">
                  <div className="overflow-visible">
                    <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                    <CustomDropdown
                      value={listingFilters.status}
                      onChange={(value) => setListingFilters({...listingFilters, status: value})}
                      options={[
                        { value: "", label: "All Status" },
                        { value: "active", label: "Active" },
                        { value: "sold", label: "Sold" },
                        { value: "expired", label: "Expired" },
                        { value: "cancelled", label: "Cancelled" }
                      ]}
                      placeholder="Select Status"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Crop Type</label>
                    <input
                      type="text"
                      placeholder="Search crop type..."
                      value={listingFilters.crop_type}
                      onChange={(e) => setListingFilters({...listingFilters, crop_type: e.target.value})}
                      className="w-full px-4 py-3 bg-white border border-emerald-300 rounded-xl shadow-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Sort By</label>
                    <CustomDropdown
                      value={listingFilters.sort_by}
                      onChange={(value) => setListingFilters({...listingFilters, sort_by: value})}
                      options={[
                        { value: "created_at", label: "Newest First" },
                        { value: "base_price_per_quintal", label: "Price: High to Low" },
                        { value: "view_count", label: "Most Views" },
                        { value: "bid_count", label: "Most Bids" }
                      ]}
                      placeholder="Select Sort Order"
                    />
                  </div>
                  <div className="flex items-end">
                    <button
                      onClick={() => setListingFilters({ status: '', crop_type: '', sort_by: 'created_at' })}
                      className="w-full px-4 py-3 text-sm font-medium text-gray-600 hover:text-gray-700 hover:bg-gray-100 rounded-xl transition-colors border border-gray-300"
                    >
                      Reset Filters
                    </button>
                  </div>
                </div>
              </div>

              {/* Listings Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {isLoading ? (
                  <div className="col-span-3 flex flex-col items-center justify-center py-16">
                    <div className="relative">
                      <div className="animate-spin rounded-full h-16 w-16 border-4 border-emerald-200"></div>
                      <div className="animate-spin rounded-full h-16 w-16 border-4 border-emerald-500 border-t-transparent absolute top-0 left-0"></div>
                    </div>
                    <p className="mt-4 text-emerald-600 font-medium">🌱 Loading your crop listings...</p>
                  </div>
                ) : getCurrentMarketplaceListings().length === 0 ? (
                  <div className="col-span-3 flex flex-col items-center justify-center py-16 bg-gray-50 rounded-2xl border border-emerald-200">
                    <div className="p-4 bg-gradient-to-br from-emerald-100 to-teal-100 rounded-full mb-6">
                      <Package className="h-12 w-12 text-emerald-600" />
                    </div>
                    <h3 className="text-xl font-semibold text-gray-700 mb-2">
                      No {marketplaceTab === 'buyer' ? 'buyer' : 'consumer'} listings found 🌾
                    </h3>
                    <p className="text-gray-500 text-center max-w-md mb-6">
                      {marketplaceTab === 'buyer' ? 
                        'Start selling to buyers by creating quintal-based listings with bidding.' : 
                        'Start selling directly to consumers with delivery options and per-kg pricing.'
                      }
                    </p>
                    <button
                      onClick={() => setShowCreateModal(true)}
                      className="px-6 py-3 text-sm font-semibold text-white bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 rounded-xl shadow-lg hover:shadow-xl transition-colors duration-200"
                    >
                      <Plus className="h-4 w-4 mr-2 inline" />
                      Create {marketplaceTab === 'buyer' ? 'Buyer' : 'Consumer'} Listing
                    </button>
                  </div>
                ) : (
                  getCurrentMarketplaceListings().map((listing) => (
                    <div key={listing.id} className="group relative bg-white rounded-2xl overflow-hidden border border-emerald-200 shadow-lg hover:shadow-xl transition-shadow duration-200">
                      {/* Status Badge */}
                      <div className="absolute top-4 right-4 z-10">
                        <span className={`px-3 py-1 rounded-full text-xs font-bold ${getStatusColor(listing.status)}`}>
                          {listing.status === 'active' ? '🟢 Active' : 
                           listing.status === 'partially_sold' ? '🟠 Partially Sold' : 
                           listing.status === 'sold' ? '✅ Sold' : 
                           listing.status === 'expired' ? '⏰ Expired' : '❌ Cancelled'}
                        </span>
                      </div>



                      {/* Quality Badge */}
                      <div className="absolute top-4 left-4 z-10">
                        <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                          listing.quality_grade === 'premium' ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-white' :
                          listing.quality_grade === 'grade_a' ? 'bg-gradient-to-r from-blue-400 to-blue-500 text-white' :
                          'bg-gradient-to-r from-gray-400 to-gray-500 text-white'
                        }`}>
                          {listing.quality_grade === 'premium' ? '🏆 Premium' : 
                           listing.quality_grade === 'grade_a' ? '⭐ Grade A' : '📋 Standard'}
                        </span>
                      </div>

                      {/* Marketplace Type Badge */}
                      {listing.marketplace_type === 'consumer' && (
                        <div className="absolute top-4 right-4 z-10">
                          <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-green-500 text-white shadow-md">
                            🛒 Consumer
                          </span>
                        </div>
                      )}

                      {listing.marketplace_type === 'buyer' && (
                        <div className="absolute top-4 right-4 z-10">
                          <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-500 text-white shadow-md">
                            🏪 Buyer Market
                          </span>
                        </div>
                      )}

                      {/* Gradient Overlay */}
                      <div className="absolute top-0 left-0 right-0 h-32 bg-gradient-to-b from-emerald-500/10 to-transparent"></div>
                      
                      <div className="relative p-6">
                        {/* Header */}
                        <div className="mb-4 mt-8">
                          <h4 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-emerald-700 transition-colors">
                            {listing.title}
                          </h4>
                          <div className="flex items-center text-emerald-600 font-medium">
                            <Package className="h-4 w-4 mr-2" />
                            <span>{listing.crop_type}</span>
                            {listing.variety && (
                              <span className="ml-2 px-2 py-1 bg-emerald-100 text-emerald-700 rounded-lg text-sm">
                                {listing.variety}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Price Highlight */}
                        <div className="mb-4 p-4 bg-gradient-to-r from-emerald-50 to-teal-50 rounded-xl border border-emerald-200/50">
                          <div className="flex items-center justify-between">
                            <span className="text-emerald-700 font-medium">Base Price</span>
                            <span className="text-2xl font-bold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
                              {listing.marketplace_type === 'consumer' 
                                ? `${formatCurrency(listing.consumer_price_per_kg || 0)}/kg`
                                : `${formatCurrency(listing.base_price_per_quintal)}/quintal`
                              }
                            </span>
                          </div>
                          {listing.marketplace_type === 'buyer' && listing.min_acceptable_price_per_quintal && (
                            <div className="flex items-center justify-between mt-2 pt-2 border-t border-emerald-200/50">
                              <span className="text-emerald-600 text-sm">Min Price</span>
                              <span className="text-sm font-medium text-emerald-700">
                                {formatCurrency(listing.min_acceptable_price_per_quintal)}/quintal
                              </span>
                            </div>
                          )}
                        </div>
                        
                        {/* Details Grid */}
                        <div className="grid grid-cols-2 gap-3 mb-4 text-sm">
                          <div className="flex items-center text-gray-600">
                            <Package className="h-4 w-4 mr-2 text-emerald-500" />
                            <span className="font-medium">
                              {listing.marketplace_type === 'consumer' 
                                ? `${(Number(listing.quantity_available_quintals) * 100).toLocaleString()} kg available`
                                : `${Number(listing.quantity_available_quintals).toLocaleString()} quintals available`
                              }
                              {listing.status === 'partially_sold' && listing.quantity_sold_quintals > 0 && (
                                <span className="text-amber-600 text-xs ml-1">
                                  ({listing.marketplace_type === 'consumer'
                                    ? `${(Number(listing.quantity_sold_quintals) * 100).toLocaleString()} kg sold`
                                    : `${Number(listing.quantity_sold_quintals).toLocaleString()} quintals sold`
                                  })
                                </span>
                              )}
                            </span>
                          </div>
                          <div className="flex items-center text-gray-600">
                            <ShoppingCart className="h-4 w-4 mr-2 text-blue-500" />
                            <span className="font-medium text-sm">
                              Min Order: {listing.marketplace_type === 'consumer'
                                ? `${Number(listing.consumer_min_order_kg || 1).toLocaleString()} kg`
                                : `${Number(listing.min_order_quantity_quintals).toLocaleString()} quintals`
                              }
                            </span>
                          </div>
                          <div className="flex items-center text-gray-600">
                            <MapPin className="h-4 w-4 mr-2 text-emerald-500" />
                            <span className="truncate">{listing.pickup_location}</span>
                          </div>
                          <div className="flex items-center text-gray-600">
                            <Calendar className="h-4 w-4 mr-2 text-emerald-500" />
                            <span>{formatDate(listing.available_from_date)}</span>
                          </div>
                          <div className="flex items-center text-gray-600">
                            <Hand className="h-4 w-4 mr-2 text-emerald-500" />
                            <span className="text-xs">{listing.is_price_negotiable ? 'Negotiable' : 'Fixed Price'}</span>
                          </div>
                          {listing.marketplace_type === 'consumer' && (
                            <>
                              <div className="flex items-center text-green-600">
                                <ShoppingCart className="h-4 w-4 mr-2 text-green-500" />
                                <span className="font-medium text-sm">
                                  Consumer Marketplace - Direct Sales
                                </span>
                              </div>
                              <div className="flex items-center text-green-600">
                                <IndianRupee className="h-4 w-4 mr-2 text-green-500" />
                                <span className="font-medium text-sm">
                                  Consumer Price: {listing.consumer_price_per_kg ? formatCurrency(listing.consumer_price_per_kg) : '₹0'}/kg
                                </span>
                              </div>
                            </>
                          )}
                        </div>
                        
                        {/* Crop Photos */}
                        {listing.photos && listing.photos.length > 0 && (
                          <div className="mb-4">
                            <div className="flex items-center gap-2 mb-2">
                              <Camera className="h-4 w-4 text-emerald-500" />
                              <span className="text-sm font-medium text-gray-700">Crop Photos</span>
                            </div>
                            <div className="flex gap-2 overflow-x-auto pb-2">
                              {listing.photos.slice(0, 3).map((photo, index) => (
                                <div key={index} className="flex-shrink-0">
                                  <img 
                                    src={`http://localhost:8000${photo}`} 
                                    alt={`Crop photo ${index + 1}`}
                                    className="w-16 h-16 object-cover rounded-lg border border-emerald-200 hover:scale-105 transition-transform cursor-pointer"
                                  />
                                </div>
                              ))}
                              {listing.photos.length > 3 && (
                                <div className="flex-shrink-0 w-16 h-16 bg-emerald-100 rounded-lg border border-emerald-200 flex items-center justify-center">
                                  <span className="text-xs text-emerald-600 font-medium">
                                    +{listing.photos.length - 3}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                        
                        {/* Warning for minimum quantity issue */}
                        {Number(listing.quantity_available_quintals) < Number(listing.min_order_quantity_quintals) && listing.status !== 'sold' && (
                          <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                            <div className="flex items-start justify-between">
                              <div className="flex items-start space-x-2">
                                <AlertTriangle className="h-4 w-4 text-amber-600 mt-0.5 flex-shrink-0" />
                                <div className="text-sm text-amber-800">
                                  <p className="font-medium">⚠️ Buyers Cannot Bid!</p>
                                  <p className="text-xs mt-1">
                                    Available: {listing.marketplace_type === 'consumer'
                                      ? `${(Number(listing.quantity_available_quintals) * 100).toLocaleString()} kg`
                                      : `${Number(listing.quantity_available_quintals).toLocaleString()} quintals`
                                    } • 
                                    Min Order: {listing.marketplace_type === 'consumer'
                                      ? `${Number(listing.consumer_min_order_kg || 1).toLocaleString()} kg`
                                      : `${Number(listing.min_order_quantity_quintals).toLocaleString()} quintals`
                                    }
                                  </p>
                                  <p className="text-xs text-amber-700 mt-1">
                                    Reduce minimum order quantity to allow bidding on remaining stock.
                                  </p>
                                </div>
                              </div>
                              <button
                                onClick={() => {
                                  setSelectedListing(listing);
                                  setListingForm({
                                    crop_type: listing.crop_type,
                                    variety: listing.variety || '',
                                    storage_job_id: undefined,
                                    quantity_available_quintals: listing.quantity_available_quintals.toString(),
                                    quality_grade: listing.quality_grade,
                                    quality_description: listing.quality_description || '',
                                    base_price_per_quintal: listing.base_price_per_quintal.toString(),
                                    min_acceptable_price_per_quintal: listing.min_acceptable_price_per_quintal?.toString() || '',
                                    is_price_negotiable: listing.is_price_negotiable,
                                    pickup_location: listing.pickup_location,
                                    pickup_latitude: listing.pickup_latitude?.toString() || '',
                                    pickup_longitude: listing.pickup_longitude?.toString() || '',
                                    delivery_radius_km: listing.delivery_radius_km,
                                    available_from_date: listing.available_from_date,
                                    available_until_date: listing.available_until_date || '',
                                    harvest_date: listing.harvest_date || '',
                                    title: listing.title,
                                    description: listing.description || '',
                                    min_order_quantity_quintals: listing.min_order_quantity_quintals.toString(),
                                    max_order_quantity_quintals: listing.max_order_quantity_quintals?.toString() || '',
                                    preferred_payment_terms: listing.preferred_payment_terms || 'advance_partial',
                                    photos: listing.photos || [],
                                    // Consumer marketplace fields
                                    marketplace_type: listing.marketplace_type || 'buyer',
                                    consumer_price_per_kg: listing.consumer_price_per_kg?.toString() || '',
                                    consumer_max_order_kg: listing.consumer_max_order_kg?.toString() || '',
                                    consumer_min_order_kg: listing.consumer_min_order_kg?.toString() || '1',
                                    consumer_delivery_available: listing.consumer_delivery_available || false,
                                    consumer_pickup_available: listing.consumer_pickup_available || false,
                                    // Consumer delivery specific fields - using correct field names
                                    delivery_fee: listing.delivery_fee || 0,
                                    delivery_time_slots: listing.delivery_time_slots || 'morning,evening',
                                    delivery_days: listing.delivery_days || 'daily'
                                  });
                                  setShowUpdateModal(true);
                                }}
                                className="px-3 py-1 text-xs font-medium text-amber-700 bg-amber-100 hover:bg-amber-200 rounded-md transition-colors flex items-center space-x-1"
                              >
                                <Edit className="h-3 w-3" />
                                <span>Fix</span>
                              </button>
                            </div>
                          </div>
                        )}

                        {/* Stats */}
                        <div className="flex justify-between items-center pt-4 border-t border-emerald-100">
                          <div className="flex items-center space-x-4 text-sm text-gray-500">
                            <div className="flex items-center">
                              <Eye className="h-4 w-4 mr-1 text-blue-500" />
                              <span>{listing.view_count}</span>
                            </div>
                            <div className="flex items-center">
                              <MessageCircle className="h-4 w-4 mr-1 text-emerald-500" />
                              <span>{listing.bid_count} bids</span>
                            </div>
                          </div>
                          <div className="flex space-x-2">
                            {listing.bid_count > 0 && (
                              <button
                                onClick={() => {
                                  setSelectedListing(listing);
                                  setShowAIRecommendations(true);
                                }}
                                className="p-2 text-purple-600 hover:text-purple-700 hover:bg-purple-50 rounded-lg transition-colors"
                                title="AI Recommendations"
                              >
                                <Sparkles className="h-4 w-4" />
                              </button>
                            )}
                            <button
                              onClick={() => {
                                setSelectedListing(listing);
                                fetchListingBids(listing.id);
                                setShowBidModal(true);
                              }}
                              className="p-2 text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors"
                              title="View Bids"
                            >
                              <MessageCircle className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => {
                                setSelectedListing(listing);
                                setListingForm({
                                  crop_type: listing.crop_type,
                                  variety: listing.variety || '',
                                  storage_job_id: undefined,
                                  quantity_available_quintals: listing.quantity_available_quintals.toString(),
                                  quality_grade: listing.quality_grade,
                                  quality_description: listing.quality_description || '',
                                  base_price_per_quintal: listing.base_price_per_quintal.toString(),
                                  min_acceptable_price_per_quintal: listing.min_acceptable_price_per_quintal?.toString() || '',
                                  is_price_negotiable: listing.is_price_negotiable,
                                  pickup_location: listing.pickup_location,
                                  pickup_latitude: listing.pickup_latitude?.toString() || '',
                                  pickup_longitude: listing.pickup_longitude?.toString() || '',
                                  delivery_radius_km: listing.delivery_radius_km,
                                  available_from_date: listing.available_from_date,
                                  available_until_date: listing.available_until_date || '',
                                  harvest_date: listing.harvest_date || '',
                                  title: listing.title,
                                  description: listing.description || '',
                                  min_order_quantity_quintals: listing.min_order_quantity_quintals.toString(),
                                  max_order_quantity_quintals: listing.max_order_quantity_quintals?.toString() || '',
                                  preferred_payment_terms: listing.preferred_payment_terms || 'advance_partial',
                                  photos: listing.photos || [],
                                  // Consumer marketplace fields
                                  marketplace_type: listing.marketplace_type || 'buyer',
                                  consumer_price_per_kg: listing.consumer_price_per_kg?.toString() || '',
                                  consumer_max_order_kg: listing.consumer_max_order_kg?.toString() || '',
                                  consumer_min_order_kg: listing.consumer_min_order_kg?.toString() || '1',
                                  consumer_delivery_available: listing.consumer_delivery_available || false,
                                  consumer_pickup_available: listing.consumer_pickup_available || false,
                                  // Consumer delivery specific fields - using correct field names
                                  delivery_fee: listing.delivery_fee || 0,
                                  delivery_time_slots: listing.delivery_time_slots || 'morning,evening',
                                  delivery_days: listing.delivery_days || 'daily'
                                });
                                setShowUpdateModal(true);
                              }}
                              className="p-2 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition-colors"
                              title="Edit Listing"
                            >
                              <Edit className="h-4 w-4" />
                            </button>
                            
                            {/* Cancel Button - Only show for active listings */}
                            {listing.status === 'active' && (
                              <button
                                onClick={() => {
                                  setListingToCancel(listing);
                                  setShowCancelModal(true);
                                }}
                                className="p-2 text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
                                title="Cancel Listing"
                              >
                                <Ban className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Bids Management */}
          {activeTab === 'bids' && (
            <div className="space-y-6">
              {/* Filters */}
              <div className="agri-card overflow-visible">
                <div className="flex items-center mb-6">
                  <MessageCircle className="w-6 h-6 text-primary mr-3" />
                  <h3 className="text-2xl font-bold text-gray-900">
                    Incoming Bids
                  </h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 overflow-visible">
                  <div className="overflow-visible">
                    <label className="block text-sm font-medium text-gray-700 mb-2">Bid Status</label>
                    <CustomDropdown
                      value={bidFilters.status}
                      onChange={(value) => setBidFilters({...bidFilters, status: value})}
                      options={[
                        { value: "", label: "All Bids" },
                        { value: "pending", label: "Pending" },
                        { value: "accepted", label: "Accepted" },
                        { value: "rejected", label: "Rejected" },
                        { value: "counter_offered", label: "Counter Offered" },
                        { value: "expired", label: "Expired" }
                      ]}
                      placeholder="Select Bid Status"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Sort By</label>
                    <CustomDropdown
                      value={bidFilters.sort_by}
                      onChange={(value) => setBidFilters({...bidFilters, sort_by: value})}
                      options={[
                        { value: "created_at", label: "Newest First" },
                        { value: "offered_price_per_quintal", label: "Price: High to Low" },
                        { value: "total_bid_amount", label: "Amount: High to Low" }
                      ]}
                      placeholder="Select Sort Order"
                    />
                  </div>
                  <div className="flex items-end">
                    <button
                      onClick={() => setBidFilters({ status: '', sort_by: 'created_at' })}
                      className="w-full px-4 py-3 text-sm font-medium text-gray-600 hover:text-gray-700 hover:bg-gray-100 rounded-xl transition-colors border border-gray-300"
                    >
                      Reset Filters
                    </button>
                  </div>
                </div>
              </div>

              {/* Bids Table */}
              <div className="agri-card overflow-hidden">
                {isLoading ? (
                  <div className="flex flex-col items-center justify-center py-16">
                    <div className="relative">
                      <div className="animate-spin rounded-full h-16 w-16 border-4 border-emerald-200"></div>
                      <div className="animate-spin rounded-full h-16 w-16 border-4 border-emerald-500 border-t-transparent absolute top-0 left-0"></div>
                    </div>
                    <p className="mt-4 text-emerald-600 font-medium">💬 Loading incoming bids...</p>
                  </div>
                ) : bids.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16">
                    <div className="p-4 bg-gradient-to-br from-emerald-100 to-teal-100 rounded-full mb-6">
                      <MessageCircle className="h-12 w-12 text-emerald-600" />
                    </div>
                    <h3 className="text-xl font-semibold text-gray-700 mb-2">No bids yet 💬</h3>
                    <p className="text-gray-500 text-center max-w-md">When buyers place bids on your crop listings, they'll appear here for your review and response.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gradient-to-r from-emerald-50 to-teal-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-emerald-700 uppercase tracking-wider">Crop & Buyer</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-emerald-700 uppercase tracking-wider">Bid Details</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-emerald-700 uppercase tracking-wider">Status</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-emerald-700 uppercase tracking-wider">Valid Until</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-emerald-700 uppercase tracking-wider">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {bids.map((bid) => (
                          <tr key={bid.id} className="hover:bg-emerald-50/50 transition-colors">
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div>
                                <div className="text-sm font-medium text-gray-900">{bid.crop_type}</div>
                                {bid.listing_title && (
                                  <div className="text-sm text-emerald-600 font-medium">{bid.listing_title}</div>
                                )}
                                <div className="text-sm text-gray-500">{bid.buyer_name}</div>
                                <div className="text-xs text-gray-400">{bid.buyer_location}</div>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div>
                                <div className="text-sm font-bold text-gray-900">{formatCurrency(bid.offered_price_per_quintal)}/quintal</div>
                                <div className="text-sm text-gray-500">{bid.quantity_requested_quintals} quintals requested</div>
                                <div className="text-xs font-semibold text-emerald-600">Total: {formatCurrency(bid.total_bid_amount)}</div>
                                <div className="text-xs text-gray-400 mt-1">{bid.payment_terms.replace('_', ' ')}</div>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(bid.status)}`}>
                                {bid.status.replace('_', ' ')}
                              </span>
                              {bid.status === 'counter_offered' && bid.counter_offer_price_per_quintal && (
                                <div className="mt-1 text-xs text-blue-600">
                                  Counter: {formatCurrency(bid.counter_offer_price_per_quintal)}/quintal
                                </div>
                              )}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              <div>{formatDateTime(bid.valid_until)}</div>
                              <div className="text-xs text-gray-400">
                                {new Date(bid.valid_until) > new Date() ? '⏱️ Active' : '⏰ Expired'}
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                              <div className="flex flex-col space-y-2">
                                {bid.status === 'pending' && (
                                  <button
                                    onClick={() => {
                                      setSelectedBid(bid);
                                      setResponseForm({
                                        response_type: 'accept',
                                        counter_price_per_quintal: '',
                                        counter_quantity_quintals: '',
                                        message: ''
                                      });
                                      setShowResponseModal(true);
                                    }}
                                    className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white px-4 py-2 rounded-lg text-sm font-semibold shadow-lg hover:shadow-xl transition-colors duration-200"
                                  >
                                    💬 Respond
                                  </button>
                                )}
                                {bid.status === 'accepted' && (
                                  <span className="text-green-600 font-medium">✅ Accepted</span>
                                )}
                                {bid.status === 'rejected' && (
                                  <span className="text-red-600 font-medium">❌ Rejected</span>
                                )}
                                {bid.status === 'counter_offered' && (
                                  <span className="text-blue-600 font-medium">🔄 Counter Sent</span>
                                )}
                                {bid.status === 'expired' && (
                                  <span className="text-orange-600 font-medium">⏰ Expired</span>
                                )}
                                
                                {/* Contact Buyer Button - Available for all bid statuses */}
                                {bid.buyer_phone && (
                                  <button
                                    onClick={() => {
                                      setContactInfo({
                                        name: bid.buyer_name || 'Buyer',
                                        phone: bid.buyer_phone!,
                                        location: bid.buyer_location,
                                        type: 'buyer',
                                        context: `Bid on ${bid.crop_type} - ${bid.status}`
                                      });
                                      setShowContactModal(true);
                                    }}
                                    className="flex items-center justify-center px-3 py-2 text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors border border-blue-200 hover:border-blue-300"
                                    title={`Contact ${bid.buyer_name}`}
                                  >
                                    <Phone className="h-4 w-4 mr-2" />
                                    <span className="text-sm font-medium">Contact</span>
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Transactions Tab */}
          {activeTab === 'transactions' && (
            <div className="space-y-6">
              <div className="bg-white/90 backdrop-blur-sm shadow-xl rounded-2xl overflow-hidden border border-emerald-200/50">
                <div className="px-6 py-4 bg-gradient-to-r from-emerald-50 to-teal-50 border-b border-emerald-200/50">
                  <div className="flex items-center">
                    <ShoppingCart className="h-6 w-6 text-emerald-600 mr-3" />
                    <h3 className="text-xl font-semibold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
                      Sales History
                    </h3>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  {isLoading ? (
                    <div className="flex flex-col items-center justify-center py-16">
                      <div className="relative mb-4">
                        <div className="animate-spin rounded-full h-16 w-16 border-4 border-emerald-200"></div>
                        <div className="animate-spin rounded-full h-16 w-16 border-4 border-emerald-500 border-t-transparent absolute top-0 left-0"></div>
                      </div>
                      <p className="text-emerald-600 font-medium">Loading transactions...</p>
                    </div>
                  ) : transactions.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-16">
                      <div className="p-4 bg-gradient-to-br from-emerald-100 to-teal-100 rounded-full mb-6">
                        <ShoppingCart className="h-12 w-12 text-emerald-600" />
                      </div>
                      <h3 className="text-xl font-semibold text-gray-700 mb-2">No sales yet</h3>
                      <p className="text-gray-500 text-center max-w-md">
                        Your completed sales will appear here once buyers complete their purchases.
                      </p>
                    </div>
                  ) : (
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gradient-to-r from-emerald-50 to-teal-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-emerald-700 uppercase tracking-wider">Crop & Details</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-emerald-700 uppercase tracking-wider">Buyer Information</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-emerald-700 uppercase tracking-wider">Price & Quantity</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-emerald-700 uppercase tracking-wider">Status</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-emerald-700 uppercase tracking-wider">Date</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-emerald-700 uppercase tracking-wider">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {transactions.map((transaction) => (
                          <React.Fragment key={transaction.id}>
                            <tr className="hover:bg-emerald-50/50 transition-colors">
                              <td className="px-6 py-4 whitespace-nowrap">
                                <div className="flex items-center">
                                  <Package className="h-4 w-4 text-emerald-600 mr-2" />
                                  <div>
                                    <div className="text-sm font-medium text-gray-900">{transaction.crop_type}</div>
                                    {transaction.crop_variety && (
                                      <div className="text-xs text-emerald-600 font-medium">{transaction.crop_variety}</div>
                                    )}
                                  </div>
                                </div>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <div className="bg-emerald-50/50 rounded-lg p-2 border border-emerald-100 space-y-2">
                                  <div className="flex items-center mb-1">
                                    <Users className="h-3 w-3 text-emerald-600 mr-1" />
                                    <div className="text-sm font-semibold text-emerald-800">
                                      {transaction.buyer_name || 'Buyer'}
                                    </div>
                                  </div>
                                  {transaction.buyer_location && (
                                    <div className="flex items-center">
                                      <MapPin className="h-3 w-3 text-emerald-500 mr-1" />
                                      <div className="text-xs text-emerald-700 font-medium">{transaction.buyer_location}</div>
                                    </div>
                                  )}
                                  {transaction.buyer_phone && (
                                    <div className="flex items-center justify-between">
                                      <div className="flex items-center">
                                        <Phone className="h-3 w-3 text-emerald-500 mr-1" />
                                        <div className="text-xs text-emerald-700">{transaction.buyer_phone}</div>
                                      </div>
                                      <button
                                        onClick={() => {
                                          setContactInfo({
                                            name: transaction.buyer_name || 'Buyer',
                                            phone: transaction.buyer_phone!,
                                            location: transaction.buyer_location,
                                            type: 'buyer',
                                            context: `Transaction - ${transaction.crop_type} (${transaction.status})`
                                          });
                                          setShowContactModal(true);
                                        }}
                                        className="px-2 py-1 text-xs text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-md transition-colors border border-blue-200 hover:border-blue-300 font-medium"
                                        title={`Contact ${transaction.buyer_name}`}
                                      >
                                        Call
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <div>
                                  <div className="text-sm font-bold text-gray-900">{formatCurrency(transaction.agreed_price_per_quintal)}/quintal</div>
                                  <div className="text-sm text-gray-500">{transaction.quantity_quintals} quintals</div>
                                  <div className="text-xs font-semibold text-emerald-600">Total: {formatCurrency(transaction.total_amount)}</div>
                                </div>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getTransactionStatusColor(transaction.status)}`}>
                                  {transaction.status.replace('_', ' ')}
                                </span>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                {formatDate(transaction.created_at)}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm">
                                {transaction.status === 'completed' && (
                                  transaction.buyer_rating ? (
                                    <div className="flex items-center space-x-1">
                                      <span className="text-yellow-500">{'★'.repeat(transaction.buyer_rating)}</span>
                                      <span className="text-gray-300">{'★'.repeat(5 - transaction.buyer_rating)}</span>
                                    </div>
                                  ) : (
                                    <button
                                      onClick={() => {
                                        setSelectedTransaction(transaction);
                                        setRatingData({ rating: 5, feedback: '' });
                                        setShowRatingModal(true);
                                      }}
                                      className="inline-flex items-center px-3 py-1.5 bg-gradient-to-r from-yellow-500 to-amber-500 text-white text-xs font-semibold rounded-lg hover:from-yellow-600 hover:to-amber-600 transition-all duration-200 shadow-sm hover:shadow-md"
                                    >
                                      <Star className="h-3 w-3 mr-1" />
                                      Rate Buyer
                                    </button>
                                  )
                                )}
                              </td>
                            </tr>
                            {/* Vendor Services Row */}
                            <tr className="bg-gray-50">
                              <td colSpan={6} className="px-6 py-4">
                                <div className="border-t border-emerald-200 pt-4">
                                  <div className="flex justify-between items-center mb-3">
                                    <h5 className="font-semibold text-gray-800 flex items-center">
                                      <Truck className="h-4 w-4 mr-2 text-blue-600" />
                                      Vendor Services
                                    </h5>
                                    <button
                                      onClick={() => {
                                        setSelectedTransaction(transaction);
                                        setShowVendorModal(true);
                                        // Fetch available vendors for transport
                                        fetchAvailableVendors('transport', transaction.buyer_location?.split(',')[1], transaction.buyer_location?.split(',')[0]);
                                      }}
                                      className="px-4 py-2 bg-blue-500 text-white rounded-lg text-sm hover:bg-blue-600 transition-colors font-medium flex items-center"
                                    >
                                      <Truck className="h-4 w-4 mr-2" />
                                      Book Service
                                    </button>
                                  </div>
                                  
                                  {/* Display existing vendor services */}
                                  {vendorServices[transaction.id]?.length > 0 ? (
                                    <div className="space-y-2">
                                      {vendorServices[transaction.id].map((service) => (
                                        <div key={service.id} className="bg-white rounded-lg p-3 border border-blue-200">
                                          <div className="flex justify-between items-start">
                                            <div>
                                              <p className="font-medium text-gray-800">
                                                {service.service_type.charAt(0).toUpperCase() + service.service_type.slice(1)} - {service.vendor_name}
                                              </p>
                                              <p className="text-sm text-gray-600">
                                                Price: ₹{service.price} | Status: {service.status}
                                              </p>
                                              {service.scheduled_date && (
                                                <p className="text-sm text-gray-600">
                                                  Scheduled: {new Date(service.scheduled_date).toLocaleDateString()}
                                                </p>
                                              )}
                                            </div>
                                            <span className={`px-2 py-1 text-xs rounded-full font-medium ${
                                              service.status === 'completed' ? 'bg-green-100 text-green-800' :
                                              service.status === 'in_progress' ? 'bg-blue-100 text-blue-800' :
                                              service.status === 'accepted' ? 'bg-yellow-100 text-yellow-800' :
                                              'bg-gray-100 text-gray-800'
                                            }`}>
                                              {service.status}
                                            </span>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  ) : (
                                    <p className="text-gray-500 text-sm">No vendor services booked yet</p>
                                  )}
                                </div>
                              </td>
                            </tr>
                          </React.Fragment>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Modals */}
      <CreateListingModal
        showCreateModal={showCreateModal}
        onClose={closeCreateModal}
        listingForm={listingForm}
        setListingForm={setListingForm}
        createListing={createListing}
        isLoading={isLoading}
        error={createModalError}
      />
      
      <UpdateListingModal
        showUpdateModal={showUpdateModal}
        onClose={closeUpdateModal}
        listingForm={listingForm}
        setListingForm={setListingForm}
        updateListing={updateListing}
        isLoading={isLoading}
        error={updateModalError}
      />
      
      <BidResponseModal
        showResponseModal={showResponseModal}
        onClose={closeResponseModal}
        selectedBid={selectedBid}
        responseForm={responseForm}
        setResponseForm={setResponseForm}
        respondToBid={respondToBid}
        isLoading={isLoading}
        formatCurrency={formatCurrency}
        formatDateTime={formatDateTime}
        error={responseModalError}
      />

      {/* Vendor Service Modal */}
      <VendorServiceModal
        showVendorModal={showVendorModal}
        setShowVendorModal={setShowVendorModal}
        selectedTransaction={selectedTransaction}
        vendors={vendors}
        serviceForm={serviceForm}
        setServiceForm={setServiceForm}
        addVendorService={addVendorService}
        isLoading={isLoading}
        error={error}
      />

      {/* AI Recommendations Modal */}
      <AIRecommendationsModal
        isOpen={showAIRecommendations}
        onClose={() => setShowAIRecommendations(false)}
        listingId={selectedListing?.id || ''}
        listingTitle={selectedListing?.title || ''}
        cropType={selectedListing?.crop_type || ''}
        onSelectBid={(bidId) => {
          // Find the bid and open response modal
          const bid = bids.find(b => b.id === bidId);
          if (bid) {
            setSelectedBid(bid);
            setResponseForm({
              response_type: 'accept',
              counter_price_per_quintal: '',
              counter_quantity_quintals: '',
              message: ''
            });
            setShowResponseModal(true);
          }
        }}
      />

      {/* Listing Bids Modal */}
      {showBidModal && selectedListing && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full mx-4 max-h-[80vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold text-gray-900">
                  Bids for {selectedListing.crop_type} - {selectedListing.variety}
                </h2>
                <button
                  onClick={() => setShowBidModal(false)}
                  className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                >
                  <XCircle className="w-6 h-6 text-gray-500" />
                </button>
              </div>
            </div>
            <div className="p-6">
              {listingBids[selectedListing.id] && listingBids[selectedListing.id].length > 0 ? (
                <div className="space-y-4">
                  {listingBids[selectedListing.id].map((bid) => (
                    <div key={bid.id} className="border border-gray-200 rounded-xl p-4 hover:shadow-md transition-shadow">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-semibold">
                            {bid.buyer_name?.charAt(0) || 'B'}
                          </div>
                          <div>
                            <h3 className="font-semibold text-gray-900">{bid.buyer_name || 'Anonymous Buyer'}</h3>
                            <p className="text-sm text-gray-500">{bid.buyer_location || 'Location not specified'}</p>
                          </div>
                        </div>
                        <div className={`px-3 py-1 rounded-full text-sm font-medium ${
                          bid.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                          bid.status === 'accepted' ? 'bg-green-100 text-green-800' :
                          bid.status === 'rejected' ? 'bg-red-100 text-red-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {bid.status}
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                          <span className="text-gray-500">Price Offered:</span>
                          <p className="font-semibold">₹{bid.offered_price_per_quintal}/quintal</p>
                        </div>
                        <div>
                          <span className="text-gray-500">Quantity:</span>
                          <p className="font-semibold">{bid.quantity_requested_quintals} quintals</p>
                        </div>
                        <div>
                          <span className="text-gray-500">Total Amount:</span>
                          <p className="font-semibold">₹{formatCurrency(bid.total_bid_amount)}</p>
                        </div>
                        <div>
                          <span className="text-gray-500">Valid Until:</span>
                          <p className="font-semibold">{formatDateTime(bid.valid_until).split(' ')[0]}</p>
                        </div>
                      </div>
                      
                      {bid.message_to_farmer && (
                        <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                          <span className="text-sm text-gray-500">Message:</span>
                          <p className="text-sm text-gray-700 mt-1">{bid.message_to_farmer}</p>
                        </div>
                      )}
                      
                      <div className="flex flex-wrap gap-2 mt-4">
                        {bid.status === 'pending' && (
                          <>
                            <button
                              onClick={() => {
                                setSelectedBid(bid);
                                setResponseForm({ ...responseForm, response_type: 'accept' });
                                setShowBidModal(false);
                                setShowResponseModal(true);
                              }}
                              className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors text-sm font-medium"
                            >
                              Accept
                            </button>
                            <button
                              onClick={() => {
                                setSelectedBid(bid);
                                setResponseForm({ ...responseForm, response_type: 'reject' });
                                setShowBidModal(false);
                                setShowResponseModal(true);
                              }}
                              className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors text-sm font-medium"
                            >
                              Reject
                            </button>
                            <button
                              onClick={() => {
                                setSelectedBid(bid);
                                setResponseForm({ ...responseForm, response_type: 'counter' });
                                setShowBidModal(false);
                                setShowResponseModal(true);
                              }}
                              className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors text-sm font-medium"
                            >
                              Counter Offer
                            </button>
                          </>
                        )}
                        
                        {/* Contact Buyer Button - Available for all bid statuses */}
                        {bid.buyer_phone && (
                          <button
                            onClick={() => {
                              setContactInfo({
                                name: bid.buyer_name || 'Buyer',
                                phone: bid.buyer_phone!,
                                location: bid.buyer_location,
                                type: 'buyer',
                                context: `Bid on ${selectedListing?.crop_type} - ${bid.status}`
                              });
                              setShowContactModal(true);
                            }}
                            className="flex items-center px-3 py-2 text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors border border-blue-200 hover:border-blue-300"
                            title={`Contact ${bid.buyer_name}`}
                          >
                            <Phone className="h-4 w-4 mr-2" />
                            <span className="text-sm font-medium">Contact Buyer</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <MessageCircle className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-500 mb-2">No Bids Yet</h3>
                  <p className="text-gray-400">This listing hasn't received any bids yet.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      
      {/* Cancel Listing Confirmation Modal */}
      {showCancelModal && listingToCancel && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full mx-4 overflow-hidden">
            {/* Header */}
            <div className="bg-gradient-to-r from-red-500 to-red-600 p-6">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold text-white">Cancel Listing</h3>
                <button
                  onClick={() => {
                    setShowCancelModal(false);
                    setListingToCancel(null);
                  }}
                  className="text-white/80 hover:text-white transition-colors"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>
            </div>
            
            {/* Content */}
            <div className="p-6">
              <div className="text-center mb-6">
                <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Ban className="h-8 w-8 text-red-600" />
                </div>
                <h4 className="text-lg font-semibold text-gray-900 mb-2">
                  Are you sure you want to cancel this listing?
                </h4>
                <p className="text-gray-600 text-sm">
                  This action will remove the listing from the marketplace. Buyers will no longer be able to place new bids.
                </p>
              </div>
              
              {/* Listing Info */}
              <div className="bg-gray-50 rounded-xl p-4 mb-6">
                <h5 className="font-semibold text-gray-900 mb-2">{listingToCancel.title}</h5>
                <div className="flex items-center justify-between text-sm text-gray-600">
                  <span>{listingToCancel.crop_type}</span>
                  <span className="font-medium text-emerald-600">
                    {listingToCancel.marketplace_type === 'consumer'
                      ? `₹${(listingToCancel.consumer_price_per_kg || 0).toLocaleString()}/kg`
                      : `₹${listingToCancel.base_price_per_quintal.toLocaleString()}/quintal`
                    }
                  </span>
                </div>
                <div className="text-sm text-gray-500 mt-1">
                  {listingToCancel.marketplace_type === 'consumer'
                    ? `${(Number(listingToCancel.quantity_available_quintals) * 100).toLocaleString()} kg available`
                    : `${Number(listingToCancel.quantity_available_quintals).toLocaleString()} quintals available`
                  }
                </div>
              </div>
              
              {/* Actions */}
              <div className="flex space-x-3">
                <button
                  onClick={() => {
                    setShowCancelModal(false);
                    setListingToCancel(null);
                  }}
                  className="flex-1 px-4 py-3 text-sm font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl transition-colors"
                  disabled={cancelLoading}
                >
                  Keep Listing
                </button>
                <button
                  onClick={cancelListing}
                  disabled={cancelLoading}
                  className="flex-1 px-4 py-3 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {cancelLoading ? (
                    <div className="flex items-center justify-center">
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                      Cancelling...
                    </div>
                  ) : (
                    'Yes, Cancel Listing'
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Contact Modal */}
      {showContactModal && contactInfo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full mx-4 overflow-hidden border border-emerald-200/50">
            {/* Header */}
            <div className="bg-gradient-to-r from-blue-500 to-blue-600 p-6">
              <div className="flex justify-between items-center">
                <div className="flex items-center">
                  <div className="p-3 bg-white/20 rounded-xl mr-3">
                    <Phone className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-white">Contact {contactInfo.type === 'farmer' ? 'Farmer' : 'Buyer'}</h3>
                    <p className="text-blue-100 text-sm">{contactInfo.context}</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setShowContactModal(false);
                    setContactInfo(null);
                  }}
                  className="p-2 text-white/80 hover:text-white hover:bg-white/20 rounded-xl transition-all"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
            
            {/* Contact Info */}
            <div className="p-6">
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-4 mb-6 border border-blue-200/50">
                <div className="flex items-center mb-3">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center text-white font-bold text-lg mr-3">
                    {contactInfo.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-900 text-lg">{contactInfo.name}</h4>
                    {contactInfo.location && (
                      <div className="flex items-center text-gray-600 text-sm">
                        <MapPin className="h-4 w-4 mr-1" />
                        <span>{contactInfo.location}</span>
                      </div>
                    )}
                  </div>
                </div>
                
                <div className="bg-white rounded-lg p-3 border border-blue-200/30">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <Phone className="h-5 w-5 text-blue-600 mr-2" />
                      <span className="font-mono text-lg font-semibold text-gray-800">{contactInfo.phone}</span>
                    </div>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(contactInfo!.phone);
                        // You could add a toast notification here
                      }}
                      className="p-2 text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors"
                      title="Copy phone number"
                    >
                      📋
                    </button>
                  </div>
                </div>
              </div>
              
              {/* Action Buttons */}
              <div className="space-y-3">
                <button
                  onClick={() => {
                    window.open(`tel:${contactInfo.phone}`, '_self');
                  }}
                  className="w-full bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white px-6 py-3 rounded-xl text-sm font-semibold shadow-lg hover:shadow-xl transition-all duration-200 flex items-center justify-center"
                >
                  <Phone className="h-5 w-5 mr-2" />
                  Call Now
                </button>
                
                <button
                  onClick={() => {
                    const message = `Hi ${contactInfo.name}, I'm contacting you regarding: ${contactInfo.context}`;
                    window.open(`sms:${contactInfo.phone}?body=${encodeURIComponent(message)}`, '_self');
                  }}
                  className="w-full bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white px-6 py-3 rounded-xl text-sm font-semibold shadow-lg hover:shadow-xl transition-all duration-200 flex items-center justify-center"
                >
                  <MessageCircle className="h-5 w-5 mr-2" />
                  Send SMS
                </button>
                
                <button
                  onClick={() => {
                    const message = `Hi ${contactInfo.name}, I'm contacting you regarding: ${contactInfo.context}. Phone: ${contactInfo.phone}`;
                    window.open(`whatsapp://send?phone=${contactInfo.phone.replace(/[^0-9]/g, '')}&text=${encodeURIComponent(message)}`, '_self');
                  }}
                  className="w-full bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white px-6 py-3 rounded-xl text-sm font-semibold shadow-lg hover:shadow-xl transition-all duration-200 flex items-center justify-center"
                >
                  <MessageCircle className="h-5 w-5 mr-2" />
                  WhatsApp
                </button>
              </div>
              
              <div className="mt-4 pt-4 border-t border-gray-200">
                <button
                  onClick={() => {
                    setShowContactModal(false);
                    setContactInfo(null);
                  }}
                  className="w-full px-4 py-2 text-sm font-medium text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-xl transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Rating Modal */}
      {showRatingModal && selectedTransaction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="relative bg-white rounded-2xl shadow-2xl max-w-lg w-full mx-4 overflow-hidden border border-yellow-200/50">
            {/* Header */}
            <div className="bg-gradient-to-r from-yellow-500 to-amber-500 p-6">
              <div className="flex justify-between items-center">
                <div className="flex items-center">
                  <div className="p-3 bg-white/20 rounded-xl mr-3">
                    <Star className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-white">Rate Your Buyer</h3>
                    <p className="text-yellow-100 text-sm">How was your transaction with {selectedTransaction.buyer_name}?</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setShowRatingModal(false);
                    setSelectedTransaction(null);
                    setRatingData({ rating: 5, feedback: '' });
                    setHoveredRating(0);
                  }}
                  className="p-2 text-white/80 hover:text-white hover:bg-white/20 rounded-xl transition-all"
                  disabled={isSubmittingRating}
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
            
            {/* Transaction Details */}
            <div className="p-6 bg-gradient-to-r from-yellow-50 to-amber-50 border-b border-yellow-200/50">
              <div className="flex items-center space-x-4">
                <Package className="h-8 w-8 text-yellow-600" />
                <div>
                  <p className="font-bold text-gray-900">{selectedTransaction.crop_type}</p>
                  <p className="text-sm text-gray-600">{selectedTransaction.quantity_quintals} quintals • ₹{selectedTransaction.total_amount.toLocaleString()}</p>
                </div>
              </div>
            </div>
            
            {/* Rating Section */}
            <div className="p-6">
              <div className="mb-6">
                <label className="block text-sm font-semibold text-gray-900 mb-3">Rate the Buyer</label>
                <div className="flex items-center justify-center space-x-2 py-4">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRatingData({ ...ratingData, rating: star })}
                      onMouseEnter={() => setHoveredRating(star)}
                      onMouseLeave={() => setHoveredRating(0)}
                      className="transition-transform hover:scale-110 focus:outline-none"
                      disabled={isSubmittingRating}
                    >
                      <Star
                        className={`h-12 w-12 ${
                          star <= (hoveredRating || ratingData.rating)
                            ? 'fill-yellow-500 text-yellow-500'
                            : 'text-gray-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <p className="text-center text-sm font-medium text-gray-700 mt-2">
                  {ratingData.rating === 5 && '⭐ Excellent Buyer!'}
                  {ratingData.rating === 4 && '😊 Very Good'}
                  {ratingData.rating === 3 && '👍 Good'}
                  {ratingData.rating === 2 && '😐 Fair'}
                  {ratingData.rating === 1 && '😞 Poor'}
                </p>
              </div>
              
              {/* Feedback Section */}
              <div className="mb-6">
                <label className="block text-sm font-semibold text-gray-900 mb-2">
                  Feedback (Optional)
                </label>
                <textarea
                  value={ratingData.feedback}
                  onChange={(e) => setRatingData({ ...ratingData, feedback: e.target.value })}
                  placeholder="Share your experience with this buyer... (e.g., payment promptness, communication, cooperation)"
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 resize-none text-sm"
                  rows={4}
                  maxLength={2000}
                  disabled={isSubmittingRating}
                />
                <p className="text-xs text-gray-500 mt-1 text-right">
                  {ratingData.feedback.length}/2000 characters
                </p>
              </div>
              
              {/* Action Buttons */}
              <div className="flex space-x-3">
                <button
                  onClick={() => {
                    setShowRatingModal(false);
                    setSelectedTransaction(null);
                    setRatingData({ rating: 5, feedback: '' });
                    setHoveredRating(0);
                  }}
                  className="flex-1 px-4 py-3 text-sm font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl transition-colors"
                  disabled={isSubmittingRating}
                >
                  Cancel
                </button>
                <button
                  onClick={submitRating}
                  disabled={isSubmittingRating}
                  className="flex-1 bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-600 hover:to-amber-600 text-white px-6 py-3 rounded-xl text-sm font-semibold shadow-lg hover:shadow-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                >
                  {isSubmittingRating ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Submitting...
                    </>
                  ) : (
                    <>
                      <Star className="h-4 w-4 mr-2" />
                      Submit Rating
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
