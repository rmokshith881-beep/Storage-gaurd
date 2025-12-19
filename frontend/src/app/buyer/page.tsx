'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import ProtectedRoute from '@/app/admin/components/ProtectedRoute';
import { 
  ShoppingBag, Search, TrendingDown, Truck, Settings, ArrowRightFromLine, Star, Users, 
  Plus, Edit, Eye, X, Check, AlertCircle, Clock, MapPin, Calendar, 
  IndianRupee, Package, Filter, MoreHorizontal, ChevronDown, ChevronRight,
  DollarSign, BarChart3, ShoppingCart, History, MessageCircle, List, 
  Repeat, Activity, CheckCircle2, Timer, Ban, Camera, ChevronLeft, Phone, Wifi, WifiOff
} from 'lucide-react';
import { useMarketConnectWebSocket } from '@/hooks/useMarketConnectWebSocket';

// Types for the crop bidding system

interface Bid {
  id: string;
  listing_id: string;
  offered_price_per_quintal: number;
  quantity_requested_quintals: number;
  total_bid_amount: number;
  payment_terms: string;
  pickup_preference?: string;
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
  farmer_name?: string;
  farmer_phone?: string;
  farmer_location?: string;
  farmer_rating?: number;
}

interface Transaction {
  id: string;
  listing_id: string;
  winning_bid_id: string;
  agreed_price_per_quintal: number;
  quantity_quintals: number;
  total_amount: number;
  payment_terms: string;
  status: string;
  created_at: string;
  crop_type?: string;
  crop_variety?: string;
  pickup_location?: string;
  farmer_name?: string;
  farmer_phone?: string;
  farmer_location?: string;
  farmer_rating?: number;  // Buyer's rating of the farmer (1-5)
  buyer_feedback?: string;  // Buyer's feedback about the transaction
}

interface RatingData {
  rating: number;
  feedback: string;
}

interface SentimentAnalysis {
  sentiment: string;
  compound_score: number;
  positive_score: number;
  neutral_score: number;
  negative_score: number;
}

interface CropListing {
  id: string;
  crop_type: string;
  variety?: string;
  quantity_available_quintals: number;
  quantity_sold_quintals?: number;
  quality_grade: string;
  quality_description?: string;
  base_price_per_quintal: number;
  min_acceptable_price_per_quintal?: number;
  is_price_negotiable: boolean;
  pickup_location: string;
  delivery_radius_km: number;
  available_from_date: string;
  available_until_date?: string;
  harvest_date?: string;
  title: string;
  description?: string;
  photos?: string[];
  min_order_quantity_quintals: number;
  max_order_quantity_quintals?: number;
  preferred_payment_terms?: string;
  view_count: number;
  bid_count: number;
  created_at: string;
  farmer_name?: string;
  farmer_phone?: string;
  farmer_location?: string;
  farmer_rating?: number;
  distance_km?: number;
}

interface Analytics {
  total_bids_submitted: number;
  pending_bids: number;
  accepted_bids: number;
  success_rate_percentage: number;
  completed_purchases: number;
  total_spent: number;
  average_purchase_value: number;
}

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000') + '/api/buyer-bidding';

