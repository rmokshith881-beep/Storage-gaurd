'use client';

import { Button } from "../ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Badge } from "../ui/badge";
import { Progress } from "../ui/progress";
import { ArrowLeft, Plus, TestTube, QrCode, Clock, MapPin, User, FileText, Target, BarChart3, TrendingUp } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useCallback } from "react";
import dynamic from 'next/dynamic';
import AgriChatAgent from "../AgriChatAgent";
import AgriAIPilotSidePeek from "../AgriAIPilotSidePeek";
import CreateSampleDialog from "./CreateSampleDialog";
import { fetchSamples, fetchSampleAnalytics } from "@/lib/api/qa";

// Dynamic imports for Recharts to prevent SSR issues
const _BarChart = dynamic(() => import('recharts').then((mod) => ({ default: mod.BarChart })), { ssr: false });
const _Bar = dynamic(() => import('recharts').then((mod) => ({ default: mod.Bar })), { ssr: false });
const _XAxis = dynamic(() => import('recharts').then((mod) => ({ default: mod.XAxis })), { ssr: false });
const _YAxis = dynamic(() => import('recharts').then((mod) => ({ default: mod.YAxis })), { ssr: false });
const _CartesianGrid = dynamic(() => import('recharts').then((mod) => ({ default: mod.CartesianGrid })), { ssr: false });
const _Tooltip = dynamic(() => import('recharts').then((mod) => ({ default: mod.Tooltip })), { ssr: false });
const _ResponsiveContainer = dynamic(() => import('recharts').then((mod) => ({ default: mod.ResponsiveContainer })), { ssr: false });
const _PieChart = dynamic(() => import('recharts').then((mod) => ({ default: mod.PieChart })), { ssr: false });
const _Pie = dynamic(() => import('recharts').then((mod) => ({ default: mod.Pie })), { ssr: false });
const _Cell = dynamic(() => import('recharts').then((mod) => ({ default: mod.Cell })), { ssr: false });

interface SampleManagementProps {
  onNavigateBack?: () => void;
}

