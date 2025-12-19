'use client';

import React, { useState } from 'react';
import { X, Package, IndianRupee, Calendar, MapPin, Truck, MessageCircle, Camera, Upload, Image, Loader2 } from 'lucide-react';
import { getUser, getAuthToken } from '@/lib/auth';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000';

interface StorageJob {
  id: string;
  location_name: string;
  location_address: string;
  location_lat: number;
  location_lon: number;
  crop: string;
  quantity_quintals: number;
  grade?: string;
  variety?: string;
  status: string;
}

interface ListingForm {
  crop_type: string;
  variety: string;
  storage_job_id: string | undefined; // Link to storage facility
  quantity_available_quintals: string;
  quality_grade: string;
  quality_description: string;
  base_price_per_quintal: string;
  min_acceptable_price_per_quintal: string;
  is_price_negotiable: boolean;
  pickup_location: string;
  pickup_latitude: string;
  pickup_longitude: string;
  delivery_radius_km: number;
  available_from_date: string;
  available_until_date: string;
  harvest_date: string;
  title: string;
  description: string;
  min_order_quantity_quintals: string;
  max_order_quantity_quintals: string;
  preferred_payment_terms: string;
  photos: string[];
  // Marketplace type and consumer-specific fields
  marketplace_type: string; // "buyer" or "consumer"
  consumer_price_per_kg: string;
  consumer_max_order_kg: string;
  consumer_min_order_kg: string;
  consumer_delivery_available: boolean;
  consumer_pickup_available: boolean;
  // Consumer delivery specific fields
  delivery_fee: number;
  delivery_time_slots: string; // "morning,afternoon,evening"
  delivery_days: string; // "daily", "weekdays", etc.
}

interface Bid {
  id: string;
  listing_id: string;
  buyer_name?: string;
  buyer_location?: string;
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

interface ResponseForm {
  response_type: string;
  counter_price_per_quintal: string;
  counter_quantity_quintals: string;
  message: string;
}

interface ModalProps {
  // Create/Update Listing Modal
  showCreateModal?: boolean;
  showUpdateModal?: boolean;
  setShowCreateModal?: (show: boolean) => void;
  setShowUpdateModal?: (show: boolean) => void;
  onClose?: () => void;
  listingForm?: ListingForm;
  setListingForm?: (form: ListingForm) => void;
  createListing?: () => void;
  updateListing?: () => void;
  isLoading?: boolean;
  error?: string;
  
  // Bid Response Modal
  showResponseModal?: boolean;
  setShowResponseModal?: (show: boolean) => void;
  selectedBid?: Bid | null;
  responseForm?: ResponseForm;
  setResponseForm?: (form: ResponseForm) => void;
  respondToBid?: () => void;
  
