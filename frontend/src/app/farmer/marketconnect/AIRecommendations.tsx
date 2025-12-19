'use client';

import React, { useState, useEffect } from 'react';
import { 
  Sparkles, X, TrendingUp, MapPin, Star, ShieldCheck, AlertTriangle,
  CheckCircle, ThumbsUp, Info, Zap, Target, Award
} from 'lucide-react';

// Types matching the backend response
interface RecommendedBidder {
  bid_id: string;
  buyer_id: string;
  buyer_name: string;
  business_name: string | null;
  offered_price_per_quintal: number;
  quantity_requested_quintals: number;
  total_bid_amount: number;
  payment_terms: string;
  distance_km: number;
  reliability_score: number;
  ai_score: number;
  rank: number;
  recommendation_reason: string;
  recommendation_strength?: string;
  primary_strengths?: string[];
  concerns?: string[];
  ai_confidence?: number;
}

interface AIRecommendationsModalProps {
  isOpen: boolean;
  onClose: () => void;
  listingId: string;
  listingTitle: string;
  cropType: string;
  onSelectBid: (bidId: string) => void;
}

const AIRecommendationsModal: React.FC<AIRecommendationsModalProps> = ({
  isOpen,
  onClose,
  listingId,
  listingTitle,
  cropType,
  onSelectBid
}) => {
  const [recommendations, setRecommendations] = useState<RecommendedBidder[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
  const getAuthToken = (): string | null => {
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
      console.error('❌ [AIRecommendations] Error retrieving token:', e);
      return null;
    }
  };

  useEffect(() => {
    if (isOpen && listingId) {
      fetchRecommendations();
    }
  }, [isOpen, listingId]);

  const fetchRecommendations = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const token = getAuthToken();
      const headers: HeadersInit = {
        'Content-Type': 'application/json',
        ...(token && { 'Authorization': token })
      };

      console.log('🔑 [AIRecommendations] Token status:', token ? '✓' : '✗');

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/crop-bidding/listings/${listingId}/recommended-bidders`,
        {
          method: 'GET',
          headers
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || 'Failed to fetch AI recommendations');
      }

      const data = await response.json();
      console.log('✅ [AIRecommendations] Recommendations loaded with token:', token ? '✓' : '✗');
      setRecommendations(data);
    } catch (err) {
      console.error('❌ [AIRecommendations] Error:', err);
      setError(err instanceof Error ? err.message : 'Failed to load recommendations');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount);
  };

  const getStrengthColor = (strength?: string) => {
    switch (strength) {
      case 'excellent': return 'bg-green-100 text-green-800 border-green-300';
      case 'very_good': return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'good': return 'bg-teal-100 text-teal-800 border-teal-300';
      case 'fair': return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'risky': return 'bg-red-100 text-red-800 border-red-300';
      default: return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const getScoreGradient = (score: number) => {
    if (score >= 90) return 'from-green-500 to-emerald-500';
    if (score >= 80) return 'from-blue-500 to-teal-500';
    if (score >= 70) return 'from-teal-500 to-cyan-500';
    if (score >= 60) return 'from-yellow-500 to-orange-500';
    return 'from-orange-500 to-red-500';
  };

  const getRankEmoji = (rank: number) => {
    if (rank === 1) return '🥇';
    if (rank === 2) return '🥈';
    if (rank === 3) return '🥉';
    return `#${rank}`;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-6xl w-full max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white p-6 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
              <Sparkles className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-2xl font-bold">AI-Powered Buyer Recommendations</h2>
              <p className="text-purple-100 text-sm">
                {cropType} - {listingTitle}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/20 rounded-lg transition-colors"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16">
              <div className="relative">
                <div className="animate-spin rounded-full h-16 w-16 border-4 border-purple-200"></div>
                <div className="animate-spin rounded-full h-16 w-16 border-4 border-purple-500 border-t-transparent absolute top-0 left-0"></div>
              </div>
              <p className="mt-4 text-purple-600 font-medium">🤖 Gemini AI is analyzing bidders...</p>
              <p className="mt-2 text-sm text-gray-500">This may take a few seconds</p>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-16">
              <div className="p-4 bg-red-100 rounded-full mb-4">
                <AlertTriangle className="h-12 w-12 text-red-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-700 mb-2">AI Analysis Failed</h3>
              <p className="text-gray-500 text-center max-w-md mb-4">{error}</p>
              <button
                onClick={fetchRecommendations}
                className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
              >
                Try Again
              </button>
            </div>
          ) : recommendations.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16">
              <div className="p-4 bg-gray-100 rounded-full mb-4">
                <Info className="h-12 w-12 text-gray-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-700 mb-2">No Active Bids</h3>
              <p className="text-gray-500 text-center max-w-md">
                There are no pending or active bids for this listing to analyze.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* AI Info Banner */}
              <div className="bg-gradient-to-r from-purple-50 to-indigo-50 border border-purple-200 rounded-xl p-4 flex items-start space-x-3">
                <Sparkles className="h-5 w-5 text-purple-600 mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm text-gray-700">
                    <span className="font-semibold text-purple-700">Gemini Pro AI Analysis</span> has ranked {recommendations.length} bidder{recommendations.length > 1 ? 's' : ''} based on distance, reliability, payment terms, and bid competitiveness. Click on any bidder to respond to their bid.
                  </p>
                </div>
              </div>

              {/* Recommendations List */}
              {recommendations.map((bidder) => (
                <div
                  key={bidder.bid_id}
                  className="bg-white border-2 border-gray-200 rounded-xl p-6 hover:border-purple-300 hover:shadow-lg transition-all cursor-pointer"
                  onClick={() => {
                    onSelectBid(bidder.bid_id);
                    onClose();
                  }}
                >
                  {/* Header Row */}
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center space-x-4">
                      {/* Rank Badge */}
                      <div className="text-4xl">{getRankEmoji(bidder.rank)}</div>
                      
                      {/* Buyer Info */}
                      <div>
                        <h3 className="text-lg font-bold text-gray-900">
                          {bidder.business_name || bidder.buyer_name}
                        </h3>
                        {bidder.business_name && (
                          <p className="text-sm text-gray-500">{bidder.buyer_name}</p>
                        )}
                        <div className="flex items-center space-x-4 mt-1">
                          <span className="flex items-center text-sm text-gray-600">
                            <MapPin className="h-4 w-4 mr-1 text-purple-500" />
                            {Number(bidder.distance_km).toFixed(1)} km away
                          </span>
                          <span className="flex items-center text-sm text-gray-600">
                            <Star className="h-4 w-4 mr-1 text-yellow-500" />
                            {Number(bidder.reliability_score).toFixed(1)}/5.0
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* AI Score */}
                    <div className="text-center">
                      <div className={`inline-flex items-center justify-center w-20 h-20 rounded-full bg-gradient-to-br ${getScoreGradient(bidder.ai_score)} text-white shadow-lg`}>
                        <div>
                          <div className="text-2xl font-bold">{bidder.ai_score}</div>
                          <div className="text-xs">AI Score</div>
                        </div>
                      </div>
                      {bidder.ai_confidence && (
                        <p className="text-xs text-gray-500 mt-1">
                          {(bidder.ai_confidence * 100).toFixed(0)}% confident
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Recommendation Strength Badge */}
                  {bidder.recommendation_strength && (
                    <div className="mb-3">
                      <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${getStrengthColor(bidder.recommendation_strength)}`}>
                        <Award className="h-3 w-3 mr-1" />
                        {bidder.recommendation_strength.replace('_', ' ').toUpperCase()}
                      </span>
                    </div>
                  )}

                  {/* Bid Details Grid */}
                  <div className="grid grid-cols-3 gap-4 mb-4 p-4 bg-gray-50 rounded-lg">
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Offered Price</p>
                      <p className="text-lg font-bold text-gray-900">
                        {formatCurrency(bidder.offered_price_per_quintal)}
                        <span className="text-sm font-normal text-gray-500">/quintal</span>
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Quantity</p>
                      <p className="text-lg font-bold text-gray-900">
                        {bidder.quantity_requested_quintals}
                        <span className="text-sm font-normal text-gray-500"> quintals</span>
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Total Amount</p>
                      <p className="text-lg font-bold text-emerald-600">
                        {formatCurrency(bidder.total_bid_amount)}
                      </p>
                    </div>
                  </div>

                  <div className="mb-4 p-3 bg-blue-50 rounded-lg">
                    <p className="text-xs text-blue-600 font-semibold mb-1">Payment Terms</p>
                    <p className="text-sm text-gray-700">{bidder.payment_terms.replace('_', ' ')}</p>
                  </div>

                  {/* AI Recommendation */}
                  <div className="mb-4 p-4 bg-gradient-to-r from-purple-50 to-indigo-50 rounded-lg border border-purple-200">
                    <div className="flex items-start space-x-2">
                      <Sparkles className="h-5 w-5 text-purple-600 mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="text-sm font-semibold text-purple-900 mb-1">AI Analysis</p>
                        <p className="text-sm text-gray-700">{bidder.recommendation_reason}</p>
                      </div>
                    </div>
                  </div>

                  {/* Strengths */}
                  {bidder.primary_strengths && bidder.primary_strengths.length > 0 && (
                    <div className="mb-3">
                      <p className="text-xs font-semibold text-green-700 mb-2 flex items-center">
                        <ThumbsUp className="h-3 w-3 mr-1" />
                        Strengths
                      </p>
                      <div className="space-y-1">
                        {bidder.primary_strengths.map((strength, idx) => (
                          <div key={idx} className="flex items-start space-x-2">
                            <CheckCircle className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                            <p className="text-sm text-gray-700">{strength}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Concerns */}
                  {bidder.concerns && bidder.concerns.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-orange-700 mb-2 flex items-center">
                        <AlertTriangle className="h-3 w-3 mr-1" />
                        Considerations
                      </p>
                      <div className="space-y-1">
                        {bidder.concerns.map((concern, idx) => (
                          <div key={idx} className="flex items-start space-x-2">
                            <Info className="h-4 w-4 text-orange-600 mt-0.5 flex-shrink-0" />
                            <p className="text-sm text-gray-700">{concern}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Action Hint */}
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <p className="text-xs text-center text-gray-500">
                      💬 Click to respond to this bid
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AIRecommendationsModal;
