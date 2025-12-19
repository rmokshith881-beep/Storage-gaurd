'use client';

import { Button } from "../ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Badge } from "../ui/badge";
import { ArrowLeft, Plus, FileText, Download, Upload, Edit, Eye, Search, Filter, Clock, User, TrendingUp } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useCallback } from "react";
import dynamic from "next/dynamic";
import AgriChatAgent from "../AgriChatAgent";
import AgriAIPilotSidePeek from "../AgriAIPilotSidePeek";
import CreateDocumentDialog from "./CreateDocumentDialog";
import EditDocumentDialog from "./EditDocumentDialog";
import {
  fetchDocuments,
  fetchDocumentStats,
  transitionDocument,
  getPresignedDocumentUrl as _getPresignedDocumentUrl,
  downloadDocument,
  formatFileSize,
  deriveWorkflowStatus,
  getDownloadCount,
  getVersion,
  getOwnerId,
  getReviewDue,
  getApprovedAt,
  RawDocument
} from "../../../lib/api/documents";

// Dynamic imports for Recharts to avoid SSR issues
const _BarChart = dynamic(() => import('recharts').then(mod => ({ default: mod.BarChart })), { ssr: false });
const _Bar = dynamic(() => import('recharts').then(mod => ({ default: mod.Bar })), { ssr: false });
const _XAxis = dynamic(() => import('recharts').then(mod => ({ default: mod.XAxis })), { ssr: false });
const _YAxis = dynamic(() => import('recharts').then(mod => ({ default: mod.YAxis })), { ssr: false });
const _CartesianGrid = dynamic(() => import('recharts').then(mod => ({ default: mod.CartesianGrid })), { ssr: false });
const _Tooltip = dynamic(() => import('recharts').then(mod => ({ default: mod.Tooltip })), { ssr: false });
const _ResponsiveContainer = dynamic(() => import('recharts').then(mod => ({ default: mod.ResponsiveContainer })), { ssr: false });

interface DocumentControlProps {
  onBackToQualityAssurance?: () => void;
}

