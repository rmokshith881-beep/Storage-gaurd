import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { FileText, CheckCircle2, XCircle, Clock, Eye, Download, Loader2 } from 'lucide-react';
import { useToast } from '../ui/use-toast';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000';

interface PendingApplication {
  id: string;
  plotName: string;
  ownerName: string;
  size: string;
  location: string;
  submittedDate: string;
  documents: string[];
  priority: string;
  contactNumber?: string;
  email?: string;
  passbookNumber?: string;
  soilType?: string;
  waterSource?: string;
  cropHistory?: string;
  area?: number;
  status?: string;
}

export const AdminVerificationPanel: React.FC = () => {
  const { toast } = useToast();
  const [pendingApplications, setPendingApplications] = useState<PendingApplication[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch pending applications from backend
  useEffect(() => {
    fetchPendingApplications();
  }, []);

  const fetchPendingApplications = async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      console.log('🔍 Fetching pending applications from backend...');
      
      // Get tab ID for sessionStorage isolation
      let tabId = sessionStorage.getItem('_agri_tab_id');
      if (!tabId) {
        tabId = `tab_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        sessionStorage.setItem('_agri_tab_id', tabId);
      }
      
      const token = sessionStorage.getItem(`access_token__${tabId}`) || sessionStorage.getItem('access_token');
      if (!token) {
        throw new Error('No authentication token found. Please login first.');
      }
      console.log('🔑 [AdminVerification] Using token:', token.substring(0, 20) + '...');
      const response = await fetch(`${API_BASE_URL}/land-registration/plots/pending-approval`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      
      console.log('📡 Response status:', response.status, response.statusText);
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const data = await response.json();
      console.log('✅ Received pending applications:', data);
      
      setPendingApplications(data);
      
    } catch (err: any) {
      console.error('❌ Error fetching pending applications:', err);
      setError(err.message || 'Failed to fetch pending applications');
      toast({
        title: "Error Loading Applications",
        description: err.message || "Failed to fetch pending applications from server",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Dummy previous data for fallback (kept for reference)
  const dummyApplications = [
    {
      id: 'APP001',
      plotName: 'East Valley Farm',
      ownerName: 'Suresh Kumar',
      size: '7.5 acres',
      location: 'Village: Kondapur, District: Hyderabad',
      submittedDate: '2024-01-22',
      documents: ['Land Patta', 'Survey Settlement'],
      priority: 'high',
    },
    {
      id: 'APP002',
      plotName: 'River Side Plot',
      ownerName: 'Lakshmi Devi',
      size: '4.2 acres',
      location: 'Village: Shamshabad, District: Hyderabad',
      submittedDate: '2024-01-20',
      documents: ['Land Title', 'Revenue Records'],
      priority: 'medium',
    },
  ];

  const handleVerifyApplication = async (appId: string, action: 'approve' | 'reject') => {
    try {
      console.log(`🔄 ${action === 'approve' ? 'Approving' : 'Rejecting'} application: ${appId}`);
      
      // For now, we'll use a simple status update since the approve route requires officer_id
      // In a real implementation, you'd get the current officer from authentication
      const statusUpdate = {
        status: action === 'approve' ? 'APPROVED' : 'REJECTED',
        notes: action === 'approve' ? 'Approved by admin' : 'Rejected by admin'
      };
      
      const response = await fetch(`${API_BASE_URL}/land-registration/plots/${appId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(statusUpdate),
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || `Failed to ${action} application`);
      }
      
      const result = await response.json();
      console.log(`✅ Application ${action}d successfully:`, result);
      
      toast({
        title: action === 'approve' ? 'Application Approved' : 'Application Rejected',
        description: `Application ${appId} has been ${action}d successfully.`,
      });
      
      // Refresh the pending applications list
      fetchPendingApplications();
      
    } catch (error: any) {
      console.error(`❌ Error ${action}ing application:`, error);
      toast({
        title: `${action === 'approve' ? 'Approval' : 'Rejection'} Failed`,
        description: error.message || `Failed to ${action} application`,
        variant: "destructive",
      });
    }
  };

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case 'high':
        return <Badge className="bg-red-100 text-red-800">High Priority</Badge>;
      case 'medium':
        return <Badge className="bg-yellow-100 text-yellow-800">Medium</Badge>;
      case 'low':
        return <Badge className="bg-green-100 text-green-800">Low</Badge>;
      default:
        return <Badge variant="secondary">Normal</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Verification Panel
          </CardTitle>
          <CardDescription>
            Review and verify land ownership applications
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="pending" className="space-y-4">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="pending">
                Pending ({isLoading ? '...' : pendingApplications.length})
              </TabsTrigger>
              <TabsTrigger value="approved">Approved</TabsTrigger>
              <TabsTrigger value="rejected">Rejected</TabsTrigger>
            </TabsList>

            <TabsContent value="pending">
              {isLoading ? (
                <Card>
                  <CardContent className="p-6 text-center">
                    <Loader2 className="w-8 h-8 mx-auto mb-4 animate-spin text-blue-500" />
                    <h3 className="text-lg font-medium mb-2">Loading Applications...</h3>
                    <p className="text-gray-600">Fetching pending applications from server</p>
                  </CardContent>
                </Card>
              ) : error ? (
                <Card>
                  <CardContent className="p-6 text-center">
                    <XCircle className="w-8 h-8 mx-auto mb-4 text-red-500" />
                    <h3 className="text-lg font-medium mb-2">Error Loading Applications</h3>
                    <p className="text-gray-600 mb-4">{error}</p>
                    <Button onClick={fetchPendingApplications} variant="outline">
                      Try Again
                    </Button>
                  </CardContent>
                </Card>
              ) : pendingApplications.length === 0 ? (
                <Card>
                  <CardContent className="p-6 text-center">
                    <Clock className="w-8 h-8 mx-auto mb-4 text-gray-400" />
                    <h3 className="text-lg font-medium mb-2">No Pending Applications</h3>
                    <p className="text-gray-600">All applications have been processed</p>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4">
                  {pendingApplications.map((app) => (
                  <Card key={app.id}>
                    <CardHeader>
                      <div className="flex justify-between items-start">
                        <div>
                          <CardTitle className="text-lg">{app.plotName}</CardTitle>
                          <CardDescription>
                            Owner: {app.ownerName} • {app.size} • {app.location}
                          </CardDescription>
                        </div>
                        <div className="flex gap-2">
                          {getPriorityBadge(app.priority)}
                          <Badge variant="outline">
                            <Clock className="w-3 h-3 mr-1" />
                            {app.submittedDate}
                          </Badge>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        {/* Plot Details Section */}
                        <div className="grid md:grid-cols-2 gap-4">
                          <div>
                            <h4 className="font-medium mb-2">Contact Information</h4>
                            <div className="space-y-1 text-sm">
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">Contact:</span>
                                <span>{app.contactNumber || 'N/A'}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">Email:</span>
                                <span>{app.email || 'N/A'}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">Passbook Number:</span>
                                <span className="font-mono text-xs">{app.passbookNumber || 'N/A'}</span>
                              </div>
                            </div>
                          </div>
                          <div>
                            <h4 className="font-medium mb-2">Land Details</h4>
                            <div className="space-y-1 text-sm">
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">Soil Type:</span>
                                <span>{app.soilType || 'Unknown'}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">Water Source:</span>
                                <span>{app.waterSource || 'Unknown'}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">Crop History:</span>
                                <span>{app.cropHistory ? (app.cropHistory.length > 30 ? app.cropHistory.substring(0, 30) + '...' : app.cropHistory) : 'None'}</span>
                              </div>
                            </div>
                          </div>
                        </div>

                        <div>
                          <h4 className="font-medium mb-2">Submitted Documents:</h4>
                          <div className="flex gap-2">
                            {app.documents.map((doc, index) => (
                              <Button key={index} variant="outline" size="sm">
                                <Eye className="w-3 h-3 mr-1" />
                                {doc}
                              </Button>
                            ))}
                          </div>
                        </div>

                        <div className="flex justify-between items-center pt-4 border-t">
                          <div className="flex gap-2">
                            <Button variant="outline" size="sm">
                              <Download className="w-3 h-3 mr-1" />
                              Download All
                            </Button>
                            <Button variant="outline" size="sm">
                              <Eye className="w-3 h-3 mr-1" />
                              View Details
                            </Button>
                          </div>
                          
                          <div className="flex gap-2">
                            <Button 
                              variant="outline"
                              size="sm"
                              onClick={() => handleVerifyApplication(app.id, 'reject')}
                              className="text-red-600 hover:text-red-700"
                            >
                              <XCircle className="w-3 h-3 mr-1" />
                              Reject
                            </Button>
                            <Button 
                              size="sm"
                              onClick={() => handleVerifyApplication(app.id, 'approve')}
                              className="bg-green-600 hover:bg-green-700"
                            >
                              <CheckCircle2 className="w-3 h-3 mr-1" />
                              Approve
                            </Button>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="approved">
              <Card>
                <CardContent className="p-6 text-center">
                  <CheckCircle2 className="w-12 h-12 mx-auto mb-4 text-green-500" />
                  <h3 className="text-lg font-medium mb-2">No Approved Applications</h3>
                  <p className="text-gray-600">Approved applications will appear here</p>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="rejected">
              <Card>
                <CardContent className="p-6 text-center">
                  <XCircle className="w-12 h-12 mx-auto mb-4 text-red-500" />
                  <h3 className="text-lg font-medium mb-2">No Rejected Applications</h3>
                  <p className="text-gray-600">Rejected applications will appear here</p>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};