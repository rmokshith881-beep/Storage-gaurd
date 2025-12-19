/**
 * Custom React hook for Market Connect WebSocket real-time notifications
 * Handles automatic reconnection, heartbeat, and event listeners
 */

import { useEffect, useRef, useCallback, useState } from 'react';

interface MarketConnectMessage {
  type: 'NEW_BID' | 'BID_STATUS_UPDATE' | 'BID_UPDATED' | 'BID_WITHDRAWN' | 
        'COUNTER_ACCEPTED' | 'COUNTER_REJECTED' | 'BUYER_COUNTER_COUNTER' |
        'LISTING_UPDATE' | 'TRANSACTION_UPDATE' | 'connection_established' | 'heartbeat';
  timestamp: string;
  data?: any;
  message?: string;
}

interface UseMarketConnectWebSocketOptions {
  userId: string | null;
  onNewBid?: (data: NewBidData) => void;
  onBidStatusUpdate?: (data: BidStatusData) => void;
  onBidUpdated?: (data: any) => void;
  onBidWithdrawn?: (data: any) => void;
  onCounterAccepted?: (data: any) => void;
  onCounterRejected?: (data: any) => void;
  onBuyerCounterCounter?: (data: any) => void;
  onListingUpdate?: (data: ListingUpdateData) => void;
  onTransactionUpdate?: (data: TransactionUpdateData) => void;
  onConnect?: () => void;
  onDisconnect?: () => void;
  onError?: (error: Event) => void;
  autoReconnect?: boolean;
  reconnectInterval?: number;
  maxReconnectAttempts?: number;
}

interface NewBidData {
  bid_id: string;
  listing_id: string;
  listing_title: string;
  crop_type: string;
  buyer_name: string;
  offered_price: number;
  quantity: number;
  total_amount: number;
  message: string | null;
}

interface BidStatusData {
  bid_id: string;
  listing_id: string;
  listing_title: string;
  crop_type?: string;
  farmer_name?: string;
  status: 'accepted' | 'rejected' | 'counter_offered';
  farmer_message: string | null;
  original_price?: number;
  original_quantity?: number;
  agreed_price?: number;
  agreed_quantity?: number;
  total_amount?: number;
  payment_terms?: string;
  transaction_id?: string;
  counter_offer_price: number | null;
  counter_offer_quantity: number | null;
  counter_offer_message?: string | null;
  counter_offer_expires_at: string | null;
  price_difference?: number;
  quantity_difference?: number;
  rejection_reason?: string;
}

interface ListingUpdateData {
  listing_id: string;
  changes: Record<string, any>;
  message: string;
}

interface TransactionUpdateData {
  transaction_id: string;
  status: string;
  message: string;
}

