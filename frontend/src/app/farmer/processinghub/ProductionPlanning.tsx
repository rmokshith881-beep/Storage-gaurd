'use client';

import { Button } from "../ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Badge } from "../ui/badge";
import { Progress } from "../ui/progress";
import { ArrowLeft, Calendar, Clock, Users, Zap, TrendingUp, BarChart3, Target, Loader2, RefreshCw } from "lucide-react";
import { useState, useEffect, useMemo } from "react";
import AgriAIPilotSidePeek from "../AgriAIPilotSidePeek";
import AgriChatAgent from "../AgriChatAgent";

interface ProductionPlanningProps {
  onBackToProcessingHub?: () => void;
}

interface Batch {
  id: string;
  batch_code: string | null;
  status: string;
  metadata_json: any;
  created_at: string;
}

const ProductionPlanning = ({ onBackToProcessingHub }: ProductionPlanningProps = {}) => {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000';

  useEffect(() => {
    fetchBatches();
  }, []);

  const fetchBatches = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch(`${API_BASE_URL}/api/processing-hub/batches`);
      
      if (!response.ok) {
        throw new Error(`Failed to fetch batches: ${response.statusText}`);
      }
      
      const data = await response.json();
      setBatches(data);
    } catch (err) {
      console.error('Error fetching batches:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch batches');
    } finally {
      setLoading(false);
    }
  };

  // Generate production schedule from batches
  const productionSchedule = useMemo(() => {
    return batches.map((batch, index) => {
      const quantity = batch.metadata_json?.quantity || "0 kg";
      const product = batch.metadata_json?.product || "Unknown Product";
      const createdDate = new Date(batch.created_at);
      const expectedDate = batch.metadata_json?.expected_completion 
        ? new Date(batch.metadata_json.expected_completion) 
        : null;
      
      // Calculate time slots based on batch creation time and index
      const startHour = (6 + (index * 8)) % 24;
      const endHour = (startHour + 8) % 24;
      const startTime = `${startHour.toString().padStart(2, '0')}:00 ${startHour >= 12 ? 'PM' : 'AM'}`;
      const endTime = `${endHour.toString().padStart(2, '0')}:00 ${endHour >= 12 ? 'PM' : 'AM'}`;
      
      // Determine status and completion based on batch status
      let status = "Scheduled";
      let completion = 0;
      let actualQty = "0 kg";
      let efficiency = 0;
      
      if (batch.status === 'completed') {
        status = "Completed";
        completion = 100;
        actualQty = quantity;
        efficiency = 100;
      } else if (batch.status === 'in_processing' || batch.status === 'processing') {
        status = "In Progress";
        completion = 50;
        actualQty = quantity; // Assume same as planned when in progress
        efficiency = 95;
      } else if (batch.status === 'ready_for_packaging') {
        status = "In Progress";
        completion = 90;
        actualQty = quantity;
        efficiency = 98;
      } else if (batch.status === 'examined') {
        status = "Scheduled";
        completion = 0;
        actualQty = "0 kg";
        efficiency = 0;
      }
      
      return {
        batchCode: batch.batch_code || batch.id.substring(0, 8),
        product: product,
        productTelugu: batch.metadata_json?.productTelugu || "",
        plannedQty: quantity,
        actualQty: actualQty,
        efficiency: efficiency,
        startTime: startTime,
        endTime: endTime,
        operator: `Team ${String.fromCharCode(65 + (index % 3))}`, // Team A, B, C, etc.
        status: status,
        completion: completion,
        createdDate: createdDate,
        expectedDate: expectedDate
      };
    });
  }, [batches]);

  // Calculate KPIs from batches
  const productionKPIs = useMemo(() => {
    if (batches.length === 0) {
      return [
        { metric: "Daily Target Achievement", value: "0%", trend: "0%", status: "warning" },
        { metric: "Overall Equipment Effectiveness", value: "0%", trend: "0%", status: "warning" },
        { metric: "Production Efficiency", value: "0%", trend: "0%", status: "warning" },
        { metric: "Quality First Pass Rate", value: "0%", trend: "0%", status: "warning" }
      ];
    }

    const totalBatches = batches.length;
    const completedBatches = batches.filter(b => b.status === 'completed').length;
    const inProgressBatches = batches.filter(b => b.status === 'in_processing' || b.status === 'processing').length;
    
    // Calculate total quantities
    const totalPlannedQty = batches.reduce((sum, b) => {
      const qty = parseFloat(b.metadata_json?.quantity?.replace(/[^0-9.]/g, '') || '0');
      return sum + qty;
    }, 0);
    
    const totalActualQty = batches
      .filter(b => b.status === 'completed' || b.status === 'in_processing' || b.status === 'processing')
      .reduce((sum, b) => {
        const qty = parseFloat(b.metadata_json?.quantity?.replace(/[^0-9.]/g, '') || '0');
        return sum + qty;
      }, 0);

    // Daily Target Achievement (completed batches / total batches)
    const dailyTarget = totalBatches > 0 ? (completedBatches / totalBatches) * 100 : 0;
    
    // Overall Equipment Effectiveness (in progress + completed / total)
    const oee = totalBatches > 0 ? ((inProgressBatches + completedBatches) / totalBatches) * 100 : 0;
    
    // Production Efficiency (actual / planned)
    const productionEfficiency = totalPlannedQty > 0 ? (totalActualQty / totalPlannedQty) * 100 : 0;
    
    // Quality First Pass Rate (assume 94% for batches that passed examination)
    const qualityRate = totalBatches > 0 ? 94.1 : 0;

    return [
      { 
        metric: "Daily Target Achievement", 
        value: `${dailyTarget.toFixed(1)}%`, 
        trend: completedBatches > 0 ? `+${completedBatches} batches` : "0 batches", 
        status: dailyTarget >= 80 ? "good" : dailyTarget >= 50 ? "warning" : "bad" 
      },
      { 
        metric: "Overall Equipment Effectiveness", 
        value: `${oee.toFixed(1)}%`, 
        trend: oee > 85 ? "+1.5%" : oee > 70 ? "0%" : "-2.0%", 
        status: oee >= 85 ? "good" : oee >= 70 ? "warning" : "bad" 
      },
      { 
        metric: "Production Efficiency", 
        value: `${productionEfficiency.toFixed(1)}%`, 
        trend: productionEfficiency > 95 ? "+0.5%" : productionEfficiency > 90 ? "-0.5%" : "-2.0%", 
        status: productionEfficiency >= 95 ? "good" : productionEfficiency >= 90 ? "warning" : "bad" 
      },
      { 
        metric: "Quality First Pass Rate", 
        value: `${qualityRate.toFixed(1)}%`, 
        trend: "+3.2%", 
        status: "good" 
      }
    ];
  }, [batches]);

  // Calculate capacity metrics from batches
  const capacityMetrics = useMemo(() => {
    if (batches.length === 0) {
      return {
        currentUtilization: 0,
        peakHourEfficiency: 0,
        equipmentUptime: 0
      };
    }

    const activeBatches = batches.filter(b => 
      b.status === 'in_processing' || b.status === 'processing' || b.status === 'ready_for_packaging'
    );
    const currentUtilization = batches.length > 0 ? (activeBatches.length / batches.length) * 100 : 0;
    
    // Peak hour efficiency based on completed batches
    const completedBatches = batches.filter(b => b.status === 'completed').length;
    const peakHourEfficiency = batches.length > 0 ? (completedBatches / batches.length) * 100 : 0;
    
    // Equipment uptime (batches that are not in "examined" or "new" status)
    const activeStatusBatches = batches.filter(b => 
      b.status !== 'examined' && b.status !== 'new'
    ).length;
    const equipmentUptime = batches.length > 0 ? (activeStatusBatches / batches.length) * 100 : 0;

    return {
      currentUtilization: Math.min(currentUtilization, 100),
      peakHourEfficiency: Math.min(peakHourEfficiency, 100),
      equipmentUptime: Math.min(equipmentUptime, 100)
    };
  }, [batches]);

  // Calculate weekly trends from batches
  const weeklyTrends = useMemo(() => {
    if (batches.length === 0) {
      return {
        weekTarget: 0,
        actualProduction: 0,
        weeklyEfficiency: 0
      };
    }

    // Calculate total planned quantity for the week
    const weekTarget = batches.reduce((sum, b) => {
      const qty = parseFloat(b.metadata_json?.quantity?.replace(/[^0-9.]/g, '') || '0');
      return sum + qty;
    }, 0);

    // Calculate actual production (completed and in-progress batches)
    const actualProduction = batches
      .filter(b => b.status === 'completed' || b.status === 'in_processing' || b.status === 'processing' || b.status === 'ready_for_packaging')
      .reduce((sum, b) => {
        const qty = parseFloat(b.metadata_json?.quantity?.replace(/[^0-9.]/g, '') || '0');
        return sum + qty;
      }, 0);

    const weeklyEfficiency = weekTarget > 0 ? (actualProduction / weekTarget) * 100 : 0;

    return {
      weekTarget,
      actualProduction,
      weeklyEfficiency: Math.min(weeklyEfficiency, 100)
    };
  }, [batches]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-emerald-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Header */}
        <header className="bg-white shadow-soft border rounded-xl p-3 sm:p-4 mb-6">
          <div className="sm:grid sm:grid-cols-[auto,1fr,auto] sm:items-center gap-3 flex flex-col">
            <div className="flex items-center gap-2 sm:gap-4">
              <Button onClick={onBackToProcessingHub} variant="outline" className="flex items-center gap-2 text-sm sm:text-base">
                <ArrowLeft className="w-4 h-4" />
                Back to Processing Hub
              </Button>
            </div>
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-primary leading-tight sm:justify-self-center flex items-center gap-2">
              📊 Production Planning & Scheduling | ఉత్పాదన ప్రణాళిక
            </h1>
            <div className="flex items-center gap-2">
              <Button 
                onClick={fetchBatches} 
                variant="outline" 
                size="sm"
                disabled={loading}
                className="flex items-center gap-2"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
            </div>
          </div>
        </header>

        <div className="space-y-6">
          {/* KPI Dashboard */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5" />
                Production KPIs | ఉత్పాదన ముఖ్య సూచికలు
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin text-primary" />
                  <span className="ml-2 text-muted-foreground">Loading KPIs...</span>
                </div>
              ) : error ? (
                <div className="p-4 border border-destructive rounded-lg text-destructive text-sm">
                  {error}
                </div>
              ) : (
                <div className="grid grid-cols-4 gap-4">
                  {productionKPIs.map((kpi, index) => (
                    <div key={index} className="p-4 bg-gradient-to-r from-blue-50 to-green-50 rounded-lg text-center">
                      <div className="text-2xl font-bold text-primary">{kpi.value}</div>
                      <p className="text-sm font-medium">{kpi.metric}</p>
                      <div className="flex justify-center items-center mt-2">
                        <span className={`text-xs font-semibold ${
                          kpi.status === 'good' ? 'text-green-600' : kpi.status === 'warning' ? 'text-orange-600' : 'text-red-600'
                        }`}>
                          {kpi.trend}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Today's Production Schedule */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="w-5 h-5" />
                Today's Production Schedule | నేటి ఉత్పాదన షెడ్యూల్
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin text-primary" />
                  <span className="ml-2 text-muted-foreground">Loading production schedule...</span>
                </div>
              ) : error ? (
                <div className="p-4 border border-destructive rounded-lg text-destructive text-sm">
                  {error}
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="mt-2"
                    onClick={fetchBatches}
                  >
                    Retry
                  </Button>
                </div>
              ) : productionSchedule.length === 0 ? (
                <div className="p-4 text-center text-muted-foreground">
                  <p>No batches available for production planning.</p>
                  <p className="text-xs mt-2">Create batches in HarvestBot to see them here.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {productionSchedule.map((item, index) => (
                    <div key={index} className="p-4 border border-gray-200 rounded-lg">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-semibold text-lg">{item.product}</h3>
                            <Badge variant="outline" className="text-xs">{item.batchCode}</Badge>
                          </div>
                          {item.productTelugu && (
                            <p className="text-sm text-blue-600">{item.productTelugu}</p>
                          )}
                          <p className="text-sm text-gray-600">
                            <Clock className="w-3 h-3 inline mr-1" />
                            {item.startTime} - {item.endTime} | {item.operator}
                          </p>
                        </div>
                        <Badge variant={
                          item.status === 'Completed' ? 'default' :
                          item.status === 'In Progress' ? 'secondary' : 'outline'
                        }>
                          {item.status}
                        </Badge>
                      </div>
                      <div className="grid grid-cols-4 gap-4 mb-3">
                        <div>
                          <p className="text-xs text-gray-600">Planned Qty</p>
                          <p className="font-semibold">{item.plannedQty}</p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-600">Actual Qty</p>
                          <p className="font-semibold">{item.actualQty}</p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-600">Efficiency</p>
                          <p className={`font-semibold ${
                            item.efficiency >= 100 ? 'text-green-600' : 
                            item.efficiency >= 90 ? 'text-orange-600' : 'text-red-600'
                          }`}>
                            {item.efficiency}%
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-600">Completion</p>
                          <div className="flex items-center gap-2">
                            <Progress value={item.completion} className="flex-1 h-2" />
                            <span className="text-xs font-semibold">{item.completion}%</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Simplified Charts Section - Removed Recharts for now to avoid build issues */}
          <div className="grid grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Zap className="w-5 h-5" />
                  Capacity Metrics | సామర్థ్య కొలమానలు
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between items-center p-3 bg-gray-50 rounded">
                    <span>Current Utilization</span>
                    <span className={`font-semibold ${
                      capacityMetrics.currentUtilization >= 80 ? 'text-green-600' :
                      capacityMetrics.currentUtilization >= 50 ? 'text-orange-600' : 'text-red-600'
                    }`}>
                      {capacityMetrics.currentUtilization.toFixed(1)}%
                    </span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-gray-50 rounded">
                    <span>Peak Hour Efficiency</span>
                    <span className={`font-semibold ${
                      capacityMetrics.peakHourEfficiency >= 90 ? 'text-green-600' :
                      capacityMetrics.peakHourEfficiency >= 70 ? 'text-blue-600' : 'text-orange-600'
                    }`}>
                      {capacityMetrics.peakHourEfficiency.toFixed(1)}%
                    </span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-gray-50 rounded">
                    <span>Equipment Uptime</span>
                    <span className={`font-semibold ${
                      capacityMetrics.equipmentUptime >= 90 ? 'text-green-600' :
                      capacityMetrics.equipmentUptime >= 70 ? 'text-orange-600' : 'text-red-600'
                    }`}>
                      {capacityMetrics.equipmentUptime.toFixed(1)}%
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5" />
                  Weekly Trends | వారపు ధోరణులు
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between items-center p-3 bg-gray-50 rounded">
                    <span>This Week Target</span>
                    <span className="font-semibold">
                      {weeklyTrends.weekTarget >= 1000 
                        ? `${(weeklyTrends.weekTarget / 1000).toFixed(1)}k kg`
                        : `${weeklyTrends.weekTarget.toFixed(0)} kg`}
                    </span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-gray-50 rounded">
                    <span>Actual Production</span>
                    <span className={`font-semibold ${
                      weeklyTrends.weeklyEfficiency >= 90 ? 'text-green-600' :
                      weeklyTrends.weeklyEfficiency >= 70 ? 'text-orange-600' : 'text-red-600'
                    }`}>
                      {weeklyTrends.actualProduction >= 1000 
                        ? `${(weeklyTrends.actualProduction / 1000).toFixed(1)}k kg`
                        : `${weeklyTrends.actualProduction.toFixed(0)} kg`}
                    </span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-gray-50 rounded">
                    <span>Weekly Efficiency</span>
                    <span className={`font-semibold ${
                      weeklyTrends.weeklyEfficiency >= 95 ? 'text-green-600' :
                      weeklyTrends.weeklyEfficiency >= 85 ? 'text-blue-600' : 'text-orange-600'
                    }`}>
                      {weeklyTrends.weeklyEfficiency.toFixed(1)}%
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
      <AgriAIPilotSidePeek 
        agentType="Production Expert"
        agentName="Production Planning AI"
        agentNameTelugu="ప్రొడక్షన్ ప్లానింగ్ AI"
        services={[
          { title: "Demand Forecasting", titleTelugu: "డిమాండ్ అంచనా", description: "AI-driven demand prediction for products", descriptionTelugu: "ఉత్పత్తుల కోసం AI-ఆధారిత డిమాండ్ అంచనా", duration: "45 min", price: "₹600", icon: BarChart3, available: true },
          { title: "Capacity Optimization", titleTelugu: "సామర్థ్య ఆప్టిమైజేషన్", description: "Optimize production capacity utilization", descriptionTelugu: "ఉత్పాదన సామర్థ్య వినియోగాన్ని ఆప్టిమైజ్ చేయండి", duration: "40 min", price: "₹550", icon: Target, available: true },
          { title: "Resource Allocation", titleTelugu: "వనరుల కేటాయింపు", description: "Smart allocation of materials and workforce", descriptionTelugu: "పదార్థాలు మరియు కార్యశక్తి యొక్క స్మార్ట్ కేటాయింపు", duration: "35 min", price: "₹500", icon: Users, available: true },
          { title: "Production Scheduling", titleTelugu: "ఉత్పాదన షెడ్యూలింగ్", description: "AI-optimized production schedules", descriptionTelugu: "AI-ఆప్టిమైజ్డ్ ఉత్పాదన షెడ్యూల్స్", duration: "50 min", price: "₹700", icon: Calendar, available: true }
        ]}
      />
      
      {/* Chat Agent */}
      <AgriChatAgent />
    </div>
  );
};

export default ProductionPlanning;