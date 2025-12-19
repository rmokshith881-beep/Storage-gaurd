'use client';

import { Button } from "../ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Badge } from "../ui/badge";
import { Progress } from "../ui/progress";
import { ArrowLeft, Plus, Calendar, FileText, AlertTriangle, TrendingUp } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useEffect, useCallback } from "react";
import dynamic from "next/dynamic";
import AgriChatAgent from "../AgriChatAgent";
import AgriAIPilotSidePeek from "../AgriAIPilotSidePeek";
import CreateAuditDialog from "./CreateAuditDialog";
import { fetchAudits, fetchAuditStats, Audit, AuditStatsResponse } from '@/lib/api/audit';

// Dynamic imports for Recharts to avoid SSR issues
const _BarChart = dynamic(() => import('recharts').then(mod => ({ default: mod.BarChart })), { ssr: false });
const _Bar = dynamic(() => import('recharts').then(mod => ({ default: mod.Bar })), { ssr: false });
const _XAxis = dynamic(() => import('recharts').then(mod => ({ default: mod.XAxis })), { ssr: false });
const _YAxis = dynamic(() => import('recharts').then(mod => ({ default: mod.YAxis })), { ssr: false });
const _CartesianGrid = dynamic(() => import('recharts').then(mod => ({ default: mod.CartesianGrid })), { ssr: false });
const _Tooltip = dynamic(() => import('recharts').then(mod => ({ default: mod.Tooltip })), { ssr: false });
const _ResponsiveContainer = dynamic(() => import('recharts').then(mod => ({ default: mod.ResponsiveContainer })), { ssr: false });

interface AuditManagementProps {
  onBackToQualityAssurance?: () => void;
}