export function useMarketConnectWebSocket(options: UseMarketConnectWebSocketOptions) {
  const {
    userId,
    onNewBid,
    onBidStatusUpdate,
    onBidUpdated,
    onBidWithdrawn,
    onCounterAccepted,
    onCounterRejected,
    onBuyerCounterCounter,
    onListingUpdate,
    onTransactionUpdate,
    onConnect,
    onDisconnect,
    onError,
    autoReconnect = true,
    reconnectInterval = 3000,
    maxReconnectAttempts = 10,
  } = options;

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const reconnectAttemptsRef = useRef(0);
  const [isConnected, setIsConnected] = useState(false);
  const [isReconnecting, setIsReconnecting] = useState(false);
  
  // Audio notification
  const audioRef = useRef<HTMLAudioElement | null>(null);
  
  useEffect(() => {
    // Create audio element for notifications
    if (typeof window !== 'undefined') {
      audioRef.current = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBSiJ0/LUfiwGKXzM8N+OPgwVYrbs6aRTEgxJouHzwXAiB9uoz/LHdycJ');
      
      // Request notification permission
      if ('Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission().then(permission => {
          console.log('📢 Notification permission:', permission);
        });
      }
    }
  }, []);

  const playNotificationSound = useCallback(() => {
    if (audioRef.current) {
      // Reset to start and play
      audioRef.current.currentTime = 0;
      audioRef.current.play()
        .then(() => console.log('🔊 Notification sound played'))
        .catch(err => {
          console.warn('⚠️ Audio play failed (browser autoplay policy):', err);
          // Try with user interaction
          document.addEventListener('click', () => {
            if (audioRef.current) {
              audioRef.current.play().catch(e => console.log('Still blocked:', e));
            }
          }, { once: true });
        });
    }
  }, []);
  
  // Store callbacks in refs to avoid stale closures
  const callbacksRef = useRef({
    onNewBid,
    onBidStatusUpdate,
    onBidUpdated,
    onBidWithdrawn,
    onCounterAccepted,
    onCounterRejected,
    onBuyerCounterCounter,
    onListingUpdate,
    onTransactionUpdate,
    onConnect,
    onDisconnect,
    onError,
  });
  
  // Update refs when callbacks change - but always keep latest
  callbacksRef.current = {
    onNewBid,
    onBidStatusUpdate,
    onBidUpdated,
    onBidWithdrawn,
    onCounterAccepted,
    onCounterRejected,
    onBuyerCounterCounter,
    onListingUpdate,
    onTransactionUpdate,
    onConnect,
    onDisconnect,
    onError,
  };

  // Store config in ref to avoid recreating connect function
  const configRef = useRef({ userId, autoReconnect, reconnectInterval, maxReconnectAttempts });
  useEffect(() => {
    configRef.current = { userId, autoReconnect, reconnectInterval, maxReconnectAttempts };
  }, [userId, autoReconnect, reconnectInterval, maxReconnectAttempts]);

  const connect = useCallback(() => {
    const { userId, autoReconnect, reconnectInterval, maxReconnectAttempts } = configRef.current;
    
    if (!userId || userId === 'none') {
      // Silently skip - this is normal during page load
      setIsConnected(false);
      return;
    }
    
    // Prevent multiple simultaneous connections
    if (wsRef.current && wsRef.current.readyState !== WebSocket.CLOSED) {
      return;
    }

    try {
      // Build WebSocket URL from environment or default to localhost
      const wsBaseUrl = process.env.NEXT_PUBLIC_WS_BASE_URL || 'ws://localhost:8000';
      const wsUrl = `${wsBaseUrl}/api/crop-bidding/ws/${userId}`;

      console.log(`🔌 Connecting to Market Connect WebSocket: ${wsUrl}`);
      
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        console.log('✅ Market Connect WebSocket connected');
        setIsConnected(true);
        setIsReconnecting(false);
        reconnectAttemptsRef.current = 0;
        callbacksRef.current.onConnect?.();
      };

      ws.onmessage = (event) => {
        try {
          const message: MarketConnectMessage = JSON.parse(event.data);
          console.log('📨 WebSocket message received:', message.type, message);

          switch (message.type) {
            case 'connection_established':
              console.log('🎉 Connection confirmed:', message.message);
              break;

            case 'heartbeat':
              // Heartbeat received - connection is alive
              break;

            case 'NEW_BID':
              console.log('🔔 NEW_BID event received, calling handler');
              playNotificationSound();
              
              // Show browser notification
              if ('Notification' in window && Notification.permission === 'granted' && message.data) {
                new Notification('New Bid Received! 🎉', {
                  body: `₹${message.data.offered_price}/quintal from ${message.data.buyer_name}`,
                  icon: '/favicon.ico',
                  tag: 'new-bid'
                });
              }
              
              if (callbacksRef.current.onNewBid && message.data) {
                console.log('🔔 Calling onNewBid with data:', message.data);
                callbacksRef.current.onNewBid(message.data as NewBidData);
              }
              break;

            case 'BID_STATUS_UPDATE':
              console.log('📬 BID_STATUS_UPDATE event received, calling handler');
              playNotificationSound();
              
              // Show browser notification
              if ('Notification' in window && Notification.permission === 'granted' && message.data) {
                const statusEmoji = message.data.status === 'accepted' ? '✅' : 
                                   message.data.status === 'rejected' ? '❌' : '🔄';
                new Notification(`Bid ${message.data.status} ${statusEmoji}`, {
                  body: `Your bid was ${message.data.status} by the farmer`,
                  icon: '/favicon.ico',
                  tag: 'bid-status'
                });
              }
              
              if (callbacksRef.current.onBidStatusUpdate && message.data) {
                console.log('📬 Calling onBidStatusUpdate with data:', message.data);
                callbacksRef.current.onBidStatusUpdate(message.data as BidStatusData);
              }
              break;

            case 'BID_UPDATED':
              console.log('📝 BID_UPDATED event received');
              playNotificationSound();
              
              if ('Notification' in window && Notification.permission === 'granted' && message.data) {
                new Notification('Bid Updated! ✏️', {
                  body: `${message.data.buyer_name} updated: ${message.data.changes_summary}`,
                  icon: '/favicon.ico',
                  tag: 'bid-updated'
                });
              }
              
              if (callbacksRef.current.onBidUpdated && message.data) {
                callbacksRef.current.onBidUpdated(message.data);
              }
              break;

            case 'BID_WITHDRAWN':
              console.log('🗑️ BID_WITHDRAWN event received');
              playNotificationSound();
              
              if ('Notification' in window && Notification.permission === 'granted' && message.data) {
                new Notification('Bid Withdrawn 🗑️', {
                  body: `${message.data.buyer_name} withdrew their bid`,
                  icon: '/favicon.ico',
                  tag: 'bid-withdrawn'
                });
              }
              
              if (callbacksRef.current.onBidWithdrawn && message.data) {
                callbacksRef.current.onBidWithdrawn(message.data);
              }
              break;

            case 'COUNTER_ACCEPTED':
              console.log('✅ COUNTER_ACCEPTED event received');
              playNotificationSound();
              
              if ('Notification' in window && Notification.permission === 'granted' && message.data) {
                new Notification('Counter Offer Accepted! 🎉', {
                  body: `${message.data.buyer_name} accepted at ₹${message.data.agreed_price}/quintal`,
                  icon: '/favicon.ico',
                  tag: 'counter-accepted'
                });
              }
              
              if (callbacksRef.current.onCounterAccepted && message.data) {
                callbacksRef.current.onCounterAccepted(message.data);
              }
              break;

            case 'COUNTER_REJECTED':
              console.log('❌ COUNTER_REJECTED event received');
              playNotificationSound();
              
              if ('Notification' in window && Notification.permission === 'granted' && message.data) {
                new Notification('Counter Offer Rejected ❌', {
                  body: `${message.data.buyer_name} rejected your counter offer`,
                  icon: '/favicon.ico',
                  tag: 'counter-rejected'
                });
              }
              
              if (callbacksRef.current.onCounterRejected && message.data) {
                callbacksRef.current.onCounterRejected(message.data);
              }
              break;

            case 'BUYER_COUNTER_COUNTER':
              console.log('🔄 BUYER_COUNTER_COUNTER event received');
              playNotificationSound();
              
              if ('Notification' in window && Notification.permission === 'granted' && message.data) {
                new Notification('New Counter Offer! 🔄', {
                  body: `${message.data.buyer_name} countered with ₹${message.data.buyer_counter_price}/quintal`,
                  icon: '/favicon.ico',
                  tag: 'buyer-counter'
                });
              }
              
              if (callbacksRef.current.onBuyerCounterCounter && message.data) {
                callbacksRef.current.onBuyerCounterCounter(message.data);
              }
              break;

            case 'LISTING_UPDATE':
              if (callbacksRef.current.onListingUpdate && message.data) {
                callbacksRef.current.onListingUpdate(message.data as ListingUpdateData);
              }
              break;

            case 'TRANSACTION_UPDATE':
              if (callbacksRef.current.onTransactionUpdate && message.data) {
                callbacksRef.current.onTransactionUpdate(message.data as TransactionUpdateData);
              }
              break;

            default:
              console.log('Unknown message type:', message.type);
          }
        } catch (error) {
          console.error('❌ Failed to parse WebSocket message:', error);
        }
      };

      ws.onerror = (error) => {
        // Only log errors if we're in a valid connected state
        if (ws.readyState !== WebSocket.CLOSED) {
          console.error('❌ WebSocket error:', error);
        }
        callbacksRef.current.onError?.(error);
      };

      ws.onclose = (event) => {
        console.log('🔌 WebSocket disconnected', { code: event.code, reason: event.reason, wasClean: event.wasClean });
        setIsConnected(false);
        wsRef.current = null;
        callbacksRef.current.onDisconnect?.();

        // Don't reconnect if it was a clean close (user initiated)
        if (event.wasClean && event.code === 1000) {
          console.log('✅ Clean disconnect, not reconnecting');
          return;
        }

        // Attempt reconnection if enabled
        if (autoReconnect && reconnectAttemptsRef.current < maxReconnectAttempts) {
          setIsReconnecting(true);
          reconnectAttemptsRef.current += 1;
          
          // Exponential backoff: 1s, 2s, 4s, 8s, etc. up to max
          const backoffDelay = Math.min(
            reconnectInterval * Math.pow(2, reconnectAttemptsRef.current - 1),
            30000 // Max 30 seconds
          );
          
          console.log(
            `🔄 Attempting reconnection ${reconnectAttemptsRef.current}/${maxReconnectAttempts} in ${backoffDelay}ms`
          );
          reconnectTimeoutRef.current = setTimeout(() => {
            connect();
          }, backoffDelay);
        } else if (reconnectAttemptsRef.current >= maxReconnectAttempts) {
          console.error('❌ Max reconnection attempts reached');
          setIsReconnecting(false);
        }
      };
    } catch (error) {
      console.error('❌ Failed to create WebSocket connection:', error);
    }
  }, [playNotificationSound]);

  const disconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }

    if (wsRef.current) {
      console.log('🔌 Manually disconnecting WebSocket');
      wsRef.current.close();
      wsRef.current = null;
    }

    setIsConnected(false);
    setIsReconnecting(false);
  }, []);

  const sendHeartbeat = useCallback(() => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send('ping');
    }
  }, []);

  // Connect on mount - only run once with delay to ensure everything is ready
  useEffect(() => {
    if (!userId || userId === 'none') {
      // Silently return - this is normal during initial load
      return;
    }
    
    // Small delay to ensure page is fully loaded and userId is stable
    const timer = setTimeout(() => {
      connect();
    }, 500);

    // Cleanup on unmount
    return () => {
      clearTimeout(timer);
      disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]); // Reconnect only if userId changes

  // Heartbeat interval (every 30 seconds)
  useEffect(() => {
    if (!isConnected) return;

    const heartbeatInterval = setInterval(() => {
      sendHeartbeat();
    }, 30000);

    return () => {
      clearInterval(heartbeatInterval);
    };
  }, [isConnected, sendHeartbeat]);

  return {
    isConnected,
    isReconnecting,
    reconnectAttempts: reconnectAttemptsRef.current,
    disconnect,
    reconnect: connect,
  };
}
