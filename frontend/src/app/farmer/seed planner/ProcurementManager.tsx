import { useEffect, useState } from "react";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { Badge } from "../ui/badge";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Textarea } from "../ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../ui/dialog";
import { useToast } from "../ui/use-toast";
import {
  ShoppingCart,
  Users,
  MapPin,
  Star,
  Truck,
  FileText,
  IndianRupee,
  Package,
  Clock,
  CheckCircle,
  AlertCircle,
  Calendar,
  Building,
  Phone,
  Mail,
  Download,
  Navigation,
  XCircle
} from "lucide-react";
// import PageHeader from "../PageHeader";
// import AgriAgentsSidebar from "../AgriAgentsSidebar";
import AgriChatAgent from "../AgriChatAgent";
import AgriAIPilotSidePeek from "./seedplannersidepeek";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000';

interface CropSelection {
  crop_name: string;
  variety?: string;
  season?: string;
  quantity_needed?: number;
  plot_id?: string;
}

interface ProcurementManagerProps {
  onBackToSeedPlanner?: () => void;
  selectedCrop?: CropSelection | null;
}

const ProcurementManager = ({ onBackToSeedPlanner, selectedCrop: propSelectedCrop }: ProcurementManagerProps = {}) => {
  const { toast } = useToast();
  const [selectedSuppliers, setSelectedSuppliers] = useState<string[]>([]);
  const [rfqSent, setRfqSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Helper: Get auth token from sessionStorage with tab-isolated key
  const getAuthToken = (): string | null => {
    try {
      const tabId = typeof window !== 'undefined' ? sessionStorage.getItem('_agri_tab_id') : null;
      if (tabId) {
        const taggedTokenKey = `access_token__${tabId}`;
        const token = typeof window !== 'undefined' ? sessionStorage.getItem(taggedTokenKey) : null;
        if (token) {
          console.log('🔑 [ProcurementManager] ✅ Retrieved token from tab-isolated key');
          return token;
        }
      }
      
      // Fallback to standard key
      const token = typeof window !== 'undefined' ? sessionStorage.getItem('access_token') : null;
      if (token) {
        console.log('🔑 [ProcurementManager] ✅ Retrieved token from standard key');
        return token;
      }
      
      console.log('⚠️ [ProcurementManager] No auth token found in sessionStorage');
      return null;
    } catch (error) {
      console.error('❌ [ProcurementManager] Error retrieving auth token:', error);
      return null;
    }
  };

  // Helper: Resolve user ID from sessionStorage with tab-isolated tagged objects
  const resolveUserId = (): string | null => {
    try {
      // 1. FIRST: Try tagged user object user__${tabId}
      const tabId = typeof window !== 'undefined' ? sessionStorage.getItem('_agri_tab_id') : null;
      if (tabId) {
        const taggedUserKey = `user__${tabId}`;
        const taggedUserStr = typeof window !== 'undefined' ? sessionStorage.getItem(taggedUserKey) : null;
        if (taggedUserStr) {
          const userObj = JSON.parse(taggedUserStr);
          const userId = userObj?.id || userObj?.user_id;
          if (userId) {
            console.log('🔑 [ProcurementManager] ✅ RESOLVED from tagged user object:', userId);
            return userId;
          }
        }
      }

      // 2. Try direct keys in sessionStorage
      const directKeys = ['user_id', 'userId', 'farmer_id', 'farmerId'];
      for (const key of directKeys) {
        const value = typeof window !== 'undefined' ? sessionStorage.getItem(key) : null;
        if (value && value.length > 0) {
          console.log('🔑 [ProcurementManager] ✅ RESOLVED from direct key:', key);
          return value;
        }
      }

      // 3. Try user objects in sessionStorage
      const userObjectKeys = ['currentUser', 'user', 'loggedInUser'];
      for (const key of userObjectKeys) {
        const userStr = typeof window !== 'undefined' ? sessionStorage.getItem(key) : null;
        if (userStr) {
          try {
            const userObj = JSON.parse(userStr);
            const userId = userObj?.id || userObj?.user_id || userObj?.farmer_id;
            if (userId) {
              console.log('🔑 [ProcurementManager] ✅ RESOLVED from user object:', key);
              return userId;
            }
          } catch (e) {
            // Not JSON
          }
        }
      }

      // 4. Try JWT decode from sessionStorage
      const tokenKeys = ['token', 'access_token', 'auth_token'];
      for (const key of tokenKeys) {
        const token = typeof window !== 'undefined' ? sessionStorage.getItem(key) : null;
        if (token && token.includes('.')) {
          try {
            const parts = token.split('.');
            if (parts.length === 3) {
              const decoded = JSON.parse(atob(parts[1]));
              const userId = decoded.sub || decoded.user_id || decoded.id;
              if (userId) {
                console.log('🔑 [ProcurementManager] ✅ RESOLVED from JWT token:', key);
                return userId;
              }
            }
          } catch (e) {
            // Decoding failed
          }
        }
      }

      console.log('❌ [ProcurementManager] Could not resolve userId from any sessionStorage source');
      return null;
    } catch (error) {
      console.error('❌ [ProcurementManager] Error in resolveUserId:', error);
      return null;
    }
  };

  // Get selected crop from props or sessionStorage
  const [selectedCrop, setSelectedCrop] = useState<CropSelection | null>(() => {
    if (propSelectedCrop) return propSelectedCrop;
    
    try {
      const stored = typeof window !== 'undefined' ? sessionStorage.getItem('selected_crop') : null;
      if (stored) {
        const parsed = JSON.parse(stored);
        console.log('📦 [ProcurementManager] Loaded crop selection from sessionStorage:', parsed);
        return parsed;
      }
    } catch (e) {
      console.warn('Failed to load crop selection from sessionStorage', e);
    }
    return null;
  });

  // Dialog states
  const [trackingDialogOpen, setTrackingDialogOpen] = useState(false);
  const [ratingDialogOpen, setRatingDialogOpen] = useState(false);
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [scheduleDialogOpen, setScheduleDialogOpen] = useState(false);
  const [invoiceDialogOpen, setInvoiceDialogOpen] = useState(false);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);

  // Selection states
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [selectedPayment, setSelectedPayment] = useState<any>(null);
  const [selectedInvoice, setSelectedInvoice] = useState<any>(null);
  const [cancellationReason, setCancellationReason] = useState("");
  const [requestRefund, setRequestRefund] = useState(true);

  // Rating system states
  const [rating, setRating] = useState(0);
  const [review, setReview] = useState("");

  // Payment states
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState("");

  // Backend data states
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [rfqs, setRfqs] = useState<any[]>([]);
  const [bids, setBids] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [priceComparison, setPriceComparison] = useState<any>(null);
  const [selectedRfqId, setSelectedRfqId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("suppliers");
  const [pendingPaymentOrder, setPendingPaymentOrder] = useState<any>(null);

  // Seed procurement states
  const [recommendedSeed, setRecommendedSeed] = useState<{
    variety: string;
    type: string;
    quantity_kg: number;
    estimated_cost?: number;
  } | null>(null);
  const [currentOrder, setCurrentOrder] = useState<any>(null);
  const [seedVendors, setSeedVendors] = useState<any[]>([]);
  
  // Shopping cart states
  const [cart, setCart] = useState<any[]>([]);
  const [checkoutDialogOpen, setCheckoutDialogOpen] = useState(false);
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [useScheduledDelivery, setUseScheduledDelivery] = useState(false);
  
  // Delivery schedule states
  const [availableSchedules, setAvailableSchedules] = useState<any[]>([]);
  const [selectedSchedule, setSelectedSchedule] = useState<string | null>(null);
  const [deliveryDate, setDeliveryDate] = useState<string>('');
  const [selectedVendor, setSelectedVendor] = useState<any>(null);

  // Load data from backend on mount and when selectedCrop changes
  useEffect(() => {
    loadProcurementData();
  }, [selectedCrop]);

  const loadProcurementData = async () => {
    setLoading(true);
    setError('');
    try {
      // Build vendor API URL
      const vendorUrl = `${API_BASE_URL}/vendors`;
      
      // Get farmer ID and token
      const farmerId = resolveUserId();
      const token = getAuthToken();
      
      console.log('👤 [ProcurementManager] Farmer ID for orders:', farmerId, 'Token:', token ? '✓' : '✗');
      
      // Build headers with auth token
      const headers = {
        'Content-Type': 'application/json',
        ...(token && { 'Authorization': `Bearer ${token}` })
      };
      
      // Fetch all procurement data in parallel
      const fetchPromises = [
        fetch(vendorUrl, { headers }),
        farmerId ? fetch(`${API_BASE_URL}/rfqs?user_id=${farmerId}`, { headers }) : fetch(`${API_BASE_URL}/rfqs`, { headers }),
        fetch(`${API_BASE_URL}/invoices`, { headers })
      ];
      
      // Add orders fetch if we have farmerId
      if (farmerId) {
        console.log('📦 [ProcurementManager] Fetching orders for farmer:', farmerId);
        fetchPromises.push(fetch(`${API_BASE_URL}/farmer/orders/${farmerId}`, { headers }));
      } else {
        console.warn('⚠️ [ProcurementManager] No farmer ID found - orders will not be fetched');
      }
      
      const responses = await Promise.all(fetchPromises);
      const [vendorsRes, rfqsRes, invoicesRes, ordersRes] = responses;

      if (vendorsRes.ok) {
        const vendorsData = await vendorsRes.json();
        console.log('✅ [ProcurementManager] Vendors loaded:', vendorsData);
        setSuppliers(vendorsData.vendors || []);
      }

      if (rfqsRes.ok) {
        const rfqsData = await rfqsRes.json();
        console.log('📋 [ProcurementManager] RFQs loaded:', rfqsData);
        setRfqs(rfqsData.rfqs || []);
        // If we have RFQs, fetch bids for the first one
        if (rfqsData.rfqs && rfqsData.rfqs.length > 0) {
          const firstRfqId = rfqsData.rfqs[0].id;
          setSelectedRfqId(firstRfqId); // Set the first RFQ as selected
          const bidsRes = await fetch(`${API_BASE_URL}/rfqs/${firstRfqId}/bids`, { headers });
          if (bidsRes.ok) {
            const bidsData = await bidsRes.json();
            console.log('📊 [ProcurementManager] Bids loaded for first RFQ:', bidsData);
            setBids(bidsData.bids || []);
          }
        }
      }

      if (ordersRes && ordersRes.ok) {
        const ordersData = await ordersRes.json();
        console.log('📦 [ProcurementManager] Orders loaded:', ordersData);
        setOrders(ordersData.orders || []);
      } else {
        console.log('[ProcurementManager] No orders endpoint or failed to fetch');
        setOrders([]);
      }

      if (invoicesRes.ok) {
        const invoicesData = await invoicesRes.json();
        console.log('✅ [ProcurementManager] Invoices loaded');
        setInvoices(invoicesData.invoices || []);
      }
    } catch (err) {
      console.error('❌ [ProcurementManager] Error loading procurement data:', err);
      setError('Failed to load procurement data');
    } finally {
      setLoading(false);
    }
  };

  const loadPriceComparison = async (productType: string = 'cotton') => {
    try {
      const token = getAuthToken();
      const headers = {
        'Content-Type': 'application/json',
        ...(token && { 'Authorization': `Bearer ${token}` })
      };
      const res = await fetch(`${API_BASE_URL}/price-comparison?product_type=${encodeURIComponent(productType)}`, { headers });
      if (res.ok) {
        const data = await res.json();
        setPriceComparison(data);
      }
    } catch (err) {
      console.error('❌ [ProcurementManager] Error loading price comparison:', err);
    }
  };

  // ============ SEED PROCUREMENT FUNCTIONS ============

  /**
   * Fetch vendors selling a specific seed variety
   * Called after farmer receives seed recommendation
   */
  const fetchVendorsForSeed = async (seedVariety: string, seedType: string) => {
    setLoading(true);
    try {
      const token = getAuthToken();
      const headers = {
        ...(token && { 'Authorization': `Bearer ${token}` })
      };
      const response = await fetch(
        `${API_BASE_URL}/seed-vendors/${encodeURIComponent(seedVariety)}?seed_type=${encodeURIComponent(seedType)}`,
        { headers }
      );
      
      if (response.ok) {
        const data = await response.json();
        setSeedVendors(data.vendors || []);
        setSuppliers(data.vendors || []); // Also set in suppliers for display
        
        toast({
          title: "Vendors Found",
          description: `Found ${data.count} vendors selling ${seedVariety}`,
        });
        
        return data.vendors;
      } else {
        toast({
          title: "No Vendors Found",
          description: `No vendors currently selling ${seedVariety}`,
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Error fetching seed vendors:', error);
      toast({
        title: "Error",
        description: "Failed to fetch vendors for recommended seed",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  /**
   * Fetch available delivery schedules for a vendor
   */
  const fetchDeliverySchedules = async (vendorId: string, date: string) => {
    setLoading(true);
    try {
      const token = getAuthToken();
      const headers = {
        ...(token && { 'Authorization': `Bearer ${token}` })
      };
      const response = await fetch(
        `${API_BASE_URL}/schedules/available?vendor_id=${vendorId}&date=${date}&booking_type=delivery`,
        { headers }
      );
      
      if (response.ok) {
        const data = await response.json();
        console.log('📅 [ProcurementManager] Schedules response:', data);
        
        // Backend returns schedules with schedule_id, map to id for frontend
        const schedules = (data.schedules || []).map((schedule: any) => ({
          id: schedule.schedule_id,
          start_time: schedule.start_time,
          end_time: schedule.end_time,
          max_capacity: schedule.max_capacity,
          current_bookings: schedule.max_capacity - schedule.available_capacity,
          booking_type: schedule.booking_type,
          date: schedule.date
        }));
        
        setAvailableSchedules(schedules);
        
        toast({
          title: "Schedules Loaded",
          description: `Found ${data.schedules_count || 0} available delivery slots`,
        });
        
        return schedules;
      } else {
        const errorData = await response.json().catch(() => ({}));
        toast({
          title: "No Schedules Available",
          description: errorData.detail || "No delivery slots available for the selected date",
          variant: "destructive",
        });
        setAvailableSchedules([]);
      }
    } catch (error) {
      console.error('Error fetching delivery schedules:', error);
      toast({
        title: "Error",
        description: "Failed to fetch delivery schedules",
        variant: "destructive",
      });
      setAvailableSchedules([]);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Create RFQ for seed procurement (replaces direct order placement)
   * Sends RFQ to selected vendors for bidding
   */
  const createRFQFromCart = async () => {
    if (cart.length === 0) {
      toast({
        title: "Error",
        description: "Please add items to cart before checkout",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      // Get logged-in user ID from sessionStorage
      const farmerId = resolveUserId();
      const token = getAuthToken();
      
      console.log('📦 [ProcurementManager] Creating RFQ with farmerId:', farmerId, 'Token:', token ? '✓' : '✗');
      
      if (!farmerId) {
        toast({
          title: "Authentication Required",
          description: "Please log in to place an order",
          variant: "destructive",
        });
        setLoading(false);
        return;
      }
      
      // Calculate total quantity from cart
      const totalQuantity = cart.reduce((sum, item) => sum + item.quantity, 0);
      
      // Get unique vendor IDs from cart
      const vendorIds = Array.from(new Set(cart.map(item => item.vendorId)));
      
      // Create RFQ payload
      const rfqPayload = {
        user_id: farmerId,
        crop_type: selectedCrop?.crop_name || "Seeds",
        seed_variety: cart[0]?.seedVariety || null,
        quantity: totalQuantity,
        unit: cart[0]?.unit || "kg",
        delivery_location: deliveryAddress,
        expected_delivery_date: deliveryDate || null,
        vendor_ids: vendorIds,
        notes: `RFQ for ${cart.length} seed product(s)`,
        plot_id: selectedCrop?.plot_id || null
      };
      
      console.log('📋 [ProcurementManager] Creating RFQ with payload:', JSON.stringify(rfqPayload, null, 2));
      
      const headers = {
        'Content-Type': 'application/json',
        ...(token && { 'Authorization': `Bearer ${token}` })
      };
      
      const response = await fetch(`${API_BASE_URL}/rfqs/create`, {
        method: 'POST',
        headers,
        body: JSON.stringify(rfqPayload)
      });
      
      if (response.ok) {
        const data = await response.json();
        console.log('✅ [ProcurementManager] RFQ created:', data);
        
        toast({
          title: "RFQ Sent Successfully!",
          description: `Your request has been sent to ${vendorIds.length} vendor(s). You'll receive bids soon.`,
        });
        
        // Clear cart and close dialog
        setCart([]);
        setCheckoutDialogOpen(false);
        
        // Reload procurement data to show the new RFQ
        await loadProcurementData();
        
        // Navigate to RFQ & Bidding tab to see the new RFQ
        setActiveTab('rfq');
        
        return data;
      } else {
        const errorData = await response.json().catch(() => ({}));
        console.error('❌ [ProcurementManager] RFQ creation failed:', errorData);
        
        // Extract validation error details
        let errorMessage = "Failed to create RFQ";
        if (errorData.detail) {
          if (Array.isArray(errorData.detail)) {
            // Pydantic validation errors
            errorMessage = errorData.detail.map((err: any) => 
              `${err.loc.join('.')}: ${err.msg}`
            ).join(', ');
          } else if (typeof errorData.detail === 'string') {
            errorMessage = errorData.detail;
          } else if (errorData.detail.message) {
            errorMessage = errorData.detail.message;
          }
        }
        
        toast({
          title: "Order Creation Failed",
          description: errorMessage,
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('❌ [ProcurementManager] Error creating order:', error);
      toast({
        title: "Error",
        description: "Failed to create order. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  /**
   * Process payment for a seed order using Razorpay
   * Called when farmer selects payment method and confirms
   */
  const processSeedPayment = async (orderId: string, amount: number, paymentMethod: string) => {
    setLoading(true);
    try {
      const token = getAuthToken();
      const headers = {
        'Content-Type': 'application/json',
        ...(token && { 'Authorization': `Bearer ${token}` })
      };
      
      // Step 1: Create Razorpay order on backend
      const orderCreationResponse = await fetch(
        `${API_BASE_URL}/orders/${orderId}/create-razorpay-order`,
        {
          method: 'POST',
          headers,
          body: JSON.stringify({
            user_email: typeof window !== 'undefined' ? sessionStorage.getItem('user_email') || 'user@agrihub.com' : 'user@agrihub.com',
            user_contact: typeof window !== 'undefined' ? sessionStorage.getItem('user_contact') || '+91-0000000000' : '+91-0000000000'
          })
        }
      );

      if (!orderCreationResponse.ok) {
        throw new Error('Failed to create payment order');
      }

      const orderData = await orderCreationResponse.json();
      console.log('✅ [ProcurementManager] Razorpay order created:', orderData);

      // Step 2: Initialize Razorpay checkout
      const razorpayOptions = {
        key: orderData.key_id,
        amount: orderData.amount,
        currency: orderData.currency,
        name: 'AgriHub Seed Procurement',
        description: `Order #${orderId}`,
        order_id: orderData.razorpay_order_id,
        prefill: {
          email: orderData.user_email,
          contact: orderData.user_contact,
        },
        theme: {
          color: '#22c55e',
        },
        handler: async function(response: any) {
          try {
            // Step 3: Verify payment on backend
            const verificationResponse = await fetch(
              `${API_BASE_URL}/orders/${orderId}/verify-razorpay-payment`,
              {
                method: 'POST',
                headers,
                body: JSON.stringify({
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_signature: response.razorpay_signature,
                })
              }
            );

            if (verificationResponse.ok) {
              const verificationData = await verificationResponse.json();
              
              toast({
                title: "Payment Successful! 🎉",
                description: `Amount: ₹${(verificationData.amount_paid).toLocaleString()}`,
              });

              // Refresh orders
              await loadProcurementData();
              setPaymentDialogOpen(false);
            } else {
              const errorData = await verificationResponse.json();
              throw new Error(errorData.detail || 'Payment verification failed');
            }
          } catch (verifyError) {
            console.error('Payment verification error:', verifyError);
            toast({
              title: "Verification Failed",
              description: "Payment received but verification failed. Contact support.",
              variant: "destructive",
            });
          }
        },
        modal: {
          ondismiss: function() {
            toast({
              title: "Payment Cancelled",
              description: "You cancelled the payment.",
              variant: "destructive",
            });
            setLoading(false);
          }
        }
      };

      // Load Razorpay script
      if (!(window as any).Razorpay) {
        const script = document.createElement('script');
        script.src = 'https://checkout.razorpay.com/v1/checkout.js';
        script.async = true;
        script.onload = () => {
          const rzp1 = new (window as any).Razorpay(razorpayOptions);
          rzp1.open();
          setLoading(false);
        };
        script.onerror = () => {
          throw new Error('Failed to load Razorpay');
        };
        document.body.appendChild(script);
      } else {
        const rzp1 = new (window as any).Razorpay(razorpayOptions);
        rzp1.open();
        setLoading(false);
      }
    } catch (error) {
      console.error('Error processing payment:', error);
      toast({
        title: "Payment Error",
        description: error instanceof Error ? error.message : "Failed to process payment. Please try again.",
        variant: "destructive",
      });
      setLoading(false);
    }
  };

  /**
   * Initialize procurement from seed recommendation
   * Call this function when user navigates from seed planner with recommendation
   */
  const initializeFromRecommendation = async (recommendation: {
    variety: string;
    type: string;
    quantity_kg: number;
    estimated_cost?: number;
  }) => {
    setRecommendedSeed(recommendation);
    await fetchVendorsForSeed(recommendation.variety, recommendation.type);
  };

  // ============ END SEED PROCUREMENT FUNCTIONS ============

  // RFQ Items - only show if we have actual RFQ data
  const rfqItems = rfqs.length > 0 && rfqs[0].description
    ? [{ item: rfqs[0].description, quantity: "As specified", specification: rfqs[0].service_needed }]
    : [];

  // Removed all hardcoded mock data - using real data from backend only

  // Payment methods
  const paymentMethods = [
    { id: "upi", name: "UPI", icon: "📱", enabled: true },
    { id: "netbanking", name: "Net Banking", icon: "🏦", enabled: true },
    { id: "card", name: "Debit/Credit Card", icon: "💳", enabled: true },
    { id: "cash", name: "Cash on Delivery", icon: "💵", enabled: true },
    { id: "credit", name: "Credit Terms", icon: "📋", enabled: true }
  ];

  // Removed hardcoded pendingPayments - using real backend data only

  // Removed hardcoded paymentHistory - using real backend data only

  // Removed hardcoded creditSummary - using real backend data only

  // Removed hardcoded activeOrders - using real backend data only

  const toggleSupplierSelection = (supplierId: string) => {
    setSelectedSuppliers(prev =>
      prev.includes(supplierId)
        ? prev.filter(id => id !== supplierId)
        : [...prev, supplierId]
    );
  };

  /**
   * Add product to cart
   */
  const addToCart = (product: any, vendor: any, quantity: number, pricePerUnit: number) => {
    const cartItem = {
      id: `${vendor.id}-${product.id || Date.now()}`,
      productId: product.id || 1, // Backend expects integer
      vendorId: vendor.id,
      vendorName: vendor.name,
      seedVariety: product.variety || product.name,
      seedType: product.type || 'seed',
      quantity: quantity,
      pricePerUnit: pricePerUnit,
      unit: 'kg',
      totalPrice: quantity * pricePerUnit
    };
    
    setCart(prev => [...prev, cartItem]);
    
    toast({
      title: "Added to Cart",
      description: `${cartItem.seedVariety} (${quantity}kg) added to cart`,
    });
  };

  /**
   * Remove item from cart
   */
  const removeFromCart = (itemId: string) => {
    setCart(prev => prev.filter(item => item.id !== itemId));
    toast({
      title: "Removed from Cart",
      description: "Item removed from cart",
    });
  };

  /**
   * Calculate cart total
   */
  const getCartTotal = () => {
    return cart.reduce((total, item) => total + item.totalPrice, 0);
  };

  /**
   * Proceed to checkout
   */
  const proceedToCheckout = () => {
    if (cart.length === 0) {
      toast({
        title: "Cart is Empty",
        description: "Please add items to cart before checkout",
        variant: "destructive",
      });
      return;
    }
    
    // Get vendor from first cart item (assuming single vendor per order)
    const vendor = suppliers.find(s => s.id === cart[0].vendorId);
    if (vendor) {
      setSelectedVendor(vendor);
    }
    
    setCheckoutDialogOpen(true);
  };

  // New handler functions from enhanced file
  const handleTrackLive = (order: any) => {
    setSelectedOrder(order);
    setTrackingDialogOpen(true);
  };

  const handleViewInvoice = async (order: any) => {
    try {
      const token = getAuthToken();
      const headers = {
        ...(token && { 'Authorization': `Bearer ${token}` })
      };
      const orderId = order.order_id || order.id;
      const response = await fetch(`${API_BASE_URL}/farmer/orders/${orderId}/invoice`, { headers });
      
      if (!response.ok) {
        throw new Error('Failed to fetch invoice');
      }
      
      const data = await response.json();
      setSelectedInvoice(data.invoice);
      setInvoiceDialogOpen(true);
    } catch (error) {
      console.error('❌ [ProcurementManager] Error fetching invoice:', error);
      toast({
        title: "Error",
        description: "Failed to load invoice. Please try again.",
        variant: "destructive"
      });
    }
  };

  const handleDownloadInvoice = (invoice: any) => {
    // Create invoice content
    const invoiceContent = `
INVOICE / बिल / బిల్లు
${invoice.invoice_number}

Date: ${invoice.invoice_date}
Order ID: ${invoice.display_id}

SUPPLIER DETAILS:
${invoice.vendor.name}
GST No: ${invoice.vendor.gstin}
Address: ${invoice.vendor.address}
Phone: ${invoice.vendor.phone}
Email: ${invoice.vendor.email}

ITEMS:
${invoice.items.map((item: any) => `${item.description} - ${item.quantity} ${item.unit} @ ₹${item.unit_price} = ₹${item.amount}`).join('\n')}

Subtotal: ₹${invoice.subtotal.toFixed(2)}
CGST (${invoice.cgst_percentage}%): ₹${invoice.cgst.toFixed(2)}
SGST (${invoice.sgst_percentage}%): ₹${invoice.sgst.toFixed(2)}
Total Tax: ₹${invoice.total_tax.toFixed(2)}
------------------------
TOTAL: ₹${invoice.total_amount.toFixed(2)}

Payment Status: ${invoice.payment.status}
Payment Method: ${invoice.payment.method}
${invoice.payment.transaction_id ? `Transaction ID: ${invoice.payment.transaction_id}` : ''}
    `;

    const blob = new Blob([invoiceContent], { type: 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Invoice_${invoice.invoice_number}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);

    toast({
      title: "Invoice Downloaded",
      description: `Invoice ${invoice.invoice_number} has been downloaded successfully.`,
    });
  };

  const handleCancelOrder = async () => {
    if (!selectedOrder || !cancellationReason.trim()) {
      toast({
        title: "Error",
        description: "Please provide a cancellation reason",
        variant: "destructive"
      });
      return;
    }

    try {
      const token = getAuthToken();
      const headers = {
        'Content-Type': 'application/json',
        ...(token && { 'Authorization': `Bearer ${token}` })
      };
      const orderId = selectedOrder.order_id || selectedOrder.id;
      const response = await fetch(`${API_BASE_URL}/farmer/orders/${orderId}/cancel`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          cancellation_reason: cancellationReason,
          request_refund: requestRefund
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to cancel order');
      }

      const data = await response.json();
      
      toast({
        title: "Order Cancelled",
        description: data.message + (data.refund_requested ? ` Refund of ₹${data.refund_amount} will be processed within 5-7 business days.` : ''),
      });

      // Reload orders
      await loadProcurementData();
      
      // Close dialogs
      setCancelDialogOpen(false);
      setTrackingDialogOpen(false);
      setCancellationReason("");
      setRequestRefund(true);
      
    } catch (error: any) {
      console.error('Error cancelling order:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to cancel order. Please try again.",
        variant: "destructive"
      });
    }
  };

  const handlePrint = (order: any) => {
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head>
            <title>Invoice ${order.invoiceNumber}</title>
            <style>
              body { font-family: Arial, sans-serif; padding: 40px; }
              h1 { color: #22c55e; }
              table { width: 100%; border-collapse: collapse; margin: 20px 0; }
              th, td { border: 1px solid #ddd; padding: 12px; text-align: left; }
              th { background-color: #f3f4f6; }
              .total { font-size: 18px; font-weight: bold; }
              .header { margin-bottom: 30px; }
            </style>
          </head>
          <body>
            <div class="header">
              <h1>GST INVOICE</h1>
              <p><strong>Invoice No:</strong> ${order.invoiceNumber}</p>
              <p><strong>Invoice Date:</strong> ${order.invoiceDate}</p>
              <p><strong>Order ID:</strong> ${order.orderId}</p>
            </div>
            
            <div style="margin-bottom: 20px;">
              <h3>Supplier Details</h3>
              <p><strong>${order.supplier}</strong></p>
              <p>GST No: ${order.supplierGST}</p>
            </div>
            
            <table>
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Quantity</th>
                  <th>Rate</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                ${order.items.map((item: any) => `
                  <tr>
                    <td>${item.name}</td>
                    <td>${item.quantity}</td>
                    <td>${item.rate}</td>
                    <td>${item.amount}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
            
            <div style="text-align: right; margin-top: 20px;">
              <p>Subtotal: ${order.subtotal}</p>
              <p>CGST (9%): ${order.cgst}</p>
              <p>SGST (9%): ${order.sgst}</p>
              <p class="total">Total Amount: ${order.totalAmount}</p>
            </div>
            
            <div style="margin-top: 30px;">
              <p><strong>Payment Terms:</strong> ${order.paymentTerms}</p>
              <p><strong>Payment Status:</strong> ${order.paymentStatus}</p>
            </div>
          </body>
        </html>
      `);
      printWindow.document.close();
      printWindow.print();
    }

    toast({
      title: "Print Initiated",
      description: "Invoice is being prepared for printing.",
    });
  };

  const handleRateOrder = (order: any) => {
    setSelectedOrder(order);
    setRatingDialogOpen(true);
    setRating(0);
    setReview("");
  };

  const submitRating = () => {
    if (rating === 0) {
      toast({
        title: "Rating Required",
        description: "Please select a rating before submitting.",
        variant: "destructive",
      });
      return;
    }

    toast({
      title: "Rating Submitted",
      description: `Thank you for rating order ${selectedOrder?.orderId}!`,
    });

    setRatingDialogOpen(false);
    setRating(0);
    setReview("");
  };

  const handleMakePayment = (payment: any) => {
    setSelectedPayment(payment);
    setPaymentDialogOpen(true);
    setSelectedPaymentMethod("");
  };

  const processPayment = () => {
    if (!selectedPaymentMethod) {
      toast({
        title: "Payment Method Required",
        description: "Please select a payment method to proceed.",
        variant: "destructive",
      });
      return;
    }

    toast({
      title: "Payment Processing",
      description: `Processing payment of ${selectedPayment?.amount} via ${selectedPaymentMethod}...`,
    });

    // Simulate payment processing
    setTimeout(() => {
      toast({
        title: "Payment Successful",
        description: `Payment of ${selectedPayment?.amount} for ${selectedPayment?.invoiceNumber} has been processed successfully.`,
      });
      setPaymentDialogOpen(false);
    }, 2000);
  };

  return (
    <div className="min-h-screen field-gradient">
      {/* <AgriAgentsSidebar /> */}
      <AgriChatAgent />
      <AgriAIPilotSidePeek
        agentType="Procurement"
        agentName="Procurement Manager"
        agentNameTelugu="సేకరణ నిర్వాహకుడు"
        services={[]}
      />

      <div className="ml-0 min-h-screen">
        {/* <PageHeader
          title="Procurement Manager"
          titleTelugu="సేకరణ నిర్వాహకుడు"
          icon={ShoppingCart}
          backButton={{ label: "Crop Planning", route: "/seed-planner/crop-planning" }}
        /> */}

        <div className="max-w-7xl mx-auto px-1 py-2">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <TabsList className="grid w-full grid-cols-5">
              <TabsTrigger value="suppliers">Suppliers</TabsTrigger>
              <TabsTrigger value="compare">Price Compare</TabsTrigger>
              <TabsTrigger value="rfq">RFQ & Bidding</TabsTrigger>
              <TabsTrigger value="payments">Payment Gateway</TabsTrigger>
              <TabsTrigger value="orders">Order Management</TabsTrigger>
            </TabsList>

            {/* Suppliers Tab */}
            <TabsContent value="suppliers">
              {loading ? (
                <div className="flex items-center justify-center p-12">
                  <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
                    <p className="text-muted-foreground">Loading suppliers...</p>
                  </div>
                </div>
              ) : suppliers.length === 0 ? (
                <Card className="agri-card">
                  <div className="p-12 text-center">
                    <Users className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-xl font-bold mb-2">No Suppliers Available</h3>
                    <p className="text-muted-foreground">No verified suppliers found in the system.</p>
                  </div>
                </Card>
              ) : (
                <div className="space-y-6">
                  {/* Filter Indicator */}
                  {selectedCrop && (
                    <Card className="agri-card bg-green-50 border-green-200">
                      <div className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="bg-green-100 p-2 rounded-full">
                              <Package className="w-5 h-5 text-green-600" />
                            </div>
                            <div>
                              <p className="text-sm text-muted-foreground">Showing seed vendors for:</p>
                              <p className="font-bold text-green-700 text-lg">
                                {selectedCrop.crop_name}
                                {selectedCrop.variety && ` - ${selectedCrop.variety}`}
                                {selectedCrop.season && ` (${selectedCrop.season})`}
                              </p>
                            </div>
                          </div>
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => {
                              if (onBackToSeedPlanner) {
                                onBackToSeedPlanner();
                              }
                            }}
                          >
                            Change Crop
                          </Button>
                        </div>
                      </div>
                    </Card>
                  )}
                  
                  <div className="flex items-center justify-between">
                    <h2 className="text-2xl font-bold">
                      {selectedCrop ? `${selectedCrop.crop_name} Seed Suppliers` : 'Nearby Suppliers'} | సమీప సరఫరాదారులు
                    </h2>
                    <Button className="agri-button-secondary" onClick={loadProcurementData}>
                      <MapPin className="w-4 h-4 mr-2" />
                      Refresh
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                    {suppliers.map((supplier) => (
                      <Card key={supplier.id} className={`agri-card ${selectedSuppliers.includes(supplier.id) ? 'ring-2 ring-primary' : ''}`}>
                        <div className="p-6">
                          <div className="flex items-start justify-between mb-4">
                            <div>
                              <h3 className="text-lg font-bold">{supplier.name}</h3>
                              <p className="text-accent font-semibold">{supplier.type}</p>
                              <div className="flex items-center gap-2 mt-1">
                                <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                                <span className="font-semibold">{supplier.rating}</span>
                                <span className="text-muted-foreground">•</span>
                                <span className="text-muted-foreground">{supplier.distance}</span>
                              </div>
                            </div>
                            <Badge variant={supplier.priceRange === 'Premium' ? 'default' : 'secondary'}>
                              {supplier.priceRange}
                            </Badge>
                          </div>

                          <div className="space-y-3 mb-4">
                            <div className="flex items-center gap-2 text-sm">
                              <MapPin className="w-4 h-4 text-muted-foreground" />
                              <span>{supplier.location}</span>
                            </div>

                            <div className="flex items-center gap-4 text-sm">
                              <div className="flex items-center gap-1">
                                <Phone className="w-4 h-4 text-muted-foreground" />
                                <span>{supplier.phone}</span>
                              </div>
                            </div>

                            <div className="flex flex-wrap gap-1">
                              {supplier.certifications && supplier.certifications.map((cert: string, index: number) => (
                                <Badge key={index} variant="outline" className="text-xs">
                                  {cert}
                                </Badge>
                              ))}
                            </div>

                            <div className="grid grid-cols-2 gap-2 text-xs">
                              <div>
                                <p className="text-muted-foreground">Delivery</p>
                                <p className="font-semibold">{supplier.deliveryTime}</p>
                              </div>
                              <div>
                                <p className="text-muted-foreground">Payment</p>
                                <p className="font-semibold">{supplier.paymentTerms}</p>
                              </div>
                            </div>
                          </div>

                          <div className="space-y-2 mb-4">
                            <p className="text-sm font-semibold">Specialties:</p>
                            <div className="flex flex-wrap gap-1">
                              {supplier.specialties && supplier.specialties.map((specialty: string, index: number) => (
                                <Badge key={index} variant="secondary" className="text-xs">
                                  {specialty}
                                </Badge>
                              ))}
                            </div>
                          </div>

                          <div className="space-y-2">
                            {/* Product Selection & Add to Cart - FROM DATABASE */}
                            <div className="p-3 bg-muted/30 rounded-lg space-y-2">
                              <p className="text-sm font-semibold">Available Products:</p>
                              <div className="space-y-2">
                                {supplier.products && supplier.products.length > 0 ? (
                                  supplier.products.map((product: any) => (
                                    <div key={product.id} className="flex items-center justify-between p-2 bg-background rounded border">
                                      <div className="flex-1">
                                        <p className="font-medium text-sm">{product.name}</p>
                                        <p className="text-xs text-muted-foreground">
                                          {product.price} • Stock: {product.stock}
                                        </p>
                                      </div>
                                      <Button
                                        size="sm"
                                        onClick={() => addToCart(
                                          { 
                                            id: product.id, 
                                            variety: product.variety || product.name,
                                            type: product.seed_type 
                                          },
                                          supplier,
                                          5, // default quantity
                                          product.price_per_unit
                                        )}
                                        disabled={product.quantity_available <= 0}
                                      >
                                        <ShoppingCart className="w-3 h-3 mr-1" />
                                        {product.quantity_available > 0 ? 'Add' : 'Out of Stock'}
                                      </Button>
                                    </div>
                                  ))
                                ) : (
                                  <p className="text-sm text-muted-foreground text-center py-4">
                                    No products available from this vendor
                                  </p>
                                )}
                              </div>
                            </div>
                            
                            <div className="flex gap-2">
                              <Button variant="outline" size="sm">
                                <Phone className="w-4 h-4" />
                              </Button>
                              <Button variant="outline" size="sm">
                                <Mail className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              )}
            </TabsContent>

            {/* Price Compare Tab */}
            <TabsContent value="compare">
              <Card className="agri-card">
                <div className="p-6">
                  <h2 className="text-2xl font-bold mb-6">Price Comparison | ధర పోలిక</h2>

                  {cart.length === 0 ? (
                    <div className="text-center p-12">
                      <ShoppingCart className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                      <h3 className="text-xl font-bold mb-2">No Items in Cart</h3>
                      <p className="text-muted-foreground">Add products from the Suppliers tab to compare prices</p>
                    </div>
                  ) : (
                    <>
                      <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                        <div className="flex items-center gap-2 mb-2">
                          <Package className="w-5 h-5 text-blue-600" />
                          <span className="font-semibold text-blue-700">Cart Summary</span>
                        </div>
                        <p className="text-sm text-blue-600">
                          {cart.length} item(s) selected from {new Set(cart.map(item => item.vendorName)).size} vendor(s)
                        </p>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead>
                            <tr className="border-b-2 border-border">
                              <th className="text-left py-3 px-2">Product</th>
                              <th className="text-left py-3 px-2">Vendor</th>
                              <th className="text-right py-3 px-2">Quantity</th>
                              <th className="text-right py-3 px-2">Unit Price</th>
                              <th className="text-right py-3 px-2">Total</th>
                              <th className="text-center py-3 px-2">Rating</th>
                            </tr>
                          </thead>
                          <tbody>
                            {cart.map((item, idx) => (
                              <tr key={idx} className="border-b border-border/50 hover:bg-muted/50">
                                <td className="py-3 px-2">
                                  <div className="font-semibold">{item.seedVariety}</div>
                                  <div className="text-xs text-muted-foreground">{item.productName}</div>
                                </td>
                                <td className="py-3 px-2">
                                  <div className="font-medium">{item.vendorName}</div>
                                  <div className="text-xs text-muted-foreground">{item.vendorLocation}</div>
                                </td>
                                <td className="py-3 px-2 text-right">
                                  {item.quantity} {item.unit}
                                </td>
                                <td className="py-3 px-2 text-right font-medium">
                                  ₹{item.pricePerUnit.toLocaleString()}
                                </td>
                                <td className="py-3 px-2 text-right font-bold text-green-600">
                                  ₹{(item.quantity * item.pricePerUnit).toLocaleString()}
                                </td>
                                <td className="py-3 px-2">
                                  <div className="flex items-center justify-center gap-1">
                                    <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                                    <span className="text-sm">{item.vendorRating}</span>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                          <tfoot>
                            <tr className="border-t-2 border-border bg-muted/30">
                              <td colSpan={4} className="py-4 px-2 text-right font-bold text-lg">
                                Grand Total:
                              </td>
                              <td className="py-4 px-2 text-right font-bold text-xl text-green-600">
                                ₹{getCartTotal().toLocaleString()}
                              </td>
                              <td></td>
                            </tr>
                          </tfoot>
                        </table>
                      </div>

                      <div className="mt-6 flex gap-4">
                        <Button 
                          className="agri-button-primary flex-1"
                          onClick={() => setCheckoutDialogOpen(true)}
                        >
                          <FileText className="w-4 h-4 mr-2" />
                          Proceed to Send RFQ
                        </Button>
                        <Button 
                          variant="outline"
                          onClick={() => setCart([])}
                        >
                          Clear Cart
                        </Button>
                      </div>
                    </>
                  )}
                </div>
              </Card>
            </TabsContent>

            {/* RFQ & Bidding Tab */}
            <TabsContent value="rfq">
              <div className="space-y-6">
                <Card className="agri-card">
                  <div className="p-6">
                    <div className="flex items-center justify-between mb-6">
                      <h2 className="text-2xl font-bold">Request for Quotation | కోట్ కోసం అభ్యర్థన</h2>
                      <Button 
                        className="agri-button-primary"
                        onClick={() => setCheckoutDialogOpen(true)}
                        disabled={cart.length === 0}
                      >
                        <FileText className="w-4 h-4 mr-2" />
                        Send RFQ to Suppliers
                      </Button>
                    </div>

                    {rfqs.length === 0 ? (
                      <div className="text-center p-8 mb-6">
                        <AlertCircle className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                        <p className="text-muted-foreground mb-4">No RFQ items available. Create an RFQ to get started.</p>
                        <p className="text-sm text-muted-foreground">Please select suppliers from the Suppliers tab and add items to cart</p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {rfqs.map((rfq, index) => (
                          <div key={index} className="p-4 border border-border rounded-lg hover:border-primary transition-colors">
                            <div className="flex items-start justify-between mb-3">
                              <div>
                                <h4 className="font-bold text-lg">{rfq.crop_type} Seeds RFQ</h4>
                                <p className="text-sm text-muted-foreground">RFQ ID: {rfq.id?.substring(0, 8)}</p>
                              </div>
                              <Badge variant={rfq.status === 'open' ? 'default' : rfq.status === 'awarded' ? 'secondary' : 'outline'}>
                                {rfq.status}
                              </Badge>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-3">
                              <div>
                                <Label className="text-sm font-semibold">Service</Label>
                                <p className="text-sm">{rfq.service_needed || 'Seed Procurement'}</p>
                              </div>
                              <div>
                                <Label className="text-sm font-semibold">Location</Label>
                                <p className="text-sm">{rfq.location || rfq.location_text || 'N/A'}</p>
                              </div>
                              <div>
                                <Label className="text-sm font-semibold">Bids Received</Label>
                                <p className="text-sm font-bold text-primary">{rfq.bids_count || 0} bids</p>
                              </div>
                            </div>
                            {rfq.description && (
                              <p className="text-sm text-muted-foreground mb-3">{rfq.description}</p>
                            )}
                            <Button 
                              size="sm" 
                              variant="outline"
                              onClick={async () => {
                                // Fetch bids for this RFQ
                                try {
                                  setLoading(true);
                                  setSelectedRfqId(rfq.id); // Track which RFQ is selected
                                  const response = await fetch(`${API_BASE_URL}/rfqs/${rfq.id}/bids`);
                                  if (response.ok) {
                                    const data = await response.json();
                                    console.log('Loaded bids:', data.bids);
                                    setBids(data.bids || []);
                                    toast({
                                      title: "Bids Loaded",
                                      description: `Found ${data.bids?.length || 0} bid(s) for this RFQ`,
                                    });
                                  }
                                } catch (error) {
                                  console.error('Error fetching bids:', error);
                                  toast({
                                    title: "Error",
                                    description: "Failed to load bids",
                                    variant: "destructive",
                                  });
                                } finally {
                                  setLoading(false);
                                }
                              }}
                            >
                              View {rfq.bids_count || 0} Bids
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </Card>

                {/* Received Bids */}
                {bids.length > 0 && (
                  <Card className="agri-card">
                    <div className="p-6">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-xl font-bold">Received Bids | అందిన కోట్లు</h3>
                        {selectedRfqId && (
                          <Badge variant="outline">
                            Viewing bids for RFQ: {selectedRfqId.substring(0, 8)}
                          </Badge>
                        )}
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {bids.map((bid, index) => (
                            <div key={index} className={`p-4 border rounded-lg ${index === 0 ? 'border-success bg-success/5' : 'border-border'}`}>
                              <div className="flex items-center justify-between mb-4">
                                <div>
                                  <h4 className="font-bold">{bid.supplierName}</h4>
                                  <p className="text-2xl font-bold text-primary">{bid.totalAmount}</p>
                                </div>
                                <div className="text-right">
                                  <Badge className="mb-2">Score: {bid.score}%</Badge>
                                  <p className="text-sm text-muted-foreground">{bid.deliveryDays} days delivery</p>
                                </div>
                              </div>

                              <div className="space-y-2 mb-4 text-sm">
                                <div className="flex justify-between">
                                  <span>Payment Terms:</span>
                                  <span className="font-semibold">{bid.paymentTerms}</span>
                                </div>
                                <div className="flex justify-between">
                                  <span>Valid Until:</span>
                                  <span className="font-semibold">{bid.validityDays} days</span>
                                </div>
                                <div className="flex justify-between">
                                  <span>GST:</span>
                                  <span className="font-semibold">{bid.gstIncluded ? 'Included' : 'Extra'}</span>
                                </div>
                              </div>

                              <Button
                                className={index === 0 ? "agri-button-primary w-full" : "agri-button-secondary w-full"}
                                disabled={!selectedRfqId || !bid.id || loading}
                                onClick={async () => {
                                  // Accept the bid and create order
                                  if (!selectedRfqId || !bid.id) {
                                    toast({
                                      title: "Error",
                                      description: "Missing RFQ or Bid ID",
                                      variant: "destructive",
                                    });
                                    return;
                                  }
                                  
                                  try {
                                    setLoading(true);
                                    console.log(`Accepting bid: RFQ=${selectedRfqId}, Bid=${bid.id}`);
                                    
                                    const response = await fetch(`${API_BASE_URL}/rfqs/${selectedRfqId}/bids/${bid.id}/accept`, {
                                      method: 'POST'
                                    });
                                    
                                    if (response.ok) {
                                      const data = await response.json();
                                      
                                      // Store order for payment
                                      setPendingPaymentOrder({
                                        order_id: data.order_id,
                                        order_display_id: data.order_display_id,
                                        total_amount: data.total_amount,
                                        vendor_id: data.vendor_id,
                                        delivery_timeline: data.delivery_timeline,
                                        rfq_id: selectedRfqId,
                                        bid_id: bid.id
                                      });
                                      
                                      toast({
                                        title: "Bid Accepted! 🎉",
                                        description: `Order ${data.order_display_id} created. Proceeding to payment...`,
                                      });
                                      
                                      // Clear bids and navigate to payment
                                      setBids([]);
                                      setSelectedRfqId(null);
                                      setActiveTab("payments");
                                      
                                      // Reload data in background
                                      loadProcurementData();
                                    } else {
                                      const errorData = await response.json().catch(() => ({}));
                                      throw new Error(errorData.detail || 'Failed to accept bid');
                                    }
                                  } catch (error: any) {
                                    console.error('Error accepting bid:', error);
                                    toast({
                                      title: "Error",
                                      description: error.message || "Failed to accept bid. Please try again.",
                                      variant: "destructive",
                                    });
                                  } finally {
                                    setLoading(false);
                                  }
                                }}
                              >
                                {loading ? 'Processing...' : (index === 0 ? 'Accept Best Bid' : 'Accept Bid')}
                              </Button>
                            </div>
                          ))}
                        </div>
                    </div>
                  </Card>
                )}
              </div>
            </TabsContent>

            {/* Payment Gateway Tab */}
            <TabsContent value="payments">
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-bold">Payment Gateway | చెల్లింపు గేట్‌వే</h2>
                </div>

                {pendingPaymentOrder ? (
                  <Card className="agri-card border-2 border-primary">
                    <div className="p-6">
                      <div className="flex items-center gap-2 mb-4">
                        <IndianRupee className="w-6 h-6 text-primary" />
                        <h3 className="text-xl font-bold">Complete Your Payment</h3>
                      </div>

                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <p className="text-sm text-muted-foreground">Order ID</p>
                            <p className="font-bold">{pendingPaymentOrder.order_display_id}</p>
                          </div>
                          <div>
                            <p className="text-sm text-muted-foreground">Total Amount</p>
                            <p className="text-2xl font-bold text-primary">₹{pendingPaymentOrder.total_amount.toLocaleString()}</p>
                          </div>
                          <div>
                            <p className="text-sm text-muted-foreground">Delivery Timeline</p>
                            <p className="font-semibold">{pendingPaymentOrder.delivery_timeline || 'N/A'} days</p>
                          </div>
                          <div>
                            <p className="text-sm text-muted-foreground">Payment Status</p>
                            <Badge variant="outline" className="bg-yellow-100">Pending</Badge>
                          </div>
                        </div>
                      </div>

                      <h4 className="font-bold mb-3">Select Payment Method</h4>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-6">
                        {paymentMethods.map((method) => (
                          <Card
                            key={method.id}
                            className={`cursor-pointer transition-all ${
                              selectedPaymentMethod === method.id
                                ? 'border-2 border-primary bg-primary/5'
                                : 'border hover:border-primary/50'
                            }`}
                            onClick={() => setSelectedPaymentMethod(method.id)}
                          >
                            <div className="p-4 text-center">
                              <div className="text-3xl mb-2">{method.icon}</div>
                              <p className="font-semibold text-sm">{method.name}</p>
                            </div>
                          </Card>
                        ))}
                      </div>

                      <Button
                        className="w-full agri-button-primary"
                        size="lg"
                        disabled={!selectedPaymentMethod || loading}
                        onClick={async () => {
                          if (!selectedPaymentMethod) {
                            toast({
                              title: "Select Payment Method",
                              description: "Please select a payment method to proceed",
                              variant: "destructive",
                            });
                            return;
                          }

                          setLoading(true);
                          
                          try {
                            // Step 1: Create Razorpay order on backend
                            toast({
                              title: "Creating Payment Order...",
                              description: "Initializing Razorpay payment gateway",
                            });

                            const orderCreationResponse = await fetch(
                              `${API_BASE_URL}/orders/${pendingPaymentOrder.order_id}/create-razorpay-order`,
                              {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({
                                  user_email: localStorage.getItem('user_email') || 'user@agrihub.com',
                                  user_contact: localStorage.getItem('user_contact') || '+91-0000000000'
                                })
                              }
                            );

                            if (!orderCreationResponse.ok) {
                              throw new Error('Failed to create payment order');
                            }

                            const orderData = await orderCreationResponse.json();
                            console.log('✅ Razorpay order created:', orderData);

                            // Step 2: Initialize Razorpay checkout
                            const razorpayOptions = {
                              key: orderData.key_id, // Razorpay Key ID from backend
                              amount: orderData.amount, // Amount in paise
                              currency: orderData.currency, // INR
                              name: 'AgriHub Seed Procurement',
                              description: `Order #${orderData.order_id}`,
                              order_id: orderData.razorpay_order_id, // Razorpay order ID
                              prefill: {
                                email: orderData.user_email,
                                contact: orderData.user_contact,
                              },
                              theme: {
                                color: '#22c55e', // Green theme matching AgriHub
                              },
                              handler: async function(response: any) {
                                // Step 3: Payment successful - verify on backend
                                try {
                                  toast({
                                    title: "Verifying Payment...",
                                    description: "Please wait while we verify your payment",
                                  });

                                  const verificationResponse = await fetch(
                                    `${API_BASE_URL}/orders/${pendingPaymentOrder.order_id}/verify-razorpay-payment`,
                                    {
                                      method: 'POST',
                                      headers: { 'Content-Type': 'application/json' },
                                      body: JSON.stringify({
                                        razorpay_payment_id: response.razorpay_payment_id,
                                        razorpay_order_id: response.razorpay_order_id,
                                        razorpay_signature: response.razorpay_signature,
                                      })
                                    }
                                  );

                                  if (verificationResponse.ok) {
                                    const verificationData = await verificationResponse.json();
                                    console.log('✅ Payment verified:', verificationData);

                                    toast({
                                      title: "Payment Successful! 🎉",
                                      description: `Amount: ₹${(verificationData.amount_paid).toLocaleString()} | Order confirmed`,
                                    });

                                    // Clear pending payment and navigate to orders
                                    setPendingPaymentOrder(null);
                                    setSelectedPaymentMethod("");
                                    
                                    // Reload orders
                                    await loadProcurementData();
                                    
                                    // Navigate to orders tab
                                    setActiveTab("orders");
                                  } else {
                                    const errorData = await verificationResponse.json();
                                    throw new Error(errorData.detail || 'Payment verification failed');
                                  }
                                } catch (verifyError) {
                                  console.error('Payment verification error:', verifyError);
                                  toast({
                                    title: "Verification Failed",
                                    description: "Payment was received but verification failed. Please contact support.",
                                    variant: "destructive",
                                  });
                                }
                              },
                              modal: {
                                ondismiss: function() {
                                  toast({
                                    title: "Payment Cancelled",
                                    description: "You cancelled the payment. Please try again.",
                                    variant: "destructive",
                                  });
                                  setLoading(false);
                                }
                              }
                            };

                            // Load Razorpay script dynamically if not already loaded
                            if (!(window as any).Razorpay) {
                              const script = document.createElement('script');
                              script.src = 'https://checkout.razorpay.com/v1/checkout.js';
                              script.async = true;
                              script.onload = () => {
                                const rzp1 = new (window as any).Razorpay(razorpayOptions);
                                rzp1.open();
                                setLoading(false);
                              };
                              script.onerror = () => {
                                toast({
                                  title: "Script Error",
                                  description: "Failed to load Razorpay. Please try again.",
                                  variant: "destructive",
                                });
                                setLoading(false);
                              };
                              document.body.appendChild(script);
                            } else {
                              const rzp1 = new (window as any).Razorpay(razorpayOptions);
                              rzp1.open();
                              setLoading(false);
                            }
                          } catch (error) {
                            console.error('Payment error:', error);
                            toast({
                              title: "Payment Error",
                              description: error instanceof Error ? error.message : "Failed to initialize payment. Please try again.",
                              variant: "destructive",
                            });
                            setLoading(false);
                          }
                        }}
                      >
                        {loading ? (
                          <>
                            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                            Initializing Razorpay...
                          </>
                        ) : (
                          <>
                            <CheckCircle className="w-5 h-5 mr-2" />
                            Pay ₹{pendingPaymentOrder.total_amount.toLocaleString()}
                          </>
                        )}
                      </Button>

                      <p className="text-xs text-center text-muted-foreground mt-4">
                        🔒 Secure Razorpay Payment Gateway | Payments processed by Razorpay (ICICI Bank partner)
                      </p>
                    </div>
                  </Card>
                ) : (
                  <Card className="agri-card">
                    <div className="p-12 text-center">
                      <IndianRupee className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                      <h3 className="text-xl font-bold mb-2">No Pending Payments</h3>
                      <p className="text-muted-foreground">Accept a bid to proceed with payment</p>
                    </div>
                  </Card>
                )}

                {/* Pending Payments Section - Commented out for now */}
                {/* <Card className="agri-card">
                  <div className="p-6">
                    <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                      <Clock className="w-5 h-5 text-warning" />
                      Pending Payments | పెండింగ్ చెల్లింపులు
                    </h3>

                    <div className="space-y-4">
                              <div>
                                <p className="text-muted-foreground">Order Date</p>
                                <p className="font-semibold">{payment.orderDate}</p>
                              </div>
                              <div>
                                <p className="text-muted-foreground">Due Date</p>
                                <p className="font-semibold">{payment.dueDate}</p>
                              </div>
                              <div>
                                <p className="text-muted-foreground">Items</p>
                                <p className="font-semibold">{payment.items}</p>
                              </div>
                              <div>
                                <p className="text-muted-foreground">Payment Terms</p>
                                <p className="font-semibold">{payment.paymentTerms}</p>
                              </div>
                            </div>

                            <div className="flex gap-2">
                              <Button
                                className="agri-button-primary flex-1"
                                onClick={() => handleMakePayment(payment)}
                              >
                                <IndianRupee className="w-4 h-4 mr-2" />
                                Pay Now
                              </Button>
                              <Button variant="outline">
                                <FileText className="w-4 h-4 mr-2" />
                                View Invoice
                              </Button>
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  </div>
                </Card>

                {/* Payment Methods Section */}
                <Card className="agri-card">
                  <div className="p-6">
                    <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                      <Building className="w-5 h-5" />
                      Payment Methods | చెల్లింపు పద్ధతులు
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {paymentMethods.map((method) => (
                        <Card key={method.id} className="border-2">
                          <div className="p-4">
                            <div className="flex items-start justify-between mb-3">
                              <div className="flex items-center gap-3">
                                <span className="text-2xl">{method.icon}</span>
                                <div>
                                  <h4 className="font-semibold">{method.name}</h4>
                                  <Badge variant={method.enabled ? 'default' : 'secondary'}>
                                    {method.enabled ? 'Enabled' : 'Disabled'}
                                  </Badge>
                                </div>
                              </div>
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  </div>
                </Card>

                {/* Removed Credit Management and Payment History sections - using real backend data only */}
              </div>
            </TabsContent>

            {/* Order Management Tab - Enhanced with order lifecycle */}
            <TabsContent value="orders">
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-bold">Order Management | ఆర్డర్ నిర్వహణ</h2>
                  <div className="flex gap-2">
                    <Badge variant="outline" className="text-sm">
                      Total Orders: {Array.isArray(orders) ? orders.length : 0}
                    </Badge>
                    <Badge variant="outline" className="text-sm">
                      Active: {Array.isArray(orders) ? orders.filter((o: any) => o.status !== 'delivered' && o.status !== 'cancelled').length : 0}
                    </Badge>
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={() => {
                        console.log('Orders data:', orders);
                        loadProcurementData();
                      }}
                    >
                      Refresh
                    </Button>
                  </div>
                </div>

                {loading ? (
                  <Card className="agri-card">
                    <div className="p-12 text-center">
                      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
                      <p className="text-muted-foreground">Loading orders...</p>
                    </div>
                  </Card>
                ) : !orders || !Array.isArray(orders) || orders.length === 0 ? (
                  <Card className="agri-card">
                    <div className="p-12 text-center">
                      <Package className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                      <h3 className="text-xl font-bold mb-2">No Active Orders</h3>
                      <p className="text-muted-foreground">You don't have any orders yet.</p>
                    </div>
                  </Card>
                ) : (
                  <>
                    {/* Show real backend orders */}
                    {orders.filter(order => order && order.order_id).map((order, index) => (
                      <Card key={order.id || index} className="agri-card">
                        <div className="p-6">
                          {/* Order Header */}
                          <div className="flex items-start justify-between mb-6">
                            <div>
                              <div className="flex items-center gap-3 mb-2">
                                <h3 className="text-xl font-bold">{order.display_id || order.order_id}</h3>
                                <Badge variant={
                                  order.status === 'delivered' ? 'default' :
                                    order.status === 'in_transit' ? 'secondary' :
                                      order.status === 'processing' || order.status === 'pending' ? 'outline' : 'destructive'
                                }>
                                  {order.status?.replace('_', ' ').toUpperCase()}
                                </Badge>
                                <Badge variant={order.payment_status === 'paid' ? 'default' : 'secondary'}>
                                  {order.payment_status?.toUpperCase() || 'PENDING'}
                                </Badge>
                              </div>
                              <p className="text-accent font-semibold text-lg">{order.vendor?.vendor_name || 'Vendor'}</p>
                              <p className="text-sm text-muted-foreground">{order.vendor?.city || ''} {order.vendor?.state || ''}</p>
                            </div>
                            <div className="text-right">
                              <p className="text-sm text-muted-foreground mb-1">Total Amount</p>
                              <p className="text-2xl font-bold text-primary">₹{order.total_amount?.toLocaleString()}</p>
                            </div>
                          </div>

                          {/* Order Status */}
                          <div className="mb-6">
                            <h4 className="font-semibold mb-4 flex items-center gap-2">
                              <Clock className="w-4 h-4" />
                              Order Status | ఆర్డర్ స్థితి
                            </h4>
                            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                              <div className="grid grid-cols-2 gap-4">
                                <div>
                                  <p className="text-sm text-muted-foreground">Order Date</p>
                                  <p className="font-semibold">{new Date(order.created_at).toLocaleDateString()}</p>
                                </div>
                                <div>
                                  <p className="text-sm text-muted-foreground">Last Updated</p>
                                  <p className="font-semibold">{new Date(order.updated_at).toLocaleDateString()}</p>
                                </div>
                                <div>
                                  <p className="text-sm text-muted-foreground">Delivery Address</p>
                                  <p className="font-semibold text-sm">{order.delivery_address || 'N/A'}</p>
                                </div>
                                <div>
                                  <p className="text-sm text-muted-foreground">Notes</p>
                                  <p className="font-semibold text-sm">{order.notes || 'None'}</p>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Order Items */}
                          <div className="mb-6">
                            <h4 className="font-semibold mb-4 flex items-center gap-2">
                              <Package className="w-4 h-4" />
                              Order Items | ఆర్డర్ వస్తువులు ({Array.isArray(order.items) ? order.items.length : 0})
                            </h4>
                            <div className="border border-border rounded-lg overflow-hidden">
                              <table className="w-full">
                                <thead className="bg-muted/50">
                                  <tr>
                                    <th className="text-left py-3 px-4">Item</th>
                                    <th className="text-left py-3 px-4">Quantity</th>
                                    <th className="text-left py-3 px-4">Rate</th>
                                    <th className="text-left py-3 px-4">Amount</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {(Array.isArray(order.items) ? order.items : []).map((item: any, itemIndex: number) => (
                                    <tr key={itemIndex} className="border-t border-border">
                                      <td className="py-3 px-4 font-semibold">{item.product_name}</td>
                                      <td className="py-3 px-4">{item.quantity} {item.unit}</td>
                                      <td className="py-3 px-4">₹{item.unit_price?.toLocaleString()}</td>
                                      <td className="py-3 px-4 font-semibold">₹{item.total_price?.toLocaleString()}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>

                          {/* Order Summary */}
                          <div className="mb-6">
                            <div className="border border-border rounded-lg p-4 bg-muted/30">
                              <div className="flex justify-between items-center mb-2">
                                <span className="text-muted-foreground">Subtotal</span>
                                <span className="font-semibold">₹{((order.total_amount || 0) / 1.18).toFixed(2)}</span>
                              </div>
                              <div className="flex justify-between items-center mb-3 pb-3 border-b border-border">
                                <span className="text-muted-foreground">GST (18%)</span>
                                <span className="font-semibold">₹{((order.total_amount || 0) - (order.total_amount || 0) / 1.18).toFixed(2)}</span>
                              </div>
                              <div className="flex justify-between items-center">
                                <span className="text-lg font-bold">Total Amount</span>
                                <span className="text-xl font-bold text-primary">₹{(order.total_amount || 0).toLocaleString()}</span>
                              </div>
                            </div>
                          </div>

                          {/* Order Actions */}
                          <div className="flex items-center justify-between pt-4 border-t border-border">
                            <div className="flex items-center gap-4 text-sm">
                              <div className="flex items-center gap-2">
                                <Package className="w-4 h-4 text-primary" />
                                <span className="text-muted-foreground">Order ID:</span>
                                <span className="font-semibold">{order.display_id}</span>
                              </div>
                            </div>

                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleTrackLive(order)}
                              >
                                <FileText className="w-4 h-4 mr-2" />
                                View Details
                              </Button>
                              <Button
                                size="sm"
                                variant="default"
                                onClick={() => handleViewInvoice(order)}
                              >
                                <Download className="w-4 h-4 mr-2" />
                                Invoice
                              </Button>
                            </div>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* Live Tracking Dialog */}
      <Dialog open={trackingDialogOpen} onOpenChange={setTrackingDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Live Order Tracking | ప్రత్యక్ష ఆర్డర్ ట్రాకింగ్</DialogTitle>
            <DialogDescription>
              Track your order in real-time
            </DialogDescription>
          </DialogHeader>

          {selectedOrder && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4 p-4 bg-muted/30 rounded-lg">
                <div>
                  <p className="text-sm text-muted-foreground">Order ID</p>
                  <p className="font-bold">{selectedOrder.orderId}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Tracking ID</p>
                  <p className="font-bold">{selectedOrder.trackingId}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Status</p>
                  <Badge>{selectedOrder.status}</Badge>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Expected Delivery</p>
                  <p className="font-bold">{selectedOrder.expectedDelivery}</p>
                </div>
              </div>

              {/* Live Tracking Map Placeholder */}
              <div className="border-2 border-dashed border-border rounded-lg p-8 bg-muted/20">
                <div className="flex flex-col items-center justify-center gap-4">
                  <Navigation className="w-16 h-16 text-primary animate-pulse" />
                  <p className="text-lg font-semibold">Live GPS Tracking</p>
                  <p className="text-sm text-muted-foreground text-center">
                    Your order is currently {selectedOrder.status.toLowerCase()}
                  </p>
                  {selectedOrder.status === "In Transit" && (
                    <div className="text-center">
                      <p className="text-sm font-semibold text-primary">
                        Estimated arrival: {selectedOrder.expectedDelivery}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        Last location update: 10 minutes ago
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Order Timeline */}
              <div>
                <h4 className="font-semibold mb-4">Order Progress</h4>
                <div className="space-y-3">
                  {selectedOrder.timeline && selectedOrder.timeline.map((step: any, index: number) => (
                    <div
                      key={index}
                      className={`flex items-start gap-3 p-3 rounded-lg ${step.completed ? 'bg-success/10' : 'bg-muted/30'
                        }`}
                    >
                      <div className={`mt-1 rounded-full p-1 ${step.completed ? 'bg-success text-success-foreground' : 'bg-muted'
                        }`}>
                        {step.completed ? (
                          <CheckCircle className="w-4 h-4" />
                        ) : (
                          <Clock className="w-4 h-4" />
                        )}
                      </div>
                      <div className="flex-1">
                        <p className={`font-semibold ${step.completed ? 'text-foreground' : 'text-muted-foreground'}`}>
                          {step.status}
                        </p>
                        <p className="text-sm text-muted-foreground">{step.date}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex gap-2">
                  <Button variant="outline" className="flex-1" onClick={() => handleViewInvoice(selectedOrder)}>
                    <FileText className="w-4 h-4 mr-2" />
                    View Invoice
                  </Button>
                  {selectedOrder.status !== 'cancelled' && selectedOrder.status !== 'delivered' && selectedOrder.status !== 'shipped' && selectedOrder.status !== 'in_transit' && (
                    <Button variant="destructive" className="flex-1" onClick={() => {
                      setCancelDialogOpen(true);
                    }}>
                      <XCircle className="w-4 h-4 mr-2" />
                      Cancel Order
                    </Button>
                  )}
                </div>
                <Button onClick={() => setTrackingDialogOpen(false)}>
                  Close
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Payment Dialog */}
      <Dialog open={paymentDialogOpen} onOpenChange={setPaymentDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Make Payment | చెల్లింపు చేయండి</DialogTitle>
            <DialogDescription>
              Complete your payment securely
            </DialogDescription>
          </DialogHeader>

          {selectedPayment && (
            <div className="space-y-6">
              <div className="p-4 bg-muted/30 rounded-lg">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <p className="text-sm text-muted-foreground">Invoice Number</p>
                    <p className="font-bold">{selectedPayment.invoiceNumber}</p>
                  </div>
                  <Badge variant={selectedPayment.status === 'Overdue' ? 'destructive' : 'default'}>
                    {selectedPayment.status}
                  </Badge>
                </div>
                <div className="mt-3">
                  <p className="text-sm text-muted-foreground">Supplier</p>
                  <p className="font-semibold">{selectedPayment.supplier}</p>
                </div>
                <div className="mt-3 pt-3 border-t border-border">
                  <p className="text-sm text-muted-foreground">Amount to Pay</p>
                  <p className="text-2xl font-bold text-primary">{selectedPayment.amount}</p>
                </div>
              </div>

              <div>
                <Label className="text-base mb-3 block">Select Payment Method</Label>
                <div className="space-y-2">
                  {paymentMethods.filter(m => m.enabled).map((method) => (
                    <button
                      key={method.id}
                      type="button"
                      onClick={() => setSelectedPaymentMethod(method.name)}
                      className={`w-full p-4 rounded-lg border-2 transition-all text-left ${selectedPaymentMethod === method.name
                        ? 'border-primary bg-primary/10'
                        : 'border-border hover:border-primary/50'
                        }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">{method.icon}</span>
                        <div className="flex-1">
                          <p className="font-semibold">{method.name}</p>
                        </div>
                        {selectedPaymentMethod === method.name && (
                          <CheckCircle className="w-5 h-5 text-primary" />
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-4 bg-primary/10 rounded-lg">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-5 h-5 text-primary mt-0.5" />
                  <div className="text-sm">
                    <p className="font-semibold">Secure Payment</p>
                    <p className="text-muted-foreground">
                      Your payment is processed securely. You will receive a confirmation SMS and email.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => setPaymentDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  className="flex-1 agri-button-primary"
                  onClick={processPayment}
                >
                  <IndianRupee className="w-4 h-4 mr-2" />
                  Pay {selectedPayment.amount}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Rating Dialog */}
      <Dialog open={ratingDialogOpen} onOpenChange={setRatingDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Rate Your Order | మీ ఆర్డర్‌కు రేటింగ్ ఇవ్వండి</DialogTitle>
            <DialogDescription>
              Share your experience with this order
            </DialogDescription>
          </DialogHeader>

          {selectedOrder && (
            <div className="space-y-6">
              <div className="p-4 bg-muted/30 rounded-lg">
                <p className="text-sm text-muted-foreground">Order ID</p>
                <p className="font-bold">{selectedOrder.orderId}</p>
                <p className="text-sm text-muted-foreground mt-2">Supplier</p>
                <p className="font-semibold">{selectedOrder.supplier}</p>
              </div>

              <div>
                <Label className="text-base mb-3 block">Your Rating</Label>
                <div className="flex gap-2 justify-center">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className="transition-transform hover:scale-110"
                    >
                      <Star
                        className={`w-10 h-10 ${star <= rating
                          ? 'fill-yellow-400 text-yellow-400'
                          : 'text-muted-foreground'
                          }`}
                      />
                    </button>
                  ))}
                </div>
                {rating > 0 && (
                  <p className="text-center mt-2 text-sm font-semibold">
                    {rating === 5 && "Excellent! 🎉"}
                    {rating === 4 && "Great! 👍"}
                    {rating === 3 && "Good 👌"}
                    {rating === 2 && "Fair 😐"}
                    {rating === 1 && "Needs Improvement 😔"}
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="review">Review (Optional)</Label>
                <Textarea
                  id="review"
                  placeholder="Share your experience with the product quality, delivery, and service..."
                  value={review}
                  onChange={(e) => setReview(e.target.value)}
                  rows={4}
                  className="mt-2"
                />
              </div>

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => setRatingDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  className="flex-1 agri-button-primary"
                  onClick={submitRating}
                >
                  Submit Rating
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delivery Schedule Selection Dialog */}
      <Dialog open={scheduleDialogOpen} onOpenChange={setScheduleDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Select Delivery Schedule | డెలివరీ షెడ్యూల్ ఎంచుకోండి</DialogTitle>
            <DialogDescription>
              Choose a convenient delivery time slot for your order
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
            {/* Vendor Info */}
            {selectedVendor && (
              <div className="p-4 bg-muted/30 rounded-lg">
                <p className="text-sm text-muted-foreground">Selected Vendor</p>
                <p className="font-bold text-lg">{selectedVendor.name}</p>
                <p className="text-sm text-muted-foreground">{selectedVendor.location}</p>
              </div>
            )}
            
            {/* Date Selection */}
            <div>
              <Label htmlFor="delivery-date">Delivery Date</Label>
              <Input
                id="delivery-date"
                type="date"
                value={deliveryDate}
                onChange={(e) => {
                  setDeliveryDate(e.target.value);
                  // Auto-fetch schedules when date changes and vendor is selected
                  if (selectedVendor) {
                    fetchDeliverySchedules(selectedVendor.id, e.target.value);
                  }
                }}
                className="mt-2"
                min={new Date().toISOString().split('T')[0]}
              />
            </div>

            {/* Available Schedules */}
            {loading ? (
              <div className="flex items-center justify-center p-8">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
                  <p className="text-muted-foreground">Loading schedules...</p>
                </div>
              </div>
            ) : availableSchedules.length === 0 ? (
              <div className="text-center p-8 bg-muted/30 rounded-lg">
                <Clock className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">
                  {deliveryDate ? 'No delivery slots available for this date' : 'Select a delivery date to view available slots'}
                </p>
              </div>
            ) : (
              <div>
                <Label className="text-base mb-3 block">Available Time Slots</Label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-96 overflow-y-auto">
                  {availableSchedules.map((schedule: any) => {
                    const isSelected = selectedSchedule === schedule.id;
                    const isFull = schedule.current_bookings >= schedule.max_capacity;
                    const availableSlots = schedule.max_capacity - schedule.current_bookings;
                    
                    return (
                      <button
                        key={schedule.id}
                        type="button"
                        onClick={() => !isFull && setSelectedSchedule(schedule.id)}
                        disabled={isFull}
                        className={`p-4 rounded-lg border-2 transition-all text-left ${
                          isFull
                            ? 'border-muted bg-muted/20 opacity-50 cursor-not-allowed'
                            : isSelected
                            ? 'border-primary bg-primary/10'
                            : 'border-border hover:border-primary/50'
                        }`}
                      >
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <Truck className="w-5 h-5 text-primary" />
                            <span className="font-semibold">
                              {schedule.start_time} - {schedule.end_time}
                            </span>
                          </div>
                          {isSelected && (
                            <CheckCircle className="w-5 h-5 text-primary" />
                          )}
                        </div>
                        <div className="flex items-center justify-between text-sm">
                          <Badge variant={isFull ? 'destructive' : availableSlots <= 3 ? 'default' : 'secondary'}>
                            {isFull ? 'Full' : `${availableSlots} slots left`}
                          </Badge>
                          <span className="text-muted-foreground">
                            {schedule.current_bookings}/{schedule.max_capacity} booked
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex gap-2 pt-4 border-t border-border">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => {
                  setScheduleDialogOpen(false);
                  setSelectedSchedule(null);
                }}
              >
                Cancel
              </Button>
              <Button
                className="flex-1 agri-button-primary"
                onClick={() => {
                  if (selectedSchedule) {
                    toast({
                      title: "Schedule Selected",
                      description: "Delivery schedule has been selected for your order",
                    });
                    setScheduleDialogOpen(false);
                  } else {
                    toast({
                      title: "No Schedule Selected",
                      description: "Please select a delivery time slot",
                      variant: "destructive",
                    });
                  }
                }}
                disabled={!selectedSchedule}
              >
                <CheckCircle className="w-4 h-4 mr-2" />
                Confirm Schedule
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Checkout Dialog */}
      <Dialog open={checkoutDialogOpen} onOpenChange={setCheckoutDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Checkout | చెక్అవుట్</DialogTitle>
            <DialogDescription>
              Review your cart and complete your order
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
            {/* Cart Items */}
            <div>
              <Label className="text-base mb-3 block">Order Items</Label>
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {cart.map((item) => (
                  <div key={item.id} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                    <div className="flex-1">
                      <p className="font-medium">{item.seedVariety}</p>
                      <p className="text-sm text-muted-foreground">
                        {item.quantity} {item.unit} × ₹{item.pricePerUnit.toLocaleString()}
                      </p>
                      <p className="text-xs text-muted-foreground">Vendor: {item.vendorName}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <p className="font-bold">₹{item.totalPrice.toLocaleString()}</p>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeFromCart(item.id)}
                      >
                        ✕
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
              
              {/* Total */}
              <div className="mt-4 p-4 bg-primary/10 rounded-lg">
                <div className="flex justify-between items-center">
                  <span className="text-lg font-bold">Total Amount:</span>
                  <span className="text-2xl font-bold text-primary">
                    ₹{getCartTotal().toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            {/* Delivery Address */}
            <div>
              <Label htmlFor="delivery-address">Delivery Address *</Label>
              <Textarea
                id="delivery-address"
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                placeholder="Enter your complete delivery address..."
                className="mt-2"
                rows={3}
              />
            </div>

            {/* Delivery Options */}
            <div className="space-y-4">
              <Label className="text-base">Delivery Options</Label>
              
              {/* Standard Delivery */}
              <div 
                className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
                  !useScheduledDelivery ? 'border-primary bg-primary/10' : 'border-border'
                }`}
                onClick={() => setUseScheduledDelivery(false)}
              >
                <div className="flex items-start gap-3">
                  <div className={`w-5 h-5 rounded-full border-2 mt-0.5 flex items-center justify-center ${
                    !useScheduledDelivery ? 'border-primary bg-primary' : 'border-border'
                  }`}>
                    {!useScheduledDelivery && <div className="w-2 h-2 bg-white rounded-full" />}
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold">Standard Delivery</p>
                    <p className="text-sm text-muted-foreground">Delivered within 2-3 business days</p>
                  </div>
                </div>
              </div>

              {/* Scheduled Delivery */}
              <div 
                className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
                  useScheduledDelivery ? 'border-primary bg-primary/10' : 'border-border'
                }`}
                onClick={() => setUseScheduledDelivery(true)}
              >
                <div className="flex items-start gap-3">
                  <div className={`w-5 h-5 rounded-full border-2 mt-0.5 flex items-center justify-center ${
                    useScheduledDelivery ? 'border-primary bg-primary' : 'border-border'
                  }`}>
                    {useScheduledDelivery && <div className="w-2 h-2 bg-white rounded-full" />}
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold">Scheduled Delivery</p>
                    <p className="text-sm text-muted-foreground">Choose your preferred delivery time slot</p>
                  </div>
                </div>
              </div>

              {/* Schedule Selection (shown when scheduled delivery is selected) */}
              {useScheduledDelivery && (
                <div className="ml-8 p-4 bg-muted/30 rounded-lg space-y-3">
                  {selectedSchedule ? (
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">Selected Slot:</p>
                        <p className="text-sm text-muted-foreground">
                          {deliveryDate} • {availableSchedules.find(s => s.id === selectedSchedule)?.start_time} - {availableSchedules.find(s => s.id === selectedSchedule)?.end_time}
                        </p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setScheduleDialogOpen(true);
                          if (selectedVendor) {
                            const tomorrow = new Date();
                            tomorrow.setDate(tomorrow.getDate() + 1);
                            setDeliveryDate(tomorrow.toISOString().split('T')[0]);
                            fetchDeliverySchedules(selectedVendor.id, tomorrow.toISOString().split('T')[0]);
                          }
                        }}
                      >
                        Change
                      </Button>
                    </div>
                  ) : (
                    <Button
                      className="w-full"
                      onClick={() => {
                        setScheduleDialogOpen(true);
                        if (selectedVendor) {
                          const tomorrow = new Date();
                          tomorrow.setDate(tomorrow.getDate() + 1);
                          setDeliveryDate(tomorrow.toISOString().split('T')[0]);
                          fetchDeliverySchedules(selectedVendor.id, tomorrow.toISOString().split('T')[0]);
                        }
                      }}
                    >
                      <Calendar className="w-4 h-4 mr-2" />
                      Select Delivery Time Slot
                    </Button>
                  )}
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3 pt-4 border-t">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setCheckoutDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                className="flex-1 agri-button-primary"
                onClick={createRFQFromCart}
                disabled={loading || !deliveryAddress.trim()}
              >
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Sending RFQ...
                  </>
                ) : (
                  <>
                    <FileText className="w-4 h-4 mr-2" />
                    Send RFQ to Vendors
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Invoice Dialog */}
      <Dialog open={invoiceDialogOpen} onOpenChange={setInvoiceDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Invoice Details | ఇన్వాయిస్ వివరాలు</DialogTitle>
            <DialogDescription>
              View and download your order invoice
            </DialogDescription>
          </DialogHeader>

          {selectedInvoice && (
            <div className="space-y-6">
              {/* Invoice Header */}
              <div className="border-b pb-4">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-2xl font-bold text-primary">{selectedInvoice.invoice_number}</h3>
                    <p className="text-sm text-muted-foreground">Order ID: {selectedInvoice.display_id}</p>
                    <p className="text-sm text-muted-foreground">Date: {new Date(selectedInvoice.invoice_date).toLocaleDateString()}</p>
                  </div>
                  <Badge variant={selectedInvoice.payment.status === 'completed' ? 'default' : 'secondary'}>
                    {selectedInvoice.payment.status}
                  </Badge>
                </div>
              </div>

              {/* Vendor Details */}
              <div className="bg-muted/30 p-4 rounded-lg">
                <h4 className="font-semibold mb-2">Vendor Details</h4>
                <p className="font-medium">{selectedInvoice.vendor.name}</p>
                <p className="text-sm text-muted-foreground">GST: {selectedInvoice.vendor.gstin}</p>
                <p className="text-sm text-muted-foreground">{selectedInvoice.vendor.address}</p>
                <p className="text-sm text-muted-foreground">Phone: {selectedInvoice.vendor.phone}</p>
              </div>

              {/* Items Table */}
              <div>
                <h4 className="font-semibold mb-3">Items</h4>
                <div className="border rounded-lg overflow-hidden">
                  <table className="w-full">
                    <thead className="bg-muted">
                      <tr>
                        <th className="text-left p-3">Description</th>
                        <th className="text-right p-3">Qty</th>
                        <th className="text-right p-3">Rate</th>
                        <th className="text-right p-3">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedInvoice.items.map((item: any, index: number) => (
                        <tr key={index} className="border-t">
                          <td className="p-3">{item.description}</td>
                          <td className="text-right p-3">{item.quantity} {item.unit}</td>
                          <td className="text-right p-3">₹{item.unit_price.toFixed(2)}</td>
                          <td className="text-right p-3">₹{item.amount.toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Financial Summary */}
              <div className="bg-muted/30 p-4 rounded-lg space-y-2">
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span>₹{selectedInvoice.subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>CGST ({selectedInvoice.cgst_percentage}%):</span>
                  <span>₹{selectedInvoice.cgst.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>SGST ({selectedInvoice.sgst_percentage}%):</span>
                  <span>₹{selectedInvoice.sgst.toFixed(2)}</span>
                </div>
                <div className="border-t pt-2 flex justify-between font-bold text-lg">
                  <span>Total Amount:</span>
                  <span className="text-primary">₹{selectedInvoice.total_amount.toFixed(2)}</span>
                </div>
              </div>

              {/* Payment Info */}
              <div className="bg-muted/30 p-4 rounded-lg">
                <h4 className="font-semibold mb-2">Payment Information</h4>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <p className="text-muted-foreground">Method:</p>
                    <p className="font-medium">{selectedInvoice.payment.method}</p>
                  </div>
                  {selectedInvoice.payment.transaction_id && (
                    <div>
                      <p className="text-muted-foreground">Transaction ID:</p>
                      <p className="font-medium text-xs">{selectedInvoice.payment.transaction_id}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-2">
                <Button className="flex-1" onClick={() => setInvoiceDialogOpen(false)}>
                  Close
                </Button>
                <Button variant="outline" className="flex-1" onClick={() => handleDownloadInvoice(selectedInvoice)}>
                  <Download className="w-4 h-4 mr-2" />
                  Download
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Cancel Order Dialog */}
      <Dialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Cancel Order | ఆర్డర్ రద్దు చేయండి</DialogTitle>
            <DialogDescription>
              Please provide a reason for cancellation
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Cancellation Reason</label>
              <textarea
                className="w-full min-h-[100px] p-3 border rounded-lg resize-none"
                placeholder="Please explain why you want to cancel this order..."
                value={cancellationReason}
                onChange={(e) => setCancellationReason(e.target.value)}
              />
            </div>

            {selectedOrder?.payment_status === 'completed' && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    id="requestRefund"
                    checked={requestRefund}
                    onChange={(e) => setRequestRefund(e.target.checked)}
                    className="mt-1"
                  />
                  <label htmlFor="requestRefund" className="text-sm">
                    <span className="font-semibold">Request Refund</span>
                    <p className="text-muted-foreground mt-1">
                      Your payment of ₹{selectedOrder?.total_amount || 0} will be refunded within 5-7 business days
                    </p>
                  </label>
                </div>
              </div>
            )}

            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => {
                setCancelDialogOpen(false);
                setCancellationReason("");
                setRequestRefund(true);
              }}>
                Go Back
              </Button>
              <Button 
                variant="destructive" 
                className="flex-1" 
                onClick={handleCancelOrder}
                disabled={!cancellationReason.trim()}
              >
                <XCircle className="w-4 h-4 mr-2" />
                Confirm Cancellation
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Floating Cart Button */}
      {cart.length > 0 && (
        <div className="fixed bottom-6 right-6 z-50">
          <Button
            size="lg"
            className="agri-button-primary shadow-lg rounded-full h-16 w-16 relative"
            onClick={proceedToCheckout}
          >
            <ShoppingCart className="w-6 h-6" />
            <span className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold">
              {cart.length}
            </span>
          </Button>
        </div>
      )}
    </div>
  );
};

export default ProcurementManager;