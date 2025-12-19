import React, { useState, useEffect, useCallback } from 'react';
import { Card } from "../ui/card";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import {
  TrendingUp,
  TrendingDown,
  Activity,
  BarChart3,
  Search,
  RefreshCw,
  AlertCircle,
  Loader2,
  Play,
  Square,
  Eye,
  Filter,
  ChevronDown,
  ChevronUp
} from "lucide-react";
import { cn } from "../../lib/utils";
import ncdxService, { NCDXCommodity, NCDXPrice, NCDXStatistics } from './ncdxService';

// ================== TYPE DEFINITIONS ==================

interface NCDXLiveBoardProps {
  className?: string;
}

interface GroupedCommodities {
  [key: string]: NCDXPrice[];
}

// ================== NCDX LIVE BOARD COMPONENT ==================

const NCDXLiveBoard: React.FC<NCDXLiveBoardProps> = ({ className }) => {
  // State Management
  const [isLoading, setIsLoading] = useState(true);
  const [isFeedActive, setIsFeedActive] = useState(false);
  const [commodities, setCommodities] = useState<NCDXCommodity[]>([]);
  const [prices, setPrices] = useState<NCDXPrice[]>([]);
  const [filteredPrices, setFilteredPrices] = useState<NCDXPrice[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'name' | 'change' | 'volume' | 'price'>('change');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [error, setError] = useState<string | null>(null);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [statistics, setStatistics] = useState<Map<string, NCDXStatistics>>(new Map());
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20;

  // Auto-refresh interval (30 seconds)
  const REFRESH_INTERVAL = 30000;

  // ================== FETCH DATA ==================

  const fetchFeedStatus = useCallback(async () => {
    try {
      const status = await ncdxService.getFeedStatus();
      setIsFeedActive(status.is_active);
      return status.is_active;
    } catch (err) {
      console.error('Failed to fetch feed status:', err);
      return false;
    }
  }, []);

  const fetchCommodities = useCallback(async () => {
    try {
      const data = await ncdxService.getCommodities();
      setCommodities(data);
      return data;
    } catch (err) {
      console.error('Failed to fetch commodities:', err);
      setError('Failed to load commodities');
      return [];
    }
  }, []);

  const fetchPrices = useCallback(async () => {
    try {
      const data = await ncdxService.getLatestPrices();
      setPrices(data);
      setLastUpdate(new Date());
      return data;
    } catch (err) {
      console.error('Failed to fetch prices:', err);
      setError('Failed to load price data');
      return [];
    }
  }, []);

  const fetchStatistics = useCallback(async (symbol: string) => {
    try {
      const stats = await ncdxService.getStatistics(symbol);
      setStatistics(prev => new Map(prev).set(symbol, stats));
    } catch (err) {
      console.error(`Failed to fetch statistics for ${symbol}:`, err);
    }
  }, []);

  // ================== INITIAL LOAD ==================

  useEffect(() => {
    const initializeBoard = async () => {
      setIsLoading(true);
      setError(null);

      try {
        // Check feed status
        const feedActive = await fetchFeedStatus();
        
        if (!feedActive) {
          setError('NCDX feed is not active. Please contact administrator.');
        }

        // Fetch commodities and prices in parallel
        await Promise.all([
          fetchCommodities(),
          fetchPrices()
        ]);

      } catch (err) {
        console.error('Failed to initialize NCDX board:', err);
        setError('Failed to load NCDX data');
      } finally {
        setIsLoading(false);
      }
    };

    initializeBoard();
  }, [fetchFeedStatus, fetchCommodities, fetchPrices]);

  // ================== AUTO-REFRESH ==================

  useEffect(() => {
    if (!isFeedActive) return;

    const interval = setInterval(() => {
      fetchPrices();
    }, REFRESH_INTERVAL);

    return () => clearInterval(interval);
  }, [isFeedActive, fetchPrices]);

  // ================== FILTERING & SORTING ==================

  useEffect(() => {
    // Ensure prices is an array
    if (!Array.isArray(prices)) {
      setFilteredPrices([]);
      return;
    }

    let result = [...prices];

    // Filter by search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(price =>
        price.symbol?.toLowerCase().includes(query) ||
        ncdxService.parseCommoditySymbol(price.symbol || '').name.toLowerCase().includes(query)
      );
    }

    // Filter by category
    if (selectedCategory !== 'all') {
      result = result.filter(price => {
        const parsed = ncdxService.parseCommoditySymbol(price.symbol || '');
        return parsed.name === selectedCategory;
      });
    }

    // Sort
    result.sort((a, b) => {
      let compareValue = 0;

      switch (sortBy) {
        case 'name':
          compareValue = (a.symbol || '').localeCompare(b.symbol || '');
          break;
        case 'change':
          compareValue = (a.changePercent || 0) - (b.changePercent || 0);
          break;
        case 'volume':
          compareValue = (a.volume || 0) - (b.volume || 0);
          break;
        case 'price':
          compareValue = (a.ltp || 0) - (b.ltp || 0);
          break;
      }

      return sortOrder === 'asc' ? compareValue : -compareValue;
    });

    setFilteredPrices(result);
    // Reset to page 1 when filters change
    setCurrentPage(1);
  }, [prices, searchQuery, selectedCategory, sortBy, sortOrder]);

  // ================== HANDLERS ==================

  const handleRefresh = useCallback(async () => {
    setIsLoading(true);
    await Promise.all([
      fetchFeedStatus(),
      fetchPrices()
    ]);
    setIsLoading(false);
  }, [fetchFeedStatus, fetchPrices]);

  const handleStartFeed = async () => {
    try {
      setIsLoading(true);
      await ncdxService.startLiveFeed();
      await fetchFeedStatus();
      await fetchPrices();
    } catch (err: any) {
      setError(err.message || 'Failed to start feed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleStopFeed = async () => {
    try {
      setIsLoading(true);
      await ncdxService.stopLiveFeed();
      await fetchFeedStatus();
    } catch (err: any) {
      setError(err.message || 'Failed to stop feed');
    } finally {
      setIsLoading(false);
    }
  };

  const toggleRowExpansion = useCallback(async (symbol: string) => {
    const newExpanded = new Set(expandedRows);
    
    if (newExpanded.has(symbol)) {
      newExpanded.delete(symbol);
    } else {
      newExpanded.add(symbol);
      // Fetch statistics if not already loaded
      if (!statistics.has(symbol)) {
        await fetchStatistics(symbol);
      }
    }
    
    setExpandedRows(newExpanded);
  }, [expandedRows, statistics, fetchStatistics]);

  const toggleSort = useCallback((field: typeof sortBy) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
  }, [sortBy, sortOrder]);

  // ================== UTILITY FUNCTIONS ==================

  const getCommodityCategories = useCallback((): string[] => {
    const categories = new Set<string>();
    if (Array.isArray(prices)) {
      prices.forEach(price => {
        const parsed = ncdxService.parseCommoditySymbol(price.symbol);
        categories.add(parsed.name);
      });
    }
    return Array.from(categories).sort();
  }, [prices]);

  const getMarketSummary = useCallback(() => {
    if (!Array.isArray(filteredPrices)) {
      return { gainers: 0, losers: 0, unchanged: 0, totalVolume: 0 };
    }
    
    const gainers = filteredPrices.filter(p => p.changePercent > 0).length;
    const losers = filteredPrices.filter(p => p.changePercent < 0).length;
    const unchanged = filteredPrices.filter(p => p.changePercent === 0).length;
    const totalVolume = filteredPrices.reduce((sum, p) => sum + (p.volume || 0), 0);

    return { gainers, losers, unchanged, totalVolume };
  }, [filteredPrices]);

  // ================== PAGINATION ==================

  const totalPages = Math.ceil(filteredPrices.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedPrices = filteredPrices.slice(startIndex, endIndex);

  const goToPage = (page: number) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)));
  };

  // ================== RENDER ==================

  const summary = getMarketSummary();

  if (isLoading && prices.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <span className="ml-3 text-lg">Loading NCDX Live Data...</span>
      </div>
    );
  }

  return (
    <div className={className}>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Badge
            variant={isFeedActive ? "default" : "destructive"}
            className={isFeedActive ? "bg-success text-success-foreground" : ""}
          >
            <Activity className={cn("w-3 h-3 mr-1", isFeedActive && "animate-pulse")} />
            {isFeedActive ? "Live" : "Inactive"}
          </Badge>

          {!isFeedActive && (
            <Button
              size="sm"
              onClick={handleStartFeed}
              disabled={isLoading}
              className="agri-button-primary"
            >
              <Play className="w-4 h-4 mr-1" />
              Start Feed
            </Button>
          )}

          {isFeedActive && (
            <Button
              size="sm"
              variant="outline"
              onClick={handleStopFeed}
              disabled={isLoading}
            >
              <Square className="w-4 h-4 mr-1" />
              Stop Feed
            </Button>
          )}

          <Button
            size="sm"
            variant="outline"
            onClick={handleRefresh}
            disabled={isLoading}
          >
            <RefreshCw className={cn("w-4 h-4 mr-1", isLoading && "animate-spin")} />
            Refresh
          </Button>
        </div>
      </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-4 p-4 bg-destructive/10 border border-destructive/20 rounded-lg flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-destructive" />
            <span className="text-destructive">{error}</span>
          </div>
        )}

        {/* Market Summary */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="p-4 border border-border rounded-lg bg-gradient-to-br from-background to-success/5">
            <p className="text-sm text-muted-foreground">Gainers</p>
            <p className="text-2xl font-bold text-success">{summary.gainers}</p>
          </div>
          <div className="p-4 border border-border rounded-lg bg-gradient-to-br from-background to-destructive/5">
            <p className="text-sm text-muted-foreground">Losers</p>
            <p className="text-2xl font-bold text-destructive">{summary.losers}</p>
          </div>
          <div className="p-4 border border-border rounded-lg bg-gradient-to-br from-background to-muted/20">
            <p className="text-sm text-muted-foreground">Unchanged</p>
            <p className="text-2xl font-bold">{summary.unchanged}</p>
          </div>
          <div className="p-4 border border-border rounded-lg bg-gradient-to-br from-background to-primary/5">
            <p className="text-sm text-muted-foreground">Total Volume</p>
            <p className="text-2xl font-bold text-primary">{ncdxService.formatVolume(summary.totalVolume)}</p>
          </div>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search commodities..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>

          <Select value={selectedCategory} onValueChange={setSelectedCategory}>
            <SelectTrigger>
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {getCommodityCategories().map(category => (
                <SelectItem key={category} value={category}>
                  {category}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={sortBy} onValueChange={(value) => setSortBy(value as typeof sortBy)}>
            <SelectTrigger>
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="change">Sort by Change %</SelectItem>
              <SelectItem value="name">Sort by Name</SelectItem>
              <SelectItem value="price">Sort by Price</SelectItem>
              <SelectItem value="volume">Sort by Volume</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Last Update */}
        {lastUpdate && (
          <p className="text-xs text-muted-foreground mb-4">
            Last updated: {lastUpdate.toLocaleTimeString('en-IN')}
          </p>
        )}

        {/* Price Table */}
        <div className="overflow-x-auto">
          <div className="min-w-full">
            <div className="grid grid-cols-9 gap-4 p-3 bg-muted/50 rounded-t-lg font-semibold text-sm border-b">
              <div 
                onClick={() => toggleSort('name')}
                className="cursor-pointer flex items-center"
              >
                Commodity
                {sortBy === 'name' && (
                  sortOrder === 'asc' ? <ChevronUp className="w-4 h-4 inline ml-1" /> : <ChevronDown className="w-4 h-4 inline ml-1" />
                )}
              </div>
              <div 
                onClick={() => toggleSort('price')}
                className="text-right cursor-pointer flex items-center justify-end"
              >
                LTP
                {sortBy === 'price' && (
                  sortOrder === 'asc' ? <ChevronUp className="w-4 h-4 inline ml-1" /> : <ChevronDown className="w-4 h-4 inline ml-1" />
                )}
              </div>
              <div className="text-right">Change</div>
              <div 
                onClick={() => toggleSort('change')}
                className="text-right cursor-pointer flex items-center justify-end"
              >
                Change %
                {sortBy === 'change' && (
                  sortOrder === 'asc' ? <ChevronUp className="w-4 h-4 inline ml-1" /> : <ChevronDown className="w-4 h-4 inline ml-1" />
                )}
              </div>
              <div className="text-right">Open</div>
              <div className="text-right">High</div>
              <div className="text-right">Low</div>
              <div 
                onClick={() => toggleSort('volume')}
                className="text-right cursor-pointer flex items-center justify-end"
              >
                Volume
                {sortBy === 'volume' && (
                  sortOrder === 'asc' ? <ChevronUp className="w-4 h-4 inline ml-1" /> : <ChevronDown className="w-4 h-4 inline ml-1" />
                )}
              </div>
              <div className="text-center">Actions</div>
            </div>

            {/* Commodity Rows */}
            <div className="space-y-1">
              {paginatedPrices.length === 0 ? (
                <div className="text-center p-8 text-muted-foreground">
                  No commodities found matching your filters
                </div>
              ) : (
                paginatedPrices.map((price) => {
                  const isExpanded = expandedRows.has(price.symbol);
                  const stats = statistics.get(price.symbol);
                  const parsed = ncdxService.parseCommoditySymbol(price.symbol);

                  return (
                    <React.Fragment key={price.symbol}>
                      <div className="grid grid-cols-9 gap-4 p-3 border border-border rounded-lg hover:bg-muted/30 transition-colors">
                        <div>
                          <p className="font-semibold">{parsed.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {parsed.month} {parsed.year} • {price.symbol}
                          </p>
                        </div>
                        <div className="text-right">
                          <span className="font-semibold text-lg">{ncdxService.formatPrice(price.ltp)}</span>
                        </div>
                        <div className="text-right">
                          <span className={cn(
                            "font-semibold",
                            price.change >= 0 ? "text-success" : "text-destructive"
                          )}>
                            {price.change >= 0 ? '+' : ''}{ncdxService.formatPrice(price.change)}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className={cn(
                            "font-semibold",
                            price.changePercent >= 0 ? "text-success" : "text-destructive"
                          )}>
                            {price.changePercent >= 0 ? (
                              <TrendingUp className="w-3 h-3 inline mr-1" />
                            ) : (
                              <TrendingDown className="w-3 h-3 inline mr-1" />
                            )}
                            {price.changePercent >= 0 ? '+' : ''}{price.changePercent.toFixed(2)}%
                          </span>
                        </div>
                        <div className="text-right text-muted-foreground">
                          {ncdxService.formatPrice(price.open)}
                        </div>
                        <div className="text-right text-success font-semibold">
                          {ncdxService.formatPrice(price.high)}
                        </div>
                        <div className="text-right text-destructive font-semibold">
                          {ncdxService.formatPrice(price.low)}
                        </div>
                        <div className="text-right text-muted-foreground">
                          {ncdxService.formatVolume(price.volume)}
                        </div>
                        <div className="text-center">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => toggleRowExpansion(price.symbol)}
                          >
                            <Eye className="w-4 h-4 mr-1" />
                            {isExpanded ? 'Hide' : 'Details'}
                          </Button>
                        </div>
                      </div>

                      {/* Expanded Row - Statistics */}
                      {isExpanded && (
                        <div className="bg-muted/30 p-4 rounded-lg mb-1">
                          {stats ? (
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div className="p-3 bg-background rounded-lg">
                                  <h4 className="font-semibold mb-2 flex items-center gap-2">
                                    <BarChart3 className="w-4 h-4 text-primary" />
                                    Price Statistics
                                  </h4>
                                  <div className="space-y-1 text-sm">
                                    <div className="flex justify-between">
                                      <span>Average Price:</span>
                                      <span className="font-semibold">{ncdxService.formatPrice(stats.avg_price)}</span>
                                    </div>
                                    <div className="flex justify-between">
                                      <span>Price Range:</span>
                                      <span className="font-semibold">{ncdxService.formatPrice(stats.price_range)}</span>
                                    </div>
                                    <div className="flex justify-between">
                                      <span>Volatility:</span>
                                      <span className="font-semibold">{stats.volatility.toFixed(2)}%</span>
                                    </div>
                                  </div>
                                </div>

                                <div className="p-3 bg-background rounded-lg">
                                  <h4 className="font-semibold mb-2 flex items-center gap-2">
                                    <Activity className="w-4 h-4 text-primary" />
                                    Trading Activity
                                  </h4>
                                  <div className="space-y-1 text-sm">
                                    <div className="flex justify-between">
                                      <span>Total Updates:</span>
                                      <span className="font-semibold">{stats.total_updates}</span>
                                    </div>
                                    <div className="flex justify-between">
                                      <span>Total Volume:</span>
                                      <span className="font-semibold">{ncdxService.formatVolume(stats.volume)}</span>
                                    </div>
                                    <div className="flex justify-between">
                                      <span>Last Update:</span>
                                      <span className="font-semibold text-xs">{stats.timestamp}</span>
                                    </div>
                                  </div>
                                </div>

                                <div className="p-3 bg-background rounded-lg">
                                  <h4 className="font-semibold mb-2 flex items-center gap-2">
                                    <TrendingUp className="w-4 h-4 text-primary" />
                                    Price Movement
                                  </h4>
                                  <div className="space-y-1 text-sm">
                                    <div className="flex justify-between">
                                      <span>Change:</span>
                                      <span className={cn(
                                        "font-semibold",
                                        stats.price_change >= 0 ? "text-success" : "text-destructive"
                                      )}>
                                        {stats.price_change >= 0 ? '+' : ''}{ncdxService.formatPrice(stats.price_change)}
                                      </span>
                                    </div>
                                    <div className="flex justify-between">
                                      <span>Change %:</span>
                                      <span className={cn(
                                        "font-semibold",
                                        stats.price_change_percent >= 0 ? "text-success" : "text-destructive"
                                      )}>
                                        {stats.price_change_percent >= 0 ? '+' : ''}{stats.price_change_percent.toFixed(2)}%
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            ) : (
                              <div className="flex items-center justify-center p-4">
                                <Loader2 className="w-5 h-5 animate-spin text-primary mr-2" />
                                <span>Loading statistics...</span>
                              </div>
                            )}
                        </div>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-6 flex items-center justify-between">
            <div className="text-sm text-muted-foreground">
              Showing {startIndex + 1} to {Math.min(endIndex, filteredPrices.length)} of {filteredPrices.length} commodities
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => goToPage(1)}
                disabled={currentPage === 1}
              >
                First
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => goToPage(currentPage - 1)}
                disabled={currentPage === 1}
              >
                Previous
              </Button>
              
              <div className="flex items-center gap-1">
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum;
                  if (totalPages <= 5) {
                    pageNum = i + 1;
                  } else if (currentPage <= 3) {
                    pageNum = i + 1;
                  } else if (currentPage >= totalPages - 2) {
                    pageNum = totalPages - 4 + i;
                  } else {
                    pageNum = currentPage - 2 + i;
                  }
                  
                  return (
                    <Button
                      key={pageNum}
                      size="sm"
                      variant={currentPage === pageNum ? "default" : "outline"}
                      onClick={() => goToPage(pageNum)}
                      className={cn(
                        currentPage === pageNum && "bg-primary text-primary-foreground"
                      )}
                    >
                      {pageNum}
                    </Button>
                  );
                })}
              </div>

              <Button
                size="sm"
                variant="outline"
                onClick={() => goToPage(currentPage + 1)}
                disabled={currentPage === totalPages}
              >
                Next
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => goToPage(totalPages)}
                disabled={currentPage === totalPages}
              >
                Last
              </Button>
            </div>
          </div>
        )}

        {/* Footer Info */}
        <div className="mt-6 p-4 bg-muted/30 rounded-lg">
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-muted-foreground mt-0.5" />
            <div className="text-sm text-muted-foreground">
              <p className="font-semibold mb-1">About NCDEX Live Data:</p>
              <ul className="space-y-1 list-disc list-inside">
                <li>LTP = Last Traded Price (most recent transaction price)</li>
                <li>Prices update automatically every 30 seconds when feed is active</li>
                <li>Data sourced from National Commodity & Derivatives Exchange Limited</li>
                <li>All prices are in Indian Rupees (₹) per unit as per NCDEX specifications</li>
              </ul>
            </div>
          </div>
        </div>
    </div>
  );
};

export default NCDXLiveBoard;
