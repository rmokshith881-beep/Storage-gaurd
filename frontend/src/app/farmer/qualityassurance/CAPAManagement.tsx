'use client';

import { Button } from "../ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Badge } from "../ui/badge";
import { Progress } from "../ui/progress";
import { ArrowLeft, Plus, Clock, Users, FileText, TrendingUp } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useEffect, useCallback } from "react";
import dynamic from "next/dynamic";
import AgriChatAgent from "../AgriChatAgent";
import AgriAIPilotSidePeek from "../AgriAIPilotSidePeek";
import { fetchCAPAs, fetchCAPAStats, CAPA, createCAPA } from "../../../lib/api/capa";
import CreateCAPADialog, { CreateCAPAFormData } from "./CreateCAPADialog";

// Dynamic imports for Recharts to avoid SSR issues
const _BarChart = dynamic(() => import('recharts').then(mod => ({ default: mod.BarChart })), { ssr: false });
const _Bar = dynamic(() => import('recharts').then(mod => ({ default: mod.Bar })), { ssr: false });
const _XAxis = dynamic(() => import('recharts').then(mod => ({ default: mod.XAxis })), { ssr: false });
const _YAxis = dynamic(() => import('recharts').then(mod => ({ default: mod.YAxis })), { ssr: false });
const _CartesianGrid = dynamic(() => import('recharts').then(mod => ({ default: mod.CartesianGrid })), { ssr: false });
const _Tooltip = dynamic(() => import('recharts').then(mod => ({ default: mod.Tooltip })), { ssr: false });
const _ResponsiveContainer = dynamic(() => import('recharts').then(mod => ({ default: mod.ResponsiveContainer })), { ssr: false });

interface CAPAManagementProps {
  onBackToQualityAssurance?: () => void;
}

