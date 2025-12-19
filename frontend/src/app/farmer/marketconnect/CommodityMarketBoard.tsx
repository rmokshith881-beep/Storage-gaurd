import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Card } from "../ui/card";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
} from "../ui/command";
import { 
  TrendingUp, 
  TrendingDown, 
  Activity, 
  BarChart3, 
  IndianRupee, 
  AlertCircle, 
  ChevronLeft, 
  ChevronRight,
  CalendarIcon, 
  Filter, 
  Loader2,
  Check,
  ChevronsUpDown
} from "lucide-react";
import { cn } from "../../lib/utils";
import { Calendar } from "../ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { format } from "date-fns";
import { Checkbox } from "../ui/checkbox";

// ================== TYPE DEFINITIONS ==================

interface Commodity {
  name: string;
  category?: string;
  unit?: string;
  _source_id?: string;
}

interface Geography {
  name: string;
  type: 'state' | 'district' | 'market';
  state?: string;
  district?: string;
  _source_id?: string;
}

interface MarketPrice {
  state?: string;
  district?: string;
  market?: string;
  commodity?: string;
  variety?: string;
  grade?: string;
  arrival_date?: string;
  min_price?: number;
  max_price?: number;
  modal_price?: number;
  arrival_quantity?: number;
  unit?: string;
  source?: string;
  _source_id?: string;
  // Uppercase variants from different data sources
  State?: string;
  District?: string;
  Market?: string;
  Commodity?: string;
  Variety?: string;
  Grade?: string;
  Arrival_Date?: string;
  Min_Price?: number;
  Max_Price?: number;
  Modal_Price?: number;
  Commodity_Code?: number;
}

interface MarketFilters {
  commodity?: string;
  state?: string;
  district?: string;
  market?: string;
  from_date?: string;
  to_date?: string;
}

interface FilterOptions {
  commodities: Commodity[];
  states: Geography[];
  districts: Geography[];
  markets: Geography[];
}

interface APIResponse<T> {
  status: string;
  data?: T;
  commodities?: T;
  geographies?: T;
  count: number;
  timestamp: string;
  source: string;
}

interface CommodityDisplayData {
  commodity: string;
  variety: string;
  grade: string;
  market: string;
  state: string;
  district: string;
  min_price: number;
  max_price: number;
  modal_price: number;
  date: string;
  source: string;
}

// ================== MARKET DATA SERVICE ==================

class MarketDataService {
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
        throw new Error(`API Error: ${response.status} ${response.statusText}`);
      }

      return response.json();
    } catch (error) {
      console.error(`API call failed for ${endpoint}:`, error);
      throw error;
    }
  }

  async getCommodities(): Promise<Commodity[]> {
    const response = await this.fetchAPI<APIResponse<Commodity[]>>('/agmarknet/commodities');
    const data = response.commodities || response.data || [];
    // API returns objects with 'name' field
    return data;
  }

  async getGeographies(type?: 'state' | 'district' | 'market', state?: string, district?: string): Promise<Geography[]> {
    let endpoint = '/agmarknet/geographies';
    const params = new URLSearchParams();
    if (type) params.append('type', type);
    if (state) params.append('state', state);
    if (district) params.append('district', district);
    
    if (params.toString()) {
      endpoint += `?${params.toString()}`;
    }
    
    const response = await this.fetchAPI<APIResponse<Geography[]>>(endpoint);
    return response.geographies || response.data || [];
  }

  async getFilterOptions(): Promise<FilterOptions> {
    try {
      const [commodities, states] = await Promise.all([
        this.getCommodities(),
        this.getGeographies('state')
      ]);

      return {
        commodities,
        states,
        districts: [],
        markets: []
      };
    } catch (error) {
      console.error('Failed to fetch filter options:', error);
      throw error;
    }
  }

  async getDistricts(state: string): Promise<Geography[]> {
    return this.getGeographies('district', state);
  }

  async getMarkets(state: string, district?: string): Promise<Geography[]> {
    return this.getGeographies('market', state, district);
  }

  async getPrices(filters: MarketFilters): Promise<MarketPrice[]> {
    try {
      const payload: any = {
        limit: 1000,
        offset: 0
      };
      
      if (filters.commodity) payload.commodity = filters.commodity;
      if (filters.state) payload.state = filters.state;
      if (filters.district) payload.district = filters.district;
      if (filters.market) payload.market = filters.market;
      if (filters.from_date) payload.from_date = filters.from_date;
      if (filters.to_date) payload.to_date = filters.to_date;

      const response = await this.fetchAPI<APIResponse<MarketPrice[]>>('/agmarknet/prices', {
        method: 'POST',
        body: JSON.stringify(payload)
      });

      return response.data || [];
    } catch (error) {
      console.error('Failed to fetch prices:', error);
      throw error;
    }
  }

  async getLiveMarketData(filters: MarketFilters): Promise<{
    prices: MarketPrice[];
    error?: string;
  }> {
    try {
      const prices = await this.getPrices(filters);

      if (prices.length === 0) {
        return {
          prices: [],
          error: 'No price data found for the selected criteria'
        };
      }

      return {
        prices
      };
    } catch (error) {
      console.error('Failed to fetch live market data:', error);
      return {
        prices: [],
        error: error instanceof Error ? error.message : 'Failed to fetch market data'
      };
    }
  }
}