export default function BuyerDashboard() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('browse');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  
  // State for crop listings
  const [listings, setListings] = useState<CropListing[]>([]);
  const [selectedListing, setSelectedListing] = useState<CropListing | null>(null);
  
  // State for bids
  const [bids, setBids] = useState<Bid[]>([]);
  const [selectedBid, setSelectedBid] = useState<Bid | null>(null);
  
  // State for transactions
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  
  // State for analytics
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  
  // State for modals and forms
  const [showBidModal, setShowBidModal] = useState(false);
  const [showUpdateBidModal, setShowUpdateBidModal] = useState(false);
  const [showCounterResponseModal, setShowCounterResponseModal] = useState(false);
  
  // Photo modal state
  const [showPhotoModal, setShowPhotoModal] = useState(false);
  const [selectedPhotos, setSelectedPhotos] = useState<string[]>([]);
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
  
  // Contact modal state
  const [showContactModal, setShowContactModal] = useState(false);
  const [contactInfo, setContactInfo] = useState<{
    name: string;
    phone: string;
    location?: string;
    type: 'farmer' | 'buyer';
    context?: string;
  } | null>(null);
  
  // Rating modal state
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);
  const [ratingData, setRatingData] = useState({ rating: 5, feedback: '' });
  const [hoveredRating, setHoveredRating] = useState(0);
  const [isSubmittingRating, setIsSubmittingRating] = useState(false);
  
  // Modal-specific error states
  const [bidModalError, setBidModalError] = useState('');
  const [updateBidModalError, setUpdateBidModalError] = useState('');
  const [counterResponseModalError, setCounterResponseModalError] = useState('');
  
  // Filter states
  const [filters, setFilters] = useState({
    crop_type: '',
    min_price: '',
    max_price: '',
    min_quantity: '',
    quality_grades: '',
    sort_by: 'created_at',
    sort_order: 'desc'
  });
  
  // Form states
  const [bidForm, setBidForm] = useState({
    offered_price_per_quintal: '',
    quantity_requested_quintals: '',
    payment_terms: 'advance_partial',
    pickup_preference: 'self_pickup',
    preferred_pickup_date: '',
    delivery_address: '',
    message_to_farmer: '',
    valid_for_hours: 72
  });
  
  const [counterResponse, setCounterResponse] = useState({
    response_type: 'accept',
    new_price_per_quintal: '',
    new_quantity_quintals: '',
    message: ''
  });

  // ✅ Vendor Service Booking State (BUYER-SIDE)
  const [showServiceModal, setShowServiceModal] = useState(false);
  const [selectedTransactionForService, setSelectedTransactionForService] = useState<Transaction | null>(null);
  const [selectedServiceType, setSelectedServiceType] = useState<'transport' | 'storage' | 'packaging' | 'processing' | null>(null);
  const [availableVendors, setAvailableVendors] = useState<any[]>([]);
  const [vendorServiceError, setVendorServiceError] = useState('');
  const [isLoadingVendors, setIsLoadingVendors] = useState(false);
  const [bookedServices, setBookedServices] = useState<{[key: string]: any}>({});
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentData, setPaymentData] = useState<any | null>(null);

  // ✅ Direct Farmer Payment State
  const [showFarmerPaymentModal, setShowFarmerPaymentModal] = useState(false);
  const [selectedTransactionForPayment, setSelectedTransactionForPayment] = useState<Transaction | null>(null);
  const [farmPaymentLoading, setFarmPaymentLoading] = useState(false);

  // Get user ID from localStorage
  const [userId, setUserId] = useState<string | null>(null);
  
  useEffect(() => {
    try {
      const userData = localStorage.getItem('userData');
      if (userData) {
        const parsed = JSON.parse(userData);
        const id = parsed?.id || parsed?.user_id || parsed?.userId;
        if (id) {
          setUserId(id);
          console.log('✅ Buyer user ID loaded:', id);
        }
      }
    } catch (error) {
      console.error('Failed to load user ID:', error);
    }
  }, []);

  // Auth helpers (mirror CropBidding)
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
      const direct = tryKeys(['access_token','token','authToken','jwt','id_token']);
      if (direct) return direct.startsWith('Bearer ') ? direct : `Bearer ${direct}`;
      const objectKeys = ['auth','currentUser','user'];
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

  const withAuth = (init?: RequestInit): RequestInit => {
    const token = getAuthToken();
    const headers = new Headers(init?.headers || {});
    if (token) headers.set('Authorization', token);
    return { ...init, headers, credentials: 'include' };
  };

  // API Functions
  const fetchListings = React.useCallback(async () => {
    console.log('🔄 fetchListings() called - refreshing buyer listings');
    setIsLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value) params.append(key, value.toString());
      });
      
      const response = await fetch(`${API_BASE_URL}/listings?${params}`, withAuth());
      if (!response.ok) throw new Error('Failed to fetch listings');
      
      const data = await response.json();
      setListings(data);
      console.log('✅ Buyer listings loaded:', data.length, 'listings');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch listings');
    } finally {
      setIsLoading(false);
    }
  }, [filters]); // Depend on filters to refetch when they change
  
  const fetchMyBids = React.useCallback(async () => {
    console.log('🔄 fetchMyBids() called - refreshing buyer bids list');
    setIsLoading(true);
    setError('');
    try {
      const response = await fetch(`${API_BASE_URL}/bids`, withAuth());
      if (!response.ok) throw new Error('Failed to fetch bids');
      
      const data = await response.json();
      setBids(data);
      console.log('✅ Buyer bids loaded:', data.length, 'bids');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch bids');
    } finally {
      setIsLoading(false);
    }
  }, []); // Empty deps - stable reference
  
  // WebSocket integration for real-time bid updates
  const { isConnected } = useMarketConnectWebSocket({
    userId: userId,
    onBidStatusUpdate: (data) => {
      console.log('🔔 Buyer received bid status update:', data);
      fetchMyBids();
      fetchAnalytics();
      fetchTransactions();
      fetchListings(); // Refresh listings when bid is accepted (quantities change)
      
      // Create detailed message based on status
      let message = '';
      if (data.status === 'accepted') {
        message = `✅ ${data.farmer_name} accepted your bid! Deal confirmed at ₹${data.agreed_price}/quintal for ${data.agreed_quantity} quintals. ${data.farmer_message ? `Message: ${data.farmer_message}` : ''}`;
      } else if (data.status === 'rejected') {
        message = `❌ ${data.farmer_name} rejected your bid of ₹${data.original_price}/quintal. ${data.rejection_reason ? `Reason: ${data.rejection_reason}` : ''}`;
      } else if (data.status === 'counter_offered') {
        const priceChange = data.price_difference && data.price_difference > 0 ? `+₹${data.price_difference}` : data.price_difference ? `₹${data.price_difference}` : '';
        message = `🔄 ${data.farmer_name || 'Farmer'} countered: ₹${data.counter_offer_price}/quintal${priceChange ? ` (${priceChange})` : ''} for ${data.counter_offer_quantity} quintals. ${data.counter_offer_message || ''}`;
      }
      
      setSuccessMessage(message);
      setTimeout(() => setSuccessMessage(''), 8000);
    },
    onNewBid: (data) => {
      console.log('🔔 Buyer received notification (farmer action):', data);
      // This event is mainly for farmers, but we still log it
    }
  });
  
  const trackView = async (listingId: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/listings/${listingId}`, withAuth());
      if (response.ok) {
        console.log('✅ View tracked for listing:', listingId);
        // Refresh listings to get updated view count
        await fetchListings();
      }
    } catch (error) {
      console.error('Failed to track view:', error);
    }
  };

  const fetchTransactions = async () => {
    setIsLoading(true);
    setError('');
    try {
      const response = await fetch(`${API_BASE_URL}/transactions`, withAuth());
      if (!response.ok) throw new Error('Failed to fetch transactions');
      
      const data = await response.json();
      setTransactions(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch transactions');
    } finally {
      setIsLoading(false);
    }
  };
  
  const submitRating = async () => {
    if (!selectedTransaction) return;
    
    try {
      setIsSubmittingRating(true);
      const token = localStorage.getItem('access_token') || localStorage.getItem('token');
      if (!token) {
        console.error('❌ No token found in localStorage');
        console.log('Available keys:', Object.keys(localStorage));
        router.push('/login');
        return;
      }
      console.log('✅ Token found, length:', token.length);
      
      const response = await fetch(`http://localhost:8000/api/crop-bidding/transactions/${selectedTransaction.id}/rate`, {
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
  
  const submitBid = async () => {
    if (!selectedListing) return;
    
    setIsLoading(true);
    setBidModalError('');
    try {
      const bidData = {
        offered_price_per_quintal: parseFloat(bidForm.offered_price_per_quintal),
        quantity_requested_quintals: parseFloat(bidForm.quantity_requested_quintals),
        payment_terms: bidForm.payment_terms,
        pickup_preference: bidForm.pickup_preference,
        preferred_pickup_date: bidForm.preferred_pickup_date || undefined,
        delivery_address: bidForm.delivery_address || undefined,
        message_to_farmer: bidForm.message_to_farmer || undefined,
        valid_for_hours: bidForm.valid_for_hours
      };
      
      const response = await fetch(`${API_BASE_URL}/listings/${selectedListing.id}/bids`, withAuth({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bidData)
      }));
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to submit bid');
      }
      
      setShowBidModal(false);
      setBidForm({
        offered_price_per_quintal: '',
        quantity_requested_quintals: '',
        payment_terms: 'advance_partial',
        pickup_preference: 'self_pickup',
        preferred_pickup_date: '',
        delivery_address: '',
        message_to_farmer: '',
        valid_for_hours: 72
      });
      // Refresh both bids and analytics after placing a new bid
      fetchMyBids();
      fetchAnalytics();
      
      // Show success message and clear any errors
      setError('');
      setSuccessMessage('🎉 Bid submitted successfully!');
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      setSuccessMessage(''); // Clear any success message
      setBidModalError(err instanceof Error ? err.message : 'Failed to submit bid');
    } finally {
      setIsLoading(false);
    }
  };
  
  const updateBid = async () => {
    if (!selectedBid) return;
    
    setIsLoading(true);
    setUpdateBidModalError('');
    try {
      const updateData = {
        offered_price_per_quintal: parseFloat(bidForm.offered_price_per_quintal),
        quantity_requested_quintals: parseFloat(bidForm.quantity_requested_quintals),
        payment_terms: bidForm.payment_terms,
        pickup_preference: bidForm.pickup_preference,
        preferred_pickup_date: bidForm.preferred_pickup_date || undefined,
        delivery_address: bidForm.delivery_address || undefined,
        message_to_farmer: bidForm.message_to_farmer || undefined,
        valid_for_hours: bidForm.valid_for_hours
      };
      
      const response = await fetch(`${API_BASE_URL}/bids/${selectedBid.id}/update`, withAuth({
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updateData)
      }));
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to update bid');
      }
      
      setShowUpdateBidModal(false);
      // Refresh both bids and analytics after updating a bid
      fetchMyBids();
      fetchAnalytics();
      
      // Show success message and clear any errors
      setError('');
      setSuccessMessage('✅ Bid updated successfully!');
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      setSuccessMessage(''); // Clear any success message
      setUpdateBidModalError(err instanceof Error ? err.message : 'Failed to update bid');
    } finally {
      setIsLoading(false);
    }
  };
  
  const respondToCounterOffer = async () => {
    if (!selectedBid) return;
    
    setIsLoading(true);
    setCounterResponseModalError('');
    try {
      const response = await fetch(`${API_BASE_URL}/bids/${selectedBid.id}/respond-counter`, withAuth({
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(counterResponse)
      }));
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to respond to counter offer');
      }
      
      setShowCounterResponseModal(false);
      setCounterResponse({
        response_type: 'accept',
        new_price_per_quintal: '',
        new_quantity_quintals: '',
        message: ''
      });
      // Refresh both bids and analytics after responding to counter offer
      fetchMyBids();
      fetchAnalytics();
      
      // Show success message and clear any errors
      setError('');
      setSuccessMessage('📝 Response submitted successfully!');
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      setSuccessMessage(''); // Clear any success message
      setCounterResponseModalError(err instanceof Error ? err.message : 'Failed to respond to counter offer');
    } finally {
      setIsLoading(false);
    }
  };
  
  const withdrawBid = async (bidId: string) => {
    if (!confirm('Are you sure you want to withdraw this bid?')) return;
    
    setIsLoading(true);
    setError('');
    try {
      const response = await fetch(`${API_BASE_URL}/bids/${bidId}/withdraw`, withAuth({
        method: 'PUT'
      }));
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to withdraw bid');
      }
      
      // Refresh both bids and analytics after withdrawing a bid
      fetchMyBids();
      fetchAnalytics();
      
      // Show success message and clear any errors
      setError('');
      setSuccessMessage('🗑️ Bid withdrawn successfully!');
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      setSuccessMessage(''); // Clear any success message
      setError(err instanceof Error ? err.message : 'Failed to withdraw bid');
    } finally {
      setIsLoading(false);
    }
  };

  // Modal helper functions
  const closeBidModal = () => {
    setShowBidModal(false);
    setBidModalError('');
  };

  const closeUpdateBidModal = () => {
    setShowUpdateBidModal(false);
    setUpdateBidModalError('');
  };

  const closeCounterResponseModal = () => {
    setShowCounterResponseModal(false);
    setCounterResponseModalError('');
  };

  // ✅ VENDOR SERVICE BOOKING FUNCTIONS (BUYER-SIDE)
  const fetchAvailableVendors = async (transaction: Transaction, serviceType: string, state: string, city: string) => {
    try {
      setIsLoadingVendors(true);
      setVendorServiceError('');

      console.log(`📋 Fetching ${serviceType} vendors for ${state}, ${city}`);

      const response = await fetch(
        `${API_BASE_URL}/vendors/available?service_type=${serviceType}&state=${encodeURIComponent(state)}&city=${encodeURIComponent(city)}&include_unverified=true`
      );

      if (!response.ok) {
        throw new Error('Failed to fetch available vendors');
      }

      const vendors = await response.json();
      console.log(`✅ Found ${vendors.length} vendors`);
      setAvailableVendors(vendors);
    } catch (err) {
      setVendorServiceError(err instanceof Error ? err.message : 'Failed to fetch vendors');
      console.error('Error fetching vendors:', err);
    } finally {
      setIsLoadingVendors(false);
    }
  };

  const handleBookVendorService = async (vendor: any) => {
    if (!selectedTransactionForService || !selectedServiceType) {
      setVendorServiceError('Missing transaction or service type');
      return;
    }

    setIsLoading(true);
    setVendorServiceError('');

    try {
      const token = getAuthToken();
      if (!token) {
        setVendorServiceError('Authentication required. Please log in again.');
        setIsLoading(false);
        return;
      }

      console.log(`💰 BUYER booking ${selectedServiceType} with vendor ${vendor.id}`);
      console.log(`📍 Vendor: ${vendor.business_name}, Price: ₹${vendor.price}`);

      const payload = {
        vendor_id: vendor.id,
        service_type: selectedServiceType,
        price: vendor.price || 500,
        details: {
          vendor_name: vendor.business_name || 'Unknown',
          service_type: selectedServiceType,
          rating: vendor.rating || 0,
        }
      };

      console.log('📤 Sending booking request:', payload);

      const response = await fetch(
        `${API_BASE_URL}/transactions/${selectedTransactionForService.id}/book-vendor-service`,
        {
          method: 'POST',
          headers: {
            'Authorization': token,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(payload)
        }
      );

      console.log(`📨 API Response Status: ${response.status}`);

      if (!response.ok) {
        const errData = await response.json();
        console.error('❌ API Error:', errData);
        throw new Error(errData.detail || `HTTP ${response.status}: Booking failed`);
      }

      const paymentResponse = await response.json();
      console.log('✅ Booking successful, payment data received');
      console.log('💳 Payment Order ID:', paymentResponse.payment?.order_id);

      setPaymentData(paymentResponse);

      // Open Razorpay
      if ((window as any).Razorpay) {
        console.log('🎯 Opening Razorpay checkout');
        
        const options = {
          key: paymentResponse.payment.key,
          amount: paymentResponse.payment.amount_paise,
          currency: paymentResponse.payment.currency,
          order_id: paymentResponse.payment.order_id,
          description: paymentResponse.payment.description,
          prefill: paymentResponse.payment.prefill,
          handler: async (response: any) => {
            console.log('💳 Payment successful, handler triggered');
            await verifyVendorServicePayment(paymentResponse.service.id, response);
          },
          theme: { color: paymentResponse.payment.theme.color }
        };

        try {
          const rzp = new (window as any).Razorpay(options);
          rzp.open();
        } catch (rzpError) {
          console.error('❌ Razorpay error:', rzpError);
          setVendorServiceError('Failed to open payment gateway. Please try again.');
        }
      } else {
        console.error('❌ Razorpay script not loaded');
        setVendorServiceError('Payment gateway not loaded. Please refresh the page.');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Booking failed. Please try again.';
      setVendorServiceError(errorMessage);
      console.error('❌ Booking error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const verifyVendorServicePayment = async (serviceId: string, razorpayResponse: any) => {
    if (!selectedTransactionForService) {
      console.error('❌ No transaction selected');
      setVendorServiceError('Transaction information missing');
      return;
    }

    try {
      const token = getAuthToken();
      if (!token) {
        setVendorServiceError('Authentication required for payment verification');
        return;
      }

      console.log('🔐 Verifying payment signature...');
      console.log('Razorpay Payment ID:', razorpayResponse.razorpay_payment_id);
      console.log('Razorpay Order ID:', razorpayResponse.razorpay_order_id);

      const verificationPayload = {
        razorpay_order_id: razorpayResponse.razorpay_order_id,
        razorpay_payment_id: razorpayResponse.razorpay_payment_id,
        razorpay_signature: razorpayResponse.razorpay_signature
      };

      const response = await fetch(
        `${API_BASE_URL}/transactions/${selectedTransactionForService.id}/vendor-services/${serviceId}/verify-payment`,
        {
          method: 'POST',
          headers: {
            'Authorization': token,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(verificationPayload)
        }
      );

      console.log(`📨 Verification Response Status: ${response.status}`);

      if (response.ok) {
        const result = await response.json();
        console.log('✅ Payment verified successfully!', result);

        setBookedServices({
          ...bookedServices,
          [serviceId]: {
            ...result.service,
            bookingTime: new Date().toISOString()
          }
        });

        setShowPaymentModal(false);
        setShowServiceModal(false);
        setSelectedServiceType(null);
        setAvailableVendors([]);
        
        setSuccessMessage(`✅ Service booked successfully! Payment of ₹${result.service?.price || 'N/A'} confirmed.`);
        setTimeout(() => setSuccessMessage(''), 8000);
        
        // Refresh transactions to show updated status
        await fetchTransactions();
      } else {
        const errData = await response.json();
        console.error('❌ Verification failed:', errData);
        throw new Error(errData.detail || 'Payment verification failed');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Payment verification failed. Please try again.';
      console.error('❌ Verification error:', err);
      setVendorServiceError(`Payment verification failed: ${errorMessage}`);
      
      // Still offer option to close modal
      setTimeout(() => {
        if (confirm('Payment verification failed. Would you like to close this dialog and try again?')) {
          setShowServiceModal(false);
          setSelectedServiceType(null);
        }
      }, 2000);
    }
  };

  // ✅ DIRECT FARMER PAYMENT FUNCTIONS
  const handlePayFarmerDirectly = async (transaction: Transaction) => {
    try {
      setFarmPaymentLoading(true);
      const token = getAuthToken();
      
      if (!token) {
        throw new Error('Authentication required. Please log in again.');
      }

      console.log('💰 Starting direct farmer payment for transaction:', transaction.id);

      // Check if Razorpay is loaded
      if (typeof (window as any).Razorpay === 'undefined') {
        throw new Error('Payment gateway not loaded. Please refresh the page.');
      }

      // Create order on backend
      const response = await fetch(
        `${API_BASE_URL}/transactions/${transaction.id}/pay-farmer-directly`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: token
          },
          body: JSON.stringify({
            amount: transaction.total_amount,
            crop_type: transaction.crop_type,
            quantity_quintals: transaction.quantity_quintals
          })
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to create payment order');
      }

      const orderData = await response.json();
      console.log('✅ Order created:', orderData);

      // Open Razorpay
      const razorpayOptions = {
        key: orderData.key,
        amount: orderData.amount_paise,
        currency: orderData.currency,
        order_id: orderData.order_id,
        description: orderData.description,
        prefill: orderData.prefill,
        handler: async (paymentResponse: any) => {
          console.log('✅ Payment successful:', paymentResponse);
          await verifyFarmerPayment(transaction.id, paymentResponse);
        },
        theme: orderData.theme,
        modal: {
          ondismiss: () => {
            console.log('❌ Payment modal closed');
            setFarmPaymentLoading(false);
          }
        }
      };

      const razorpay = new (window as any).Razorpay(razorpayOptions);
      razorpay.open();
    } catch (error) {
      console.error('❌ Payment error:', error);
      alert(`Payment failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      setFarmPaymentLoading(false);
    }
  };

  const verifyFarmerPayment = async (transactionId: string, paymentResponse: any) => {
    try {
      const token = getAuthToken();
      if (!token) {
        throw new Error('Authentication required');
      }

      console.log('🔐 Verifying farmer payment...');
      setFarmPaymentLoading(true);

      const response = await fetch(
        `${API_BASE_URL}/transactions/${transactionId}/verify-farmer-payment`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: token
          },
          body: JSON.stringify({
            razorpay_order_id: paymentResponse.razorpay_order_id,
            razorpay_payment_id: paymentResponse.razorpay_payment_id,
            razorpay_signature: paymentResponse.razorpay_signature
          })
        }
      );

      if (response.ok) {
        console.log('✅ Farmer payment verified successfully');
        setShowFarmerPaymentModal(false);
        setSelectedTransactionForPayment(null);
        setFarmPaymentLoading(false);

        setSuccessMessage(`✅ Payment to farmer confirmed! Transaction ID: ${transactionId}`);
        setTimeout(() => setSuccessMessage(''), 8000);

        // Refresh transactions
        await fetchTransactions();
      } else {
        const errData = await response.json();
        throw new Error(errData.detail || 'Payment verification failed');
      }
    } catch (err) {
      console.error('❌ Verification error:', err);
      alert(`Verification failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
      setFarmPaymentLoading(false);
    }
  };

  const openServiceBookingModal = (transaction: Transaction) => {
    setSelectedTransactionForService(transaction);
    setSelectedServiceType(null);
    setShowServiceModal(true);
    setVendorServiceError('');
  };

  const handleSelectServiceType = async (serviceType: 'transport' | 'storage' | 'packaging' | 'processing') => {
    if (!selectedTransactionForService) return;

    setSelectedServiceType(serviceType);
    
    // Extract state and city from pickup location
    // Format: "City Name, State Name" or similar variations
    const locationParts = selectedTransactionForService.pickup_location?.split(',') || [];
    let city = '';
    let state = '';
    
    if (locationParts.length >= 2) {
      city = locationParts[0]?.trim() || '';
      state = locationParts[locationParts.length - 1]?.trim() || '';
    } else if (locationParts.length === 1) {
      city = locationParts[0]?.trim() || '';
      state = ''; // Will search all states
    }

    console.log(`🔍 Parsing location: "${selectedTransactionForService.pickup_location}" → City: "${city}", State: "${state}"`);

    await fetchAvailableVendors(selectedTransactionForService, serviceType, state, city);
  };

  // Utility functions
  const formatCurrency = (amount: number) => `₹${amount.toLocaleString('en-IN')}`;
  const formatDate = (dateString: string) => new Date(dateString).toLocaleDateString('en-IN');
  const formatDateTime = (dateString: string) => new Date(dateString).toLocaleString('en-IN');
  
  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'pending': return 'text-yellow-600 bg-yellow-100';
      case 'accepted': return 'text-green-600 bg-green-100';
      case 'rejected': return 'text-red-600 bg-red-100';
      case 'withdrawn': return 'text-gray-600 bg-gray-100';
      case 'expired': return 'text-orange-600 bg-orange-100';
      case 'counter_offered': return 'text-blue-600 bg-blue-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };
  
  const getTransactionStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'pending_payment': return 'text-orange-600 bg-orange-100 animate-pulse';
      case 'payment_completed': return 'text-emerald-600 bg-emerald-100';
      case 'confirmed': return 'text-green-600 bg-green-100';
      case 'in_progress': return 'text-blue-600 bg-blue-100';
      case 'delivered': return 'text-purple-600 bg-purple-100';
      case 'completed': return 'text-green-700 bg-green-200';
      case 'cancelled': return 'text-red-600 bg-red-100';
      case 'disputed': return 'text-red-700 bg-red-200';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  // Calculate local pending bids for cross-verification
  const localPendingBids = bids.filter(bid => bid.status.toLowerCase() === 'pending').length;

  // Load data on component mount and tab change
  useEffect(() => {
    // Load both analytics and bids on initial load to ensure consistent data
    fetchAnalytics();
    fetchMyBids();
  }, []);
  
  useEffect(() => {
    if (activeTab === 'browse') {
      fetchListings();
    } else if (activeTab === 'bids') {
      fetchMyBids();
    } else if (activeTab === 'transactions') {
      fetchTransactions();
    }
  }, [activeTab, filters]);

  const handleLogout = () => {
    // Clear authentication data
    localStorage.removeItem('isLoggedIn');
    localStorage.removeItem('userRole');
    localStorage.removeItem('userData');
    localStorage.removeItem('access_token');
    localStorage.removeItem('token_type');
    localStorage.removeItem('user');
    
    // Redirect to home
    router.push('/');
  };

  return (
    <ProtectedRoute requiredRole="buyer">
      <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-50">
      {/* Modern Header with Glassmorphism */}
      <header className="sticky top-0 z-50 backdrop-blur-md bg-white/80 border-b border-emerald-200/50 shadow-xl">
        <div className=" mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            {/* Enhanced Logo and Brand */}
            <div className="flex items-center space-x-4">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-emerald-400 to-teal-500 rounded-xl blur opacity-75"></div>
                <div className="relative bg-gradient-to-r from-emerald-500 to-teal-600 p-3 rounded-xl shadow-lg">
                  <ShoppingBag className="h-8 w-8 text-white" />
                </div>
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
                  AgriHub
                </h1>
                <p className="text-sm text-emerald-600 font-medium">Buyer Marketplace</p>
              </div>
            </div>

            {/* Elegant Navigation Tabs */}
            <div className="flex space-x-2 bg-white/60 backdrop-blur-sm rounded-2xl p-2 border border-emerald-200/50">
              <button
                onClick={() => setActiveTab('browse')}
                className={`px-6 py-3 text-sm font-semibold rounded-xl transition-all duration-300 ${
                  activeTab === 'browse'
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg transform scale-105'
                    : 'text-emerald-700 hover:bg-emerald-100/50 hover:text-emerald-800'
                }`}
              >
                <Search className="h-4 w-4 inline mr-2" />
                Browse
              </button>
              <button
                onClick={() => setActiveTab('bids')}
                className={`px-6 py-3 text-sm font-semibold rounded-xl transition-all duration-300 ${
                  activeTab === 'bids'
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg transform scale-105'
                    : 'text-emerald-700 hover:bg-emerald-100/50 hover:text-emerald-800'
                }`}
              >
                <MessageCircle className="h-4 w-4 inline mr-2" />
                My Bids
              </button>
              <button
                onClick={() => setActiveTab('transactions')}
                className={`px-6 py-3 text-sm font-semibold rounded-xl transition-all duration-300 ${
                  activeTab === 'transactions'
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg transform scale-105'
                    : 'text-emerald-700 hover:bg-emerald-100/50 hover:text-emerald-800'
                }`}
              >
                <History className="h-4 w-4 inline mr-2" />
                Deals
              </button>
              <button
                onClick={() => setActiveTab('analytics')}
                className={`px-6 py-3 text-sm font-semibold rounded-xl transition-all duration-300 ${
                  activeTab === 'analytics'
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg transform scale-105'
                    : 'text-emerald-700 hover:bg-emerald-100/50 hover:text-emerald-800'
                }`}
              >
                <BarChart3 className="h-4 w-4 inline mr-2" />
                Analytics
              </button>
            </div>

            {/* Enhanced Actions */}
            <div className="flex items-center space-x-4">
              {/* WebSocket Status Indicator */}
              <div className="flex items-center space-x-2 px-3 py-2 bg-white/60 backdrop-blur-sm rounded-xl border border-emerald-200/50">
                {isConnected ? (
                  <>
                    <Wifi className="h-4 w-4 text-green-500" />
                    <span className="text-xs font-medium text-green-700">Live</span>
                  </>
                ) : (
                  <>
                    <WifiOff className="h-4 w-4 text-gray-400" />
                    <span className="text-xs font-medium text-gray-500">Offline</span>
                  </>
                )}
              </div>
              <div className="relative">
                <button className="p-3 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-100/50 rounded-xl transition-all duration-200">
                  <Settings className="h-5 w-5" />
                </button>
              </div>
              <button 
                onClick={handleLogout}
                className="flex items-center px-4 py-2 text-sm font-medium text-red-600 hover:text-red-700 hover:bg-red-50 rounded-xl transition-all duration-200 border border-red-200/50"
              >
                <ArrowRightFromLine className="h-4 w-4 mr-2" />
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Enhanced Error Display */}
      {error && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
          <div className="bg-gradient-to-r from-red-50 to-pink-50 border border-red-200/50 rounded-2xl p-4 shadow-lg backdrop-blur-sm">
            <div className="flex items-center">
              <div className="p-2 bg-red-100 rounded-xl mr-3">
                <AlertCircle className="h-5 w-5 text-red-600" />
              </div>
              <div>
                <p className="text-red-800 font-semibold">Oops! Something went wrong</p>
                <p className="text-red-700 text-sm">{error}</p>
              </div>
              <button 
                onClick={() => setError('')}
                className="ml-auto p-2 text-red-400 hover:text-red-600 hover:bg-red-100 rounded-xl transition-all"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Enhanced Success Display */}
      {successMessage && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
          <div className="bg-gradient-to-r from-emerald-50 to-green-50 border border-emerald-200/50 rounded-2xl p-4 shadow-lg backdrop-blur-sm">
            <div className="flex items-center">
              <div className="p-2 bg-emerald-100 rounded-xl mr-3">
                <Check className="h-5 w-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-emerald-800 font-semibold">Success!</p>
                <p className="text-emerald-700 text-sm">{successMessage}</p>
              </div>
              <button 
                onClick={() => setSuccessMessage('')}
                className="ml-auto p-2 text-emerald-400 hover:text-emerald-600 hover:bg-emerald-100 rounded-xl transition-all"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className=" mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          {/* Beautiful Analytics Overview */}
          {analytics && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <div className="group relative overflow-hidden bg-white/80 backdrop-blur-sm rounded-2xl border border-emerald-200/50 shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105">
                <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-br from-blue-400/20 to-blue-600/20 rounded-bl-full"></div>
                <div className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex-shrink-0">
                      <div className="p-3 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-lg">
                        <BarChart3 className="h-6 w-6 text-white" />
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-gray-600 mb-1">Total Bids</p>
                      <p className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-blue-700 bg-clip-text text-transparent">
                        {analytics.total_bids_submitted}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="group relative overflow-hidden bg-white/80 backdrop-blur-sm rounded-2xl border border-emerald-200/50 shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105">
                <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-br from-amber-400/20 to-amber-600/20 rounded-bl-full"></div>
                <div className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex-shrink-0">
                      <div className="p-3 bg-gradient-to-br from-amber-500 to-amber-600 rounded-xl shadow-lg">
                        <Clock className="h-6 w-6 text-white" />
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-gray-600 mb-1">Pending Bids</p>
                      <p className="text-3xl font-bold bg-gradient-to-r from-amber-600 to-amber-700 bg-clip-text text-transparent">
                        {analytics?.pending_bids || localPendingBids}
                      </p>
                      {analytics && localPendingBids !== analytics.pending_bids && (
                        <p className="text-xs text-amber-500 mt-1">
                          📊 {localPendingBids} loaded locally
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="group relative overflow-hidden bg-white/80 backdrop-blur-sm rounded-2xl border border-emerald-200/50 shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105">
                <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-br from-emerald-400/20 to-emerald-600/20 rounded-bl-full"></div>
                <div className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex-shrink-0">
                      <div className="p-3 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-xl shadow-lg">
                        <Check className="h-6 w-6 text-white" />
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-gray-600 mb-1">Success Rate</p>
                      <p className="text-3xl font-bold bg-gradient-to-r from-emerald-600 to-emerald-700 bg-clip-text text-transparent">
                        {analytics.success_rate_percentage.toFixed(1)}%
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="group relative overflow-hidden bg-white/80 backdrop-blur-sm rounded-2xl border border-emerald-200/50 shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105">
                <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-br from-purple-400/20 to-purple-600/20 rounded-bl-full"></div>
                <div className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex-shrink-0">
                      <div className="p-3 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl shadow-lg">
                        <IndianRupee className="h-6 w-6 text-white" />
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-gray-600 mb-1">Total Spent</p>
                      <p className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-purple-700 bg-clip-text text-transparent">
                        {formatCurrency(analytics.total_spent)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Tab Content */}
          {activeTab === 'browse' && (
            <div className="space-y-6">
              {/* Enhanced Filters */}
              <div className="bg-white/80 backdrop-blur-sm shadow-xl rounded-2xl p-6 border border-emerald-200/50">
                <div className="flex items-center mb-6">
                  <Filter className="h-6 w-6 text-emerald-600 mr-3" />
                  <h3 className="text-xl font-semibold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
                    Smart Filters
                  </h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-emerald-500" />
                    <input
                      type="text"
                      placeholder="Search crops..."
                      value={filters.crop_type}
                      onChange={(e) => setFilters({...filters, crop_type: e.target.value})}
                      className="pl-10 w-full px-4 py-3 bg-white/50 border border-emerald-200/50 rounded-xl shadow-sm focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all duration-200"
                    />
                  </div>
                  <div className="relative">
                    <IndianRupee className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-emerald-500" />
                    <input
                      type="number"
                      placeholder="Min price/quintal"
                      value={filters.min_price}
                      onChange={(e) => setFilters({...filters, min_price: e.target.value})}
                      className="pl-10 w-full px-4 py-3 bg-white/50 border border-emerald-200/50 rounded-xl shadow-sm focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all duration-200"
                    />
                  </div>
                  <div className="relative">
                    <IndianRupee className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-emerald-500" />
                    <input
                      type="number"
                      placeholder="Max price/quintal"
                      value={filters.max_price}
                      onChange={(e) => setFilters({...filters, max_price: e.target.value})}
                      className="pl-10 w-full px-4 py-3 bg-white/50 border border-emerald-200/50 rounded-xl shadow-sm focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all duration-200"
                    />
                  </div>
                  <select
                    value={filters.quality_grades}
                    onChange={(e) => setFilters({...filters, quality_grades: e.target.value})}
                    className="w-full px-4 py-3 bg-white/50 border border-emerald-200/50 rounded-xl shadow-sm focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all duration-200"
                  >
                    <option value="">All Grades ✨</option>
                    <option value="premium">Premium 🏆</option>
                    <option value="standard">Standard 📦</option>
                    <option value="basic">Basic 📋</option>
                  </select>
                  <select
                    value={filters.sort_by}
                    onChange={(e) => setFilters({...filters, sort_by: e.target.value})}
                    className="w-full px-4 py-3 bg-white/50 border border-emerald-200/50 rounded-xl shadow-sm focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all duration-200"
                  >
                    <option value="created_at">Newest First</option>
                    <option value="base_price_per_quintal">Price: Low to High</option>
                    <option value="quantity_available_quintals">By Quantity</option>
                  </select>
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
                    <p className="mt-4 text-emerald-600 font-medium">🌱 Loading fresh crop listings...</p>
                  </div>
                ) : listings.length === 0 ? (
                  <div className="col-span-3 flex flex-col items-center justify-center py-16 bg-white/60 backdrop-blur-sm rounded-2xl border border-emerald-200/50">
                    <div className="p-4 bg-gradient-to-br from-emerald-100 to-teal-100 rounded-full mb-6">
                      <Package className="h-12 w-12 text-emerald-600" />
                    </div>
                    <h3 className="text-xl font-semibold text-gray-700 mb-2">No crops found 🌾</h3>
                    <p className="text-gray-500 text-center max-w-md">Try adjusting your filters to discover fresh agricultural products from local farmers.</p>
                  </div>
                ) : (
                  listings.map((listing) => (
                    <div key={listing.id} className="group relative bg-white/90 backdrop-blur-sm rounded-2xl overflow-hidden border border-emerald-200/50 shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105">
                      {/* Quality Badge */}
                      <div className="absolute top-4 right-4 z-10">
                        <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                          listing.quality_grade === 'premium' ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-white' :
                          listing.quality_grade === 'standard' ? 'bg-gradient-to-r from-blue-400 to-blue-500 text-white' :
                          'bg-gradient-to-r from-gray-400 to-gray-500 text-white'
                        }`}>
                          {listing.quality_grade === 'premium' ? '🏆 Premium' : 
                           listing.quality_grade === 'standard' ? '⭐ Standard' : '📋 Basic'}
                        </span>
                      </div>

                      {/* Gradient Overlay */}
                      <div className="absolute top-0 left-0 right-0 h-32 bg-gradient-to-b from-emerald-500/10 to-transparent"></div>
                      
                      <div className="relative p-6">
                        {/* Crop Photos */}
                        {listing.photos && listing.photos.length > 0 && (
                          <div className="mb-4 -mx-6 -mt-6">
                            <div 
                              className="relative h-56 bg-emerald-100 overflow-hidden cursor-pointer group"
                              onClick={() => {
                                setSelectedPhotos(listing.photos || []);
                                setCurrentPhotoIndex(0);
                                setShowPhotoModal(true);
                              }}
                            >
                              <img 
                                src={`http://localhost:8000${listing.photos[0]}`}
                                alt={`${listing.crop_type} crop`}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                onError={(e) => {
                                  e.currentTarget.style.display = 'none';
                                  const parent = e.currentTarget.parentElement;
                                  if (parent) {
                                    parent.innerHTML = `
                                      <div class="w-full h-full flex items-center justify-center bg-emerald-100">
                                        <div class="text-center">
                                          <div class="w-12 h-12 mx-auto mb-2 bg-emerald-200 rounded-full flex items-center justify-center">
                                            📸
                                          </div>
                                          <p class="text-emerald-600 text-sm">Crop Photo</p>
                                        </div>
                                      </div>
                                    `;
                                  }
                                }}
                              />
                              
                              {/* Photo overlay indicators */}
                              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors duration-300 flex items-center justify-center">
                                <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-white/90 rounded-full p-3">
                                  <Eye className="h-6 w-6 text-emerald-600" />
                                </div>
                              </div>
                              
                              {/* Photo count and verification badge */}
                              <div className="absolute top-3 left-3 flex flex-col gap-2">
                                <div className="bg-emerald-500 text-white text-xs px-2 py-1 rounded-full flex items-center gap-1">
                                  <div className="w-2 h-2 bg-white rounded-full"></div>
                                  Photo verified by farmer
                                </div>
                                {listing.photos.length > 1 && (
                                  <div className="bg-black/70 text-white text-sm px-3 py-1 rounded-full flex items-center gap-1">
                                    <Camera className="h-3 w-3" />
                                    {listing.photos.length} photos
                                  </div>
                                )}
                              </div>
                              
                              {/* Click to view indicator */}
                              <div className="absolute bottom-3 right-3 bg-black/70 text-white text-xs px-2 py-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                                Click to view
                              </div>
                            </div>
                          </div>
                        )}
                        
                        {/* Header */}
                        <div className="mb-4">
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
                            <span className="text-emerald-700 font-medium">Price per quintals</span>
                            <span className="text-2xl font-bold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
                              {formatCurrency(listing.base_price_per_quintal)}
                            </span>
                          </div>
                        </div>
                        
                        {/* Details Grid */}
                        <div className="grid grid-cols-2 gap-3 mb-4 text-sm">
                          <div className="flex items-center text-gray-600">
                            <Package className="h-4 w-4 mr-2 text-emerald-500" />
                            <span className="font-medium">
                              {listing.quantity_available_quintals.toLocaleString()} quintals available
                              {listing.quantity_sold_quintals && listing.quantity_sold_quintals > 0 && (
                                <span className="text-blue-600 text-xs ml-1">
                                  ({listing.quantity_sold_quintals.toLocaleString()} quintals sold)
                                </span>
                              )}
                            </span>
                          </div>
                          <div className="flex items-center text-gray-600">
                            <MapPin className="h-4 w-4 mr-2 text-emerald-500" />
                            <span className="truncate">{listing.pickup_location}</span>
                          </div>
                          {listing.distance_km && (
                            <div className="flex items-center text-gray-600">
                              <Truck className="h-4 w-4 mr-2 text-emerald-500" />
                              <span>{listing.distance_km} km away</span>
                            </div>
                          )}
                          {listing.farmer_name && (
                            <div className="flex items-center text-gray-600">
                              <Users className="h-4 w-4 mr-2 text-emerald-500" />
                              <span>{listing.farmer_name}</span>
                            </div>
                          )}
                        </div>

                        {/* Stats and Actions */}
                        <div className="flex flex-col gap-3 pt-4 border-t border-emerald-100">
                          <div className="flex items-center space-x-4 text-sm text-gray-500">
                            <div className="flex items-center">
                              <Eye className="h-4 w-4 mr-1 text-blue-500" />
                              <span>{listing.view_count}</span>
                            </div>
                            <div className="flex items-center">
                              <ShoppingCart className="h-4 w-4 mr-1 text-emerald-500" />
                              <span>{listing.bid_count} bids</span>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <button
                              onClick={() => {
                                trackView(listing.id);
                                setSelectedListing(listing);
                                setShowBidModal(true);
                              }}
                              className="flex-1 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white px-4 py-2 rounded-xl text-sm font-semibold shadow-lg hover:shadow-xl transform transition-all duration-200 hover:scale-105"
                            >
                              Place Bid
                            </button>
                            {listing.farmer_phone && (
                              <button
                                onClick={() => {
                                  setContactInfo({
                                    name: listing.farmer_name || 'Farmer',
                                    phone: listing.farmer_phone!,
                                    location: listing.farmer_location,
                                    type: 'farmer',
                                    context: `${listing.crop_type} - ${listing.title}`
                                  });
                                  setShowContactModal(true);
                                }}
                                className="flex items-center justify-center px-3 py-2 text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-xl transition-colors border border-blue-200 hover:border-blue-300"
                                title={`Contact ${listing.farmer_name}`}
                              >
                                <Phone className="h-4 w-4 mr-1" />
                                <span className="text-sm font-medium">Contact</span>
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

          {activeTab === 'bids' && (
            <div className="space-y-6">
              <div className="bg-white/90 backdrop-blur-sm shadow-xl rounded-2xl overflow-hidden border border-emerald-200/50">
                <div className="px-6 py-4 bg-gradient-to-r from-emerald-50 to-teal-50 border-b border-emerald-200/50">
                  <div className="flex items-center">
                    <MessageCircle className="h-6 w-6 text-emerald-600 mr-3" />
                    <h3 className="text-xl font-semibold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
                      My Bids
                    </h3>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  {isLoading ? (
                    <div className="flex flex-col items-center justify-center py-16">
                      <div className="relative mb-4">
                        <div className="animate-spin rounded-full h-12 w-12 border-4 border-emerald-200"></div>
                        <div className="animate-spin rounded-full h-12 w-12 border-4 border-emerald-500 border-t-transparent absolute top-0 left-0"></div>
                      </div>
                      <p className="text-emerald-600 font-medium">💼 Loading your bids...</p>
                    </div>
                  ) : bids.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-16 bg-gradient-to-br from-emerald-50/50 to-teal-50/50">
                      <div className="p-4 bg-gradient-to-br from-emerald-100 to-teal-100 rounded-full mb-6">
                        <MessageCircle className="h-12 w-12 text-emerald-600" />
                      </div>
                      <h3 className="text-xl font-semibold text-gray-700 mb-2">No bids yet 💼</h3>
                      <p className="text-gray-500 text-center max-w-md">
                        Start browsing crop listings and place your first bid to connect with local farmers.
                      </p>
                    </div>
                  ) : (
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gradient-to-r from-emerald-50 to-teal-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-emerald-700 uppercase tracking-wider">Crop & Farmer</th>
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
                                <div className="flex items-center mb-2">
                                  <Package className="h-4 w-4 text-emerald-600 mr-2" />
                                  <div>
                                    <div className="text-sm font-medium text-gray-900">{bid.crop_type}</div>
                                    {bid.crop_variety && (
                                      <div className="text-xs text-emerald-600 font-medium">{bid.crop_variety}</div>
                                    )}
                                  </div>
                                </div>
                                <div className="bg-emerald-50/50 rounded-lg p-2 border border-emerald-100">
                                  <div className="flex items-center mb-1">
                                    <Users className="h-3 w-3 text-emerald-600 mr-1" />
                                    <div className="text-sm font-semibold text-emerald-800">
                                      {bid.farmer_name || 'Farmer'}
                                    </div>
                                    {bid.farmer_rating && (
                                      <div className="ml-2 flex items-center">
                                        <Star className="h-3 w-3 text-amber-400 fill-current" />
                                        <span className="text-xs text-amber-600 ml-1">{bid.farmer_rating.toFixed(1)}</span>
                                      </div>
                                    )}
                                  </div>
                                  {bid.farmer_location && (
                                    <div className="flex items-center">
                                      <MapPin className="h-3 w-3 text-emerald-500 mr-1" />
                                      <div className="text-xs text-emerald-700 font-medium">{bid.farmer_location}</div>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div>
                                <div className="text-sm text-gray-900">{formatCurrency(bid.offered_price_per_quintal)}/quintal</div>
                                <div className="text-sm text-gray-500">{bid.quantity_requested_quintals} quintals</div>
                                <div className="text-xs text-gray-400">Total: {formatCurrency(bid.total_bid_amount)}</div>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(bid.status)}`}>
                                {bid.status.replace('_', ' ')}
                              </span>
                              {bid.status === 'counter_offered' && (
                                <div className="mt-1 text-xs text-blue-600">
                                  Counter: {formatCurrency(bid.counter_offer_price_per_quintal || 0)}/quintal
                                </div>
                              )}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              {formatDateTime(bid.valid_until)}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                              <div className="flex flex-col space-y-2">
                                <div className="flex space-x-2">
                                  {bid.status === 'pending' && (
                                    <>
                                      <button
                                        onClick={() => {
                                          setSelectedBid(bid);
                                          setBidForm({
                                            offered_price_per_quintal: bid.offered_price_per_quintal.toString(),
                                            quantity_requested_quintals: bid.quantity_requested_quintals.toString(),
                                            payment_terms: bid.payment_terms,
                                            pickup_preference: bid.pickup_preference || 'self_pickup',
                                            preferred_pickup_date: bid.preferred_pickup_date || '',
                                            delivery_address: bid.delivery_address || '',
                                            message_to_farmer: bid.message_to_farmer || '',
                                            valid_for_hours: 72
                                          });
                                          setShowUpdateBidModal(true);
                                        }}
                                        className="text-blue-600 hover:text-blue-900"
                                      >
                                        <Edit className="h-4 w-4" />
                                      </button>
                                      <button
                                        onClick={() => withdrawBid(bid.id)}
                                        className="text-red-600 hover:text-red-900"
                                      >
                                        <X className="h-4 w-4" />
                                      </button>
                                    </>
                                  )}
                                  {bid.status === 'counter_offered' && (
                                    <button
                                      onClick={() => {
                                        setSelectedBid(bid);
                                        setCounterResponse({
                                          response_type: 'accept',
                                          new_price_per_quintal: bid.counter_offer_price_per_quintal?.toString() || '',
                                          new_quantity_quintals: bid.counter_offer_quantity_quintals?.toString() || '',
                                          message: ''
                                        });
                                        setShowCounterResponseModal(true);
                                      }}
                                      className="text-green-600 hover:text-green-900"
                                    >
                                      Respond
                                    </button>
                                  )}
                                </div>
                                
                                {/* Contact Farmer Button - Available for all bid statuses */}
                                {bid.farmer_phone && (
                                  <button
                                    onClick={() => {
                                      setContactInfo({
                                        name: bid.farmer_name || 'Farmer',
                                        phone: bid.farmer_phone!,
                                        location: bid.farmer_location,
                                        type: 'farmer',
                                        context: `Bid on ${bid.crop_type} - ${bid.status}`
                                      });
                                      setShowContactModal(true);
                                    }}
                                    className="flex items-center justify-center px-3 py-1 text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors border border-blue-200 hover:border-blue-300"
                                    title={`Contact ${bid.farmer_name}`}
                                  >
                                    <Phone className="h-3 w-3 mr-1" />
                                    <span className="text-xs font-medium">Contact</span>
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'transactions' && (
            <div className="space-y-6">
              <div className="bg-white/90 backdrop-blur-sm shadow-xl rounded-2xl overflow-hidden border border-emerald-200/50">
                <div className="px-6 py-4 bg-gradient-to-r from-emerald-50 to-teal-50 border-b border-emerald-200/50">
                  <div className="flex items-center">
                    <History className="h-6 w-6 text-emerald-600 mr-3" />
                    <h3 className="text-xl font-semibold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
                      My Transactions
                    </h3>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  {isLoading ? (
                    <div className="flex flex-col items-center justify-center py-16">
                      <div className="relative mb-4">
                        <div className="animate-spin rounded-full h-12 w-12 border-4 border-emerald-200"></div>
                        <div className="animate-spin rounded-full h-12 w-12 border-4 border-emerald-500 border-t-transparent absolute top-0 left-0"></div>
                      </div>
                      <p className="text-emerald-600 font-medium">📦 Loading transactions...</p>
                    </div>
                  ) : transactions.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-16 bg-gradient-to-br from-emerald-50/50 to-teal-50/50">
                      <div className="p-4 bg-gradient-to-br from-emerald-100 to-teal-100 rounded-full mb-6">
                        <History className="h-12 w-12 text-emerald-600" />
                      </div>
                      <h3 className="text-xl font-semibold text-gray-700 mb-2">No transactions yet 🤝</h3>
                      <p className="text-gray-500 text-center max-w-md">
                        Your successful bids and completed deals will appear here once farmers accept your offers.
                      </p>
                    </div>
                  ) : (
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gradient-to-r from-emerald-50 to-teal-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-emerald-700 uppercase tracking-wider">Crop & Details</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-emerald-700 uppercase tracking-wider">Farmer Information</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-emerald-700 uppercase tracking-wider">Price & Quantity</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-emerald-700 uppercase tracking-wider">Status</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-emerald-700 uppercase tracking-wider">Date</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-emerald-700 uppercase tracking-wider">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {transactions.map((transaction) => (
                          <tr key={transaction.id} className="hover:bg-emerald-50/50 transition-colors">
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
                                    {transaction.farmer_name || 'Farmer'}
                                  </div>
                                </div>
                                {transaction.farmer_location && (
                                  <div className="flex items-center">
                                    <MapPin className="h-3 w-3 text-emerald-500 mr-1" />
                                    <div className="text-xs text-emerald-700 font-medium">{transaction.farmer_location}</div>
                                  </div>
                                )}
                                {transaction.farmer_phone && (
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center">
                                      <Phone className="h-3 w-3 text-emerald-500 mr-1" />
                                      <div className="text-xs text-emerald-700">{transaction.farmer_phone}</div>
                                    </div>
                                    <button
                                      onClick={() => {
                                        setContactInfo({
                                          name: transaction.farmer_name || 'Farmer',
                                          phone: transaction.farmer_phone!,
                                          location: transaction.farmer_location,
                                          type: 'farmer',
                                          context: `Transaction - ${transaction.crop_type} (${transaction.status})`
                                        });
                                        setShowContactModal(true);
                                      }}
                                      className="px-2 py-1 text-xs text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-md transition-colors border border-blue-200 hover:border-blue-300 font-medium"
                                      title={`Contact ${transaction.farmer_name}`}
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
                              <div className="flex flex-wrap gap-1.5">
                                {/* Show Pay Farmer button for pending_payment status */}
                                {transaction.status === 'pending_payment' && (
                                  <button
                                    onClick={() => {
                                      setSelectedTransactionForPayment(transaction);
                                      setShowFarmerPaymentModal(true);
                                    }}
                                    className="inline-flex items-center justify-center px-2.5 py-1 bg-gradient-to-r from-orange-500 to-red-500 text-white text-[10px] font-bold rounded-md hover:from-orange-600 hover:to-red-600 transition-all duration-200 shadow-sm hover:shadow animate-pulse whitespace-nowrap"
                                    title="Complete payment for this transaction"
                                  >
                                    <IndianRupee className="h-3 w-3 mr-0.5" />
                                    Pay
                                  </button>
                                )}
                                
                                {/* Show service booking after payment completed */}
                                {(transaction.status === 'payment_completed' || transaction.status === 'confirmed' || transaction.status === 'in_progress') && (
                                  <button
                                    onClick={() => openServiceBookingModal(transaction)}
                                    className="inline-flex items-center justify-center px-2.5 py-1 bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-[10px] font-bold rounded-md hover:from-emerald-600 hover:to-teal-600 transition-all duration-200 shadow-sm hover:shadow whitespace-nowrap"
                                    title="Book vendor services"
                                  >
                                    <Truck className="h-3 w-3 mr-0.5" />
                                    Services
                                  </button>
                                )}
                                
                                {/* Show rating option for completed transactions */}
                                {transaction.status === 'completed' && (
                                  transaction.farmer_rating ? (
                                    <div className="flex items-center gap-0.5" title={`Rated ${transaction.farmer_rating}/5`}>
                                      {[1, 2, 3, 4, 5].map((star) => (
                                        <Star
                                          key={star}
                                          className={`h-3.5 w-3.5 ${
                                            star <= (transaction.farmer_rating || 0)
                                              ? 'text-yellow-400 fill-yellow-400'
                                              : 'text-gray-300'
                                          }`}
                                        />
                                      ))}
                                    </div>
                                  ) : (
                                    <button
                                      onClick={() => {
                                        setSelectedTransaction(transaction);
                                        setRatingData({ rating: 5, feedback: '' });
                                        setShowRatingModal(true);
                                      }}
                                      className="inline-flex items-center justify-center px-2.5 py-1 bg-gradient-to-r from-yellow-500 to-amber-500 text-white text-[10px] font-bold rounded-md hover:from-yellow-600 hover:to-amber-600 transition-all duration-200 shadow-sm hover:shadow whitespace-nowrap"
                                      title="Rate this farmer"
                                    >
                                      <Star className="h-3 w-3 mr-0.5" />
                                      Rate
                                    </button>
                                  )
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'analytics' && analytics && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white shadow rounded-lg p-6">
                  <h4 className="text-lg font-medium text-gray-900 mb-4">Bidding Summary</h4>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Total Bids Submitted:</span>
                      <span className="font-medium">{analytics.total_bids_submitted}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Pending Bids:</span>
                      <span className="font-medium text-yellow-600">{analytics.pending_bids}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Accepted Bids:</span>
                      <span className="font-medium text-green-600">{analytics.accepted_bids}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Success Rate:</span>
                      <span className="font-medium">{analytics.success_rate_percentage.toFixed(1)}%</span>
                    </div>
                  </div>
                </div>

                <div className="bg-white shadow rounded-lg p-6">
                  <h4 className="text-lg font-medium text-gray-900 mb-4">Purchase Summary</h4>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Completed Purchases:</span>
                      <span className="font-medium">{analytics.completed_purchases}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Total Spent:</span>
                      <span className="font-medium">{formatCurrency(analytics.total_spent)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Average Purchase Value:</span>
                      <span className="font-medium">{formatCurrency(analytics.average_purchase_value)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Enhanced Bid Modal */}
      {showBidModal && selectedListing && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm overflow-y-auto h-full w-full z-50 flex items-center justify-center p-2 sm:p-4">
          <div className="relative w-full max-w-sm sm:max-w-2xl lg:max-w-4xl bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl border border-emerald-200/50 max-h-[95vh] sm:max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="relative p-6 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-t-2xl">
              <div className="flex justify-between items-center">
                <div className="flex items-center">
                  <div className="p-2 bg-white/20 rounded-xl mr-3">
                    <ShoppingCart className="h-6 w-6 text-white" />
                  </div>
                  <h3 className="text-xl font-bold text-white">Place Your Bid</h3>
                </div>
                <button
                  onClick={closeBidModal}
                  className="p-2 text-white/80 hover:text-white hover:bg-white/20 rounded-xl transition-all"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
            
            {/* Listing Info */}
            <div className="p-4 sm:p-6 bg-gradient-to-r from-emerald-50 to-teal-50 border-b border-emerald-100">
              <div className="flex items-center mb-3">
                <Package className="h-5 w-5 text-emerald-600 mr-2" />
                <h4 className="font-bold text-emerald-800 text-lg">{selectedListing.title}</h4>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-4 text-sm">
                <div className="flex items-center text-emerald-700">
                  <IndianRupee className="h-4 w-4 mr-1" />
                  <span className="font-semibold">{formatCurrency(selectedListing.base_price_per_quintal)}/quintal</span>
                </div>
                <div className="flex items-center text-emerald-700">
                  <Package className="h-4 w-4 mr-1" />
                  <span className="font-semibold">
                    {selectedListing.quantity_available_quintals} quintals available
                    {selectedListing.quantity_sold_quintals && selectedListing.quantity_sold_quintals > 0 && (
                      <span className="text-blue-600 text-xs ml-1">
                        ({selectedListing.quantity_sold_quintals} quintals sold)
                      </span>
                    )}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-4 sm:p-6">
              {/* Main Form Grid - 2 columns on desktop, 1 on mobile */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6">
                
                {/* Left Column */}
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Your Bid Price (₹/quintal)</label>
                    <div className="relative">
                      <IndianRupee className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-emerald-600" />
                      <input
                        type="number"
                        step="0.01"
                        value={bidForm.offered_price_per_quintal}
                        onChange={(e) => setBidForm({...bidForm, offered_price_per_quintal: e.target.value})}
                        className="pl-10 w-full px-4 py-3 bg-white border border-emerald-200/50 rounded-xl shadow-sm focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all text-lg font-semibold"
                        placeholder="Enter your price"
                      />
                    </div>
                    {selectedListing && selectedListing.min_acceptable_price_per_quintal && (
                      <p className="mt-2 text-sm text-gray-600">
                        Minimum acceptable: ₹{Number(selectedListing.min_acceptable_price_per_quintal).toLocaleString()}/quintal
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-800 mb-2">Quantity Required (quintals) 📦</label>
                    <div className="relative">
                      <Package className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-emerald-600" />
                      <input
                        type="number"
                        value={bidForm.quantity_requested_quintals}
                        onChange={(e) => setBidForm({...bidForm, quantity_requested_quintals: e.target.value})}
                        className="pl-10 w-full px-4 py-3 bg-white border border-emerald-200/50 rounded-xl shadow-sm focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all text-lg font-semibold"
                        placeholder="Quantity in quintals"
                      />
                    </div>
                    {selectedListing && (
                      <div className="mt-2 text-sm">
                        {Number(selectedListing.min_order_quantity_quintals) > Number(selectedListing.quantity_available_quintals) ? (
                          <div className="bg-orange-50 border border-orange-200 rounded-lg p-3">
                            <p className="text-orange-700 font-semibold">⚠️ Special Notice</p>
                            <p className="text-orange-600 text-sm mt-1">
                              Listed minimum: {Number(selectedListing.min_order_quantity_quintals).toLocaleString()}quintals<br/>
                              Effective minimum: {Number(selectedListing.quantity_available_quintals).toLocaleString()}quintals<br/>
                              <span className="text-xs italic">Farmer needs to update listing</span>
                            </p>
                          </div>
                        ) : (
                          <p className="text-gray-600">
                            Minimum order: {Number(selectedListing.min_order_quantity_quintals).toLocaleString()}quintals
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-800 mb-2">Payment Terms 💳</label>
                    <select
                      value={bidForm.payment_terms}
                      onChange={(e) => setBidForm({...bidForm, payment_terms: e.target.value})}
                      className="w-full px-4 py-3 bg-white border border-emerald-200/50 rounded-xl shadow-sm focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all"
                    >
                      <option value="advance_partial">📊 Partial Advance</option>
                      <option value="advance_full">💰 Full Advance</option>
                      <option value="on_delivery">🚚 On Delivery</option>
                      <option value="credit_7_days">📅 7 Days Credit</option>
                      <option value="credit_15_days">📅 15 Days Credit</option>
                      <option value="credit_30_days">📅 30 Days Credit</option>
                    </select>
                  </div>
                </div>

                {/* Right Column */}
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-800 mb-2">Pickup Method 🚛</label>
                    <select
                      value={bidForm.pickup_preference}
                      onChange={(e) => setBidForm({...bidForm, pickup_preference: e.target.value})}
                      className="w-full px-4 py-3 bg-white border border-emerald-200/50 rounded-xl shadow-sm focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all"
                    >
                      <option value="self_pickup">🏃‍♂️ Self Pickup</option>
                      <option value="farmer_delivery">👨‍🌾 Farmer Delivery</option>
                      <option value="third_party">🚚 Third Party</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-800 mb-2">Message to Farmer (Optional) 💬</label>
                    <textarea
                      value={bidForm.message_to_farmer}
                      onChange={(e) => setBidForm({...bidForm, message_to_farmer: e.target.value})}
                      className="w-full px-4 py-3 bg-white border border-emerald-200/50 rounded-xl shadow-sm focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all resize-none"
                      rows={4}
                      placeholder="Any special requirements or notes for the farmer..."
                    />
                  </div>
                </div>
              </div>

              {/* Total Amount - Full Width */}
              {bidForm.offered_price_per_quintal && bidForm.quantity_requested_quintals && (
                <div className="mt-4 lg:mt-6 p-4 bg-gradient-to-r from-emerald-50 to-teal-50 rounded-xl border-2 border-emerald-200/50">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <span className="text-emerald-700 font-semibold text-base sm:text-lg">Total Bid Amount:</span>
                    <span className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
                      {formatCurrency(parseFloat(bidForm.offered_price_per_quintal) * parseFloat(bidForm.quantity_requested_quintals))}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Enhanced Footer */}
            <div className="p-4 sm:p-6 bg-gradient-to-r from-gray-50 to-emerald-50/30 rounded-b-2xl border-t border-emerald-100">
              {bidModalError && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl">
                  <div className="flex items-center">
                    <AlertCircle className="h-4 w-4 text-red-500 mr-2" />
                    <p className="text-red-700 text-sm">{bidModalError}</p>
                  </div>
                </div>
              )}
              <div className="flex flex-col sm:flex-row gap-3 sm:space-x-3 sm:gap-0">
                <button
                  onClick={closeBidModal}
                  className="flex-1 px-6 py-3 text-sm font-semibold text-gray-700 bg-white border border-gray-300 rounded-xl hover:bg-gray-50 hover:shadow-md transition-all duration-200"
                >
                  Cancel
                </button>
                <button
                  onClick={submitBid}
                  disabled={isLoading}
                  className="flex-1 px-6 py-3 text-sm font-semibold text-white bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 rounded-xl shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
                >
                  {isLoading ? 'Submitting...' : 'Submit Bid'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Update Bid Modal */}
      {showUpdateBidModal && selectedBid && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium text-gray-900">Update Bid</h3>
              <button
                onClick={closeUpdateBidModal}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <div className="mb-4 p-3 bg-gray-50 rounded">
              <h4 className="font-medium">{selectedBid.crop_type}</h4>
              <p className="text-sm text-gray-600">Current Bid: {formatCurrency(selectedBid.offered_price_per_quintal)}/quintal</p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">New Price (₹/quintal)</label>
                <input
                  type="number"
                  step="0.01"
                  value={bidForm.offered_price_per_quintal}
                  onChange={(e) => setBidForm({...bidForm, offered_price_per_quintal: e.target.value})}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-green-500 focus:border-green-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Quantity (quintals)</label>
                <input
                  type="number"
                  value={bidForm.quantity_requested_quintals}
                  onChange={(e) => setBidForm({...bidForm, quantity_requested_quintals: e.target.value})}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-green-500 focus:border-green-500"
                />
              </div>

              {updateBidModalError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-md">
                  <div className="flex items-center">
                    <AlertCircle className="h-4 w-4 text-red-500 mr-2" />
                    <p className="text-red-700 text-sm">{updateBidModalError}</p>
                  </div>
                </div>
              )}

              <div className="flex space-x-3">
                <button
                  onClick={closeUpdateBidModal}
                  className="flex-1 px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200"
                >
                  Cancel
                </button>
                <button
                  onClick={updateBid}
                  disabled={isLoading}
                  className="flex-1 px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-md hover:bg-green-700 disabled:opacity-50"
                >
                  {isLoading ? 'Updating...' : 'Update Bid'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Counter Offer Response Modal */}
      {showCounterResponseModal && selectedBid && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium text-gray-900">Respond to Counter Offer</h3>
              <button
                onClick={closeCounterResponseModal}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <div className="mb-4 p-3 bg-blue-50 rounded">
              <h4 className="font-medium">{selectedBid.crop_type}</h4>
              <p className="text-sm text-gray-600">Counter Offer: {formatCurrency(selectedBid.counter_offer_price_per_quintal || 0)}/quintal</p>
              {selectedBid.counter_offer_message && (
                <p className="text-sm text-gray-600 mt-2">{selectedBid.counter_offer_message}</p>
              )}
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Response</label>
                <div className="mt-2 space-y-2">
                  <label className="flex items-center">
                    <input
                      type="radio"
                      name="response_type"
                      value="accept"
                      checked={counterResponse.response_type === 'accept'}
                      onChange={(e) => setCounterResponse({...counterResponse, response_type: e.target.value})}
                      className="focus:ring-green-500 h-4 w-4 text-green-600 border-gray-300"
                    />
                    <span className="ml-2 text-sm text-gray-700">Accept Counter Offer</span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="radio"
                      name="response_type"
                      value="counter"
                      checked={counterResponse.response_type === 'counter'}
                      onChange={(e) => setCounterResponse({...counterResponse, response_type: e.target.value})}
                      className="focus:ring-green-500 h-4 w-4 text-green-600 border-gray-300"
                    />
                    <span className="ml-2 text-sm text-gray-700">Make Counter Counter Offer</span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="radio"
                      name="response_type"
                      value="reject"
                      checked={counterResponse.response_type === 'reject'}
                      onChange={(e) => setCounterResponse({...counterResponse, response_type: e.target.value})}
                      className="focus:ring-green-500 h-4 w-4 text-green-600 border-gray-300"
                    />
                    <span className="ml-2 text-sm text-gray-700">Reject Counter Offer</span>
                  </label>
                </div>
              </div>

              {counterResponse.response_type === 'counter' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Your Price (₹/quintal)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={counterResponse.new_price_per_quintal}
                      onChange={(e) => setCounterResponse({...counterResponse, new_price_per_quintal: e.target.value})}
                      className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-green-500 focus:border-green-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Quantity (quintals)</label>
                    <input
                      type="number"
                      value={counterResponse.new_quantity_quintals}
                      onChange={(e) => setCounterResponse({...counterResponse, new_quantity_quintals: e.target.value})}
                      className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-green-500 focus:border-green-500"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700">Message (Optional)</label>
                <textarea
                  value={counterResponse.message}
                  onChange={(e) => setCounterResponse({...counterResponse, message: e.target.value})}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-green-500 focus:border-green-500"
                  rows={3}
                />
              </div>

              {counterResponseModalError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-md">
                  <div className="flex items-center">
                    <AlertCircle className="h-4 w-4 text-red-500 mr-2" />
                    <p className="text-red-700 text-sm">{counterResponseModalError}</p>
                  </div>
                </div>
              )}

              <div className="flex space-x-3">
                <button
                  onClick={closeCounterResponseModal}
                  className="flex-1 px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200"
                >
                  Cancel
                </button>
                <button
                  onClick={respondToCounterOffer}
                  disabled={isLoading}
                  className="flex-1 px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-md hover:bg-green-700 disabled:opacity-50"
                >
                  {isLoading ? 'Responding...' : 'Respond'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Photo Modal */}
      {showPhotoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
          <div className="relative max-w-4xl max-h-[90vh] w-full mx-4">
            {/* Close Button */}
            <button
              onClick={() => setShowPhotoModal(false)}
              className="absolute top-4 right-4 z-10 p-2 bg-black/50 text-white rounded-full hover:bg-black/70 transition-colors"
            >
              <X className="h-6 w-6" />
            </button>
            
            {/* Navigation Buttons */}
            {selectedPhotos.length > 1 && (
              <>
                <button
                  onClick={() => setCurrentPhotoIndex(prev => prev > 0 ? prev - 1 : selectedPhotos.length - 1)}
                  className="absolute left-4 top-1/2 -translate-y-1/2 z-10 p-3 bg-black/50 text-white rounded-full hover:bg-black/70 transition-colors"
                >
                  <ChevronLeft className="h-6 w-6" />
                </button>
                <button
                  onClick={() => setCurrentPhotoIndex(prev => prev < selectedPhotos.length - 1 ? prev + 1 : 0)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 z-10 p-3 bg-black/50 text-white rounded-full hover:bg-black/70 transition-colors"
                >
                  <ChevronRight className="h-6 w-6" />
                </button>
              </>
            )}
            
            {/* Photo Display */}
            <div className="bg-white rounded-2xl overflow-hidden shadow-2xl">
              <div className="relative">
                <img
                  src={`http://localhost:8000${selectedPhotos[currentPhotoIndex]}`}
                  alt={`Crop photo ${currentPhotoIndex + 1}`}
                  className="w-full h-auto max-h-[70vh] object-contain"
                />
                
                {/* Photo Counter */}
                {selectedPhotos.length > 1 && (
                  <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/70 text-white px-3 py-1 rounded-full text-sm">
                    {currentPhotoIndex + 1} of {selectedPhotos.length}
                  </div>
                )}
              </div>
              
              {/* Photo Info */}
              <div className="p-4 border-t border-gray-200">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-emerald-500 rounded-full"></div>
                    <span className="text-sm text-gray-600">Photo verified by farmer</span>
                  </div>
                  <div className="text-sm text-gray-500">
                    Crop verification photo
                  </div>
                </div>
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
                    <h3 className="text-xl font-bold text-white">Rate Your Experience</h3>
                    <p className="text-yellow-100 text-sm">How was your transaction with {selectedTransaction.farmer_name}?</p>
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
                <label className="block text-sm font-semibold text-gray-900 mb-3">Rate the Farmer</label>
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
                  {ratingData.rating === 5 && '⭐ Excellent!'}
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
                  placeholder="Share your experience with this farmer... (e.g., quality of product, communication, delivery)"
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

      {/* ✅ DIRECT FARMER PAYMENT MODAL */}
      {showFarmerPaymentModal && selectedTransactionForPayment && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm overflow-y-auto h-full w-full z-50 flex items-center justify-center p-4">
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md">
            {/* Header */}
            <div className="p-6 bg-gradient-to-r from-blue-500 to-cyan-500 text-white rounded-t-2xl flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold flex items-center">
                  <IndianRupee className="h-6 w-6 mr-2" />
                  Pay Farmer Directly
                </h2>
                <p className="text-blue-100 mt-1 text-sm">Complete payment for your crop purchase</p>
              </div>
              <button
                onClick={() => {
                  setShowFarmerPaymentModal(false);
                  setSelectedTransactionForPayment(null);
                }}
                className="text-white hover:bg-white/20 p-2 rounded-xl transition-colors"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {/* Transaction Details */}
              <div className="bg-blue-50 border-2 border-blue-200 rounded-xl p-4">
                <h3 className="font-bold text-gray-900 mb-3">Payment Summary</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Farmer:</span>
                    <span className="font-semibold text-gray-900">{selectedTransactionForPayment.farmer_name || 'Unknown'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Crop Type:</span>
                    <span className="font-semibold text-gray-900">{selectedTransactionForPayment.crop_type}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Quantity:</span>
                    <span className="font-semibold text-gray-900">{selectedTransactionForPayment.quantity_quintals} quintals</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Price/Quintal:</span>
                    <span className="font-semibold text-gray-900">₹{Number(selectedTransactionForPayment.agreed_price_per_quintal || 0).toLocaleString('en-IN')}</span>
                  </div>
                  <div className="border-t border-blue-200 pt-2 mt-2 flex justify-between">
                    <span className="text-gray-900 font-bold">Total Amount:</span>
                    <span className="text-2xl font-bold text-blue-600">₹{formatCurrency(selectedTransactionForPayment.total_amount)}</span>
                  </div>
                </div>
              </div>

              {/* Farmer Info */}
              <div className="bg-gray-50 border-2 border-gray-200 rounded-xl p-4">
                <h3 className="font-bold text-gray-900 mb-3">Farmer Details</h3>
                <div className="space-y-2 text-sm">
                  {selectedTransactionForPayment.farmer_location && (
                    <div className="flex items-center">
                      <MapPin className="h-4 w-4 text-blue-600 mr-2" />
                      <span className="text-gray-700">{selectedTransactionForPayment.farmer_location}</span>
                    </div>
                  )}
                  {selectedTransactionForPayment.farmer_phone && (
                    <div className="flex items-center">
                      <Phone className="h-4 w-4 text-blue-600 mr-2" />
                      <span className="text-gray-700">{selectedTransactionForPayment.farmer_phone}</span>
                    </div>
                  )}
                  {selectedTransactionForPayment.farmer_rating && (
                    <div className="flex items-center">
                      <Star className="h-4 w-4 text-yellow-400 fill-yellow-400 mr-2" />
                      <span className="text-gray-700">{selectedTransactionForPayment.farmer_rating.toFixed(1)} rating</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Payment Button */}
              <button
                onClick={() => handlePayFarmerDirectly(selectedTransactionForPayment)}
                disabled={farmPaymentLoading}
                className="w-full bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 text-white font-bold py-3 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed active:scale-95 flex items-center justify-center"
              >
                {farmPaymentLoading ? (
                  <>
                    <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full mr-2"></div>
                    Processing...
                  </>
                ) : (
                  <>
                    <IndianRupee className="h-5 w-5 mr-2" />
                    Pay ₹{formatCurrency(selectedTransactionForPayment.total_amount)} Now
                  </>
                )}
              </button>

              <button
                onClick={() => {
                  setShowFarmerPaymentModal(false);
                  setSelectedTransactionForPayment(null);
                }}
                disabled={farmPaymentLoading}
                className="w-full text-gray-600 hover:text-gray-900 font-semibold py-2 rounded-xl transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ✅ VENDOR SERVICE BOOKING MODAL (BUYER-SIDE) */}
      {showServiceModal && selectedTransactionForService && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50 flex items-center justify-center p-4">
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="sticky top-0 p-6 bg-gradient-to-r from-green-500 to-teal-500 text-white flex justify-between items-center rounded-t-2xl z-10 shadow-lg">
              <div>
                <h2 className="text-2xl font-bold flex items-center">
                  <Truck className="h-6 w-6 mr-2" />
                  Arrange Delivery & Services
                </h2>
                <p className="text-green-100 mt-1 text-sm">You won the bid! Select services to deliver and manage your crops</p>
              </div>
              <button
                onClick={() => {
                  setShowServiceModal(false);
                  setSelectedTransactionForService(null);
                  setSelectedServiceType(null);
                  setVendorServiceError('');
                  setAvailableVendors([]);
                }}
                className="text-white hover:bg-white/20 p-2 rounded-xl transition-colors flex-shrink-0"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="p-6">
              {/* Transaction Summary - CROP PURCHASE */}
              <div className="mb-6 p-4 bg-gradient-to-r from-blue-50 to-cyan-50 rounded-xl border-2 border-blue-200">
                <h3 className="font-bold text-gray-900 mb-3 flex items-center">
                  <ShoppingCart className="h-5 w-5 mr-2 text-blue-600" />
                  ✅ Your Crop Purchase (Already Paid)
                </h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="bg-white rounded p-2">
                    <p className="text-gray-600 text-xs">Crop Type</p>
                    <p className="font-semibold text-gray-900">{selectedTransactionForService.crop_type}</p>
                  </div>
                  <div className="bg-white rounded p-2">
                    <p className="text-gray-600 text-xs">Quantity</p>
                    <p className="font-semibold text-gray-900">{selectedTransactionForService.quantity_quintals}Q</p>
                  </div>
                  <div className="bg-white rounded p-2">
                    <p className="text-gray-600 text-xs">Price per Quintal</p>
                    <p className="font-semibold text-blue-600">₹{Number(selectedTransactionForService.agreed_price_per_quintal || 0).toLocaleString('en-IN')}</p>
                  </div>
                  <div className="bg-blue-500 rounded p-2">
                    <p className="text-white text-xs font-semibold">Total Amount Paid</p>
                    <p className="font-bold text-white text-lg">₹{formatCurrency(selectedTransactionForService.total_amount)}</p>
                  </div>
                </div>
              </div>

              {/* Additional Services - SEPARATE COST */}
              <div className="mb-6 p-4 bg-gradient-to-r from-orange-50 to-amber-50 rounded-xl border-2 border-orange-200">
                <h3 className="font-bold text-gray-900 mb-2 flex items-center">
                  <Truck className="h-5 w-5 mr-2 text-orange-600" />
                  📦 Add Delivery & Logistics Services (Separate Cost)
                </h3>
                <p className="text-sm text-gray-600 mb-3">Select a vendor for delivery, storage, packaging, or processing of your crops. This is a SEPARATE charge from your crop purchase.</p>
                <div className="bg-white rounded p-3 border-l-4 border-orange-500">
                  <p className="text-xs text-gray-600">💡 <strong>Note:</strong> Service costs are independent of your crop purchase. You only pay vendors if you book their services below.</p>
                </div>
              </div>

              {vendorServiceError && (
                <div className="mb-4 p-4 bg-red-50 border-2 border-red-200 rounded-xl flex items-start">
                  <AlertCircle className="h-5 w-5 text-red-600 mr-3 mt-0.5 flex-shrink-0" />
                  <p className="text-red-700 text-sm font-medium">{vendorServiceError}</p>
                </div>
              )}

              {!selectedServiceType ? (
                // Service Type Selection
                <div>
                  <h3 className="font-bold text-gray-900 mb-4 text-lg">📋 Step 1: Select Service Type</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {[
                      { type: 'transport', label: '🚚 Transport', desc: 'Farm to your location', price: '₹500-1000' },
                      { type: 'storage', label: '🏭 Storage', desc: 'Warehouse storage', price: '₹300-500' },
                      { type: 'packaging', label: '📦 Packaging', desc: 'Professional packaging', price: '₹200-400' },
                      { type: 'processing', label: '⚙️ Processing', desc: 'Cleaning & grading', price: '₹400-800' }
                    ].map((service) => (
                      <button
                        key={service.type}
                        onClick={() => handleSelectServiceType(service.type as 'transport' | 'storage' | 'packaging' | 'processing')}
                        className="p-4 border-2 border-orange-200 rounded-xl hover:border-orange-500 hover:bg-orange-50 transition-all text-left font-medium hover:shadow-md"
                      >
                        <p className="text-lg font-bold text-gray-900">{service.label}</p>
                        <p className="text-sm text-gray-600 mt-1">{service.desc}</p>
                        <p className="text-xs text-orange-600 font-semibold mt-2">{service.price}</p>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                // Vendor Selection
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="font-bold text-gray-900 text-lg flex items-center">
                        👥 Step 2: Select {selectedServiceType.charAt(0).toUpperCase() + selectedServiceType.slice(1)} Vendor
                      </h3>
                      <p className="text-xs text-orange-600 mt-1">💳 <strong>Additional charge</strong> on top of your ₹{formatCurrency(selectedTransactionForService.total_amount)} crop purchase</p>
                    </div>
                    <button
                      onClick={() => {
                        setSelectedServiceType(null);
                        setAvailableVendors([]);
                      }}
                      className="text-gray-600 hover:text-gray-900 text-sm font-medium hover:bg-gray-100 px-3 py-1 rounded-lg transition-all"
                    >
                      ← Change Service
                    </button>
                  </div>

                  {isLoadingVendors ? (
                    <div className="text-center py-8">
                      <div className="animate-spin rounded-full h-10 w-10 border-4 border-green-200 border-t-green-500 mx-auto mb-3"></div>
                      <p className="text-gray-600 font-medium">Searching for vendors...</p>
                      <p className="text-gray-500 text-sm mt-1">This may take a moment</p>
                    </div>
                  ) : availableVendors.length === 0 ? (
                    <div className="text-center py-12 text-gray-600">
                      <Truck className="h-12 w-12 mx-auto text-gray-300 mb-3" />
                      <p className="font-medium text-lg">No vendors available</p>
                      <p className="text-sm mt-1">Try a different service type or location</p>
                    </div>
                  ) : (
                    <div className="space-y-3 max-h-96 overflow-y-auto pr-2">
                      {availableVendors.map((vendor) => (
                        <div key={vendor.id} className="p-4 border-2 border-orange-200 rounded-xl hover:border-orange-400 hover:bg-orange-50 transition-all">
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex-1">
                              <h4 className="font-bold text-gray-900">{vendor.business_name || 'Unknown Vendor'}</h4>
                              <div className="flex items-center gap-3 mt-2 text-sm flex-wrap">
                                <span className="flex items-center">
                                  ⭐ {(vendor.rating || 0).toFixed(1)} ({vendor.rating_count || 0} reviews)
                                </span>
                                {vendor.phone && vendor.phone !== 'N/A' && (
                                  <span className="text-gray-600 text-xs">{vendor.phone}</span>
                                )}
                              </div>
                              {(vendor.address?.city || vendor.address?.state) && (
                                <p className="text-xs text-gray-600 mt-1">
                                  📍 {vendor.address?.city || 'Location'}{vendor.address?.state ? `, ${vendor.address.state}` : ''}
                                </p>
                              )}
                              {vendor.is_verified && (
                                <p className="text-xs text-green-600 mt-1 font-semibold">✅ Verified Vendor</p>
                              )}
                            </div>
                          </div>

                          {/* Cost breakdown */}
                          <div className="bg-gradient-to-r from-orange-100 to-yellow-100 rounded-lg p-3 mb-3 border-l-4 border-orange-500">
                            <div className="flex items-baseline justify-between">
                              <div>
                                <p className="text-xs text-gray-700 font-semibold">Service Cost (Additional)</p>
                                <p className="text-2xl font-bold text-orange-600">₹{(vendor.price || 0).toLocaleString('en-IN')}</p>
                              </div>
                              <div className="text-right">
                                <p className="text-xs text-gray-700">Total you'll pay:</p>
                                <p className="text-xl font-bold text-gray-900">
                                  ₹{formatCurrency((selectedTransactionForService.total_amount || 0) + (vendor.price || 0))}
                                </p>
                              </div>
                            </div>
                            <p className="text-xs text-gray-600 mt-2">
                              = ₹{formatCurrency(selectedTransactionForService.total_amount)} (crop) + ₹{(vendor.price || 0).toLocaleString('en-IN')} (service)
                            </p>
                          </div>

                          <button
                            onClick={() => handleBookVendorService(vendor)}
                            disabled={isLoading}
                            className="w-full bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-semibold py-2 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed active:scale-95"
                          >
                            {isLoading ? (
                              <span className="flex items-center justify-center">
                                <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full mr-2"></div>
                                Processing Payment...
                              </span>
                            ) : (
                              '💳 Book & Pay ₹' + (vendor.price || 0).toLocaleString('en-IN')
                            )}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
    </ProtectedRoute>
  );
}
