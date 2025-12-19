'use client';

import { Button } from "../ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Badge } from "../ui/badge";
import { Progress } from "../ui/progress";
import { ArrowLeft, Plus, Settings, AlertTriangle, CheckCircle, Clock, Zap, Thermometer, Activity, Wrench, Calendar, TrendingUp, BarChart3, Loader2, RefreshCw } from "lucide-react";
import { useState, useEffect, useMemo } from "react";
import AgriChatAgent from "../AgriChatAgent";
import AgriAIPilotSidePeek from "../AgriAIPilotSidePeek";

interface EquipmentManagementProps {
  onBackToProcessingHub?: () => void;
}

interface Batch {
  id: string;
  batch_code: string | null;
  status: string;
  metadata_json: any;
  created_at: string;
  location?: string;
}

const EquipmentManagement = ({ onBackToProcessingHub }: EquipmentManagementProps = {}) => {
  const [_selectedTab, _setSelectedTab] = useState("overview");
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

  // Generate equipment list dynamically based on products in batches
  const equipmentList = useMemo(() => {
    if (batches.length === 0) return [];

    // Group batches by product type
    const productGroups = batches.reduce((acc, batch) => {
      const product = batch.metadata_json?.product || 'Unknown Product';
      if (!acc[product]) {
        acc[product] = [];
      }
      acc[product].push(batch);
      return acc;
    }, {} as Record<string, Batch[]>);

    // Map products to equipment types
    const productToEquipment: Record<string, { name: string; nameTelugu: string; type: string }> = {
      'Rice': { name: 'Rice Mill Unit', nameTelugu: 'రైస్ మిల్ యూనిట్', type: 'mill' },
      'Wheat': { name: 'Wheat Grinder', nameTelugu: 'గోధుమ గ్రైండర్', type: 'grinder' },
      'Maize': { name: 'Maize Processor', nameTelugu: 'మొక్కజొన్న ప్రాసెసర్', type: 'processor' },
      'Corn': { name: 'Corn Processor', nameTelugu: 'మొక్కజొన్న ప్రాసెసర్', type: 'processor' },
      'Packaging': { name: 'Packaging Unit', nameTelugu: 'ప్యాకేజింగ్ యూనిట్', type: 'packaging' }
    };

    return Object.entries(productGroups).map(([product, productBatches], index) => {
      const equipmentInfo = productToEquipment[product] || {
        name: `${product} Processor`,
        nameTelugu: `${product} ప్రాసెసర్`,
        type: 'processor'
      };

      // Calculate metrics from batches
      const activeBatches = productBatches.filter(b => 
        b.status === 'in_processing' || b.status === 'processing' || b.status === 'ready_for_packaging'
      );
      const completedBatches = productBatches.filter(b => b.status === 'completed');
      const maintenanceBatches = productBatches.filter(b => b.status === 'examined' || b.status === 'new');

      const totalBatches = productBatches.length;
      const utilization = totalBatches > 0 ? (activeBatches.length / totalBatches) * 100 : 0;
      const efficiency = totalBatches > 0 ? (completedBatches.length / totalBatches) * 100 : 0;
      
      // Health score based on batch status distribution
      const healthScore = totalBatches > 0 
        ? ((completedBatches.length * 100 + activeBatches.length * 70 + maintenanceBatches.length * 40) / totalBatches)
        : 0;

      // Determine status
      let status = 'Operating';
      if (activeBatches.length === 0 && completedBatches.length === 0) {
        status = 'Offline';
      } else if (maintenanceBatches.length > activeBatches.length) {
        status = 'Maintenance';
      } else if (activeBatches.length > 0) {
        status = 'Operating';
      }

      // Temperature based on utilization and equipment type
      const baseTemp = equipmentInfo.type === 'mill' ? 65 : equipmentInfo.type === 'grinder' ? 58 : 45;
      const temperature = status === 'Operating' 
        ? baseTemp + (utilization / 10) 
        : status === 'Maintenance' ? 25 : 20;

      // Location from batch metadata or default
      const location = productBatches[0]?.metadata_json?.location || `Processing Unit ${String.fromCharCode(65 + index)}`;

      return {
        id: `EQ${String(index + 1).padStart(3, '0')}`,
        name: `${equipmentInfo.name} ${index + 1}`,
        nameTelugu: `${equipmentInfo.nameTelugu} ${index + 1}`,
        status: status,
        health: Math.round(healthScore),
        utilization: Math.round(utilization),
        efficiency: Math.round(efficiency),
        temperature: Math.round(temperature),
        location: location,
        product: product,
        batchCount: totalBatches,
        activeBatchCount: activeBatches.length
      };
    });
  }, [batches]);

  // Calculate equipment KPIs from batch data
  const equipmentKPIs = useMemo(() => {
    if (batches.length === 0) {
      return [
        { metric: "Overall Equipment Effectiveness", value: "0%", trend: "0%", status: "warning" },
        { metric: "Average Uptime", value: "0%", trend: "0%", status: "warning" },
        { metric: "Maintenance Cost Efficiency", value: "₹0", trend: "0%", status: "warning" },
        { metric: "Energy Consumption", value: "0 kWh/day", trend: "0%", status: "warning" }
      ];
    }

    const totalBatches = batches.length;
    const activeBatches = batches.filter(b => 
      b.status === 'in_processing' || b.status === 'processing' || b.status === 'ready_for_packaging'
    );
    const completedBatches = batches.filter(b => b.status === 'completed');
    const offlineBatches = batches.filter(b => b.status === 'examined' || b.status === 'new');

    // Overall Equipment Effectiveness (OEE)
    const oee = totalBatches > 0 ? ((activeBatches.length + completedBatches.length) / totalBatches) * 100 : 0;

    // Average Uptime (batches not offline)
    const uptime = totalBatches > 0 ? ((totalBatches - offlineBatches.length) / totalBatches) * 100 : 0;

    // Maintenance Cost Efficiency (estimated based on batch count)
    const maintenanceCost = totalBatches * 15000; // ₹15k per batch estimated
    const costEfficiency = totalBatches > 0 ? (completedBatches.length / totalBatches) * 100 : 0;
    const costDisplay = maintenanceCost >= 100000 
      ? `₹${(maintenanceCost / 100000).toFixed(1)}L` 
      : `₹${(maintenanceCost / 1000).toFixed(0)}k`;

    // Energy Consumption (estimated based on active batches)
    const energyPerBatch = 75; // kWh per batch
    const dailyEnergy = activeBatches.length * energyPerBatch + completedBatches.length * (energyPerBatch * 0.3);

    return [
      { 
        metric: "Overall Equipment Effectiveness", 
        value: `${oee.toFixed(1)}%`, 
        trend: oee > 85 ? "+1.5%" : oee > 70 ? "0%" : "-2.0%", 
        status: oee >= 85 ? "good" : oee >= 70 ? "warning" : "bad" 
      },
      { 
        metric: "Average Uptime", 
        value: `${uptime.toFixed(1)}%`, 
        trend: uptime > 95 ? "+0.5%" : uptime > 85 ? "-1.2%" : "-3.0%", 
        status: uptime >= 95 ? "good" : uptime >= 85 ? "warning" : "bad" 
      },
      { 
        metric: "Maintenance Cost Efficiency", 
        value: costDisplay, 
        trend: costEfficiency > 80 ? "-8.5%" : costEfficiency > 60 ? "0%" : "+5.0%", 
        status: costEfficiency >= 80 ? "good" : costEfficiency >= 60 ? "warning" : "bad" 
      },
      { 
        metric: "Energy Consumption", 
        value: `${dailyEnergy.toFixed(0)} kWh/day`, 
        trend: dailyEnergy < 500 ? "-3.2%" : dailyEnergy < 800 ? "0%" : "+2.5%", 
        status: dailyEnergy < 500 ? "good" : dailyEnergy < 800 ? "warning" : "bad" 
      }
    ];
  }, [batches]);


  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Operating': return 'bg-green-100 text-green-800';
      case 'Maintenance': return 'bg-orange-100 text-orange-800';
      case 'Offline': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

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
              ⚙️ Equipment Management | పరికరాల నిర్వహణ
            </h1>
            <div className="flex items-center justify-end gap-2 flex-wrap">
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
              <Button variant="outline" className="flex items-center gap-2">
                <Plus className="w-4 h-4" />
                Add Equipment
              </Button>
              <Button className="bg-green-600 hover:bg-green-700 text-white flex items-center gap-2">
                <Settings className="w-4 h-4" />
                System Settings
              </Button>
            </div>
          </div>
        </header>

        <div className="space-y-6">
          {/* Equipment KPIs */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5" />
                Equipment Performance KPIs | పరికరాల పనితీరు KPIs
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
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="mt-2"
                    onClick={fetchBatches}
                  >
                    Retry
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-4 gap-4">
                  {equipmentKPIs.map((kpi, index) => (
                    <div key={index} className="p-4 bg-gradient-to-r from-blue-50 to-green-50 rounded-lg text-center">
                      <div className="text-2xl font-bold text-primary">{kpi.value}</div>
                      <p className="text-sm font-medium">{kpi.metric}</p>
                      <div className="flex justify-center items-center mt-2">
                        <span className={`text-xs font-semibold ${
                          kpi.status === 'good' ? 'text-green-600' : 
                          kpi.status === 'warning' ? 'text-orange-600' : 'text-red-600'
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

          {/* Equipment Overview */}
          <Card>
            <CardHeader>
              <CardTitle>Equipment Overview | పరికరాల సమీక్ష</CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin text-primary" />
                  <span className="ml-2 text-muted-foreground">Loading equipment...</span>
                </div>
              ) : (
                error ? (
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
                ) : equipmentList.length === 0 ? (
                  <div className="p-4 text-center text-muted-foreground">
                    <p>No equipment available.</p>
                    <p className="text-xs mt-2">Create batches in HarvestBot to see equipment here.</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {equipmentList.map((equipment) => (
                    <div key={equipment.id} className="p-4 border border-gray-200 rounded-lg">
                      <div className="flex justify-between items-start mb-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <h3 className="font-semibold text-lg">{equipment.name}</h3>
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(equipment.status)}`}>
                              {equipment.status}
                            </span>
                            <Badge variant="outline" className="text-xs">
                              {equipment.product}
                            </Badge>
                          </div>
                          <p className="text-sm text-blue-600 mb-2">{equipment.nameTelugu}</p>
                          <div className="grid grid-cols-3 gap-4 text-sm">
                            <div>
                              <p className="text-gray-600">Location</p>
                              <p className="font-semibold">{equipment.location}</p>
                            </div>
                            <div>
                              <p className="text-gray-600">Temperature</p>
                              <p className="font-semibold flex items-center gap-1">
                                <Thermometer className="w-3 h-3" />
                                {equipment.temperature}°C
                              </p>
                            </div>
                            <div>
                              <p className="text-gray-600">Batches</p>
                              <p className="font-semibold text-blue-600">
                                {`${equipment.activeBatchCount}/${equipment.batchCount} active`}
                              </p>
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="mb-2">
                            <p className="text-xs text-gray-600">Health Score</p>
                            <div className="flex items-center gap-2">
                              <Progress value={equipment.health} className="w-20 h-2" />
                              <span className="text-sm font-semibold">{equipment.health}%</span>
                            </div>
                          </div>
                          <div className="mb-2">
                            <p className="text-xs text-gray-600">Utilization</p>
                            <div className="flex items-center gap-2">
                              <Progress value={equipment.utilization} className="w-20 h-2" />
                              <span className="text-sm font-semibold">{equipment.utilization}%</span>
                            </div>
                          </div>
                          <div>
                            <p className="text-xs text-gray-600">Efficiency</p>
                            <div className="flex items-center gap-2">
                              <Progress value={equipment.efficiency} className="w-20 h-2" />
                              <span className="text-sm font-semibold">{equipment.efficiency}%</span>
                            </div>
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex justify-end gap-2 mt-4">
                        <Button size="sm" variant="outline">
                          <Settings className="w-3 h-3 mr-1" />
                          Configure
                        </Button>
                        <Button size="sm" variant="outline">
                          <Activity className="w-3 h-3 mr-1" />
                          Monitor
                        </Button>
                        <Button size="sm" variant="outline">
                          <Wrench className="w-3 h-3 mr-1" />
                          Maintenance
                        </Button>
                      </div>
                    </div>
                    ))}
                  </div>
                )
              )}
            </CardContent>
          </Card>

          {/* Equipment Alerts & Notifications */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5" />
                Alerts & Notifications | హెచ్చరికలు మరియు నోటిఫికేషన్లు
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin text-primary" />
                  <span className="ml-2 text-muted-foreground">Loading alerts...</span>
                </div>
              ) : error ? (
                <div className="p-4 border border-destructive rounded-lg text-destructive text-sm">
                  {error}
                </div>
              ) : (
                <div className="space-y-3">
                  {(() => {
                    const examinedBatches = batches.filter(b => b.status === 'examined');
                    const maintenanceEquipment = equipmentList.filter(eq => eq.status === 'Maintenance');
                    const lowHealthEquipment = equipmentList.filter(eq => eq.health < 70);
                    const completedBatches = batches.filter(b => b.status === 'completed');
                    const highEfficiencyEquipment = equipmentList.filter(eq => eq.efficiency > 90 && eq.status === 'Operating');
                    
                    const alerts: JSX.Element[] = [];
                    
                    if (examinedBatches.length > 0) {
                      alerts.push(
                        <div key="examined" className="flex items-center gap-3 p-3 bg-orange-50 border border-orange-200 rounded-lg">
                          <AlertTriangle className="w-5 h-5 text-orange-600" />
                          <div>
                            <p className="font-semibold text-orange-800">Batches Awaiting Processing</p>
                            <p className="text-sm text-orange-600">
                              {examinedBatches.length} batch{examinedBatches.length > 1 ? 'es' : ''} examined and ready for processing
                            </p>
                          </div>
                        </div>
                      );
                    }
                    
                    maintenanceEquipment.forEach((eq, idx) => {
                      alerts.push(
                        <div key={`maintenance-${idx}`} className="flex items-center gap-3 p-3 bg-orange-50 border border-orange-200 rounded-lg">
                          <AlertTriangle className="w-5 h-5 text-orange-600" />
                          <div>
                            <p className="font-semibold text-orange-800">Scheduled Maintenance Due</p>
                            <p className="text-sm text-orange-600">
                              {eq.name} requires maintenance ({eq.batchCount} batches pending)
                            </p>
                          </div>
                        </div>
                      );
                    });
                    
                    lowHealthEquipment.forEach((eq, idx) => {
                      alerts.push(
                        <div key={`health-${idx}`} className="flex items-center gap-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                          <AlertTriangle className="w-5 h-5 text-red-600" />
                          <div>
                            <p className="font-semibold text-red-800">Low Health Score</p>
                            <p className="text-sm text-red-600">
                              {eq.name} health is at {eq.health}% - requires attention
                            </p>
                          </div>
                        </div>
                      );
                    });
                    
                    if (completedBatches.length > 0) {
                      alerts.push(
                        <div key="completed" className="flex items-center gap-3 p-3 bg-green-50 border border-green-200 rounded-lg">
                          <CheckCircle className="w-5 h-5 text-green-600" />
                          <div>
                            <p className="font-semibold text-green-800">Production Completed</p>
                            <p className="text-sm text-green-600">
                              {completedBatches.length} batch{completedBatches.length > 1 ? 'es' : ''} completed successfully
                            </p>
                          </div>
                        </div>
                      );
                    }
                    
                    if (highEfficiencyEquipment.length > 0) {
                      alerts.push(
                        <div key="performance" className="flex items-center gap-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                          <Clock className="w-5 h-5 text-blue-600" />
                          <div>
                            <p className="font-semibold text-blue-800">Performance Optimization</p>
                            <p className="text-sm text-blue-600">
                              {highEfficiencyEquipment[0].name} efficiency at {highEfficiencyEquipment[0].efficiency}% - excellent performance
                            </p>
                          </div>
                        </div>
                      );
                    }
                    
                    if (alerts.length === 0) {
                      alerts.push(
                        <div key="no-alerts" className="flex items-center gap-3 p-3 bg-gray-50 border border-gray-200 rounded-lg">
                          <CheckCircle className="w-5 h-5 text-gray-600" />
                          <div>
                            <p className="font-semibold text-gray-800">All Systems Operational</p>
                            <p className="text-sm text-gray-600">No alerts or notifications at this time</p>
                          </div>
                        </div>
                      );
                    }
                    
                    return alerts;
                  })()}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
      <AgriAIPilotSidePeek 
        agentType="Equipment Expert"
        agentName="Equipment Management AI"
        agentNameTelugu="ఎక్విప్‌మెంట్ మేనేజ్‌మెంట్ AI"
        services={[
          { title: "Predictive Maintenance", titleTelugu: "ప్రిడిక్టివ్ మెయింటెనెన్స్", description: "AI-powered equipment failure prediction", descriptionTelugu: "AI-ఆధారిత పరికరాల వైఫల్యం అంచనా", duration: "30 min", price: "₹450", icon: Wrench, available: true },
          { title: "Performance Monitoring", titleTelugu: "పనితీరు మానిటరింగ్", description: "Real-time equipment efficiency tracking", descriptionTelugu: "రియల్ టైమ్ పరికరాల సామర్థ్య ట్రాకింగ్", duration: "25 min", price: "₹350", icon: BarChart3, available: true },
          { title: "Energy Optimization", titleTelugu: "శక్తి ఆప్టిమైజేషన్", description: "Reduce energy consumption across equipment", descriptionTelugu: "పరికరాలలో శక్తి వినియోగాన్ని తగ్గించండి", duration: "40 min", price: "₹500", icon: Zap, available: true },
          { title: "Maintenance Scheduling", titleTelugu: "మెయింటెనెన్స్ షెడ్యూలింగ్", description: "Optimize maintenance schedules", descriptionTelugu: "మెయింటెనెన్స్ షెడ్యూల్‌లను ఆప్టిమైజ్ చేయండి", duration: "35 min", price: "₹400", icon: Calendar, available: true }
        ]}
      />
      
      {/* Chat Agent */}
      <AgriChatAgent />
    </div>
  );
};

export default EquipmentManagement;