const DocumentControl = ({ onBackToQualityAssurance }: DocumentControlProps = {}) => {
  const router = useRouter();
  const [selectedTab, setSelectedTab] = useState("active");
  const [searchQuery, setSearchQuery] = useState("");
  const [docs, setDocs] = useState<RawDocument[]>([]);
  const [stats, setStats] = useState<any | null>(null);
  const [loadingDocs, setLoadingDocs] = useState(false);
  const [loadingStats, setLoadingStats] = useState(false);
  const [errorDocs, setErrorDocs] = useState<string | null>(null);
  const [errorStats, setErrorStats] = useState<string | null>(null);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<RawDocument | null>(null);

  const loadStats = useCallback(async () => {
    setLoadingStats(true);
    setErrorStats(null);
    try {
      const data = await fetchDocumentStats();
      setStats(data);
    } catch (e: any) {
      setErrorStats(e?.message || 'Failed to load stats');
    } finally {
      setLoadingStats(false);
    }
  }, []);

  const loadDocuments = useCallback(async () => {
    setLoadingDocs(true);
    setErrorDocs(null);
    try {
      const data = await fetchDocuments({ page: 1, size: 100 });
      setDocs(data.documents || []);
    } catch (e: any) {
      setErrorDocs(e?.message || 'Failed to load documents');
    } finally {
      setLoadingDocs(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
    loadDocuments();
  }, [loadStats, loadDocuments]);

  const handleCreateSuccess = () => {
    loadDocuments();
    loadStats();
  };

  const handleTransition = async (id: string, next: string) => {
    try {
      await transitionDocument(id, next);
      await loadDocuments();
      await loadStats();
    } catch (e: any) {
      alert('Transition failed: ' + (e?.message || 'Unknown error'));
    }
  };

  const filteredDocuments = docs.filter(doc => {
    const wfStatus = deriveWorkflowStatus(doc);
    const matchesTab = selectedTab === 'all' ||
      (selectedTab === 'active' && wfStatus === 'Active') ||
      (selectedTab === 'review' && wfStatus === 'Under Review') ||
      (selectedTab === 'obsolete' && wfStatus === 'Obsolete');
    const title = doc.name || '';
    const matchesSearch = searchQuery === '' ||
      title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (doc.document_type || '').toLowerCase().includes(searchQuery.toLowerCase());
    return matchesTab && matchesSearch;
  });

  const handleBackToQualityAssurance = () => {
    if (onBackToQualityAssurance) {
      onBackToQualityAssurance();
    } else {
      router.push('/farmer/qualityassurance');
    }
  };

  const handleEditDocument = (doc: RawDocument) => {
    setSelectedDocument(doc);
    setShowEditDialog(true);
  };

  const handleEditSuccess = () => {
    loadDocuments();
    loadStats();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-white-50 to-white-100">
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
              📋 Document Control | పత్రాల నియంత్రణ
            </h1>
            <div className="flex items-center justify-end gap-2 flex-wrap">
              <Button variant="outline" className="flex items-center gap-2">
                <Upload className="w-4 h-4" />
                Upload Document
              </Button>
              <Button 
                onClick={() => setShowCreateDialog(true)}
                className="bg-green-600 hover:bg-green-700 text-white flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                Create New Document
              </Button>
            </div>
          </div>
        </header>

        <div className="grid grid-cols-8 gap-6">
          {/* Main Content */}
          <div className="col-span-9 space-y-6">

            {/* Document Statistics */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5" />
                  Document Control Dashboard | పత్రాల నియంత్రణ డ్యాష్‌బోర్డ్
                </CardTitle>
              </CardHeader>
              <CardContent>
                {loadingStats && (
                  <div className="text-sm text-gray-500">Loading stats...</div>
                )}
                {errorStats && (
                  <div className="text-sm text-red-600">{errorStats}</div>
                )}
                {stats && !loadingStats && !errorStats && (
                  <div className="grid grid-cols-4 gap-4">
                    <div className="p-4 bg-gradient-to-r from-blue-50 to-green-50 rounded-lg text-center">
                      <div className="text-2xl font-bold text-primary">{stats.total}</div>
                      <p className="text-sm font-medium">Total Documents</p>
                      <div className="text-xs text-gray-500">Generated: {new Date(stats.generated_at).toLocaleTimeString()}</div>
                    </div>
                    <div className="p-4 bg-gradient-to-r from-blue-50 to-green-50 rounded-lg text-center">
                      <div className="text-2xl font-bold text-primary">{(stats.by_workflow || {}).approved || 0}</div>
                      <p className="text-sm font-medium">Active (Approved)</p>
                    </div>
                    <div className="p-4 bg-gradient-to-r from-blue-50 to-green-50 rounded-lg text-center">
                      <div className="text-2xl font-bold text-primary">{(stats.by_workflow || {}).in_review || 0}</div>
                      <p className="text-sm font-medium">Under Review</p>
                    </div>
                    <div className="p-4 bg-gradient-to-r from-blue-50 to-green-50 rounded-lg text-center">
                      <div className="text-2xl font-bold text-primary">{(stats.by_workflow || {}).obsolete || 0}</div>
                      <p className="text-sm font-medium">Obsolete</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Document Search and Filters */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <FileText className="w-5 h-5" />
                    Document Library | పత్రాల గ్రంథాలయం
                  </span>
                  <div className="flex gap-2">
                    <div className="relative">
                      <Search className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
                      <input
                        type="text"
                        placeholder="Search documents..."
                        className="pl-10 pr-4 py-2 border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                      />
                    </div>
                    <Button variant="outline" size="sm">
                      <Filter className="w-4 h-4" />
                    </Button>
                  </div>
                </CardTitle>
                <div className="flex gap-2">
                  <Button
                    variant={selectedTab === 'active' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setSelectedTab('active')}
                  >
                    Active ({(stats?.by_workflow?.approved) || 0})
                  </Button>
                  <Button
                    variant={selectedTab === 'review' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setSelectedTab('review')}
                  >
                    Under Review ({(stats?.by_workflow?.in_review) || 0})
                  </Button>
                  <Button
                    variant={selectedTab === 'obsolete' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setSelectedTab('obsolete')}
                  >
                    Obsolete ({(stats?.by_workflow?.obsolete) || 0})
                  </Button>
                  <Button
                    variant={selectedTab === 'all' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setSelectedTab('all')}
                  >
                    All ({stats?.total || 0})
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {loadingDocs && (
                  <div className="text-sm text-gray-500">Loading documents...</div>
                )}
                {errorDocs && (
                  <div className="text-sm text-red-600">{errorDocs}</div>
                )}
                {!loadingDocs && !errorDocs && filteredDocuments.length === 0 && (
                  <div className="text-sm text-gray-500">No documents found.</div>
                )}
                {!loadingDocs && !errorDocs && filteredDocuments.length > 0 && (
                  <div className="space-y-4">
                    {filteredDocuments.map(doc => {
                      const wfStatus = deriveWorkflowStatus(doc);
                      const downloadCount = getDownloadCount(doc);
                      const version = getVersion(doc);
                      const ownerId = getOwnerId(doc);
                      const reviewDue = getReviewDue(doc);
                      const approvedAt = getApprovedAt(doc);
                      const sizeStr = formatFileSize(doc.file_size);
                      return (
                        <div key={doc.id} className="p-4 border border-gray-200 rounded-lg">
                          <div className="flex justify-between items-start mb-3">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-2">
                                <h3 className="font-semibold text-lg">{doc.name}</h3>
                                <Badge variant="outline">{doc.document_type}</Badge>
                                <Badge variant={wfStatus === 'Active' ? 'default' : wfStatus === 'Under Review' ? 'secondary' : wfStatus === 'Obsolete' ? 'destructive' : 'outline'}>
                                  {wfStatus}
                                </Badge>
                              </div>
                              <div className="grid grid-cols-4 gap-4 text-xs text-gray-600 mb-2">
                                <div className="flex items-center gap-1">
                                  <User className="w-3 h-3" />
                                  <span>Owner: {ownerId}</span>
                                </div>
                                <div className="flex items-center gap-1">
                                  <Clock className="w-3 h-3" />
                                  <span>Version: {version}</span>
                                </div>
                                <div className="flex items-center gap-1">
                                  <Clock className="w-3 h-3" />
                                  <span>Approved: {approvedAt !== '—' ? new Date(approvedAt).toLocaleDateString() : '—'}</span>
                                </div>
                                <div className="flex items-center gap-1">
                                  <Clock className="w-3 h-3" />
                                  <span>Review Due: {reviewDue !== '—' ? new Date(reviewDue).toLocaleDateString() : '—'}</span>
                                </div>
                              </div>
                              <p className="text-xs text-gray-500">Created: {doc.created_at ? new Date(doc.created_at).toLocaleDateString() : '—'} | Updated: {doc.updated_at ? new Date(doc.updated_at).toLocaleDateString() : '—'}</p>
                            </div>
                            <div className="text-right">
                              <div className="mb-2">
                                <p className="text-xs text-gray-600">Downloads</p>
                                <p className="font-semibold">{downloadCount}</p>
                              </div>
                              <div className="mb-2">
                                <p className="text-xs text-gray-600">Size</p>
                                <p className="font-semibold">{sizeStr}</p>
                              </div>
                              <Badge variant="outline">{doc.mime_type?.split('/')[1] || 'file'}</Badge>
                            </div>
                          </div>
                          <div className="flex justify-between items-center text-xs text-gray-600 border-t border-gray-200 pt-3">
                            <div className="flex gap-2 flex-wrap">
                              {wfStatus === 'Draft' && (
                                <Button size="sm" variant="outline" onClick={() => handleTransition(doc.id, 'in_review')}>Send to Review</Button>
                              )}
                              {wfStatus === 'Under Review' && (
                                <>
                                  <Button size="sm" variant="outline" onClick={() => handleTransition(doc.id, 'approved')}>Approve</Button>
                                  <Button size="sm" variant="outline" onClick={() => handleTransition(doc.id, 'draft')}>Return to Draft</Button>
                                </>
                              )}
                              {wfStatus === 'Active' && (
                                <Button size="sm" variant="outline" onClick={() => handleTransition(doc.id, 'obsolete')}>Mark Obsolete</Button>
                              )}
                            </div>
                            <div className="flex gap-2">
                              <Button size="sm" variant="outline" onClick={async () => {
                                try {
                                  const blob = await downloadDocument(doc.id);
                                  const url = window.URL.createObjectURL(blob);
                                  const a = document.createElement('a');
                                  a.href = url;
                                  a.download = doc.name || 'document';
                                  document.body.appendChild(a);
                                  a.click();
                                  window.URL.revokeObjectURL(url);
                                  document.body.removeChild(a);
                                } catch (e: any) {
                                  alert('Failed to download: ' + (e?.message || 'Unknown error'));
                                }
                              }}>
                                <Download className="w-3 h-3 mr-1" />
                                Download
                              </Button>
                              <Button size="sm" variant="outline" onClick={async () => {
                                try {
                                  const blob = await downloadDocument(doc.id);
                                  const url = window.URL.createObjectURL(blob);
                                  window.open(url, '_blank');
                                  // Clean up after a delay
                                  setTimeout(() => window.URL.revokeObjectURL(url), 100);
                                } catch (e: any) {
                                  alert('Failed to view: ' + (e?.message || 'Unknown error'));
                                }
                              }}>
                                <Eye className="w-3 h-3 mr-1" />
                                View
                              </Button>
                              <Button size="sm" variant="outline" onClick={() => {
                                handleEditDocument(doc);
                              }}>
                                <Edit className="w-3 h-3 mr-1" />
                                Edit
                              </Button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="col-span-3">
            <AgriAIPilotSidePeek 
              agentType="Document Expert"
              agentName="Document Control AI"
              agentNameTelugu="డాక్యుమెంట్ కంట్రోల్ AI"
              services={[
                {
                  title: "Version Control",
                  titleTelugu: "వెర్షన్ కంట్రోల్",
                  description: "Automated document version management",
                  descriptionTelugu: "స్వయంచాలక డాక్యుమెంట్ వెర్షన్ నిర్వహణ",
                  duration: "20 min",
                  price: "₹250",
                  icon: "FileText",
                  available: true
                },
                {
                  title: "Approval Workflow",
                  titleTelugu: "అప్రూవల్ వర్క్‌ఫ్లో",
                  description: "Streamline document approval processes",
                  descriptionTelugu: "డాక్యుమెంట్ ఆమోద ప్రక్రియలను సులభతరం చేయండి",
                  duration: "30 min",
                  price: "₹400",
                  icon: "CheckCircle",
                  available: true
                },
                {
                  title: "Compliance Checking",
                  titleTelugu: "కంప్లయన్స్ చెకింగ్",
                  description: "Verify regulatory compliance of documents",
                  descriptionTelugu: "డాక్యుమెంట్ల నియంత్రణ కంప్లయన్స్ను ధృవీకరించండి",
                  duration: "35 min",
                  price: "₹500",
                  icon: "Search",
                  available: true
                },
                {
                  title: "Change Impact Analysis",
                  titleTelugu: "మార్పు ప్రభావ విశ్లేషణ",
                  description: "Analyze impact of document changes",
                  descriptionTelugu: "డాక్యుమెంట్ మార్పుల ప్రభావాన్ని విశ్లేషించండి",
                  duration: "40 min",
                  price: "₹550",
                  icon: "Activity",
                  available: true
                }
              ]}
            />
          </div>
        </div>
      </div>

      <AgriChatAgent />
      
      {/* Create Document Dialog */}
      <CreateDocumentDialog 
        open={showCreateDialog}
        onOpenChange={setShowCreateDialog}
        onSuccess={handleCreateSuccess}
      />

      {/* Edit Document Dialog */}
      <EditDocumentDialog 
        open={showEditDialog}
        onOpenChange={setShowEditDialog}
        onSuccess={handleEditSuccess}
        document={selectedDocument}
      />
    </div>
  );
};

export default DocumentControl;