const AuditManagement = ({ onBackToQualityAssurance }: AuditManagementProps = {}) => {
  const router = useRouter();
  const [selectedTab, setSelectedTab] = useState("upcoming");
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [audits, setAudits] = useState<Audit[]>([]);
  const [stats, setStats] = useState<AuditStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalAudits, setTotalAudits] = useState(0);
  const pageSize = 50;

  const loadAudits = useCallback(async (page = 1) => {
    try {
      setLoading(true);
      setError(null);
      
      const statusFilter = selectedTab === "upcoming" ? "scheduled" : 
                          selectedTab === "inprogress" ? "in_progress" :
                          selectedTab === "completed" ? "completed" : undefined;
      
      const result = await fetchAudits({ 
        page, 
        size: pageSize,
        ...(statusFilter && { status: statusFilter })
      });
      
      setAudits(result.items);
      setTotalPages(result.pages);
      setTotalAudits(result.total);
      setCurrentPage(page);
    } catch (err: any) {
      console.error('Error loading audits:', err);
      setError(err.message || 'Failed to load audits');
    } finally {
      setLoading(false);
    }
  }, [selectedTab, pageSize]);

  const loadStats = useCallback(async () => {
    try {
      const statsData = await fetchAuditStats();
      setStats(statsData);
    } catch (err: any) {
      console.error('Error loading audit stats:', err);
    }
  }, []);

  useEffect(() => {
    loadAudits(1);
    loadStats();
  }, [loadAudits, loadStats]);

  const handleCreateAudit = async () => {
    // Refresh audits and stats after creation
    await loadAudits(currentPage);
    await loadStats();
  };

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) {
      loadAudits(newPage);
    }
  };

  const handleTabChange = (tab: string) => {
    setSelectedTab(tab);
    setCurrentPage(1);
  };

  const handleBackToQualityAssurance = () => {
    if (onBackToQualityAssurance) {
      onBackToQualityAssurance();
    } else {
      router.push('/farmer/qualityassurance');
    }
  };

  const filteredAudits = audits;

  const getStatusColor = (status: string) => {
    switch(status.toLowerCase()) {
      case 'scheduled': return 'bg-blue-100 text-blue-800';
      case 'in_progress': return 'bg-yellow-100 text-yellow-800';
      case 'completed': return 'bg-green-100 text-green-800';
      case 'cancelled': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch(priority.toLowerCase()) {
      case 'high': return 'bg-red-100 text-red-800';
      case 'medium': return 'bg-orange-100 text-orange-800';
      case 'low': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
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
              📋 Audit Management | ఆడిట్ నిర్వహణ
            </h1>
            <div className="flex items-center justify-end gap-2 flex-wrap">
              <Button 
                onClick={() => setIsCreateDialogOpen(true)}
                className="bg-green-600 hover:bg-green-700 text-white flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                Schedule New Audit
              </Button>
            </div>
          </div>
        </header>

        <div className="grid grid-cols-8 gap-6">
          {/* Main Content */}
          <div className="col-span-6 space-y-6">

            {/* Audit Statistics */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5" />
                  Audit Performance Dashboard | ఆడిట్ పనితీరు డ్యాష్‌బోర్డ్
                </CardTitle>
              </CardHeader>
              <CardContent>
                {stats ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-green-50 p-4 rounded-lg">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-gray-600">Upcoming Audits</p>
                          <p className="text-2xl font-bold text-green-600">{stats.upcoming_count}</p>
                          <p className="text-xs text-gray-500">Next 30 days</p>
                        </div>
                        <Calendar className="w-8 h-8 text-green-600" />
                      </div>
                    </div>

                    <div className="bg-blue-50 p-4 rounded-lg">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-gray-600">Average Score</p>
                          <p className="text-2xl font-bold text-blue-600">{stats.average_compliance_score}%</p>
                          <p className="text-xs text-gray-500">Compliance Rate</p>
                        </div>
                        <TrendingUp className="w-8 h-8 text-blue-600" />
                      </div>
                    </div>

                    <div className="bg-purple-50 p-4 rounded-lg">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-gray-600">Total Findings</p>
                          <p className="text-2xl font-bold text-purple-600">{stats.total_findings}</p>
                          <p className="text-xs text-gray-500">All audits</p>
                        </div>
                        <FileText className="w-8 h-8 text-purple-600" />
                      </div>
                    </div>

                    <div className="bg-orange-50 p-4 rounded-lg">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-gray-600">Non-Conformities</p>
                          <p className="text-2xl font-bold text-orange-600">{stats.total_non_conformities}</p>
                          <p className="text-xs text-gray-500">Total count</p>
                        </div>
                        <AlertTriangle className="w-8 h-8 text-orange-600" />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <p className="text-gray-500">Loading statistics...</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Audit Schedule */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <Calendar className="w-5 h-5" />
                    Audit Schedule | ఆడిట్ షెడ్యూల్
                  </span>
                  <div className="flex gap-2">
                    <Button
                      variant={selectedTab === "upcoming" ? "default" : "outline"}
                      size="sm"
                      onClick={() => handleTabChange("upcoming")}
                    >
                      Upcoming ({stats?.status_distribution?.scheduled || 0})
                    </Button>
                    <Button
                      variant={selectedTab === "inprogress" ? "default" : "outline"}
                      size="sm"
                      onClick={() => handleTabChange("inprogress")}
                    >
                      In Progress ({stats?.status_distribution?.in_progress || 0})
                    </Button>
                    <Button
                      variant={selectedTab === "completed" ? "default" : "outline"}
                      size="sm"
                      onClick={() => handleTabChange("completed")}
                    >
                      Completed ({stats?.status_distribution?.completed || 0})
                    </Button>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="text-center py-8">
                    <p className="text-gray-500">Loading audits...</p>
                  </div>
                ) : error ? (
                  <div className="p-8 text-center text-gray-500 bg-red-50 rounded-lg border border-red-200">
                    <AlertTriangle className="w-12 h-12 mx-auto mb-4 text-red-600" />
                    <p className="text-lg font-semibold mb-2">Error Loading Audits</p>
                    <p className="text-sm">{error}</p>
                  </div>
                ) : filteredAudits.length === 0 ? (
                  <div className="p-8 text-center text-gray-500 bg-gray-50 rounded-lg border border-gray-200">
                    <Calendar className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                    <p className="text-lg font-semibold mb-2">No Audits Found</p>
                    <p className="text-sm">Schedule your first audit to get started</p>
                  </div>
                ) : (
                  <>
                    <div className="space-y-3">
                      {filteredAudits.map((audit) => (
                        <div key={audit.id} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
                          <div className="flex justify-between items-start">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-2">
                                <h3 className="font-semibold text-lg">{audit.title}</h3>
                                <Badge className={getStatusColor(audit.status)}>
                                  {audit.status}
                                </Badge>
                                <Badge className={getPriorityColor(audit.priority)}>
                                  {audit.priority}
                                </Badge>
                              </div>
                              
                              <p className="text-sm text-gray-600 mb-2">{audit.description}</p>
                              
                              <div className="grid grid-cols-2 gap-2 text-sm">
                                <div>
                                  <span className="text-gray-600">Audit Type:</span>
                                  <span className="ml-2 font-medium">{audit.audit_type}</span>
                                </div>
                                {audit.audit_standard && (
                                  <div>
                                    <span className="text-gray-600">Standard:</span>
                                    <span className="ml-2 font-medium">{audit.audit_standard}</span>
                                  </div>
                                )}
                                <div>
                                  <span className="text-gray-600">Scheduled:</span>
                                  <span className="ml-2 font-medium">
                                    {new Date(audit.scheduled_date).toLocaleDateString()}
                                  </span>
                                </div>
                                {audit.lead_auditor && (
                                  <div>
                                    <span className="text-gray-600">Lead Auditor:</span>
                                    <span className="ml-2 font-medium">{audit.lead_auditor}</span>
                                  </div>
                                )}
                              </div>
                              
                              {audit.compliance_score !== null && audit.compliance_score !== undefined && (
                                <div className="mt-2">
                                  <div className="flex items-center gap-2">
                                    <span className="text-sm text-gray-600">Compliance Score:</span>
                                    <span className="text-sm font-bold text-green-600">
                                      {audit.compliance_score}%
                                    </span>
                                  </div>
                                  <Progress value={audit.compliance_score} className="h-2 mt-1" />
                                </div>
                              )}
                            </div>
                            
                            <div className="text-sm text-gray-500 ml-4">
                              {audit.audit_number}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Pagination */}
                    {totalPages > 1 && (
                      <div className="flex justify-center items-center gap-2 mt-6">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handlePageChange(currentPage - 1)}
                          disabled={currentPage === 1}
                        >
                          Previous
                        </Button>
                        <span className="text-sm text-gray-600">
                          Page {currentPage} of {totalPages} ({totalAudits} total)
                        </span>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handlePageChange(currentPage + 1)}
                          disabled={currentPage === totalPages}
                        >
                          Next
                        </Button>
                      </div>
                    )}
                  </>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="col-span-2">
            <AgriAIPilotSidePeek 
              agentType="Audit Expert"
              agentName="Audit Management AI"
              agentNameTelugu="ఆడిట్ మేనేజ్‌మెంట్ AI"
              services={[
                {
                  title: "Audit Planning",
                  titleTelugu: "ఆడిట్ ప్రణాళిక",
                  description: "AI-powered audit schedule optimization",
                  descriptionTelugu: "AI-ఆధారిత ఆడిట్ షెడ్యూల్ ఆప్టిమైజేషన్",
                  duration: "50 min",
                  price: "₹700",
                  icon: "Calendar",
                  available: true
                },
                {
                  title: "Risk-Based Auditing",
                  titleTelugu: "రిస్క్-బేస్డ్ ఆడిటింగ్",
                  description: "Focus audits on high-risk areas",
                  descriptionTelugu: "అధిక ప్రమాద ప్రాంతాలపై ఆడిట్‌లను దృష్టి పెట్టండి",
                  duration: "45 min",
                  price: "₹650",
                  icon: "Target",
                  available: true
                },
                {
                  title: "Compliance Verification",
                  titleTelugu: "కంప్లయన్స్ వెరిఫికేషన్",
                  description: "Automated compliance checking",
                  descriptionTelugu: "స్వయంచాలక కంప్లయన్స్ తనిఖీ",
                  duration: "35 min",
                  price: "₹500",
                  icon: "CheckCircle",
                  available: true
                },
                {
                  title: "Report Generation",
                  titleTelugu: "రిపోర్ట్ జనరేషన్",
                  description: "Auto-generate comprehensive audit reports",
                  descriptionTelugu: "సమగ్రమైన ఆడిట్ నివేదికలను స్వయంచాలకంగా రూపొందించండి",
                  duration: "30 min",
                  price: "₹400",
                  icon: "FileText",
                  available: true
                }
              ]}
            />
          </div>
        </div>
      </div>

      {/* Create Audit Dialog */}
      <CreateAuditDialog
        open={isCreateDialogOpen}
        onOpenChange={setIsCreateDialogOpen}
        onAuditCreated={handleCreateAudit}
      />

      <AgriChatAgent />
    </div>
  );
};

export default AuditManagement;