const SampleManagement = ({ onNavigateBack }: SampleManagementProps) => {
  const router = useRouter();
  const [selectedTab, setSelectedTab] = useState("all");
  const [samples, setSamples] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<any | null>(null);
  const [loadingSamples, setLoadingSamples] = useState(false);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);
  const [errorSamples, setErrorSamples] = useState<string | null>(null);
  const [errorAnalytics, setErrorAnalytics] = useState<string | null>(null);
  const [showCreateDialog, setShowCreateDialog] = useState(false);

  const loadSamples = useCallback(async () => {
    setLoadingSamples(true);
    setErrorSamples(null);
    try {
      const data = await fetchSamples({ page: 1, size: 50 });
      setSamples(Array.isArray(data.samples) ? data.samples : []);
    } catch (e: any) {
      setErrorSamples(e?.message || "Failed to load samples");
      setSamples([]); // No hardcoded fallback
    } finally {
      setLoadingSamples(false);
    }
  }, [fetchSamples]);

  const loadAnalytics = useCallback(async () => {
    setLoadingAnalytics(true);
    setErrorAnalytics(null);
    try {
      const data = await fetchSampleAnalytics({ days: 30 });
      setAnalytics(data);
    } catch (e: any) {
      setErrorAnalytics(e?.message || "Failed to load analytics");
      setAnalytics(null);
    } finally {
      setLoadingAnalytics(false);
    }
  }, [fetchSampleAnalytics]);

  useEffect(() => {
    loadSamples();
    loadAnalytics();
  }, [loadSamples, loadAnalytics]);

  const handleCreateSuccess = () => {
    loadSamples();
    loadAnalytics();
  };

  const filteredSamples = samples.filter(sample => {
    const status = (sample.status || '').toLowerCase();
    if (selectedTab === 'pending') return status.includes('pending') || status.includes('collected');
    if (selectedTab === 'testing') return status.includes('testing') || status.includes('in_testing');
    if (selectedTab === 'completed') return status.includes('complete') || status.includes('report');
    return true; // 'all'
  });

  const handleNavigateBack = () => {
    if (onNavigateBack) {
      onNavigateBack();
    } else {
      router.push('/farmer/qualityassurance');
    }
  };

  return (
    <div className="grid grid-cols-8 min-h-screen bg-gradient-to-br from-white-50 to-white-100">
      {/* <AgriAgentsSidebar /> */}
      
      <div className="col-span-12 lg:col-span-10 xl:col-span-9">
        <div className="max-w-7xl mx-auto p-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
              <Button onClick={handleNavigateBack} variant="outline" className="flex items-center gap-2">
                <ArrowLeft className="w-4 h-4" />
                Back to Quality Assurance
              </Button>
              <h1 className="text-3xl font-bold text-primary flex items-center gap-2">
                🧪 Sample Management | నమూనా నిర్వహణ
              </h1>
            </div>
            <Button 
              onClick={() => setShowCreateDialog(true)}
              className="agri-button-primary flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Register New Sample
            </Button>
          </div>

          <div className="space-y-6">
            {/* Sample Statistics */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5" />
                  Sample Management Dashboard | నమూనా నిర్వహణ డ్యాష్‌బోర్డ్
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {loadingAnalytics && (
                    <div className="col-span-4 text-center text-sm text-gray-500">Loading analytics...</div>
                  )}
                  {!loadingAnalytics && analytics && analytics.samples_by_status && Object.entries(analytics.samples_by_status).map(([k,v]: [string, any]) => (
                    <div key={k} className="p-4 bg-gradient-to-r from-green-50 to-blue-50 rounded-lg text-center border border-green-200">
                      <div className="text-2xl font-bold text-blue-600">{v}</div>
                      <p className="text-sm font-medium text-gray-700">{k}</p>
                    </div>
                  ))}
                  {!loadingAnalytics && analytics && analytics.metrics && Object.entries(analytics.metrics).map(([k,v]: [string, any]) => (
                    <div key={k} className="p-4 bg-gradient-to-r from-green-50 to-blue-50 rounded-lg text-center border border-green-200">
                      <div className="text-2xl font-bold text-blue-600">{typeof v === 'number' ? v : String(v)}</div>
                      <p className="text-sm font-medium text-gray-700">{k}</p>
                    </div>
                  ))}
                  {!loadingAnalytics && !analytics && !errorAnalytics && (
                    <div className="col-span-4 text-center text-sm text-gray-500">No analytics data</div>
                  )}
                  {errorAnalytics && (
                    <div className="col-span-4 text-center text-sm text-red-600">{errorAnalytics}</div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Sample List with Tabs */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <TestTube className="w-5 h-5" />
                    Sample Registry | నమూనా రిజిస్ట్రీ
                  </span>
                  <div className="flex gap-2">
                    <Button variant={selectedTab === 'all' ? 'default' : 'outline'} size="sm" onClick={() => setSelectedTab('all')}>All</Button>
                    <Button variant={selectedTab === 'pending' ? 'default' : 'outline'} size="sm" onClick={() => setSelectedTab('pending')}>Pending</Button>
                    <Button variant={selectedTab === 'testing' ? 'default' : 'outline'} size="sm" onClick={() => setSelectedTab('testing')}>Testing</Button>
                    <Button variant={selectedTab === 'completed' ? 'default' : 'outline'} size="sm" onClick={() => setSelectedTab('completed')}>Completed</Button>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {loadingSamples && (
                    <div className="text-sm text-gray-500">Loading samples...</div>
                  )}
                  {errorSamples && (
                    <div className="text-sm text-red-600">{errorSamples}</div>
                  )}
                  {!loadingSamples && !errorSamples && filteredSamples.length === 0 && (
                    <div className="text-sm text-gray-500">No samples found</div>
                  )}
                  {!loadingSamples && !errorSamples && filteredSamples.map((sample) => (
                    <div key={sample.id} className="p-4 border border-gray-200 rounded-lg bg-white shadow-sm">
                      <div className="flex justify-between items-start mb-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <h3 className="font-semibold text-lg text-gray-900">{sample.sample_number || sample.id}</h3>
                            {sample.sample_type && (
                              <Badge variant="default">{sample.sample_type}</Badge>
                            )}
                            {sample.priority && (
                              <Badge variant="secondary">{sample.priority}</Badge>
                            )}
                          </div>
                          {sample.batch_id && (
                            <p className="text-sm text-gray-600 mb-1">Batch: {sample.batch_id}</p>
                          )}
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs text-gray-500">
                            <div className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              <span>Collected: {sample.collection_date || '—'}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <User className="w-3 h-3" />
                              <span>{sample.collected_by || '—'}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <MapPin className="w-3 h-3" />
                              <span>{sample.location || '—'}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              <span>Due: {sample.due_date || '—'}</span>
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          {sample.status && (
                            <Badge variant="outline">{sample.status}</Badge>
                          )}
                          <div className="mt-2">
                            <p className="text-xs text-gray-500 mb-1">Test Progress</p>
                            <div className="flex items-center gap-2">
                              {(() => {
                                const completed = sample.tests?.filter((t: any) => (t.status || '').toLowerCase().includes('complete')).length || 0;
                                const total = sample.tests?.length || 0;
                                const pct = total > 0 ? (completed / total) * 100 : 0;
                                return (
                                  <>
                                    <Progress value={pct} className="w-20 h-2" />
                                    <span className="text-xs font-semibold text-gray-700">{completed}/{total}</span>
                                  </>
                                );
                              })()}
                            </div>
                          </div>
                        </div>
                      </div>
                      
                      {/* Tests List */}
                      {Array.isArray(sample.tests) && sample.tests.length > 0 && (
                        <div className="mt-3 p-3 bg-gray-50 rounded border border-gray-100">
                          <p className="text-xs font-semibold text-gray-600 mb-2">Tests:</p>
                          <div className="flex flex-wrap gap-2">
                            {sample.tests.map((test: any, index: number) => (
                              <span key={index} className="px-2 py-1 bg-white text-xs rounded border border-gray-200 text-gray-700">
                                {test.test_type || test.test_name || 'Unnamed Test'}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      <div className="flex gap-2 mt-3">
                        <Button size="sm" variant="outline" className="flex items-center gap-1 border-gray-200 text-gray-700 hover:bg-gray-50">
                          <QrCode className="w-3 h-3" />
                          Track Sample
                        </Button>
                        <Button size="sm" variant="outline" className="flex items-center gap-1 border-gray-200 text-gray-700 hover:bg-gray-50">
                          <FileText className="w-3 h-3" />
                          View Report
                        </Button>
                        <Button size="sm" className="bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-1">
                          <TestTube className="w-3 h-3" />
                          Test Details
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
      
      {/* Right Sidebar */}
      <AgriAIPilotSidePeek 
        agentType="Sample Expert"
        agentName="Sample Management AI"
        agentNameTelugu="శాంపిల్ మేనేజ్‌మెంట్ AI"
        services={[
          { title: "Sample Collection Planning", titleTelugu: "శాంపిల్ కలెక్షన్ ప్రణాళిక", description: "Optimize sample collection schedules", descriptionTelugu: "శాంపిల్ సేకరణ షెడ్యూల్‌లను ఆప్టిమైజ్ చేయండి", duration: "25 min", price: "₹350", icon: FileText, available: true },
          { title: "Testing Protocol Selection", titleTelugu: "టెస్టింగ్ ప్రోటోకాల్ సెలెక్షన్", description: "Choose appropriate testing methods", descriptionTelugu: "తగిన పరీక్ష పద్ధతులను ఎంచుకోండి", duration: "30 min", price: "₹400", icon: Target, available: true },
          { title: "Result Analysis", titleTelugu: "రిజల్ట్ అనాలిసిస్", description: "AI-powered test result interpretation", descriptionTelugu: "AI-ఆధారిత పరీక్ష ఫలితాల వివరణ", duration: "35 min", price: "₹500", icon: BarChart3, available: true },
          { title: "Trend Identification", titleTelugu: "ట్రెండ్ గుర్తింపు", description: "Identify quality trends and patterns", descriptionTelugu: "నాణ్యత ట్రెండ్స్ మరియు నమూనాలను గుర్తించండి", duration: "40 min", price: "₹550", icon: TrendingUp, available: true }
        ]}
      />
      
      {/* Chat Agent */}
      <AgriChatAgent />
      
      {/* Create Sample Dialog */}
      <CreateSampleDialog 
        open={showCreateDialog}
        onOpenChange={setShowCreateDialog}
        onSuccess={handleCreateSuccess}
      />
    </div>
  );
};

export default SampleManagement;