  // Utility
  formatCurrency?: (amount: number) => string;
  formatDateTime?: (date: string) => string;
}

export const CreateListingModal: React.FC<ModalProps> = ({
  showCreateModal,
  setShowCreateModal,
  onClose,
  listingForm,
  setListingForm,
  createListing,
  isLoading,
  error
}) => {
  const [isUploading, setIsUploading] = useState(false);
  
  if (!showCreateModal || !listingForm || !setListingForm) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 overflow-y-auto h-full w-full z-50 flex items-center justify-center p-4">
      <div className="relative w-full max-w-4xl bg-white rounded-2xl shadow-xl border border-emerald-300 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="relative p-6 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-t-2xl">
          <div className="flex justify-between items-center">
            <div className="flex items-center">
              <div className="p-2 bg-white/20 rounded-xl mr-3">
                <Package className="h-6 w-6 text-white" />
              </div>
              <h3 className="text-xl font-bold text-white">Create New Crop Listing</h3>
            </div>
            <button
              onClick={onClose || (() => setShowCreateModal?.(false))}
              className="p-2 text-white opacity-80 hover:opacity-100 hover:bg-white hover:bg-opacity-20 rounded-xl transition-opacity"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Marketplace Type Selection */}
          <div className="bg-gradient-to-r from-purple-50 to-indigo-50 p-6 rounded-xl border border-purple-300">
            <h4 className="text-lg font-semibold text-purple-800 mb-4 flex items-center">
              <Package className="h-5 w-5 mr-2" />
              Marketplace Type
            </h4>
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div 
                  className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${
                    listingForm.marketplace_type === 'buyer' 
                      ? 'border-blue-500 bg-blue-50' 
                      : 'border-gray-200 bg-white hover:border-blue-300'
                  }`}
                  onClick={() => setListingForm({...listingForm, marketplace_type: 'buyer'})}
                >
                  <div className="flex items-center mb-2">
                    <input
                      type="radio"
                      name="marketplace_type"
                      value="buyer"
                      checked={listingForm.marketplace_type === 'buyer'}
                      onChange={() => setListingForm({...listingForm, marketplace_type: 'buyer'})}
                      className="mr-3"
                    />
                    <h5 className="font-semibold text-blue-800">📦 Buyer Marketplace</h5>
                  </div>
                  <p className="text-sm text-gray-600 ml-6">
                    Wholesale buyers, bulk orders, quintal-based pricing, bidding system
                  </p>
                </div>
                
                <div 
                  className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${
                    listingForm.marketplace_type === 'consumer' 
                      ? 'border-green-500 bg-green-50' 
                      : 'border-gray-200 bg-white hover:border-green-300'
                  }`}
                  onClick={() => setListingForm({...listingForm, marketplace_type: 'consumer'})}
                >
                  <div className="flex items-center mb-2">
                    <input
                      type="radio"
                      name="marketplace_type"
                      value="consumer"
                      checked={listingForm.marketplace_type === 'consumer'}
                      onChange={() => setListingForm({...listingForm, marketplace_type: 'consumer'})}
                      className="mr-3"
                    />
                    <h5 className="font-semibold text-green-800">🛒 Consumer Marketplace</h5>
                  </div>
                  <p className="text-sm text-gray-600 ml-6">
                    Direct consumer sales, small quantities, kg-based pricing, immediate purchase
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Basic Information */}
          <div className="bg-gradient-to-r from-emerald-50 to-teal-50 p-6 rounded-xl border border-emerald-300">
            <h4 className="text-lg font-semibold text-emerald-800 mb-4 flex items-center">
              <Package className="h-5 w-5 mr-2" />
              Basic Information
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-2">Listing Title *</label>
                <input
                  type="text"
                  value={listingForm.title}
                  onChange={(e) => setListingForm({...listingForm, title: e.target.value})}
                  className="w-full px-4 py-3 bg-white border border-emerald-300 rounded-xl shadow-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors text-sm"
                  placeholder="e.g., Premium Quality Organic Rice"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-2">Crop Type *</label>
                <input
                  type="text"
                  value={listingForm.crop_type}
                  onChange={(e) => setListingForm({...listingForm, crop_type: e.target.value})}
                  className="w-full px-4 py-3 bg-white border border-emerald-300 rounded-xl shadow-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors text-sm"
                  placeholder="e.g., Rice, Wheat, Cotton"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-2">Variety</label>
                <input
                  type="text"
                  value={listingForm.variety}
                  onChange={(e) => setListingForm({...listingForm, variety: e.target.value})}
                  className="w-full px-4 py-3 bg-white border border-emerald-300 rounded-xl shadow-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors"
                  placeholder="e.g., Basmati, BT Cotton"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-2">Quality Grade *</label>
                <select
                  value={listingForm.quality_grade}
                  onChange={(e) => setListingForm({...listingForm, quality_grade: e.target.value})}
                  className="w-full px-4 py-3 bg-white border border-emerald-300 rounded-xl shadow-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors"
                >
                  <option value="premium">🏆 Premium</option>
                  <option value="grade_a">⭐ Grade A</option>
                  <option value="grade_b">📋 Grade B</option>
                  <option value="grade_c">📄 Grade C</option>
                  <option value="mixed">🔄 Mixed</option>
                </select>
              </div>
            </div>
            <div className="mt-4">
              <label className="block text-sm font-semibold text-gray-800 mb-2">Quality Description</label>
              <textarea
                value={listingForm.quality_description}
                onChange={(e) => setListingForm({...listingForm, quality_description: e.target.value})}
                className="w-full px-4 py-3 bg-white border border-emerald-300 rounded-xl shadow-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors resize-none"
                rows={3}
                placeholder="Describe the quality, certifications, processing methods..."
              />
            </div>
            
            {/* Crop Photos Upload */}
            <div className="mt-6">
              <label className="block text-sm font-semibold text-gray-800 mb-3 flex items-center">
                <Camera className="h-4 w-4 mr-2 text-emerald-600" />
                Crop Photos (Optional but Recommended)
              </label>
              <div className="border-2 border-dashed border-emerald-300 rounded-xl p-6 bg-emerald-50/50 hover:bg-emerald-50 transition-colors">
                <div className="text-center">
                  <Upload className="h-8 w-8 text-emerald-600 mx-auto mb-3" />
                  <p className="text-sm text-emerald-700 font-medium mb-2">Upload crop photos for verification</p>
                  <p className="text-xs text-emerald-600 mb-4">Add photos of your crop to help buyers verify quality and build trust</p>
                  <label className={`inline-flex items-center px-4 py-2 text-sm font-medium rounded-lg cursor-pointer transition-colors ${
                    isUploading 
                      ? 'bg-emerald-400 text-white cursor-not-allowed' 
                      : 'bg-emerald-500 text-white hover:bg-emerald-600'
                  }`}>
                    {isUploading ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Uploading...
                      </>
                    ) : (
                      <>
                        <Upload className="h-4 w-4 mr-2" />
                        Choose Photos
                      </>
                    )}
                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const files = Array.from(e.target.files || []);
                        if (files.length === 0) return;
                        
                        setIsUploading(true);
                        try {
                          // Create FormData for file upload
                          const formData = new FormData();
                          files.forEach(file => formData.append('files', file));
                          
                          // Get auth token from tab-isolated sessionStorage
                          const getTabId = (): string => {
                            let tabId = sessionStorage.getItem('_agri_tab_id');
                            if (!tabId) {
                              tabId = `tab_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
                              sessionStorage.setItem('_agri_tab_id', tabId);
                            }
                            return tabId;
                          };
                          
                          const tabId = getTabId();
                          let token = sessionStorage.getItem(`access_token__${tabId}`);
                          if (!token) {
                            token = sessionStorage.getItem('access_token');
                          }
                          
                          // Upload files to backend
                          const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000';
                          const headers = new Headers();
                          if (token) {
                            headers.set('Authorization', `Bearer ${token}`);
                          }
                          
                          console.log('🔑 [CropBiddingModals] Photo upload token status:', token ? '✓' : '✗');
                          
                          const response = await fetch(`${apiBaseUrl}/api/crop-bidding/upload-crop-photos`, {
                            method: 'POST',
                            headers,
                            body: formData
                          });
                          
                          if (!response.ok) {
                            throw new Error('Failed to upload photos');
                          }
                          
                          const result = await response.json();
                          
                          // Add the uploaded photo URLs to the form
                          setListingForm({
                            ...listingForm, 
                            photos: [...listingForm.photos, ...result.photo_urls]
                          });
                          
                        } catch (error) {
                          console.error('Photo upload error:', error);
                          alert('Failed to upload photos. Please try again.');
                        } finally {
                          setIsUploading(false);
                        }
                      }}
                    />
                  </label>
                </div>
                
                {/* Display uploaded photos */}
                {listingForm.photos.length > 0 && (
                  <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                    {listingForm.photos.map((photo, index) => (
                      <div key={index} className="relative group">
                        <div className="aspect-square bg-emerald-100 rounded-lg overflow-hidden border border-emerald-200">
                          {photo.startsWith('/uploads/') ? (
                            <img 
                              src={`http://localhost:8000${photo}`} 
                              alt={`Crop photo ${index + 1}`}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                // Fallback to placeholder if image fails to load
                                e.currentTarget.style.display = 'none';
                                const nextEl = e.currentTarget.nextElementSibling as HTMLElement;
                                if (nextEl) nextEl.style.display = 'flex';
                              }}
                            />
                          ) : null}
                          <div className="w-full h-full flex items-center justify-center" style={{display: photo.startsWith('/uploads/') ? 'none' : 'flex'}}>
                            <Image className="h-8 w-8 text-emerald-500" />
                          </div>
                        </div>
                        <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 rounded-lg transition-all flex items-center justify-center">
                          <button
                            onClick={() => {
                              const newPhotos = listingForm.photos.filter((_, i) => i !== index);
                              setListingForm({...listingForm, photos: newPhotos});
                            }}
                            className="opacity-0 group-hover:opacity-100 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition-all"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                        <p className="text-xs text-emerald-600 mt-1 truncate">Photo {index + 1}</p>
                      </div>
                    ))}
                  </div>
                )}
                
                {listingForm.photos.length > 0 && (
                  <div className="mt-3 text-center">
                    <p className="text-xs text-emerald-600">
                      {listingForm.photos.length} photo{listingForm.photos.length > 1 ? 's' : ''} uploaded
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Consumer-specific fields only for consumer marketplace */}
          {listingForm.marketplace_type === 'consumer' && (
            <div className="bg-gradient-to-r from-purple-50 to-pink-50 p-6 rounded-xl border border-purple-300">
              <h4 className="text-lg font-semibold text-purple-800 mb-4 flex items-center">
                <Package className="h-5 w-5 mr-2" />
                Consumer-specific fields
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-800 mb-2">Available Quantity (kg) *</label>
                  <input
                    type="number"
                    value={listingForm.quantity_available_quintals}
                    onChange={(e) => setListingForm({...listingForm, quantity_available_quintals: e.target.value})}
                    className="w-full px-4 py-3 bg-white border border-purple-300 rounded-xl shadow-sm focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-colors"
                    placeholder="e.g., 5000 (total kg available)"
                  />
                  <p className="text-xs text-gray-600 mt-1">Total quantity available for consumer sales in kg</p>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-800 mb-2">Consumer Price (₹/kg) *</label>
                  <input
                    type="number"
                    step="0.01"
                    value={listingForm.consumer_price_per_kg}
                    onChange={(e) => setListingForm({...listingForm, consumer_price_per_kg: e.target.value})}
                    className="w-full px-4 py-3 bg-white border border-purple-300 rounded-xl shadow-sm focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-colors"
                    placeholder="e.g., 45.00"
                  />
                  <p className="text-xs text-gray-600 mt-1">Price per kilogram for direct consumer sales</p>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-800 mb-2">Max Order per Customer (kg)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={listingForm.consumer_max_order_kg}
                    onChange={(e) => setListingForm({...listingForm, consumer_max_order_kg: e.target.value})}
                    className="w-full px-4 py-3 bg-white border border-purple-300 rounded-xl shadow-sm focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-colors"
                    placeholder="e.g., 100"
                  />
                  <p className="text-xs text-gray-600 mt-1">Maximum quantity per consumer order</p>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-800 mb-2">Min Order per Customer (kg)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={listingForm.consumer_min_order_kg}
                    onChange={(e) => setListingForm({...listingForm, consumer_min_order_kg: e.target.value})}
                    className="w-full px-4 py-3 bg-white border border-purple-300 rounded-xl shadow-sm focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-colors"
                    placeholder="e.g., 1"
                  />
                  <p className="text-xs text-gray-600 mt-1">Minimum quantity per consumer order</p>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-800 mb-2">Delivery Options</label>
                  <div className="space-y-2">
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={listingForm.consumer_delivery_available}
                        onChange={(e) => setListingForm({...listingForm, consumer_delivery_available: e.target.checked})}
                        className="mr-2"
                      />
                      <span className="text-sm">Delivery Available</span>
                    </label>
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={listingForm.consumer_pickup_available}
                        onChange={(e) => setListingForm({...listingForm, consumer_pickup_available: e.target.checked})}
                        className="mr-2"
                      />
                      <span className="text-sm">Self Pickup Available</span>
                    </label>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Quantity & Pricing - Only for Buyer marketplace */}
          {listingForm.marketplace_type === 'buyer' && (
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-6 rounded-xl border border-blue-300">
              <h4 className="text-lg font-semibold text-blue-800 mb-4 flex items-center">
                <IndianRupee className="h-5 w-5 mr-2" />
                Quantity & Pricing (Buyer - quintal based)
              </h4>
              
              {/* Buyer marketplace fields (quintal-based) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-800 mb-2">Available Quantity (quintals) *</label>
                  <input
                    type="number"
                    value={listingForm.quantity_available_quintals}
                    onChange={(e) => setListingForm({...listingForm, quantity_available_quintals: e.target.value})}
                    className="w-full px-4 py-3 bg-white border border-blue-300 rounded-xl shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    placeholder="e.g., 1000"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-800 mb-2">Base Price per quintal (₹) *</label>
                  <input
                    type="number"
                    step="0.01"
                    value={listingForm.base_price_per_quintal}
                    onChange={(e) => setListingForm({...listingForm, base_price_per_quintal: e.target.value})}
                    className="w-full px-4 py-3 bg-white border border-blue-300 rounded-xl shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    placeholder="e.g., 2500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-800 mb-2">Minimum Acceptable Price (₹/quintal)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={listingForm.min_acceptable_price_per_quintal}
                    onChange={(e) => setListingForm({...listingForm, min_acceptable_price_per_quintal: e.target.value})}
                    className="w-full px-4 py-3 bg-white border border-blue-300 rounded-xl shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    placeholder="e.g., 2200"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-800 mb-2">Minimum Order Quantity (quintals) *</label>
                  <input
                    type="number"
                    value={listingForm.min_order_quantity_quintals}
                    onChange={(e) => setListingForm({...listingForm, min_order_quantity_quintals: e.target.value})}
                    className="w-full px-4 py-3 bg-white border border-blue-300 rounded-xl shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    placeholder="e.g., 50"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-800 mb-2">Maximum Order Quantity (quintals)</label>
                  <input
                    type="number"
                    value={listingForm.max_order_quantity_quintals}
                    onChange={(e) => setListingForm({...listingForm, max_order_quantity_quintals: e.target.value})}
                    className="w-full px-4 py-3 bg-white border border-blue-300 rounded-xl shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    placeholder="e.g., 500"
                  />
                </div>
                <div className="flex items-center">
                  <label className="flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={listingForm.is_price_negotiable}
                      onChange={(e) => setListingForm({...listingForm, is_price_negotiable: e.target.checked})}
                      className="sr-only"
                    />
                    <div className={`relative w-12 h-6 rounded-full transition-colors ${listingForm.is_price_negotiable ? 'bg-emerald-500' : 'bg-gray-300'}`}>
                      <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform ${listingForm.is_price_negotiable ? 'translate-x-7' : 'translate-x-1'}`}></div>
                    </div>
                    <span className="ml-3 text-sm font-medium text-gray-800">Price Negotiable</span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* Storage Location Selection */}
          <StorageJobSelector 
            listingForm={listingForm}
            setListingForm={setListingForm}
          />

          {/* Location & Delivery - Different for Consumer vs Buyer */}
          <div className="bg-gradient-to-r from-amber-50 to-orange-50 p-6 rounded-xl border border-amber-200/50">
            <h4 className="text-lg font-semibold text-amber-800 mb-4 flex items-center">
              <MapPin className="h-5 w-5 mr-2" />
              {listingForm.marketplace_type === 'consumer' ? 'Delivery & Availability' : 'Location & Availability'}
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {listingForm.marketplace_type === 'consumer' ? (
                // Consumer delivery fields
                <>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-semibold text-gray-800 mb-2">Farm Address (Delivery Starting Point) *</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={listingForm.pickup_location}
                        onChange={(e) => setListingForm({...listingForm, pickup_location: e.target.value})}
                        className="flex-1 px-4 py-3 bg-white border border-amber-200/50 rounded-xl shadow-sm focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500 transition-colors"
                        placeholder="Your farm address for delivery coordination"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          if (!navigator.geolocation) {
                            alert('Geolocation is not supported by your browser');
                            return;
                          }
                          
                          const button = document.activeElement as HTMLButtonElement;
                          const originalText = button.textContent;
                          button.textContent = '📍 Getting...';
                          button.disabled = true;
                          
                          navigator.geolocation.getCurrentPosition(
                            async (position) => {
                              const { latitude, longitude } = position.coords;
                              
                              try {
                                // Reverse geocode using OpenStreetMap Nominatim API
                                const response = await fetch(
                                  `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`,
                                  {
                                    headers: {
                                      'Accept': 'application/json',
                                      'User-Agent': 'AgriHub-MarketConnect'
                                    }
                                  }
                                );
                                
                                if (response.ok) {
                                  const data = await response.json();
                                  const address = data.display_name || `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
                                  
                                  setListingForm({
                                    ...listingForm, 
                                    pickup_location: address,
                                    pickup_latitude: latitude.toString(),
                                    pickup_longitude: longitude.toString()
                                  });
                                  
                                  console.log('✅ Location fetched:', address);
                                } else {
                                  // Fallback to coordinates if geocoding fails
                                  setListingForm({
                                    ...listingForm,
                                    pickup_location: `Lat: ${latitude.toFixed(6)}, Lon: ${longitude.toFixed(6)}`,
                                    pickup_latitude: latitude.toString(),
                                    pickup_longitude: longitude.toString()
                                  });
                                }
                              } catch (error) {
                                console.error('Geocoding error:', error);
                                // Still save coordinates
                                setListingForm({
                                  ...listingForm,
                                  pickup_location: `Lat: ${latitude.toFixed(6)}, Lon: ${longitude.toFixed(6)}`,
                                  pickup_latitude: latitude.toString(),
                                  pickup_longitude: longitude.toString()
                                });
                              } finally {
                                button.textContent = originalText;
                                button.disabled = false;
                              }
                            },
                            (error) => {
                              console.error('Geolocation error:', error);
                              alert(`Location access denied: ${error.message}`);
                              button.textContent = originalText;
                              button.disabled = false;
                            },
                            {
                              enableHighAccuracy: true,
                              timeout: 10000,
                              maximumAge: 0
                            }
                          );
                        }}
                        className="px-4 py-3 bg-amber-500 hover:bg-amber-600 text-white font-medium rounded-xl shadow-sm transition-colors whitespace-nowrap"
                      >
                        📍 Use My Location
                      </button>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">Click "Use My Location" to automatically detect your farm address</p>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-800 mb-2">Delivery Radius (km) *</label>
                    <input
                      type="number"
                      value={listingForm.delivery_radius_km}
                      onChange={(e) => setListingForm({...listingForm, delivery_radius_km: parseInt(e.target.value) || 0})}
                      className="w-full px-4 py-3 bg-white border border-amber-200/50 rounded-xl shadow-sm focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500 transition-colors"
                      placeholder="15"
                      min="1"
                      max="100"
                    />
                    <p className="text-xs text-gray-600 mt-1">How far you deliver to customers</p>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-800 mb-2">Delivery Fee per Order</label>
                    <input
                      type="number"
                      value={listingForm.delivery_fee || 0}
                      onChange={(e) => setListingForm({...listingForm, delivery_fee: parseFloat(e.target.value) || 0})}
                      className="w-full px-4 py-3 bg-white border border-amber-200/50 rounded-xl shadow-sm focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500 transition-colors"
                      placeholder="50"
                      min="0"
                    />
                    <p className="text-xs text-gray-600 mt-1">₹0 for free delivery</p>
                  </div>
                </>
              ) : (
                // Buyer pickup fields
                <div className="md:col-span-2">
                  <label className="block text-sm font-semibold text-gray-800 mb-2">Pickup Location *</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={listingForm.pickup_location}
                      onChange={(e) => setListingForm({...listingForm, pickup_location: e.target.value})}
                      className="flex-1 px-4 py-3 bg-white border border-amber-200/50 rounded-xl shadow-sm focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500 transition-colors"
                      placeholder="Complete address with landmark"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        if (!navigator.geolocation) {
                          alert('Geolocation is not supported by your browser');
                          return;
                        }
                        
                        const button = document.activeElement as HTMLButtonElement;
                        const originalText = button.textContent;
                        button.textContent = '📍 Getting...';
                        button.disabled = true;
                        
                        navigator.geolocation.getCurrentPosition(
                          async (position) => {
                            const { latitude, longitude } = position.coords;
                            
                            try {
                              // Reverse geocode using OpenStreetMap Nominatim API
                              const response = await fetch(
                                `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`,
                                {
                                  headers: {
                                    'Accept': 'application/json',
                                    'User-Agent': 'AgriHub-MarketConnect'
                                  }
                                }
                              );
                              
                              if (response.ok) {
                                const data = await response.json();
                                const address = data.display_name || `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
                                
                                setListingForm({
                                  ...listingForm, 
                                  pickup_location: address,
                                  pickup_latitude: latitude.toString(),
                                  pickup_longitude: longitude.toString()
                                });
                                
                                console.log('✅ Location fetched:', address);
                              } else {
                                // Fallback to coordinates if geocoding fails
                                setListingForm({
                                  ...listingForm,
                                  pickup_location: `Lat: ${latitude.toFixed(6)}, Lon: ${longitude.toFixed(6)}`,
                                  pickup_latitude: latitude.toString(),
                                  pickup_longitude: longitude.toString()
                                });
                              }
                            } catch (error) {
                              console.error('Geocoding error:', error);
                              // Still save coordinates
                              setListingForm({
                                ...listingForm,
                                pickup_location: `Lat: ${latitude.toFixed(6)}, Lon: ${longitude.toFixed(6)}`,
                                pickup_latitude: latitude.toString(),
                                pickup_longitude: longitude.toString()
                              });
                            } finally {
                              button.textContent = originalText;
                              button.disabled = false;
                            }
                          },
                          (error) => {
                            console.error('Geolocation error:', error);
                            alert(`Location access denied: ${error.message}`);
                            button.textContent = originalText;
                            button.disabled = false;
                          },
                          {
                            enableHighAccuracy: true,
                            timeout: 10000,
                            maximumAge: 0
                          }
                        );
                      }}
                      className="px-4 py-3 bg-amber-500 hover:bg-amber-600 text-white font-medium rounded-xl shadow-sm transition-colors whitespace-nowrap"
                    >
                      📍 Use My Location
                    </button>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">Click "Use My Location" to automatically detect your address</p>
                </div>
              )}
              
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-2">Available From *</label>
                <input
                  type="date"
                  value={listingForm.available_from_date}
                  onChange={(e) => setListingForm({...listingForm, available_from_date: e.target.value})}
                  className="w-full px-4 py-3 bg-white border border-amber-200/50 rounded-xl shadow-sm focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500 transition-colors"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-2">Available Until</label>
                <input
                  type="date"
                  value={listingForm.available_until_date}
                  onChange={(e) => setListingForm({...listingForm, available_until_date: e.target.value})}
                  className="w-full px-4 py-3 bg-white border border-amber-200/50 rounded-xl shadow-sm focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500 transition-colors"
                />
              </div>
              
              {/* Show harvest date and delivery radius only for buyer marketplace */}
              {listingForm.marketplace_type === 'buyer' && (
                <>
                  <div>
                    <label className="block text-sm font-semibold text-gray-800 mb-2">Harvest Date</label>
                    <input
                      type="date"
                      value={listingForm.harvest_date}
                      onChange={(e) => setListingForm({...listingForm, harvest_date: e.target.value})}
                      className="w-full px-4 py-3 bg-white border border-amber-200/50 rounded-xl shadow-sm focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500 transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-800 mb-2">Delivery Radius (km)</label>
                    <input
                      type="number"
                      value={listingForm.delivery_radius_km}
                      onChange={(e) => setListingForm({...listingForm, delivery_radius_km: parseInt(e.target.value) || 0})}
                      className="w-full px-4 py-3 bg-white border border-amber-200/50 rounded-xl shadow-sm focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500 transition-colors"
                      placeholder="10"
                    />
                  </div>
                </>
              )}
              
              {/* Consumer delivery preferences */}
              {listingForm.marketplace_type === 'consumer' && (
                <>
                  <div>
                    <label className="block text-sm font-semibold text-gray-800 mb-2">Delivery Time Slots</label>
                    <select
                      value={listingForm.delivery_time_slots || 'morning,evening'}
                      onChange={(e) => setListingForm({...listingForm, delivery_time_slots: e.target.value})}
                      className="w-full px-4 py-3 bg-white border border-amber-200/50 rounded-xl shadow-sm focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500 transition-colors"
                    >
                      <option value="morning">Morning Only (8-12 PM)</option>
                      <option value="afternoon">Afternoon Only (12-6 PM)</option>
                      <option value="evening">Evening Only (6-8 PM)</option>
                      <option value="morning,afternoon">Morning & Afternoon</option>
                      <option value="morning,evening">Morning & Evening</option>
                      <option value="afternoon,evening">Afternoon & Evening</option>
                      <option value="morning,afternoon,evening">All Day</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-800 mb-2">Delivery Days</label>
                    <select
                      value={listingForm.delivery_days || 'daily'}
                      onChange={(e) => setListingForm({...listingForm, delivery_days: e.target.value})}
                      className="w-full px-4 py-3 bg-white border border-amber-200/50 rounded-xl shadow-sm focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500 transition-colors"
                    >
                      <option value="daily">Daily</option>
                      <option value="monday,wednesday,friday">Mon, Wed, Fri</option>
                      <option value="tuesday,thursday,saturday">Tue, Thu, Sat</option>
                      <option value="weekdays">Weekdays Only</option>
                      <option value="weekends">Weekends Only</option>
                    </select>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Additional Details */}
          <div className="bg-gradient-to-r from-purple-50 to-pink-50 p-6 rounded-xl border border-purple-200/50">
            <h4 className="text-lg font-semibold text-purple-800 mb-4 flex items-center">
              <MessageCircle className="h-5 w-5 mr-2" />
              Additional Details
            </h4>
            <div className="space-y-4">
              {/* Show payment terms only for buyer marketplace */}
              {listingForm.marketplace_type === 'buyer' && (
                <div>
                  <label className="block text-sm font-semibold text-gray-800 mb-2">Preferred Payment Terms</label>
                  <select
                    value={listingForm.preferred_payment_terms}
                    onChange={(e) => setListingForm({...listingForm, preferred_payment_terms: e.target.value})}
                    className="w-full px-4 py-3 bg-white border border-emerald-300 rounded-xl shadow-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors text-sm font-medium text-gray-700"
                  >
                    <option value="advance_partial">Partial Advance</option>
                    <option value="advance_full">Full Advance</option>
                    <option value="on_delivery">On Delivery</option>
                    <option value="credit_7_days">7 Days Credit</option>
                    <option value="credit_15_days">15 Days Credit</option>
                    <option value="credit_30_days">30 Days Credit</option>
                  </select>
                </div>
              )}
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-2">Description</label>
                <textarea
                  value={listingForm.description}
                  onChange={(e) => setListingForm({...listingForm, description: e.target.value})}
                  className="w-full px-4 py-3 bg-white border border-emerald-300 rounded-xl shadow-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors resize-none text-sm"
                  rows={4}
                  placeholder={listingForm.marketplace_type === 'consumer' 
                    ? "Brief description of your produce..."
                    : "Detailed description, special features, organic certification, etc..."
                  }
                />
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 bg-gradient-to-r from-gray-50 to-emerald-50/30 rounded-b-2xl border-t border-emerald-100">
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl">
              <div className="flex items-center">
                <div className="h-4 w-4 text-red-500 mr-2">⚠️</div>
                <p className="text-red-700 text-sm">{error}</p>
              </div>
            </div>
          )}
          <div className="flex space-x-3">
            <button
              onClick={onClose || (() => setShowCreateModal?.(false))}
              className="flex-1 px-6 py-3 text-sm font-semibold text-gray-700 bg-white border border-gray-300 rounded-xl hover:bg-gray-50 hover:shadow-md transition-colors duration-200"
            >
              ❌ Cancel
            </button>
            <button
              onClick={createListing}
              disabled={isLoading}
              className="flex-1 px-6 py-3 text-sm font-semibold text-white bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 rounded-xl shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
            >
              {isLoading ? '⏳ Creating...' : '🚀 Create Listing'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const UpdateListingModal: React.FC<ModalProps> = (props) => {
  if (!props.showUpdateModal || !props.listingForm || !props.setListingForm) return null;
  
  const { listingForm, setListingForm } = props;
  
  // If it's a consumer listing, show simplified form
  if (listingForm.marketplace_type === 'consumer') {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 overflow-y-auto h-full w-full z-50 flex items-center justify-center p-4">
        <div className="relative w-full max-w-4xl bg-white rounded-2xl shadow-xl border border-emerald-300">
          {/* Header */}
          <div className="relative p-6 bg-gradient-to-r from-green-500 to-emerald-500 rounded-t-2xl">
            <div className="flex justify-between items-center">
              <div className="flex items-center">
                <div className="p-2 bg-white/20 rounded-xl mr-3">
                  <Package className="h-6 w-6 text-white" />
                </div>
                <h3 className="text-xl font-bold text-white">Update Consumer Listing</h3>
              </div>
              <button
                onClick={props.onClose}
                className="p-2 text-white/80 hover:text-white hover:bg-white/20 rounded-xl transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Consumer Update Form */}
          <div className="p-6 max-h-[70vh] overflow-y-auto">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Basic Information */}
              <div className="space-y-4">
                <h4 className="font-semibold text-gray-900 border-b pb-2">Basic Information</h4>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Crop Type *</label>
                  <input
                    type="text"
                    value={listingForm.crop_type}
                    onChange={(e) => setListingForm({ ...listingForm, crop_type: e.target.value })}
                    className="w-full px-4 py-3 bg-white border border-emerald-300 rounded-xl shadow-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors"
                    placeholder="e.g., Rice, Wheat, Tomato"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Variety</label>
                  <input
                    type="text"
                    value={listingForm.variety}
                    onChange={(e) => setListingForm({ ...listingForm, variety: e.target.value })}
                    className="w-full px-4 py-3 bg-white border border-emerald-300 rounded-xl shadow-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors"
                    placeholder="e.g., Basmati, Jasmine"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Title *</label>
                  <input
                    type="text"
                    value={listingForm.title}
                    onChange={(e) => setListingForm({ ...listingForm, title: e.target.value })}
                    className="w-full px-4 py-3 bg-white border border-emerald-300 rounded-xl shadow-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors"
                    placeholder="e.g., Fresh Organic Tomatoes"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Quality Grade *</label>
                  <select
                    value={listingForm.quality_grade}
                    onChange={(e) => setListingForm({ ...listingForm, quality_grade: e.target.value })}
                    className="w-full px-4 py-3 bg-white border border-emerald-300 rounded-xl shadow-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors"
                  >
                    <option value="premium">🏆 Premium</option>
                    <option value="grade_a">⭐ Grade A</option>
                    <option value="grade_b">📋 Grade B</option>
                  </select>
                </div>
              </div>

              {/* Consumer Pricing */}
              <div className="space-y-4">
                <h4 className="font-semibold text-gray-900 border-b pb-2">Consumer Pricing</h4>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Price per kg (₹) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={listingForm.consumer_price_per_kg}
                    onChange={(e) => setListingForm({ ...listingForm, consumer_price_per_kg: e.target.value })}
                    className="w-full px-4 py-3 bg-white border border-emerald-300 rounded-xl shadow-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors"
                    placeholder="e.g., 45.50"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Minimum Order (kg) *</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    value={listingForm.consumer_min_order_kg}
                    onChange={(e) => setListingForm({ ...listingForm, consumer_min_order_kg: e.target.value })}
                    className="w-full px-4 py-3 bg-white border border-emerald-300 rounded-xl shadow-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors"
                    placeholder="e.g., 1"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Maximum Order (kg)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={listingForm.consumer_max_order_kg}
                    onChange={(e) => setListingForm({ ...listingForm, consumer_max_order_kg: e.target.value })}
                    className="w-full px-4 py-3 bg-white border border-emerald-300 rounded-xl shadow-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors"
                    placeholder="e.g., 50 (optional)"
                  />
                </div>

                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="negotiable"
                    checked={listingForm.is_price_negotiable}
                    onChange={(e) => setListingForm({ ...listingForm, is_price_negotiable: e.target.checked })}
                    className="w-4 h-4 text-emerald-600 border-gray-300 rounded focus:ring-emerald-500"
                  />
                  <label htmlFor="negotiable" className="text-sm text-gray-700">
                    Price is negotiable
                  </label>
                </div>
              </div>

              {/* Delivery Options */}
              <div className="space-y-4">
                <h4 className="font-semibold text-gray-900 border-b pb-2">Delivery Options</h4>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Delivery Radius (km)</label>
                  <input
                    type="number"
                    min="0"
                    max="50"
                    value={listingForm.delivery_radius_km}
                    onChange={(e) => setListingForm({ ...listingForm, delivery_radius_km: parseInt(e.target.value) || 0 })}
                    className="w-full px-4 py-3 bg-white border border-emerald-300 rounded-xl shadow-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors"
                    placeholder="e.g., 10"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Delivery Fee (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={listingForm.delivery_fee}
                    onChange={(e) => setListingForm({ ...listingForm, delivery_fee: parseFloat(e.target.value) || 0 })}
                    className="w-full px-4 py-3 bg-white border border-emerald-300 rounded-xl shadow-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors"
                    placeholder="0 for free delivery"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Delivery Time Slots</label>
                  <select
                    value={listingForm.delivery_time_slots}
                    onChange={(e) => setListingForm({ ...listingForm, delivery_time_slots: e.target.value })}
                    className="w-full px-4 py-3 bg-white border border-emerald-300 rounded-xl shadow-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors"
                  >
                    <option value="morning,evening">Morning & Evening</option>
                    <option value="morning,afternoon,evening">All Day</option>
                    <option value="morning">Morning Only</option>
                    <option value="evening">Evening Only</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Delivery Days</label>
                  <select
                    value={listingForm.delivery_days}
                    onChange={(e) => setListingForm({ ...listingForm, delivery_days: e.target.value })}
                    className="w-full px-4 py-3 bg-white border border-emerald-300 rounded-xl shadow-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors"
                  >
                    <option value="daily">Daily</option>
                    <option value="weekdays">Weekdays Only</option>
                    <option value="weekends">Weekends Only</option>
                    <option value="monday,wednesday,friday">Mon, Wed, Fri</option>
                  </select>
                </div>
              </div>

              {/* Location & Availability */}
              <div className="space-y-4">
                <h4 className="font-semibold text-gray-900 border-b pb-2">Location & Availability</h4>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Pickup/Farm Location *</label>
                  <input
                    type="text"
                    value={listingForm.pickup_location}
                    onChange={(e) => setListingForm({ ...listingForm, pickup_location: e.target.value })}
                    className="w-full px-4 py-3 bg-white border border-emerald-300 rounded-xl shadow-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors"
                    placeholder="e.g., Village Name, District"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Available From *</label>
                  <input
                    type="date"
                    value={listingForm.available_from_date}
                    onChange={(e) => setListingForm({ ...listingForm, available_from_date: e.target.value })}
                    className="w-full px-4 py-3 bg-white border border-emerald-300 rounded-xl shadow-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Available Until</label>
                  <input
                    type="date"
                    value={listingForm.available_until_date}
                    onChange={(e) => setListingForm({ ...listingForm, available_until_date: e.target.value })}
                    className="w-full px-4 py-3 bg-white border border-emerald-300 rounded-xl shadow-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                  <textarea
                    value={listingForm.description}
                    onChange={(e) => setListingForm({ ...listingForm, description: e.target.value })}
                    rows={3}
                    className="w-full px-4 py-3 bg-white border border-emerald-300 rounded-xl shadow-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors"
                    placeholder="Brief description of your crop quality, farming practices, etc."
                  />
                </div>
              </div>
            </div>

            {/* Error Display */}
            {props.error && (
              <div className="mt-6 p-4 bg-red-50 border border-red-200 rounded-xl">
                <p className="text-red-700 text-sm">{props.error}</p>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex justify-end space-x-3 mt-6 pt-6 border-t border-gray-200">
              <button
                onClick={props.onClose}
                className="px-6 py-3 text-sm font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={props.updateListing}
                disabled={props.isLoading}
                className="px-6 py-3 text-sm font-semibold text-white bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 rounded-xl shadow-lg hover:shadow-xl transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {props.isLoading ? (
                  <div className="flex items-center">
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Updating...
                  </div>
                ) : (
                  'Update Consumer Listing'
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }
  
  // For buyer listings, use the full form
  return (
    <CreateListingModal
      {...props}
      showCreateModal={props.showUpdateModal}
      setShowCreateModal={props.setShowUpdateModal}
      createListing={props.updateListing}
      onClose={props.onClose}
      error={props.error}
    />
  );
};

export const BidResponseModal: React.FC<ModalProps> = ({
  showResponseModal,
  setShowResponseModal,
  onClose,
  selectedBid,
  responseForm,
  setResponseForm,
  respondToBid,
  isLoading,
  formatCurrency,
  formatDateTime,
  error
}) => {
  if (!showResponseModal || !selectedBid || !responseForm || !setResponseForm) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 overflow-y-auto h-full w-full z-50 flex items-center justify-center p-4">
      <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-xl border border-emerald-300">
        {/* Header */}
        <div className="relative p-6 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-t-2xl">
          <div className="flex justify-between items-center">
            <div className="flex items-center">
              <div className="p-2 bg-white/20 rounded-xl mr-3">
                <MessageCircle className="h-6 w-6 text-white" />
              </div>
              <h3 className="text-xl font-bold text-white">Respond to Bid</h3>
            </div>
            <button
              onClick={onClose || (() => setShowResponseModal?.(false))}
              className="p-2 text-white/80 hover:text-white hover:bg-white/20 rounded-xl transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
        
        {/* Bid Details */}
        <div className="p-6 bg-gradient-to-r from-emerald-50 to-teal-50 border-b border-emerald-100">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <h4 className="font-bold text-emerald-800 mb-2">{selectedBid.crop_type}</h4>
              <p className="text-sm text-emerald-600">{selectedBid.listing_title}</p>
              <p className="text-sm text-gray-600 mt-1">Buyer: {selectedBid.buyer_name}</p>
              <p className="text-xs text-gray-500">{selectedBid.buyer_location}</p>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
                {formatCurrency && formatCurrency(selectedBid.offered_price_per_quintal)}/quintal
              </div>
              <div className="text-sm text-emerald-700 font-medium">
                {selectedBid.quantity_requested_quintals} quintals requested
              </div>
              <div className="text-lg font-semibold text-emerald-800 mt-1">
                Total: {formatCurrency && formatCurrency(selectedBid.total_bid_amount)}
              </div>
            </div>
          </div>
          
          {selectedBid.message_to_farmer && (
            <div className="mt-4 p-3 bg-white/60 rounded-xl border border-emerald-300">
              <p className="text-sm font-medium text-gray-700 mb-1">Message from Buyer:</p>
              <p className="text-sm text-gray-600 italic">"{selectedBid.message_to_farmer}"</p>
            </div>
          )}
          
          <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-gray-600">Payment Terms:</span>
              <span className="ml-2 font-medium">{selectedBid.payment_terms.replace('_', ' ')}</span>
            </div>
            <div>
              <span className="text-gray-600">Pickup:</span>
              <span className="ml-2 font-medium">{selectedBid.pickup_preference.replace('_', ' ')}</span>
            </div>
            <div>
              <span className="text-gray-600">Valid Until:</span>
              <span className="ml-2 font-medium">{formatDateTime && formatDateTime(selectedBid.valid_until)}</span>
            </div>
            {selectedBid.preferred_pickup_date && (
              <div>
                <span className="text-gray-600">Preferred Date:</span>
                <span className="ml-2 font-medium">{selectedBid.preferred_pickup_date}</span>
              </div>
            )}
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Response Type */}
          <div>
            <label className="block text-sm font-semibold text-gray-800 mb-4">Your Response</label>
            <div className="space-y-3">
              <label className="flex items-center cursor-pointer p-3 rounded-xl border-2 hover:bg-green-50 transition-colors duration-200 {responseForm.response_type === 'accept' ? 'border-green-500 bg-green-50' : 'border-gray-200'}">
                <input
                  type="radio"
                  name="response_type"
                  value="accept"
                  checked={responseForm.response_type === 'accept'}
                  onChange={(e) => setResponseForm({...responseForm, response_type: e.target.value})}
                  className="sr-only"
                />
                <div className={`w-5 h-5 rounded-full border-2 mr-3 flex items-center justify-center ${responseForm.response_type === 'accept' ? 'border-green-500 bg-green-500' : 'border-gray-300'}`}>
                  {responseForm.response_type === 'accept' && <div className="w-2 h-2 bg-white rounded-full"></div>}
                </div>
                <div>
                  <span className="font-medium text-green-700">✅ Accept Bid</span>
                  <p className="text-sm text-green-600">Accept the bid as is and proceed with the transaction</p>
                </div>
              </label>
              
              <label className={`flex items-center cursor-pointer p-3 rounded-xl border-2 hover:bg-blue-50 transition-colors duration-200 ${responseForm.response_type === 'counter' ? 'border-blue-500 bg-blue-50' : 'border-gray-200'}`}>
                <input
                  type="radio"
                  name="response_type"
                  value="counter"
                  checked={responseForm.response_type === 'counter'}
                  onChange={(e) => setResponseForm({...responseForm, response_type: e.target.value})}
                  className="sr-only"
                />
                <div className={`w-5 h-5 rounded-full border-2 mr-3 flex items-center justify-center ${responseForm.response_type === 'counter' ? 'border-blue-500 bg-blue-500' : 'border-gray-300'}`}>
                  {responseForm.response_type === 'counter' && <div className="w-2 h-2 bg-white rounded-full"></div>}
                </div>
                <div>
                  <span className="font-medium text-blue-700">🔄 Make Counter Offer</span>
                  <p className="text-sm text-blue-600">Propose different price or quantity terms</p>
                </div>
              </label>
              
              <label className={`flex items-center cursor-pointer p-3 rounded-xl border-2 hover:bg-red-50 transition-colors duration-200 ${responseForm.response_type === 'reject' ? 'border-red-500 bg-red-50' : 'border-gray-200'}`}>
                <input
                  type="radio"
                  name="response_type"
                  value="reject"
                  checked={responseForm.response_type === 'reject'}
                  onChange={(e) => setResponseForm({...responseForm, response_type: e.target.value})}
                  className="sr-only"
                />
                <div className={`w-5 h-5 rounded-full border-2 mr-3 flex items-center justify-center ${responseForm.response_type === 'reject' ? 'border-red-500 bg-red-500' : 'border-gray-300'}`}>
                  {responseForm.response_type === 'reject' && <div className="w-2 h-2 bg-white rounded-full"></div>}
                </div>
                <div>
                  <span className="font-medium text-red-700">❌ Reject Bid</span>
                  <p className="text-sm text-red-600">Decline this bid offer</p>
                </div>
              </label>
            </div>
          </div>

          {/* Counter Offer Details */}
          {responseForm.response_type === 'counter' && (
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-6 rounded-xl border border-blue-300">
              <h5 className="text-lg font-semibold text-blue-800 mb-4">Counter Offer Details</h5>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-800 mb-2">Your Price (₹/quintal)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={responseForm.counter_price_per_quintal}
                    onChange={(e) => setResponseForm({...responseForm, counter_price_per_quintal: e.target.value})}
                    className="w-full px-4 py-3 bg-white border border-blue-300 rounded-xl shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    placeholder="Enter your counter price"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-800 mb-2">Quantity Available (quintals)</label>
                  <input
                    type="number"
                    value={responseForm.counter_quantity_quintals}
                    onChange={(e) => setResponseForm({...responseForm, counter_quantity_quintals: e.target.value})}
                    className="w-full px-4 py-3 bg-white border border-blue-300 rounded-xl shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                    placeholder="Available quantity"
                  />
                </div>
              </div>
              {responseForm.counter_price_per_quintal && responseForm.counter_quantity_quintals && (
                <div className="mt-4 p-3 bg-white/60 rounded-xl border border-blue-300">
                  <div className="text-center">
                    <span className="text-blue-700 font-medium">Counter Offer Total: </span>
                    <span className="text-xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                      {formatCurrency && formatCurrency(parseFloat(responseForm.counter_price_per_quintal) * parseFloat(responseForm.counter_quantity_quintals))}
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Message */}
          <div>
            <label className="block text-sm font-semibold text-gray-800 mb-2">
              Message to Buyer {responseForm.response_type === 'reject' ? '(Optional)' : ''}
            </label>
            <textarea
              value={responseForm.message}
              onChange={(e) => setResponseForm({...responseForm, message: e.target.value})}
              className="w-full px-4 py-3 bg-white border border-emerald-300 rounded-xl shadow-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors resize-none"
              rows={3}
              placeholder={
                responseForm.response_type === 'accept' ? 'Thank you for your bid. Looking forward to the transaction...' :
                responseForm.response_type === 'counter' ? 'Explain your counter offer terms...' :
                'Reason for rejection (optional)...'
              }
            />
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 bg-gradient-to-r from-gray-50 to-emerald-50/30 rounded-b-2xl border-t border-emerald-100">
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl">
              <div className="flex items-center">
                <div className="h-4 w-4 text-red-500 mr-2">⚠️</div>
                <p className="text-red-700 text-sm">{error}</p>
              </div>
            </div>
          )}
          <div className="flex space-x-3">
            <button
              onClick={onClose || (() => setShowResponseModal?.(false))}
              className="flex-1 px-6 py-3 text-sm font-semibold text-gray-700 bg-white border border-gray-300 rounded-xl hover:bg-gray-50 hover:shadow-md transition-colors duration-200"
            >
              ❌ Cancel
            </button>
            <button
              onClick={respondToBid}
              disabled={isLoading}
              className="flex-1 px-6 py-3 text-sm font-semibold text-white bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 rounded-xl shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
            >
              {isLoading ? '⏳ Sending...' : 
               responseForm.response_type === 'accept' ? '✅ Accept Bid' :
               responseForm.response_type === 'counter' ? '🔄 Send Counter' : '❌ Reject Bid'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// Storage Job Selector Component
const StorageJobSelector: React.FC<{
  listingForm: ListingForm;
  setListingForm: (form: ListingForm) => void;
}> = ({ listingForm, setListingForm }) => {
  const [storageJobs, setStorageJobs] = useState<StorageJob[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [locationSource, setLocationSource] = useState<'storage' | 'custom'>('storage');

  // Fetch storage jobs on component mount
  React.useEffect(() => {
    const fetchStorageJobs = async () => {
      setIsLoading(true);
      try {
        const user = getUser();
        const token = getAuthToken();
        
        console.log('🔍 Current user:', user);
        console.log('🔑 Token exists:', !!token);
        
        // Don't fetch if user is not available
        if (!user || !user.id) {
          console.warn('⚠️ No user found or user has no ID');
          setIsLoading(false);
          return;
        }
        
        console.log('📞 Fetching storage jobs for farmer:', user.id);
        
        const response = await fetch(
          `${API_BASE}/my-storage-jobs?farmer_id=${user.id}`,
          {
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          }
        );
        
        console.log('📡 Response status:', response.status);
        
        if (response.ok) {
          const data = await response.json();
          console.log('✅ Storage jobs received:', data);
          console.log('📦 Number of jobs:', data.storage_jobs?.length || 0);
          setStorageJobs(data.storage_jobs || []);
        } else {
          const errorData = await response.json();
          console.error('❌ Failed to fetch storage jobs:', response.status, errorData);
        }
      } catch (error) {
        console.error('💥 Error fetching storage jobs:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchStorageJobs();
  }, []);

  const handleStorageJobSelect = (jobId: string) => {
    const job = storageJobs.find(j => j.id === jobId);
    if (job) {
      setListingForm({
        ...listingForm,
        storage_job_id: job.id,
        pickup_location: job.location_address,
        pickup_latitude: job.location_lat.toString(),
        pickup_longitude: job.location_lon.toString(),
        // Auto-fill from inspection if available
        ...(job.grade && { quality_grade: job.grade.toLowerCase() }),
        ...(job.variety && { variety: job.variety }),
        ...(job.quantity_quintals && { quantity_available_quintals: job.quantity_quintals.toString() })
      });
    }
  };

  const handleCustomLocation = () => {
    setListingForm({
      ...listingForm,
      storage_job_id: undefined,
      pickup_location: '',
      pickup_latitude: '',
      pickup_longitude: ''
    });
  };

  return (
    <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-6 rounded-xl border border-blue-200">
      <h4 className="text-lg font-semibold text-blue-800 mb-4 flex items-center">
        <MapPin className="h-5 w-5 mr-2" />
        📦 Crop Location Source
      </h4>

      <div className="space-y-4">
        {/* Option 1: From Storage */}
        <div>
          <label className="flex items-center p-4 bg-white rounded-xl border-2 cursor-pointer transition-all hover:border-blue-400 hover:shadow-md" 
                 style={{ borderColor: locationSource === 'storage' ? '#3b82f6' : '#e5e7eb' }}>
            <input
              type="radio"
              name="location_source"
              checked={locationSource === 'storage'}
              onChange={() => setLocationSource('storage')}
              className="mr-3 h-4 w-4"
            />
            <div className="flex-1">
              <span className="font-semibold text-blue-800">📦 Select from My Storage Facilities</span>
              <p className="text-sm text-gray-600 mt-1">
                Crop is currently stored in a warehouse (most accurate for buyers)
              </p>
            </div>
          </label>
          
          {locationSource === 'storage' && (
            <div className="mt-3 ml-7">
              {isLoading ? (
                <div className="p-4 bg-white rounded-lg border border-blue-200 text-center">
                  <Loader2 className="h-5 w-5 animate-spin mx-auto text-blue-600" />
                  <p className="text-sm text-gray-600 mt-2">Loading storage facilities...</p>
                </div>
              ) : storageJobs.length > 0 ? (
                <select
                  value={listingForm.storage_job_id || ''}
                  onChange={(e) => handleStorageJobSelect(e.target.value)}
                  className="w-full px-4 py-3 bg-white border border-blue-300 rounded-xl shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">-- Choose Storage Location --</option>
                  {storageJobs.map(job => (
                    <option key={job.id} value={job.id}>
                      🏭 {job.location_name} - {job.crop} ({job.quantity_quintals.toFixed(2)} quintals)
                      {job.grade && ` - Grade: ${job.grade}`}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="p-4 bg-amber-50 rounded-lg border border-amber-200">
                  <p className="text-sm text-amber-800">
                    ⚠️ No active storage jobs found. Use custom location or create a storage booking first.
                  </p>
                </div>
              )}
              
              {listingForm.storage_job_id && (
                <div className="mt-3 p-3 bg-green-50 rounded-lg border border-green-200">
                  <p className="text-sm text-green-800 font-medium">
                    ✅ Using storage facility location
                  </p>
                  <p className="text-xs text-gray-600 mt-1 truncate">
                    {listingForm.pickup_location}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Option 2: Custom Location */}
        <div>
          <label className="flex items-center p-4 bg-white rounded-xl border-2 cursor-pointer transition-all hover:border-amber-400 hover:shadow-md"
                 style={{ borderColor: locationSource === 'custom' ? '#f59e0b' : '#e5e7eb' }}>
            <input
              type="radio"
              name="location_source"
              checked={locationSource === 'custom'}
              onChange={() => {
                setLocationSource('custom');
                handleCustomLocation();
              }}
              className="mr-3 h-4 w-4"
            />
            <div className="flex-1">
              <span className="font-semibold text-amber-800">📍 Use Custom Location</span>
              <p className="text-sm text-gray-600 mt-1">
                Crop at farm, own warehouse, or other location (manual entry)
              </p>
            </div>
          </label>
        </div>
      </div>

      {locationSource === 'custom' && !listingForm.storage_job_id && (
        <div className="mt-4 p-3 bg-amber-50 rounded-lg border border-amber-300">
          <p className="text-sm text-amber-800">
            ℹ️ You'll enter the location manually in the next section
          </p>
        </div>
      )}
    </div>
  );
};

interface VendorServiceRequest {
  id: string;
  vendor_id: string;
  vendor_name: string;
  service_type: string;
  status: string;
  payment_status?: string;
  price: number;
  scheduled_date?: string;
  details: any;
}

interface Vendor {
  id: string;
  business_name: string;
  business_type: string;
  service_type: string;
  rating?: number;
  rating_count: number;
  phone: string;
  email: string;
}

interface VendorServiceForm {
  vendor_id: string;
  service_type: string;
  price: string;
  scheduled_date: string;
  details: {
    vehicle_type: string;
    capacity_kg: number;
    notes: string;
  };
}

interface VendorServiceModalProps {
  showVendorModal?: boolean;
  setShowVendorModal?: (show: boolean) => void;
  selectedTransaction?: any;
  vendors?: Vendor[];
  serviceForm?: VendorServiceForm;
  setServiceForm?: (form: VendorServiceForm) => void;
  addVendorService?: (transactionId: string, serviceData: any) => Promise<void>;
  isLoading?: boolean;
  error?: string;
}

export const VendorServiceModal: React.FC<VendorServiceModalProps> = ({
  showVendorModal,
  setShowVendorModal,
  selectedTransaction,
  vendors = [],
  serviceForm,
  setServiceForm,
  addVendorService,
  isLoading,
  error
}) => {
  if (!showVendorModal || !serviceForm || !setServiceForm || !addVendorService) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTransaction || !serviceForm.vendor_id || !serviceForm.price) {
      alert('Please fill all required fields');
      return;
    }

    try {
      await addVendorService(selectedTransaction.id, {
        vendor_id: serviceForm.vendor_id,
        service_type: serviceForm.service_type,
        price: parseFloat(serviceForm.price),
        scheduled_date: serviceForm.scheduled_date || new Date().toISOString(),
        details: serviceForm.details
      });
      
      setShowVendorModal?.(false);
      // Reset form
      setServiceForm({
        vendor_id: '',
        service_type: 'transport',
        price: '',
        scheduled_date: '',
        details: {
          vehicle_type: 'truck',
          capacity_kg: 1000,
          notes: ''
        }
      });
    } catch (err) {
      console.error('Error adding vendor service:', err);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 overflow-y-auto h-full w-full z-50 flex items-center justify-center p-4">
      <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-xl border border-emerald-300 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="relative p-6 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-t-2xl">
          <div className="flex justify-between items-center">
            <div className="flex items-center">
              <div className="p-2 bg-white/20 rounded-xl mr-3">
                <Truck className="h-6 w-6 text-white" />
              </div>
              <h3 className="text-xl font-bold text-white">Book Vendor Service</h3>
            </div>
            <button
              onClick={() => setShowVendorModal?.(false)}
              className="p-2 text-white opacity-80 hover:opacity-100 hover:bg-white hover:bg-opacity-20 rounded-xl transition-opacity"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="p-6">
          {error && (
            <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-xl">
              <p className="text-red-600 text-sm">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Service Type Selection */}
            <div>
              <label className="block text-sm font-semibold text-gray-800 mb-2">Service Type *</label>
              <select
                value={serviceForm.service_type}
                onChange={(e) => setServiceForm({...serviceForm, service_type: e.target.value})}
                className="w-full px-4 py-3 bg-white border border-emerald-300 rounded-xl shadow-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors"
              >
                <option value="transport">🚚 Transport</option>
                <option value="storage">🏭 Storage</option>
                <option value="packaging">📦 Packaging</option>
                <option value="processing">⚙️ Processing</option>
              </select>
            </div>

            {/* Vendor Selection */}
            <div>
              <label className="block text-sm font-semibold text-gray-800 mb-2">Select Vendor *</label>
              <select
                value={serviceForm.vendor_id}
                onChange={(e) => setServiceForm({...serviceForm, vendor_id: e.target.value})}
                className="w-full px-4 py-3 bg-white border border-emerald-300 rounded-xl shadow-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors"
                required
              >
                <option value="">Choose a vendor...</option>
                {vendors.map((vendor) => (
                  <option key={vendor.id} value={vendor.id}>
                    {vendor.business_name} - {vendor.business_type} 
                    {vendor.rating && ` (${vendor.rating.toFixed(1)}⭐)`}
                  </option>
                ))}
              </select>
            </div>

            {/* Price */}
            <div>
              <label className="block text-sm font-semibold text-gray-800 mb-2">Service Price (₹) *</label>
              <input
                type="number"
                step="0.01"
                value={serviceForm.price}
                onChange={(e) => setServiceForm({...serviceForm, price: e.target.value})}
                className="w-full px-4 py-3 bg-white border border-emerald-300 rounded-xl shadow-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors"
                placeholder="e.g., 1500.00"
                required
              />
            </div>

            {/* Scheduled Date */}
            <div>
              <label className="block text-sm font-semibold text-gray-800 mb-2">Scheduled Date</label>
              <input
                type="datetime-local"
                value={serviceForm.scheduled_date}
                onChange={(e) => setServiceForm({...serviceForm, scheduled_date: e.target.value})}
                className="w-full px-4 py-3 bg-white border border-emerald-300 rounded-xl shadow-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors"
              />
            </div>

            {/* Service Details */}
            <div>
              <label className="block text-sm font-semibold text-gray-800 mb-2">Service Details</label>
              <div className="space-y-4">
                {serviceForm.service_type === 'transport' && (
                  <>
                    <div>
                      <label className="block text-sm text-gray-600 mb-1">Vehicle Type</label>
                      <select
                        value={serviceForm.details.vehicle_type || 'truck'}
                        onChange={(e) => setServiceForm({
                          ...serviceForm, 
                          details: {...serviceForm.details, vehicle_type: e.target.value}
                        })}
                        className="w-full px-4 py-3 bg-white border border-emerald-300 rounded-xl shadow-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors"
                      >
                        <option value="truck">Truck</option>
                        <option value="tempo">Tempo</option>
                        <option value="tractor">Tractor Trolley</option>
                        <option value="van">Van</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm text-gray-600 mb-1">Capacity (kg)</label>
                      <input
                        type="number"
                        value={serviceForm.details.capacity_kg || 1000}
                        onChange={(e) => setServiceForm({
                          ...serviceForm, 
                          details: {...serviceForm.details, capacity_kg: parseInt(e.target.value)}
                        })}
                        className="w-full px-4 py-3 bg-white border border-emerald-300 rounded-xl shadow-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors"
                      />
                    </div>
                  </>
                )}
                
                <div>
                  <label className="block text-sm text-gray-600 mb-1">Additional Notes</label>
                  <textarea
                    value={serviceForm.details.notes || ''}
                    onChange={(e) => setServiceForm({
                      ...serviceForm, 
                      details: {...serviceForm.details, notes: e.target.value}
                    })}
                    className="w-full px-4 py-3 bg-white border border-emerald-300 rounded-xl shadow-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors resize-none"
                    rows={3}
                    placeholder="Any special requirements or instructions..."
                  />
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3 pt-4">
              <button
                type="button"
                onClick={() => setShowVendorModal?.(false)}
                className="flex-1 px-6 py-3 bg-gray-100 text-gray-700 rounded-xl font-medium hover:bg-gray-200 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="flex-1 px-6 py-3 bg-emerald-500 text-white rounded-xl font-medium hover:bg-emerald-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin inline" />
                    Processing...
                  </>
                ) : (
                  'Book Service'
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
