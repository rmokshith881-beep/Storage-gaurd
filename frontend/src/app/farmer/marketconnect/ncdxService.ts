/**
 * NCDX Service - API client for NCDEX commodity prices
 * Connects to backend NCDX endpoints for live commodity price data
 */

// ================== TYPE DEFINITIONS ==================

export interface NCDXCommodity {
  symbol: string;
  token: string;
  name: string;
  expiry: string;
  lotSize: number;
  tickSize: number;
  exchangeType: number;
}

export interface NCDXPrice {
  symbol: string;
  token: string;
  ltp: number;          // Last Traded Price
  open: number;
  high: number;
  low: number;
  close: number;
  change: number;       // Price change
  changePercent: number; // Percentage change
  volume: number;
  timestamp: string;    // Human-readable timestamp
}

export interface NCDXStatistics {
  symbol: string;
  current_price: number;
  open_price: number;
  high_price: number;
  low_price: number;
  close_price: number;
  volume: number;
  price_change: number;
  price_change_percent: number;
  timestamp: string;
  total_updates: number;
  avg_price: number;
  volatility: number;
  price_range: number;
}

export interface NCDXHistoricalData {
  symbol: string;
  token: string;
  ltp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  timestamp: string;
}

interface APIResponse<T> {
  status: string;
  message?: string;
  data?: T;
  commodities?: T;
  prices?: T;
  statistics?: T;
  history?: T;
  count?: number;
  symbol?: string;
}

// ================== NCDX DATA SERVICE ==================

class NCDXService {
  private API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000';
  
  private async fetchAPI<T>(endpoint: string, options?: RequestInit): Promise<T> {
    try {
      const response = await fetch(`${this.API_BASE_URL}${endpoint}`, {
        headers: {
          'Content-Type': 'application/json',
          ...options?.headers,
        },
        ...options,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || `API Error: ${response.status} ${response.statusText}`);
      }

      return response.json();
    } catch (error) {
      console.error(`NCDX API call failed for ${endpoint}:`, error);
      throw error;
    }
  }

  /**
   * Start NCDX live feed
   */
  async startLiveFeed(): Promise<{ status: string; message: string }> {
    const response = await this.fetchAPI<APIResponse<any>>('/api/ncdx/start', {
      method: 'POST'
    });
    
    return {
      status: response.status,
      message: response.message || 'NCDX feed started'
    };
  }

  /**
   * Stop NCDX live feed
   */
  async stopLiveFeed(): Promise<{ status: string; message: string }> {
    const response = await this.fetchAPI<APIResponse<any>>('/api/ncdx/stop', {
      method: 'POST'
    });
    
    return {
      status: response.status,
      message: response.message || 'NCDX feed stopped'
    };
  }

  /**
   * Get feed status
   */
  async getFeedStatus(): Promise<{ status: string; is_active: boolean; commodities_count: number }> {
    const response = await this.fetchAPI<APIResponse<any>>('/api/ncdx/status');
    return response.data || { status: 'unknown', is_active: false, commodities_count: 0 };
  }

  /**
   * Get all available NCDX commodities
   */
  async getCommodities(): Promise<NCDXCommodity[]> {
    const response = await this.fetchAPI<APIResponse<NCDXCommodity[]>>('/api/ncdx/commodities');
    return response.commodities || response.data || [];
  }

  /**
   * Get latest prices for all commodities
   */
  async getLatestPrices(): Promise<NCDXPrice[]> {
    const response = await this.fetchAPI<APIResponse<NCDXPrice[]>>('/api/ncdx/prices');
    return response.prices || response.data || [];
  }

  /**
   * Get historical data for a specific commodity
   * @param symbol - Commodity symbol (e.g., "COTTON28DECFUT")
   * @param limit - Number of records to fetch (default: 100)
   */
  async getHistory(symbol: string, limit: number = 100): Promise<NCDXHistoricalData[]> {
    const response = await this.fetchAPI<APIResponse<NCDXHistoricalData[]>>(
      `/api/ncdx/history/${symbol}?limit=${limit}`
    );
    return response.history || response.data || [];
  }

  /**
   * Get statistics for a specific commodity
   * @param symbol - Commodity symbol
   */
  async getStatistics(symbol: string): Promise<NCDXStatistics> {
    const response = await this.fetchAPI<APIResponse<NCDXStatistics>>(
      `/api/ncdx/statistics/${symbol}`
    );
    return response.statistics || response.data || {} as NCDXStatistics;
  }

  /**
   * Search commodities by name or symbol
   * @param query - Search query
   */
  searchCommodities(commodities: NCDXCommodity[], query: string): NCDXCommodity[] {
    if (!query) return commodities;
    
    const searchLower = query.toLowerCase();
    return commodities.filter(commodity => 
      commodity.name.toLowerCase().includes(searchLower) ||
      commodity.symbol.toLowerCase().includes(searchLower)
    );
  }

  /**
   * Group commodities by type (e.g., Cotton, Soybean, etc.)
   */
  groupCommoditiesByType(commodities: NCDXCommodity[]): Map<string, NCDXCommodity[]> {
    const grouped = new Map<string, NCDXCommodity[]>();
    
    commodities.forEach(commodity => {
      // Extract commodity type from name (e.g., "COTTON28DECFUT" -> "COTTON")
      const type = commodity.name.split(/\d/)[0].trim();
      
      if (!grouped.has(type)) {
        grouped.set(type, []);
      }
      grouped.get(type)!.push(commodity);
    });
    
    return grouped;
  }

  /**
   * Calculate price change information
   */
  calculatePriceChange(current: number, previous: number): { change: number; changePercent: number; isPositive: boolean } {
    const change = current - previous;
    const changePercent = previous !== 0 ? (change / previous) * 100 : 0;
    
    return {
      change: Number(change.toFixed(2)),
      changePercent: Number(changePercent.toFixed(2)),
      isPositive: change >= 0
    };
  }

  /**
   * Format price for display
   */
  formatPrice(price: number): string {
    return `₹${price.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }

  /**
   * Format volume for display
   */
  formatVolume(volume: number): string {
    if (volume >= 10000000) {
      return `${(volume / 10000000).toFixed(2)}Cr`;
    } else if (volume >= 100000) {
      return `${(volume / 100000).toFixed(2)}L`;
    } else if (volume >= 1000) {
      return `${(volume / 1000).toFixed(2)}K`;
    }
    return volume.toString();
  }

  /**
   * Parse commodity symbol to extract readable info
   */
  parseCommoditySymbol(symbol: string): { name: string; month: string; year: string; type: string } {
    // Example: "COTTON28DECFUT" -> { name: "COTTON", month: "DEC", year: "28", type: "FUT" }
    const match = symbol.match(/^([A-Z]+)(\d{2})([A-Z]{3})(FUT|OPT)$/);
    
    if (match) {
      return {
        name: match[1],
        year: '20' + match[2],
        month: match[3],
        type: match[4]
      };
    }
    
    return {
      name: symbol,
      month: '',
      year: '',
      type: ''
    };
  }
}

// Export singleton instance
export const ncdxService = new NCDXService();
export default ncdxService;
