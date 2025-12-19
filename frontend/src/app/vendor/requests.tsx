'use client';

import { useState, useEffect } from 'react';
import { FiCheckCircle, FiXCircle, FiInfo, FiDollarSign } from 'react-icons/fi';

// API Configuration
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
const VENDOR_API_BASE = `${API_BASE_URL}/vendor`;

interface ProductRequest {
  id: string;
  productId: number;
  productName: string;
  requesterName: string;
  requesterType: 'Farmer' | 'Landowner' | 'Other';
  quantity: number;
  status: 'pending' | 'approved' | 'rejected';
  date: string;
  notes?: string;
}

interface ServiceBooking {
  id: string;
  user_id: string;
  service_id: string;
  service_name: string;
  vendor_name: string;
  area_acres: number;
  urgency: 'low' | 'medium' | 'high' | 'emergency';
  status: 'pending' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled';
  total_amount: number | null;
  scheduled_date: string | null;
  created_at: string;
}

export default function Requests() {
  // Resolve user_id from sessionStorage with tab-isolated tagged objects (sessionStorage only)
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
            console.log('🔑 [Requests] ✅ RESOLVED from tagged user object:', userId);
            return userId;
          }
        }
      }

      // 2. Try direct keys in sessionStorage
      const directKeys = ['user_id', 'userId', 'vendor_id', 'vendorId'];
      for (const key of directKeys) {
        const value = typeof window !== 'undefined' ? sessionStorage.getItem(key) : null;
        if (value && value.length > 0) {
          console.log('🔑 [Requests] ✅ RESOLVED from direct key:', key, value);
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
            const userId = userObj?.id || userObj?.user_id || userObj?.vendor_id;
            if (userId) {
              console.log('🔑 [Requests] ✅ RESOLVED from user object:', key, userId);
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
                console.log('🔑 [Requests] ✅ RESOLVED from JWT token:', key);
                return userId;
              }
            }
          } catch (e) {
            // Decoding failed
          }
        }
      }

      console.log('❌ [Requests] Could not resolve userId from any sessionStorage source');
      return null;
    } catch (error) {
      console.error('❌ [Requests] Error in resolveUserId:', error);
      return null;
    }
  };

  // Get auth token from sessionStorage with tab-isolated key
  const getAuthToken = (): string | null => {
    try {
      const tabId = typeof window !== 'undefined' ? sessionStorage.getItem('_agri_tab_id') : null;
      if (tabId) {
        const taggedTokenKey = `access_token__${tabId}`;
        const token = typeof window !== 'undefined' ? sessionStorage.getItem(taggedTokenKey) : null;
        if (token) {
          console.log('🔑 [Requests] ✅ Successfully retrieved token from tab-isolated key!');
          return token;
        }
      }
      
      // Fallback to standard key
      const token = typeof window !== 'undefined' ? sessionStorage.getItem('access_token') : null;
      if (token) {
        console.log('🔑 [Requests] ✅ Successfully retrieved token from standard key!');
        return token;
      }
      
      console.log('⚠️ [Requests] No auth token found in sessionStorage');
      return null;
    } catch (error) {
      console.error('❌ [Requests] Error retrieving auth token:', error);
      return null;
    }
  };

  const USER_ID = resolveUserId();

  const [activeTab, setActiveTab] = useState<'rfqs' | 'services'>('services');
  const [requests, setRequests] = useState<ProductRequest[]>([]);
  const [serviceBookings, setServiceBookings] = useState<ServiceBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState<ProductRequest | null>(null);
  const [showDetails, setShowDetails] = useState(false);
  const [showBidModal, setShowBidModal] = useState(false);
  const [bidPrice, setBidPrice] = useState('');
  const [bidNotes, setBidNotes] = useState('');
  const [timelineDays, setTimelineDays] = useState('');
  const [paymentTerms, setPaymentTerms] = useState('');
  const [validityDays, setValidityDays] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Fetch both requests and service bookings from backend API
  useEffect(() => {
    fetchRequests();
    fetchServiceBookings();
  }, []);

  const fetchRequests = async () => {
    try {
      const token = getAuthToken();
      console.log('📊 [Requests] Fetching RFQ requests for userId:', USER_ID, 'Token:', token ? '✓' : '✗');
      
      const response = await fetch(`${VENDOR_API_BASE}/requests?user_id=${USER_ID}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` })
        },
      });
      
      if (!response.ok) {
        throw new Error(`Failed to fetch requests: ${response.status} ${response.statusText}`);
      }
      
      const data = await response.json();
      console.log('✅ [Requests] Successfully fetched RFQ requests:', data);
      setRequests(data);
      setLoading(false);
    } catch (error) {
      console.error('❌ [Requests] Error fetching RFQ requests:', error);
      console.warn('Using empty requests list as fallback');
      setRequests([]);
      setLoading(false);
    }
  };

  const fetchServiceBookings = async () => {
    try {
      const token = getAuthToken();
      console.log('📊 [Requests] Fetching service bookings for userId:', USER_ID, 'Token:', token ? '✓' : '✗');
      
      const response = await fetch(`${API_BASE_URL}/cropshield_marketplace/vendor/bookings?user_id=${USER_ID}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` })
        },
      });
      
      if (!response.ok) {
        throw new Error(`Failed to fetch service bookings: ${response.status} ${response.statusText}`);
      }
      
      const data = await response.json();
      console.log('✅ [Requests] Successfully fetched service bookings:', data);
      setServiceBookings(data);
    } catch (error) {
      console.error('❌ [Requests] Error fetching service bookings:', error);
      console.warn('Using empty service bookings list as fallback');
      setServiceBookings([]);
    }
  };

  const handleApprove = async (id: string) => {
    if (!bidPrice || !timelineDays) {
      alert('Please fill in all required fields (Price, Timeline)');
      return;
    }

    setSubmitting(true);
    
    try {
      const token = getAuthToken();
      console.log('✅ [Requests] Approving request:', id, 'Token:', token ? '✓' : '✗');
      
      const response = await fetch(`${VENDOR_API_BASE}/requests/approve?request_id=${id}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` })
        },
        body: JSON.stringify({
          user_id: USER_ID,
          price: parseFloat(bidPrice),
          timeline_days: parseInt(timelineDays),
          payment_terms: paymentTerms || null,
          notes: bidNotes || null,
          validity_days: validityDays ? parseInt(validityDays) : 15
        })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ detail: response.statusText }));
        throw new Error(errorData.detail || 'Failed to approve request');
      }

      const updatedRequest = await response.json();
      console.log('✅ [Requests] Request approved successfully:', updatedRequest);

      // Update local state with the updated request
      setRequests(prevRequests => 
        prevRequests.map(request =>
          request.id === id ? updatedRequest : request
        )
      );

      setShowBidModal(false);
      setBidPrice('');
      setBidNotes('');
      setTimelineDays('');
      setPaymentTerms('');
      setValidityDays('');
      setSubmitting(false);
      alert(`Request approved successfully with bid price: ₹${bidPrice}`);
    } catch (error) {
      console.error('❌ [Requests] Error approving request:', error);
      setSubmitting(false);
      alert(`Failed to approve request: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const handleReject = async (id: string) => {
    const reason = prompt('Please enter rejection reason:');
    if (!reason) return;

    setSubmitting(true);
    
    try {
      const token = getAuthToken();
      console.log('❌ [Requests] Rejecting request:', id, 'Token:', token ? '✓' : '✗');
      
      const response = await fetch(`${VENDOR_API_BASE}/requests/reject?request_id=${id}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` })
        },
        body: JSON.stringify({
          user_id: USER_ID,
          reason: reason
        })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ detail: response.statusText }));
        throw new Error(errorData.detail || 'Failed to reject request');
      }

      const updatedRequest = await response.json();
      console.log('✅ [Requests] Request rejected successfully:', updatedRequest);

      // Update local state with the updated request
      setRequests(prevRequests => 
        prevRequests.map(request =>
          request.id === id ? updatedRequest : request
        )
      );

      setSubmitting(false);
      alert('Request rejected successfully!');
    } catch (error) {
      console.error('❌ [Requests] Error rejecting request:', error);
      setSubmitting(false);
      alert(`Failed to reject request: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const openBidModal = (request: ProductRequest) => {
    setSelectedRequest(request);
    setBidPrice('');
    setBidNotes('');
    setTimelineDays('');
    setPaymentTerms('');
    setValidityDays('');
    setShowBidModal(true);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return (
          <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
            Approved
          </span>
        );
      case 'rejected':
        return (
          <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-red-100 text-red-800">
            Rejected
          </span>
        );
      default:
        return (
          <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-yellow-100 text-yellow-800">
            Pending
          </span>
        );
    }
  };

  const viewDetails = (request: ProductRequest) => {
    setSelectedRequest(request);
    setShowDetails(true);
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-green-500"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Farmer Requests</h1>
      
      {/* Tabs */}
      <div className="mb-6 border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('services')}
            className={`${
              activeTab === 'services'
                ? 'border-green-500 text-green-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors`}
          >
            Service Bookings {serviceBookings.length > 0 && `(${serviceBookings.length})`}
          </button>
          <button
            onClick={() => setActiveTab('rfqs')}
            className={`${
              activeTab === 'rfqs'
                ? 'border-green-500 text-green-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors`}
          >
            Product RFQs {requests.length > 0 && `(${requests.length})`}
          </button>
        </nav>
      </div>

      {/* Service Bookings Tab */}
      {activeTab === 'services' && (
        <div className="bg-white rounded-2xl shadow-lg overflow-hidden border border-gray-100">
          <div className="p-6">
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead className="bg-gradient-to-r from-green-600 to-green-500">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-white uppercase tracking-wider">Booking ID</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-white uppercase tracking-wider">Service</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-white uppercase tracking-wider">Area (acres)</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-white uppercase tracking-wider">Urgency</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-white uppercase tracking-wider">Amount</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-white uppercase tracking-wider">Status</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-white uppercase tracking-wider">Date</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-white uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-100">
                  {serviceBookings.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-6 py-12 text-center text-gray-500">
                        No service bookings yet
                      </td>
                    </tr>
                  ) : (
                    serviceBookings.map((booking) => (
                      <tr key={booking.id} className="hover:bg-green-50 transition-colors duration-150">
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900">
                          #{booking.id.slice(0, 8)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {booking.service_name}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {booking.area_acres}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                            booking.urgency === 'emergency' ? 'bg-red-100 text-red-800' :
                            booking.urgency === 'high' ? 'bg-orange-100 text-orange-800' :
                            booking.urgency === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-green-100 text-green-800'
                          }`}>
                            {booking.urgency.toUpperCase()}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {booking.total_amount ? `₹${booking.total_amount.toFixed(2)}` : 'TBD'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                            booking.status === 'confirmed' ? 'bg-green-100 text-green-800' :
                            booking.status === 'in_progress' ? 'bg-blue-100 text-blue-800' :
                            booking.status === 'completed' ? 'bg-gray-100 text-gray-800' :
                            'bg-yellow-100 text-yellow-800'
                          }`}>
                            {booking.status.replace('_', ' ').toUpperCase()}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {new Date(booking.created_at).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                          {booking.status === 'pending' && (
                            <>
                              <button
                                onClick={() => {
                                  if (confirm('Confirm this service booking?')) {
                                    fetch(`${API_BASE_URL}/cropshield_marketplace/bookings/${booking.id}/status?status=confirmed`, {
                                      method: 'PUT',
                                      headers: {
                                        'Authorization': `Bearer ${getAuthToken()}`
                                      }
                                    }).then(() => fetchServiceBookings());
                                  }
                                }}
                                className="text-green-600 hover:text-green-900 transition-colors"
                              >
                                <FiCheckCircle className="inline mr-1" /> Accept
                              </button>
                              <button
                                onClick={() => {
                                  const reason = prompt('Rejection reason:');
                                  if (reason) {
                                    fetch(`${API_BASE_URL}/cropshield_marketplace/bookings/${booking.id}/status?status=cancelled&notes=${encodeURIComponent(reason)}`, {
                                      method: 'PUT',
                                      headers: {
                                        'Authorization': `Bearer ${getAuthToken()}`
                                      }
                                    }).then(() => fetchServiceBookings());
                                  }
                                }}
                                className="text-red-600 hover:text-red-900 transition-colors"
                              >
                                <FiXCircle className="inline mr-1" /> Decline
                              </button>
                            </>
                          )}
                          {booking.status === 'confirmed' && (
                            <button
                              onClick={() => {
                                if (confirm('Mark as in progress?')) {
                                  fetch(`${API_BASE_URL}/cropshield_marketplace/bookings/${booking.id}/status?status=in_progress`, {
                                    method: 'PUT',
                                    headers: {
                                      'Authorization': `Bearer ${getAuthToken()}`
                                    }
                                  }).then(() => fetchServiceBookings());
                                }
                              }}
                              className="text-blue-600 hover:text-blue-900 transition-colors"
                            >
                              Start Service
                            </button>
                          )}
                          {booking.status === 'in_progress' && (
                            <button
                              onClick={() => {
                                if (confirm('Mark as completed?')) {
                                  fetch(`${API_BASE_URL}/cropshield_marketplace/bookings/${booking.id}/status?status=completed`, {
                                    method: 'PUT',
                                    headers: {
                                      'Authorization': `Bearer ${getAuthToken()}`
                                    }
                                  }).then(() => fetchServiceBookings());
                                }
                              }}
                              className="text-green-600 hover:text-green-900 transition-colors"
                            >
                              Complete
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Product RFQs Tab */}
      {activeTab === 'rfqs' && (
        <div className="bg-white rounded-2xl shadow-lg overflow-hidden border border-gray-100">
          <div className="p-6">
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead className="bg-gradient-to-r from-green-600 to-green-500">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-white uppercase tracking-wider">Request ID</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-white uppercase tracking-wider">Product</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-white uppercase tracking-wider">Requester</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-white uppercase tracking-wider">Quantity</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-white uppercase tracking-wider">Status</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-white uppercase tracking-wider">Date</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-white uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-100">
                  {requests.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                        No product RFQs yet
                      </td>
                    </tr>
                  ) : (
                    requests.map((request) => (
                      <tr key={request.id} className="hover:bg-green-50 transition-colors duration-150">
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900">
                          {request.id}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {request.productName}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          <div className="font-medium">{request.requesterName}</div>
                          <div className="text-xs text-gray-500">{request.requesterType}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {request.quantity}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {getStatusBadge(request.status)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {request.date}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <div className="flex space-x-2">
                            <button
                              onClick={() => viewDetails(request)}
                              className="text-blue-600 hover:text-blue-800 transition-colors p-1 hover:bg-blue-50 rounded"
                              title="View Details"
                            >
                              <FiInfo className="w-5 h-5" />
                            </button>
                            {request.status === 'pending' && (
                              <>
                                <button
                                  onClick={() => openBidModal(request)}
                                  className="text-green-600 hover:text-green-800 transition-colors p-1 hover:bg-green-50 rounded"
                                  title="Submit Bid & Approve"
                                >
                                  <FiDollarSign className="w-5 h-5" />
                                </button>
                                <button
                                  onClick={() => handleReject(request.id)}
                                  className="text-red-600 hover:text-red-800 transition-colors p-1 hover:bg-red-50 rounded"
                                  title="Reject"
                                  disabled={submitting}
                                >
                                  <FiXCircle className="w-5 h-5" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
            </table>
          </div>
        </div>
        </div>
      )}

      {/* Request Details Modal */}
      {showDetails && selectedRequest && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-800">Request Details</h2>
              <button
                onClick={() => setShowDetails(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                <FiXCircle className="w-6 h-6" />
              </button>
            </div>
            
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h3 className="text-sm font-medium text-gray-500">Request ID</h3>
                  <p className="mt-1 text-sm text-gray-900">{selectedRequest.id}</p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-gray-500">Date</h3>
                  <p className="mt-1 text-sm text-gray-900">{selectedRequest.date}</p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-gray-500">Product</h3>
                  <p className="mt-1 text-sm text-gray-900">{selectedRequest.productName}</p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-gray-500">Quantity</h3>
                  <p className="mt-1 text-sm text-gray-900">{selectedRequest.quantity}</p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-gray-500">Requester</h3>
                  <p className="mt-1 text-sm text-gray-900">
                    {selectedRequest.requesterName} 
                    <span className="text-gray-500">({selectedRequest.requesterType})</span>
                  </p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-gray-500">Status</h3>
                  <div className="mt-1">
                    {getStatusBadge(selectedRequest.status)}
                  </div>
                </div>
              </div>
              
              {selectedRequest.notes && (
                <div>
                  <h3 className="text-sm font-medium text-gray-500">Notes</h3>
                  <p className="mt-1 text-sm text-gray-900 bg-gray-50 p-3 rounded">
                    {selectedRequest.notes}
                  </p>
                </div>
              )}
              
              <div className="pt-4 border-t border-gray-200 flex justify-end space-x-3">
                {selectedRequest.status === 'pending' && (
                  <>
                    <button
                      onClick={() => {
                        setShowDetails(false);
                        openBidModal(selectedRequest);
                      }}
                      className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
                    >
                      <FiDollarSign className="mr-2 h-4 w-4" />
                      Submit Bid & Approve
                    </button>
                    <button
                      onClick={() => {
                        handleReject(selectedRequest.id);
                        setShowDetails(false);
                      }}
                      className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                      disabled={submitting}
                    >
                      <FiXCircle className="mr-2 h-4 w-4" />
                      Reject Request
                    </button>
                  </>
                )}
                <button
                  onClick={() => setShowDetails(false)}
                  className="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bid Modal */}
      {showBidModal && selectedRequest && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-800">Submit Your Bid</h2>
              <button
                onClick={() => setShowBidModal(false)}
                className="text-gray-500 hover:text-gray-700"
                disabled={submitting}
              >
                <FiXCircle className="w-6 h-6" />
              </button>
            </div>
            
            <div className="space-y-4">
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600">Request for:</p>
                <p className="font-semibold text-gray-900">{selectedRequest.productName}</p>
                <p className="text-sm text-gray-600 mt-1">Quantity: {selectedRequest.quantity}</p>
                <p className="text-sm text-gray-600">Requester: {selectedRequest.requesterName}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="bidPrice" className="block text-sm font-medium text-gray-700 mb-2">
                    Bid Amount (₹) *
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <FiDollarSign className="h-5 w-5 text-gray-400" />
                    </div>
                    <input
                      type="number"
                      id="bidPrice"
                      value={bidPrice}
                      onChange={(e) => setBidPrice(e.target.value)}
                      className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:ring-green-500 focus:border-green-500 sm:text-sm"
                      placeholder="Enter your bid amount"
                      min="0"
                      step="0.01"
                      required
                      disabled={submitting}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="timelineDays" className="block text-sm font-medium text-gray-700 mb-2">
                    Timeline (Days) *
                  </label>
                  <input
                    type="number"
                    id="timelineDays"
                    value={timelineDays}
                    onChange={(e) => setTimelineDays(e.target.value)}
                    className="block w-full px-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:ring-green-500 focus:border-green-500 sm:text-sm"
                    placeholder="Delivery timeline in days"
                    min="1"
                    required
                    disabled={submitting}
                  />
                </div>

                <div>
                  <label htmlFor="paymentTerms" className="block text-sm font-medium text-gray-700 mb-2">
                    Payment Terms
                  </label>
                  <select
                    id="paymentTerms"
                    value={paymentTerms}
                    onChange={(e) => setPaymentTerms(e.target.value)}
                    className="block w-full px-3 py-2 border border-gray-300 rounded-md leading-5 bg-white focus:outline-none focus:ring-green-500 focus:border-green-500 sm:text-sm"
                    disabled={submitting}
                  >
                    <option value="">Select payment terms</option>
                    <option value="Full payment on delivery">Full payment on delivery</option>
                    <option value="50% advance, 50% on delivery">50% advance, 50% on delivery</option>
                    <option value="30% advance, 70% on delivery">30% advance, 70% on delivery</option>
                    <option value="100% advance payment">100% advance payment</option>
                    <option value="Net 30 days">Net 30 days</option>
                    <option value="Net 60 days">Net 60 days</option>
                    <option value="Cash on delivery (COD)">Cash on delivery (COD)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="validityDays" className="block text-sm font-medium text-gray-700 mb-2">
                    Bid Validity (Days)
                  </label>
                  <input
                    type="number"
                    id="validityDays"
                    value={validityDays}
                    onChange={(e) => setValidityDays(e.target.value)}
                    className="block w-full px-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:ring-green-500 focus:border-green-500 sm:text-sm"
                    placeholder="Bid validity period"
                    min="1"
                    disabled={submitting}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="bidNotes" className="block text-sm font-medium text-gray-700 mb-2">
                  Additional Notes
                </label>
                <textarea
                  id="bidNotes"
                  value={bidNotes}
                  onChange={(e) => setBidNotes(e.target.value)}
                  rows={3}
                  className="block w-full px-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:ring-green-500 focus:border-green-500 sm:text-sm"
                  placeholder="Any additional information or conditions"
                  disabled={submitting}
                />
              </div>

              <div className="pt-4 border-t border-gray-200 flex justify-end space-x-3">
                <button
                  onClick={() => handleApprove(selectedRequest.id)}
                  disabled={!bidPrice || !timelineDays || submitting}
                  className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:bg-gray-400 disabled:cursor-not-allowed"
                >
                  {submitting ? (
                    <>
                      <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Submitting...
                    </>
                  ) : (
                    <>
                      <FiCheckCircle className="mr-2 h-4 w-4" />
                      Submit Bid & Approve
                    </>
                  )}
                </button>
                <button
                  onClick={() => setShowBidModal(false)}
                  disabled={submitting}
                  className="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:bg-gray-100"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}