const CAPAManagement = ({ onBackToQualityAssurance }: CAPAManagementProps = {}) => {
  const router = useRouter();
  const [selectedTab, setSelectedTab] = useState("open");
  const [capas, setCapas] = useState<CAPA[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCAPAs, setTotalCAPAs] = useState(0);
  const pageSize = 50; // Items per page

  const loadCAPAs = useCallback(async (page: number = 1) => {
    setLoading(true);
    setError(null);
    try {
      const [capaRes, statsRes] = await Promise.all([
        fetchCAPAs({ page, size: pageSize }),
        fetchCAPAStats()
      ]);
      setCapas(capaRes.items || []);
      setTotalPages(capaRes.pages || 1);
      setTotalCAPAs(capaRes.total || 0);
      setCurrentPage(page);
      setStats(statsRes);
    } catch (e: any) {
      setError(e?.message || 'Failed to load CAPA data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCAPAs(currentPage);
  }, []);

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) {
      loadCAPAs(newPage);
    }
  };

  const capaStats = stats ? [
    { metric: "Total CAPAs", value: stats.total || 0, trend: "", status: "neutral" },
    { metric: "Overdue CAPAs", value: stats.overdue_count || 0, trend: "", status: stats.overdue_count > 0 ? "warning" : "good" },
    { metric: "Avg Resolution Time", value: stats.avg_resolution_days ? `${stats.avg_resolution_days} days` : "N/A", trend: "", status: "neutral" },
    { metric: "Effectiveness Rate", value: stats.effectiveness_rate ? `${stats.effectiveness_rate}%` : "N/A", trend: "", status: "good" }
  ] : [];

  const filteredCAPAs = capas.filter(item => {
    const status = (item.status || '').toLowerCase();
    if (selectedTab === "open") return status !== "completed" && status !== "closed";
    if (selectedTab === "completed") return status === "completed" || status === "closed";
    return true;
  });

  const openCount = capas.filter(c => (c.status || '').toLowerCase() !== "completed" && (c.status || '').toLowerCase() !== "closed").length;
  const completedCount = capas.filter(c => (c.status || '').toLowerCase() === "completed" || (c.status || '').toLowerCase() === "closed").length;

  const handleBackToQualityAssurance = () => {
    if (onBackToQualityAssurance) {
      onBackToQualityAssurance();
    } else {
      router.push('/farmer/qualityassurance');
    }
  };

  const handleCreateCAPA = async (formData: CreateCAPAFormData) => {
    try {
      console.log('Creating CAPA with data:', formData);
      const result = await createCAPA(formData);
      console.log('CAPA created:', result);
      
      // Show success message (you can use a toast library here)
      alert('CAPA created successfully!');
      
      // Reload CAPAs after successful creation (go to first page)
      await loadCAPAs(1);
    } catch (error: any) {
      console.error('Failed to create CAPA:', error);
      console.error('Error details:', error?.response?.data);
      throw error; // Let the dialog handle the error display
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-sky-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Header */}
        <header className="bg-white shadow-soft border rounded-xl p-3 sm:p-4 mb-6">
          <div className="sm:grid sm:grid-cols-[auto,1fr,auto] sm:items-center gap-3 flex flex-col">
            <div className="flex items-center gap-2 sm:gap-4">
              <Button onClick={handleBackToQualityAssurance} variant="outline" className="flex items-center gap-2 text-sm sm:text-base">
                <ArrowLeft className="w-4 h-4" />
                Back to Quality Assurance
              </Button>
            </div>
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-primary leading-tight sm:justify-self-center flex items-center gap-2">
              🔧 CAPA Management | సరిదిద్దుట చర్యల నిర్వహణ
            </h1>
            <div className="flex items-center justify-end gap-2 flex-wrap">
              <Button 
                onClick={() => setIsCreateDialogOpen(true)}
                className="bg-green-600 hover:bg-green-700 text-white flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                Create New CAPA
              </Button>
            </div>
          </div>
        </header>

        <div className="grid grid-cols-8 gap-6">
          {/* Main Content */}
          <div className="col-span-9 space-y-6">

            {/* CAPA Statistics */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5" />
                  CAPA Performance Metrics | CAPA పనితీరు సూచికలు
                </CardTitle>
              </CardHeader>
              <CardContent>
                {loading && <div className="text-sm text-gray-500">Loading CAPA statistics...</div>}
                {error && <div className="text-sm text-red-600">{error}</div>}
                {!loading && !error && capaStats.length === 0 && <div className="text-sm text-gray-500">No CAPA data available</div>}
                {!loading && !error && capaStats.length > 0 && (
                  <div className="grid grid-cols-4 gap-4">
                    {capaStats.map((stat, index) => (
                      <div key={index} className="p-4 bg-gradient-to-r from-blue-50 to-green-50 rounded-lg text-center">
                        <div className="text-2xl font-bold text-primary">{stat.value}</div>
                        <p className="text-sm font-medium">{stat.metric}</p>
                        {stat.trend && (
                          <div className="flex justify-center items-center mt-2">
                            <span className={`text-xs font-semibold ${
                              stat.status === 'good' || stat.status === 'improvement' ? 'text-green-600' : 
                              stat.status === 'warning' ? 'text-yellow-600' : 'text-gray-600'
                            }`}>
                              {stat.trend}
                            </span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* CAPA List with Tabs */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>CAPA Items | CAPA అంశలు</span>
                  <div className="flex gap-2">
                    <Button
                      variant={selectedTab === "open" ? "default" : "outline"}
                      size="sm"
                      onClick={() => setSelectedTab("open")}
                    >
                      Open ({openCount})
                    </Button>
                    <Button
                      variant={selectedTab === "completed" ? "default" : "outline"}
                      size="sm"
                      onClick={() => setSelectedTab("completed")}
                    >
                      Completed ({completedCount})
                    </Button>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {loading && <div className="text-sm text-gray-500">Loading CAPAs...</div>}
                {error && <div className="text-sm text-red-600">{error}</div>}
                {!loading && !error && filteredCAPAs.length === 0 && (
                  <div className="text-sm text-gray-500">No CAPAs found for this filter</div>
                )}
                {!loading && !error && filteredCAPAs.length > 0 && (
                  <div className="space-y-4">
                    {filteredCAPAs.map((capa) => (
                      <div key={capa.id} className="p-4 border border-gray-200 rounded-lg">
                        <div className="flex justify-between items-start mb-3">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <h3 className="font-semibold text-lg">{capa.title}</h3>
                              <Badge variant={(capa.capa_type || '').toLowerCase().includes('corrective') ? "destructive" : "default"}>
                                {capa.capa_type || 'Unknown'}
                              </Badge>
                              <Badge variant={
                                (capa.priority || '').toLowerCase() === "high" ? "destructive" :
                                (capa.priority || '').toLowerCase() === "medium" ? "secondary" : "outline"
                              }>
                                {capa.priority || 'N/A'}
                              </Badge>
                            </div>
                            <p className="text-sm text-gray-600 mb-2">{capa.description || 'No description available'}</p>
                            <div className="flex items-center gap-4 text-xs text-gray-600">
                              <span className="flex items-center gap-1">
                                <Users className="w-3 h-3" />
                                {capa.assigned_to || 'Unassigned'}
                              </span>
                              <span className="flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                Due: {capa.due_date ? new Date(capa.due_date).toLocaleDateString() : 'N/A'}
                              </span>
                              <span className="flex items-center gap-1">
                                <FileText className="w-3 h-3" />
                                Source: {capa.source || 'N/A'}
                              </span>
                            </div>
                          </div>
                          <div className="text-right">
                            <Badge variant={
                              (capa.status || '').toLowerCase() === "completed" || (capa.status || '').toLowerCase() === "closed" ? "default" :
                              (capa.status || '').toLowerCase() === "in_progress" ? "secondary" : "outline"
                            }>
                              {capa.status || 'Unknown'}
                            </Badge>
                            {capa.metadata?.progress !== undefined && (
                              <div className="mt-2">
                                <p className="text-xs text-gray-600 mb-1">Progress</p>
                                <div className="flex items-center gap-2">
                                  <Progress value={capa.metadata.progress} className="w-20 h-2" />
                                  <span className="text-xs font-semibold">{capa.metadata.progress}%</span>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                        
                        {/* Root Cause */}
                        {capa.root_cause && (
                          <div className="mt-3 p-3 bg-gray-50 rounded">
                            <p className="text-xs font-semibold text-gray-600 mb-1">Root Cause Analysis:</p>
                            <p className="text-sm">{capa.root_cause}</p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
                
                {/* Pagination Controls */}
                {!loading && !error && totalPages > 1 && (
                  <div className="mt-6 flex items-center justify-between border-t pt-4">
                    <div className="text-sm text-gray-600">
                      Showing page {currentPage} of {totalPages} ({totalCAPAs} total CAPAs)
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handlePageChange(currentPage - 1)}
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
                              variant={currentPage === pageNum ? "default" : "outline"}
                              size="sm"
                              onClick={() => handlePageChange(pageNum)}
                              className="w-10"
                            >
                              {pageNum}
                            </Button>
                          );
                        })}
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handlePageChange(currentPage + 1)}
                        disabled={currentPage === totalPages}
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="col-span-3">
            <AgriAIPilotSidePeek 
              agentType="CAPA Expert"
              agentName="CAPA Management AI"
              agentNameTelugu="CAPA మేనేజ్‌మెంట్ AI"
              services={[
                {
                  title: "Root Cause Analysis",
                  titleTelugu: "మూల కారణ విశ్లేషణ",
                  description: "AI-powered root cause identification",
                  descriptionTelugu: "AI-ఆధారిత మూల కారణ గుర్తింపు",
                  duration: "60 min",
                  price: "₹800",
                  icon: "Search",
                  available: true
                },
                {
                  title: "Corrective Action Planning",
                  titleTelugu: "దిద్దుబాటు చర్య ప్రణాళిక",
                  description: "Generate effective corrective action plans",
                  descriptionTelugu: "ప్రభావవంతమైన దిద్దుబాటు చర్య ప్రణాళికలను రూపొందించండి",
                  duration: "45 min",
                  price: "₹650",
                  icon: "FileText",
                  available: true
                },
                {
                  title: "Risk Assessment",
                  titleTelugu: "రిస్క్ అసెస్‌మెంట్",
                  description: "Assess potential risks and impacts",
                  descriptionTelugu: "సంభావ్య నష్టాలు మరియు ప్రభావాలను అంచనా వేయండి",
                  duration: "40 min",
                  price: "₹600",
                  icon: "AlertCircle",
                  available: true
                },
                {
                  title: "Compliance Tracking",
                  titleTelugu: "కంప్లయన్స్ ట్రాకింగ్",
                  description: "Monitor regulatory compliance status",
                  descriptionTelugu: "నియంత్రణ కంప్లయన్స్ స్థితిని పర్యవేక్షించండి",
                  duration: "30 min",
                  price: "₹400",
                  icon: "CheckCircle",
                  available: true
                }
              ]}
            />
          </div>
        </div>
      </div>

      <AgriChatAgent />

      {/* Create CAPA Dialog */}
      <CreateCAPADialog
        isOpen={isCreateDialogOpen}
        onClose={() => setIsCreateDialogOpen(false)}
        onSubmit={handleCreateCAPA}
      />
    </div>
  );
};

export default CAPAManagement;