// Create service instance
const marketDataService = new MarketDataService();

// ================== MARKET FILTER PANEL COMPONENT ==================

interface MarketFilterPanelProps {
  onFiltersChange: (filters: MarketFilters) => void;
  onGetLiveData: (filters: MarketFilters) => void;
  isLoading?: boolean;
  filterOptions?: FilterOptions;
}

const MarketFilterPanel: React.FC<MarketFilterPanelProps> = ({
  onFiltersChange,
  onGetLiveData,
  isLoading = false,
  filterOptions
}) => {
  const [selectedCommodity, setSelectedCommodity] = useState<string | undefined>();
  const [selectedState, setSelectedState] = useState<string | undefined>();
  const [commodityOpen, setCommodityOpen] = useState(false);



  useEffect(() => {
    const filters: MarketFilters = {
      commodity: selectedCommodity,
      state: selectedState,
    };
    onFiltersChange(filters);
  }, [selectedCommodity, selectedState]);

  const handleGetLiveData = () => {
    const filters: MarketFilters = {
      commodity: selectedCommodity,
      state: selectedState,
    };
    onGetLiveData(filters);
  };

  const isValidForLiveData = selectedCommodity && selectedState;

  return (
    <Card className="agri-card mb-6">
      <div className="p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <Filter className="w-5 h-5 text-primary" />
            Market Data Filters | మార్కెట్ డేటా ఫిల్టర్లు
          </h3>
          <Badge variant="outline" className="text-xs">
            Live Data | లైవ్ డేటా
          </Badge>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
          {/* Commodity Selection */}
          <div className="space-y-2">
            <label className="text-sm font-medium">
              Commodity | వస్తువు <span className="text-destructive">*</span>
            </label>
            <Popover open={commodityOpen} onOpenChange={setCommodityOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  aria-expanded={commodityOpen}
                  className="w-full justify-between"
                  disabled={isLoading}
                >
                  {selectedCommodity
                    ? filterOptions?.commodities?.find(
                        (commodity) => commodity.name === selectedCommodity
                      )?.name
                    : isLoading
                    ? "Loading commodities..."
                    : !filterOptions?.commodities?.length
                    ? "No commodities available"
                    : "Select commodity"}
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-full p-0">
                <Command>
                  <CommandInput placeholder="Search commodity..." />
                  <CommandEmpty>No commodity found.</CommandEmpty>
                  <CommandGroup className="max-h-64 overflow-auto">
                    {filterOptions?.commodities?.map((commodity) => (
                      <CommandItem
                        key={commodity.name}
                        value={commodity.name}
                        onSelect={(currentValue) => {
                          setSelectedCommodity(
                            currentValue === selectedCommodity ? "" : currentValue
                          );
                          setCommodityOpen(false);
                        }}
                      >
                        <Check
                          className={cn(
                            "mr-2 h-4 w-4",
                            selectedCommodity === commodity.name
                              ? "opacity-100"
                              : "opacity-0"
                          )}
                        />
                        {commodity.name}
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </Command>
              </PopoverContent>
            </Popover>
          </div>

          {/* State Selection */}
          <div className="space-y-2">
            <label className="text-sm font-medium">
              State | రాష్ట్రం <span className="text-destructive">*</span>
            </label>
            <Select 
              value={selectedState} 
              onValueChange={setSelectedState}
            >
              <SelectTrigger>
                <SelectValue placeholder={
                  isLoading ? "Loading states..." : 
                  !filterOptions?.states?.length ? "No states available" :
                  "Select state"
                } />
              </SelectTrigger>
              <SelectContent>
                {filterOptions?.states?.length === 0 ? (
                  <SelectItem value="no-data" disabled>No states available</SelectItem>
                ) : (
                  filterOptions?.states?.map((state) => (
                    <SelectItem key={state.name} value={state.name}>
                      {state.name}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>

          {/* Get Live Data Button */}
          <div className="space-y-2">
            <label className="text-sm font-medium opacity-0">Action</label>
            <Button 
              onClick={handleGetLiveData}
              disabled={!isValidForLiveData || isLoading}
              className="w-full agri-button-primary"
              size="default"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Loading...
                </>
              ) : (
                <>
                  <TrendingUp className="w-4 h-4 mr-2" />
                  Get Live Data
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Validation Messages */}
        {!isValidForLiveData && (
          <div className="mt-4 p-3 bg-muted/50 rounded-lg">
            <p className="text-sm text-muted-foreground flex items-center gap-2">
              <Activity className="w-4 h-4" />
              Please select a commodity and state to get live market data
            </p>
          </div>
        )}
      </div>
    </Card>
  );
};

// ================== MAIN COMMODITY MARKET BOARD COMPONENT ==================

const CommodityMarketBoard = () => {
  // State for filtering and live data
  const [filterOptions, setFilterOptions] = useState<FilterOptions>();
  const [isLoadingFilters, setIsLoadingFilters] = useState(true);
  const [isLoadingLiveData, setIsLoadingLiveData] = useState(false);
  const [currentFilters, setCurrentFilters] = useState<MarketFilters>({});
  const [marketPrices, setMarketPrices] = useState<MarketPrice[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [showLiveData, setShowLiveData] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const recordsPerPage = 15;

  // Load filter options on component mount
  useEffect(() => {
    const loadFilterOptions = async () => {
      try {
        console.log('Loading filter options...');
        setIsLoadingFilters(true);
        const options = await marketDataService.getFilterOptions();
        console.log('Loaded filter options:', options);
        setFilterOptions(options);
      } catch (error) {
        console.error('Failed to load filter options:', error);
        setError('Failed to load filter options. Please refresh the page.');
      } finally {
        setIsLoadingFilters(false);
      }
    };

    loadFilterOptions();
  }, []);

  // Handle filter changes
  const handleFiltersChange = useCallback((filters: MarketFilters) => {
    setCurrentFilters(filters);
  }, []);

  // Handle getting live data
  const handleGetLiveData = useCallback(async (filters: MarketFilters) => {
    try {
      setIsLoadingLiveData(true);
      setError(null);
      
      const result = await marketDataService.getLiveMarketData(filters);
      
      if (result.error) {
        setError(result.error);
        setMarketPrices([]);
      } else {
        setMarketPrices(result.prices);
        setShowLiveData(true);
      }
    } catch (error) {
      console.error('Failed to fetch live data:', error);
      setError('Failed to fetch live market data. Please try again.');
      setMarketPrices([]);
    } finally {
      setIsLoadingLiveData(false);
    }
  }, []);

  // Convert live data to display format
  const convertLiveDataToDisplay = useCallback((): CommodityDisplayData[] => {
    const commodities = marketPrices.map(priceData => {
      // Normalize field names (handle both lowercase and uppercase)
      const commodity = priceData.commodity || priceData.Commodity || 'Unknown Commodity';
      const variety = priceData.variety || priceData.Variety || '-';
      const grade = priceData.grade || priceData.Grade || '-';
      const market = priceData.market || priceData.Market || 'Unknown Market';
      const state = priceData.state || priceData.State || 'Unknown State';
      const district = priceData.district || priceData.District || 'Unknown District';
      const min_price = priceData.min_price || priceData.Min_Price || 0;
      const max_price = priceData.max_price || priceData.Max_Price || 0;
      const modal_price = priceData.modal_price || priceData.Modal_Price || 0;
      const arrival_date = priceData.arrival_date || priceData.Arrival_Date || new Date().toLocaleDateString('en-IN');
      
      // Convert date from DD/MM/YYYY to YYYY-MM-DD for sorting
      let sortableDate = new Date().toISOString().split('T')[0];
      if (arrival_date.includes('/')) {
        const [day, month, year] = arrival_date.split('/');
        sortableDate = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
      }

      return {
        commodity,
        variety,
        grade,
        market,
        state,
        district,
        min_price,
        max_price,
        modal_price,
        date: sortableDate,
        source: (priceData as any).source || 'OGD API'
      };
    });

    // Sort by date in descending order (most recent first)
    return commodities.sort((a, b) => {
      const dateA = new Date(a.date);
      const dateB = new Date(b.date);
      return dateB.getTime() - dateA.getTime();
    });
  }, [marketPrices]);

  // Display logic - only show live data
  const displayCommodities = convertLiveDataToDisplay();

  // Pagination logic
  const totalRecords = displayCommodities.length;
  const totalPages = Math.ceil(totalRecords / recordsPerPage);
  
  const paginatedCommodities = useMemo(() => {
    const startIndex = (currentPage - 1) * recordsPerPage;
    const endIndex = startIndex + recordsPerPage;
    return displayCommodities.slice(startIndex, endIndex);
  }, [displayCommodities, currentPage, recordsPerPage]);

  // Reset pagination when data changes
  useEffect(() => {
    setCurrentPage(1);
  }, [displayCommodities.length]);

  // Pagination handlers
  const handlePreviousPage = () => {
    setCurrentPage(prev => Math.max(prev - 1, 1));
  };

  const handleNextPage = () => {
    setCurrentPage(prev => Math.min(prev + 1, totalPages));
  };

  const handlePageClick = (page: number) => {
    setCurrentPage(page);
  };



  return (
    <div className="space-y-6">
      {/* Market Filter Panel */}
      <MarketFilterPanel 
        onFiltersChange={handleFiltersChange}
        onGetLiveData={handleGetLiveData}
        isLoading={isLoadingLiveData}
        filterOptions={filterOptions}
      />

      {/* Error Display */}
      {error && (
        <Card className="agri-card border-destructive">
          <div className="p-4">
            <div className="flex items-center gap-2 text-destructive">
              <AlertCircle className="w-4 h-4" />
              <span className="font-medium">Error</span>
            </div>
            <p className="text-sm mt-1">{error}</p>
          </div>
        </Card>
      )}

      {/* Market Prices */}
      <Card className="agri-card">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold flex items-center gap-2">
              <BarChart3 className="w-6 h-6 text-primary" />
              Indian Mandi Prices | భారత మార్కెట్ ధరలు
              {showLiveData && (
                <Badge variant="default" className="bg-primary text-primary-foreground ml-2">
                  LIVE DATA
                </Badge>
              )}
            </h2>
            <div className="text-right">
              <p className="text-sm text-muted-foreground">Market Status</p>
              <Badge variant="default" className="bg-success text-success-foreground">
                <Activity className="w-3 h-3 mr-1" />
                OPEN
              </Badge>
            </div>
          </div>

          {/* Commodity Table Header */}
          <div className="overflow-x-auto">
            <div className="min-w-full">
              <div className="grid grid-cols-9 gap-3 p-3 bg-muted/50 rounded-t-lg font-semibold text-sm border-b">
                <div>Commodity</div>
                <div>Variety</div>
                <div>Grade</div>
                <div>Market</div>
                <div className="text-right">Min Price</div>
                <div className="text-right">Max Price</div>
                <div className="text-right">Modal Price</div>
                <div className="text-right">Date</div>
                <div className="text-center">Source</div>
              </div>

              {/* Commodity Rows */}
              <div className="space-y-1">
                {paginatedCommodities.map((commodity, index) => (
                  <div 
                    key={index} 
                    className="grid grid-cols-9 gap-3 p-3 border border-border rounded-lg hover:bg-muted/30 transition-colors cursor-pointer"
                  >
                    <div>
                      <p className="font-semibold text-sm">{commodity.commodity}</p>
                    </div>
                    
                    <div>
                      <p className="text-xs text-muted-foreground">{commodity.variety}</p>
                    </div>
                    
                    <div>
                      <p className="text-xs text-muted-foreground">{commodity.grade}</p>
                    </div>
                    
                    <div>
                      <p className="text-sm font-medium">{commodity.market}</p>
                      <p className="text-xs text-muted-foreground">{commodity.district}, {commodity.state}</p>
                    </div>
                    
                    <div className="text-right">
                      <p className="font-semibold text-destructive">
                        ₹{commodity.min_price.toLocaleString('en-IN')}
                      </p>
                    </div>
                    
                    <div className="text-right">
                      <p className="font-semibold text-green-600">
                        ₹{commodity.max_price.toLocaleString('en-IN')}
                      </p>
                    </div>
                    
                    <div className="text-right">
                      <p className="font-bold text-lg">
                        ₹{commodity.modal_price.toLocaleString('en-IN')}
                      </p>
                    </div>
                    
                    <div className="text-right">
                      <p className="text-sm text-muted-foreground">
                        {new Date(commodity.date).toLocaleDateString('en-IN')}
                      </p>
                    </div>
                    
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground">
                        {commodity.source}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-4 px-4">
              <div className="text-sm text-muted-foreground">
                Showing {((currentPage - 1) * recordsPerPage) + 1} to {Math.min(currentPage * recordsPerPage, totalRecords)} of {totalRecords} entries
              </div>
              
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handlePreviousPage}
                  disabled={currentPage === 1}
                  className="flex items-center gap-1"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Previous
                </Button>
                
                <div className="flex items-center gap-1">
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    let pageNumber;
                    if (totalPages <= 5) {
                      pageNumber = i + 1;
                    } else if (currentPage <= 3) {
                      pageNumber = i + 1;
                    } else if (currentPage >= totalPages - 2) {
                      pageNumber = totalPages - 4 + i;
                    } else {
                      pageNumber = currentPage - 2 + i;
                    }
                    
                    return (
                      <Button
                        key={pageNumber}
                        variant={currentPage === pageNumber ? "default" : "outline"}
                        size="sm"
                        onClick={() => handlePageClick(pageNumber)}
                        className="w-10 h-8"
                      >
                        {pageNumber}
                      </Button>
                    );
                  })}
                </div>
                
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleNextPage}
                  disabled={currentPage === totalPages}
                  className="flex items-center gap-1"
                >
                  Next
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}

          <div className="flex justify-between items-center mt-6 pt-4 border-t">
            <p className="text-sm text-muted-foreground">
              Last updated: {new Date().toLocaleString('en-IN', { 
                timeZone: 'Asia/Kolkata',
                hour12: true,
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit'
              })} IST
            </p>
            <div className="flex gap-2">
              <Button size="sm" variant="outline">
                <IndianRupee className="w-4 h-4 mr-2" />
                Price Alerts
              </Button>
              <Button size="sm" className="agri-button-primary">
                <Activity className="w-4 h-4 mr-2" />
                Live Trading
              </Button>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default CommodityMarketBoard;