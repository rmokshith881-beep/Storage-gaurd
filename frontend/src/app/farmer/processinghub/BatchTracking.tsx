import { Button } from "../ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Badge } from "../ui/badge";
import { Progress } from "../ui/progress";
import { ArrowLeft, Package, QrCode, MapPin, Clock, Truck, Eye, Download, Filter, TrendingUp, Search, Microscope, Loader2 } from "lucide-react";
import { useState, useEffect } from "react";
import AgriAIPilotSidePeek from "../AgriAIPilotSidePeek";
import AgriChatAgent from "../AgriChatAgent";

interface BatchTrackingProps {
  onBackToProcessingHub?: () => void;
}

interface Batch {
  id: string;
  batch_code: string | null;
  status: string;
  plot_id: string | null;
  farmer_id: string | null;
  farmer_name: string | null;
  plot_name: string | null;
  metadata_json: any;
  created_at: string;
}

const BatchTracking = ({ onBackToProcessingHub }: BatchTrackingProps = {}) => {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [selectedBatch, setSelectedBatch] = useState<string | null>(null);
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
      // Don't filter by status - let backend return all examined and processing batches by default
      const response = await fetch(`${API_BASE_URL}/api/processing-hub/batches`);
      
      if (!response.ok) {
        throw new Error(`Failed to fetch batches: ${response.statusText}`);
      }
      
      const data = await response.json();
      setBatches(data);
      
      // Auto-select first batch if available
      if (data.length > 0 && !selectedBatch) {
        setSelectedBatch(data[0].id);
      }
    } catch (err) {
      console.error('Error fetching batches:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch batches');
    } finally {
      setLoading(false);
    }
  };

  // Helper function to get status display name
  const getStatusDisplay = (status: string) => {
    const statusMap: Record<string, string> = {
      'examined': 'Examined',
      'in_processing': 'In Processing',
      'processing': 'Processing',
      'ready_for_packaging': 'Ready for Packaging',
      'packaged': 'Packaged',
      'completed': 'Completed'
    };
    return statusMap[status] || status;
  };

  // Helper function to get progress based on status
  const getProgress = (status: string) => {
    const progressMap: Record<string, number> = {
      'examined': 20,
      'in_processing': 50,
      'processing': 65,
      'ready_for_packaging': 90,
      'packaged': 95,
      'completed': 100
    };
    return progressMap[status] || 0;
  };

  // Helper function to get stage name
  const getStage = (status: string) => {
    const stageMap: Record<string, string> = {
      'examined': 'Quality Check',
      'in_processing': 'Processing',
      'processing': 'Milling',
      'ready_for_packaging': 'Quality Check',
      'packaged': 'Packaged',
      'completed': 'Completed'
    };
    return stageMap[status] || 'Pending';
  };

  // Get processing timeline from batch metadata or generate from status
  const getProcessingTimeline = (batch: Batch | undefined) => {
    if (!batch) return [];
    
    // If timeline exists in metadata, use it
    if (batch.metadata_json?.processing_timeline && Array.isArray(batch.metadata_json.processing_timeline)) {
      return batch.metadata_json.processing_timeline;
    }
    
    // Otherwise, generate timeline based on batch status and metadata
    const timeline = [];
    const createdDate = new Date(batch.created_at);
    
    // Always show batch creation
    timeline.push({
      timestamp: createdDate.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' }),
      stage: "Batch Created",
      location: batch.metadata_json?.location || "Processing Hub",
      status: "Completed",
      details: `Batch ${batch.batch_code} created with status: ${getStatusDisplay(batch.status)}`
    });
    
    // Add stages based on current status
    if (batch.status === 'examined') {
      timeline.push({
        timestamp: "Pending",
        stage: "Quality Testing",
        location: batch.metadata_json?.location || "QC Lab",
        status: "Pending",
        details: "Quality parameters testing pending"
      });
    }
    
    if (batch.status === 'in_processing' || batch.status === 'processing') {
      timeline.push({
        timestamp: createdDate.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' }),
        stage: "Processing Started",
        location: batch.metadata_json?.location || "Processing Unit",
        status: "In Progress",
        details: `Processing ${batch.metadata_json?.product || 'batch'} in ${batch.metadata_json?.current_stage || 'processing'} stage`
      });
    }
    
    if (batch.status === 'ready_for_packaging') {
      timeline.push({
        timestamp: "Pending",
        stage: "Packaging",
        location: batch.metadata_json?.location || "Packaging Unit",
        status: "Pending",
        details: "Ready for final packaging"
      });
    }
    
    if (batch.status === 'completed') {
      timeline.push({
        timestamp: batch.metadata_json?.expected_completion ? new Date(batch.metadata_json.expected_completion).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : "Completed",
        stage: "Completed",
        location: batch.metadata_json?.location || "Warehouse",
        status: "Completed",
        details: "Batch processing completed successfully"
      });
    }
    
    return timeline;
  };

  // Get quality parameters from batch metadata or use defaults
  const getQualityMetrics = (batch: Batch | undefined) => {
    if (!batch?.metadata_json?.quality_parameters) {
      // Return empty array if no quality parameters are set
      return [];
    }
    
    const qualityParams = batch.metadata_json.quality_parameters;
    const defaultStandards: Record<string, string> = {
      "Moisture Content": "≤14%",
      "Broken Grains": "≤5%",
      "Foreign Matter": "≤1%",
      "Protein Content": "≥6%"
    };
    
    return Object.entries(qualityParams).map(([parameter, data]: [string, any]) => {
      const value = typeof data === 'object' ? data.value : data;
      const standard = typeof data === 'object' ? data.standard : defaultStandards[parameter] || "N/A";
      const status = typeof data === 'object' ? data.status : "Pass";
      
      return {
        parameter,
        value: String(value),
        standard,
        status
      };
    });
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
              📦 Batch Tracking & Traceability | బ్యాచ్ ట్రాకింగ్
            </h1>
            <div className="flex items-center justify-end gap-2 flex-wrap">
              <Button variant="outline" className="flex items-center gap-2" onClick={fetchBatches}>
                <Filter className="w-4 h-4" />
                Refresh
              </Button>
              <Button variant="outline" className="flex items-center gap-2">
                <Download className="w-4 h-4" />
                Export Report
              </Button>
            </div>
          </div>
        </header>

        <div className="grid grid-cols-12 gap-6 h-[calc(100vh-200px)]">
          {/* Batch List */}
          <div className="col-span-4 flex flex-col min-h-0">
            <Card className="flex flex-col h-full overflow-hidden">
              <CardHeader className="flex-shrink-0 border-b">
                <CardTitle>Active Batches | చురుకు బ్యాచ్‌లు</CardTitle>
              </CardHeader>
              <CardContent className="flex-1 overflow-y-auto space-y-3 pr-2 min-h-0" style={{ maxHeight: '100%' }}>
                {loading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-6 h-6 animate-spin text-primary" />
                    <span className="ml-2 text-muted-foreground">Loading batches...</span>
                  </div>
                ) : error ? (
                  <div className="p-4 border border-destructive rounded-lg">
                    <p className="text-sm text-destructive">{error}</p>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="mt-2"
                      onClick={fetchBatches}
                    >
                      Retry
                    </Button>
                  </div>
                ) : batches.length === 0 ? (
                  <div className="p-4 text-center text-muted-foreground">
                    <p>No examined batches available for processing.</p>
                  </div>
                ) : (
                  batches.map((batch) => (
                    <div 
                      key={batch.id}
                      className={`p-4 border rounded-lg cursor-pointer transition-all hover:shadow-md ${
                        selectedBatch === batch.id ? 'border-primary bg-primary/5' : 'border-border'
                      }`}
                      onClick={() => setSelectedBatch(batch.id)}
                    >
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <h3 className="font-semibold">{batch.batch_code || batch.id.substring(0, 8)}</h3>
                          {batch.metadata_json?.product && (
                            <p className="text-sm text-muted-foreground font-medium">{batch.metadata_json.product}</p>
                          )}
                          {batch.farmer_name && (
                            <p className="text-xs text-muted-foreground">{batch.farmer_name}</p>
                          )}
                          {batch.plot_name && (
                            <p className="text-xs text-accent">{batch.plot_name}</p>
                          )}
                        </div>
                        <Badge variant={
                          batch.status === 'completed' ? 'default' : 
                          batch.status === 'in_processing' || batch.status === 'processing' ? 'secondary' : 'outline'
                        }>
                          {getStatusDisplay(batch.status)}
                        </Badge>
                      </div>
                      <div className="space-y-1 text-xs text-muted-foreground">
                        {batch.metadata_json?.quantity && (
                          <p>Quantity: {batch.metadata_json.quantity}</p>
                        )}
                        <p>Stage: {getStage(batch.status)}</p>
                        <Progress value={getProgress(batch.status)} className="h-1" />
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          {/* Batch Details */}
          <div className="col-span-8 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto space-y-6 pr-2">
            {selectedBatch && (() => {
              const batch = batches.find(b => b.id === selectedBatch);
              return batch ? (
                <>
                  {/* Batch Overview */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center justify-between">
                        <span className="flex items-center gap-2">
                          <Package className="w-5 h-5" />
                          Batch Details - {batch.batch_code || batch.id.substring(0, 8)}
                        </span>
                        <Button variant="outline" size="sm" className="flex items-center gap-2">
                          <QrCode className="w-4 h-4" />
                          Generate QR Code
                        </Button>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-3 gap-6">
                        <div className="space-y-4">
                          {batch.metadata_json?.product && (
                            <div>
                              <p className="text-sm text-muted-foreground">Product</p>
                              <p className="font-semibold">{batch.metadata_json.product}</p>
                            </div>
                          )}
                          {batch.metadata_json?.quantity && (
                            <div>
                              <p className="text-sm text-muted-foreground">Quantity</p>
                              <p className="font-semibold">{batch.metadata_json.quantity}</p>
                            </div>
                          )}
                          {batch.metadata_json?.quality_grade && (
                            <div>
                              <p className="text-sm text-muted-foreground">Quality Grade</p>
                              <Badge variant="default">{batch.metadata_json.quality_grade}</Badge>
                            </div>
                          )}
                        </div>
                        <div className="space-y-4">
                          {batch.metadata_json?.farm_source && (
                            <div>
                              <p className="text-sm text-muted-foreground">Farm Source</p>
                              <p className="font-semibold">{batch.metadata_json.farm_source}</p>
                            </div>
                          )}
                          <div>
                            <p className="text-sm text-muted-foreground">Current Stage</p>
                            <p className="font-semibold">{getStage(batch.status)}</p>
                          </div>
                          {batch.metadata_json?.location && (
                            <div>
                              <p className="text-sm text-muted-foreground">Location</p>
                              <p className="font-semibold flex items-center gap-1">
                                <MapPin className="w-3 h-3" />
                                {batch.metadata_json.location}
                              </p>
                            </div>
                          )}
                        </div>
                        <div className="space-y-4">
                          <div>
                            <p className="text-sm text-muted-foreground">Progress</p>
                            <div className="flex items-center gap-2">
                              <Progress value={getProgress(batch.status)} className="flex-1" />
                              <span className="text-sm font-semibold">{getProgress(batch.status)}%</span>
                            </div>
                          </div>
                          {batch.metadata_json?.expected_completion && (
                            <div>
                              <p className="text-sm text-muted-foreground">Expected Completion</p>
                              <p className="font-semibold flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {new Date(batch.metadata_json.expected_completion).toLocaleDateString()}
                              </p>
                            </div>
                          )}
                          <div>
                            <p className="text-sm text-muted-foreground">Status</p>
                            <Badge variant={
                              batch.status === 'completed' ? 'default' : 
                              batch.status === 'in_processing' || batch.status === 'processing' ? 'secondary' : 'outline'
                            }>
                              {getStatusDisplay(batch.status)}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                {/* Tracking History */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Truck className="w-5 h-5" />
                      Processing Timeline | ప్రాసెసింగ్ కాలక్రమం
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {getProcessingTimeline(batch).map((event: any, index: number) => (
                        <div key={index} className="flex items-start gap-4 pb-4 border-b border-border last:border-b-0">
                          <div className={`w-3 h-3 rounded-full mt-1 ${
                            event.status === 'Completed' ? 'bg-success' :
                            event.status === 'In Progress' ? 'bg-warning animate-pulse' :
                            'bg-muted'
                          }`} />
                          <div className="flex-1">
                            <div className="flex justify-between items-start mb-2">
                              <div>
                                <h4 className="font-semibold">{event.stage}</h4>
                                <p className="text-sm text-muted-foreground">{event.timestamp}</p>
                              </div>
                              <div className="text-right">
                                <Badge variant={
                                  event.status === 'Completed' ? 'default' :
                                  event.status === 'In Progress' ? 'secondary' :
                                  'outline'
                                }>
                                  {event.status}
                                </Badge>
                                <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                                  <MapPin className="w-3 h-3" />
                                  {event.location}
                                </p>
                              </div>
                            </div>
                            <p className="text-sm">{event.details}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* Quality Metrics */}
                {(() => {
                  const qualityMetrics = getQualityMetrics(batch);
                  if (qualityMetrics.length === 0) {
                    return (
                      <Card>
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2">
                            <Eye className="w-5 h-5" />
                            Quality Parameters | నాణ్యత పరామితులు
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="p-4 text-center text-muted-foreground">
                            <p>No quality parameters available for this batch.</p>
                            <p className="text-xs mt-2">Quality parameters can be added during batch examination or quality testing.</p>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  }
                  
                  return (
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <Eye className="w-5 h-5" />
                          Quality Parameters | నాణ్యత పరామితులు
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="grid grid-cols-2 gap-4">
                          {qualityMetrics.map((metric, index) => (
                            <div key={index} className="p-4 border border-border rounded-lg">
                              <div className="flex justify-between items-center mb-2">
                                <h4 className="font-semibold">{metric.parameter}</h4>
                                <Badge variant={metric.status === 'Pass' ? 'default' : 'destructive'}>
                                  {metric.status}
                                </Badge>
                              </div>
                              <div className="flex justify-between text-sm">
                                <span>Actual: <strong>{metric.value}</strong></span>
                                <span>Standard: <strong>{metric.standard}</strong></span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })()}
                </>
              ) : (
                <Card>
                  <CardContent className="py-8 text-center text-muted-foreground">
                    <p>Select a batch to view details</p>
                  </CardContent>
                </Card>
              );
            })()}
            </div>
          </div>
        </div>
      </div>
      <AgriAIPilotSidePeek 
        agentType="Batch Expert"
        agentName="Batch Tracking AI"
        agentNameTelugu="బ్యాచ్ ట్రాకింగ్ AI"
        services={[
          { title: "Batch Quality Analysis", titleTelugu: "బ్యాచ్ నాణ్యత విశ్లేషణ", description: "AI-powered quality parameter monitoring", descriptionTelugu: "AI ఆధారిత నాణ్యత పరామితుల పర్యవేక్షణ", duration: "15 min", price: "₹200", icon: Microscope, available: true },
          { title: "Production Timeline Optimization", titleTelugu: "ఉత్పాదన కాలక్రమం ఆప్టిమైజేషన్", description: "Optimize batch processing schedules", descriptionTelugu: "బ్యాచ్ ప్రాసెసింగ్ షెడ్యూల్‌లను ఆప్టిమైజ్ చేయండి", duration: "30 min", price: "₹400", icon: Clock, available: true },
          { title: "Yield Prediction", titleTelugu: "దిగుబడి అంచనా", description: "Predict batch output based on inputs", descriptionTelugu: "ఇన్‌పుట్‌ల ఆధారంగా బ్యాచ్ అవుట్‌పుట్‌ను అంచనా వేయండి", duration: "20 min", price: "₹300", icon: TrendingUp, available: true },
          { title: "Defect Detection", titleTelugu: "లోపం గుర్తింపు", description: "Early detection of quality issues", descriptionTelugu: "నాణ్యత సమస్యల ముందస్తు గుర్తింపు", duration: "25 min", price: "₹350", icon: Search, available: true }
        ]}
      />
      <AgriChatAgent />
    </div>
  );
};

export default BatchTracking;