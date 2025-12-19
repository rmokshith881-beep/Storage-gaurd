'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { ArrowLeft, CheckCircle, Clock, FileText, MapPin, User, AlertTriangle, Loader2, Eye, Download, XCircle, CheckCircle2, X, Phone, Mail, MapPinIcon } from 'lucide-react';
import { LandRegistrationForm } from './LandRegistrationForm';
import { usePlots } from '../../../hooks/usePlots';
import AgriChatAgent from '../AgriChatAgent';
import { useToast } from '../ui/use-toast';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000';

// Interface for pending applications from backend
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
  surveyNo?: string;
  soilType?: string;
  waterSource?: string;
  cropHistory?: string;
  extent_area?: number;
  area?: number;
  status?: string;
}

// Interface for AgriCopilot data
interface AgriCopilot {
  id: string;
  name: string;
  phone: string;
  email: string;
  specialization: string;
  location: string;
  distance: number; // in kilometers
  availability: 'available' | 'busy' | 'offline';
  rating: number;
  completedCases: number;
  profileImage?: string;
}

interface LandOnboardingProps {
  onBackToMapping?: () => void;
}

const LandOnboarding: React.FC<LandOnboardingProps> = ({ onBackToMapping }) => {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<'register' | 'plots' | 'admin'>('register');
  
  // Fetch plots data from API
  const { plots: myPlots, loading: plotsLoading, error: plotsError, refetch: refetchPlots, retryFetch, retryCount } = usePlots();
  
  // Admin verification state
  const [pendingApplications, setPendingApplications] = useState<PendingApplication[]>([]);
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminError, setAdminError] = useState<string | null>(null);
  const [processingPlots, setProcessingPlots] = useState<Set<string>>(new Set());
  
  // AgriCopilot assignment modal state
  const [showAgriCopilotModal, setShowAgriCopilotModal] = useState(false);
  const [selectedApplicationId, setSelectedApplicationId] = useState<string | null>(null);
  const [agriCopilots, setAgriCopilots] = useState<AgriCopilot[]>([]);
  const [copilotLoading, setCopilotLoading] = useState(false);
  const [assigningToCopilot, setAssigningToCopilot] = useState<string | null>(null);

  const handlePlotRegistered = () => {
    // Handle successful plot registration
    refetchPlots(); // Refresh the plots data
    setActiveTab('plots');
  };

  // Fetch pending applications from backend
  const fetchPendingApplications = async () => {
    try {
      setAdminLoading(true);
      setAdminError(null);
      
      console.log('🔍 Fetching pending applications from backend...');
      
      // Get tab ID for sessionStorage isolation
      let tabId = sessionStorage.getItem('_agri_tab_id');
      if (!tabId) {
        tabId = `tab_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        sessionStorage.setItem('_agri_tab_id', tabId);
      }
      
      // Get the correct token from tab-isolated sessionStorage
      const token = sessionStorage.getItem(`access_token__${tabId}`) || sessionStorage.getItem('access_token');
      if (!token) {
        throw new Error('No authentication token found. Please login first.');
      }
      
      console.log('🔑 [LandOnboarding] Using token:', token.substring(0, 20) + '...');
      
      const response = await fetch(`${API_BASE_URL}/land-registration/plots/pending-approval`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      console.log('📡 Response status:', response.status, response.statusText);
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const data = await response.json();
      console.log('✅ Received pending applications:', data);
      
      // Extract plots array from the new response structure
      // Handle both old format (direct array) and new format (object with plots property)
      let plots;
      if (Array.isArray(data)) {
        // Old format: direct array
        plots = data;
      } else if (data.plots && Array.isArray(data.plots)) {
        // New format: object with plots array
        plots = data.plots;
      } else {
        // Fallback: empty array
        console.warn('⚠️ Unexpected response format:', data);
        plots = [];
      }
      
      setPendingApplications(plots);
      
      // Log additional info from the structured response
      if (data.total_count !== undefined) {
        console.log(`📊 Total plots: ${data.total_count}, User: ${data.user_context?.farmer_name}`);
        console.log(`🔒 Security: Filtered by user = ${data.security_info?.filtered_by_user}`);
      } else {
        console.log(`📊 Plots loaded: ${plots.length} items`);
      }
      
    } catch (err: any) {
      console.error('❌ Error fetching pending applications:', err);
      setAdminError(err.message || 'Failed to fetch pending applications');
      toast({
        title: "Error Loading Applications",
        description: err.message || "Failed to fetch pending applications from server",
        variant: "destructive",
      });
    } finally {
      setAdminLoading(false);
    }
  };

  // Fetch nearby AgriCopilots for assignment
  const fetchNearbyAgriCopilots = async (location: string) => {
    try {
      setCopilotLoading(true);
      
      // Get tab ID for sessionStorage isolation
      let tabId = sessionStorage.getItem('_agri_tab_id');
      if (!tabId) {
        tabId = `tab_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        sessionStorage.setItem('_agri_tab_id', tabId);
      }
      
      // Get the JWT token for authentication from tab-isolated sessionStorage
      const token = sessionStorage.getItem(`access_token__${tabId}`) || sessionStorage.getItem('access_token');
      if (!token) {
        throw new Error('Authentication token not found. Please log in again.');
      }
      
      // Fetch AgriCopilots from the API
      const response = await fetch(`${API_BASE_URL}/admin/agri-copilots`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        }
      });
      
      if (!response.ok) {
        if (response.status === 401) {
          throw new Error('Authentication failed. Please log in again.');
        }
        throw new Error(`Failed to fetch AgriCopilots: ${response.status} ${response.statusText}`);
      }
      
      const data = await response.json();
      console.log('📡 Fetched AgriCopilots:', data);
      
      // Transform the API response to match our AgriCopilot interface
      const copilots: AgriCopilot[] = Array.isArray(data) ? data.map((copilot: any) => ({
        id: copilot.id || copilot._id || `ac-${Date.now()}`,
        name: copilot.name || copilot.full_name || 'Unknown Expert',
        phone: copilot.phone || copilot.phone_number || copilot.contact_number || 'Contact not available',
        email: copilot.email || copilot.email_address || 'Email not available',
        specialization: copilot.specialization || copilot.expertise || copilot.skills || 'General Agriculture',
        location: copilot.location || copilot.address || copilot.city || 'Location not specified',
        distance: copilot.distance || Math.random() * 10 + 1, // Random distance if not provided
        availability: copilot.availability || copilot.status || 'available',
        rating: copilot.rating || copilot.average_rating || (4.0 + Math.random()), // Default rating if not provided
        completedCases: copilot.completedCases || copilot.completed_jobs || copilot.total_cases || Math.floor(Math.random() * 200) + 50,
        profileImage: copilot.profileImage || copilot.profile_picture || copilot.avatar || '/agri-pilot-expert.jpg'
      })) : [];
      
      // Sort by availability (available first) then by distance
      const sortedCopilots = copilots.sort((a, b) => {
        if (a.availability === 'available' && b.availability !== 'available') return -1;
        if (a.availability !== 'available' && b.availability === 'available') return 1;
        return a.distance - b.distance;
      });
      
      setAgriCopilots(sortedCopilots);
      
    } catch (error: any) {
      console.error('❌ Error fetching AgriCopilots:', error);
      toast({
        title: "Error Loading AgriCopilots",
        description: error.message || "Failed to load agricultural experts from server",
        variant: "destructive",
      });
      
      // Set empty array as fallback
      setAgriCopilots([]);
    } finally {
      setCopilotLoading(false);
    }
  };

  // Handle proceed to approve with auto-validation or show AgriCopilot modal
  const handleProceedToApprove = async (appId: string) => {
    const application = pendingApplications.find(app => app.id === appId);
    
    // If status is ASSIGN_AGRI_COPILOT, show the AgriCopilot selection modal
    if (application?.status === 'ASSIGN_AGRI_COPILOT') {
      setSelectedApplicationId(appId);
      setShowAgriCopilotModal(true);
      await fetchNearbyAgriCopilots(application.location);
      return;
    }
    
    // Otherwise, proceed with normal auto-validation flow
    try {
      console.log(`🚀 Processing proceed-to-approve for application: ${appId}`);
      
      // Get tab ID for sessionStorage isolation
      let tabId = sessionStorage.getItem('_agri_tab_id');
      if (!tabId) {
        tabId = `tab_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        sessionStorage.setItem('_agri_tab_id', tabId);
      }
      
      // Get authentication token from tab-isolated sessionStorage
      const token = sessionStorage.getItem(`access_token__${tabId}`) || sessionStorage.getItem('access_token');
      if (!token) {
        throw new Error('Authentication token not found. Please login again.');
      }
      
      // Add to processing set to show loading
      setProcessingPlots(prev => new Set(prev.add(appId)));
      
      const response = await fetch(`${API_BASE_URL}/land-registration/proceed-to-approve/${appId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to process approval');
      }
      
      const result = await response.json();
      console.log('✅ Proceed-to-approve result:', result);
      
      // Show different messages based on the result
      if (result.approval_result === 'auto_approved') {
        toast({
          title: 'Plot Automatically Approved! 🎉',
          description: 'Survey number and extent area match land records perfectly.',
        });
      } else if (result.approval_result === 'assigned_to_copilot') {
        toast({
          title: 'Assigned to Agri Copilot 🤖',
          description: result.message || 'Plot requires manual verification due to data mismatches.',
          variant: "default",
        });
      }
      
      // Refresh the pending applications list
      await fetchPendingApplications();
      
    } catch (error: any) {
      console.error('❌ Error in proceed-to-approve:', error);
      toast({
        title: 'Processing Failed',
        description: error.message || 'Failed to process plot approval',
        variant: "destructive",
      });
    } finally {
      // Remove from processing set
      setProcessingPlots(prev => {
        const newSet = new Set(prev);
        newSet.delete(appId);
        return newSet;
      });
    }
  };

  // Handle assignment to specific AgriCopilot
  const assignToAgriCopilot = async (copilotId: string) => {
    if (!selectedApplicationId) return;
    
    try {
      setAssigningToCopilot(copilotId);
      
      // In production, this would be an API call to assign the case
      // const response = await fetch(`http://localhost:8000/api/land-registration/assign-copilot`, {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({ 
      //     applicationId: selectedApplicationId, 
      //     copilotId: copilotId 
      //   })
      // });
      
      // Mock assignment for demonstration
      await new Promise(resolve => setTimeout(resolve, 1500)); // Simulate API call
      
      const selectedCopilot = agriCopilots.find(c => c.id === copilotId);
      
      toast({
        title: 'Successfully Assigned! 🎯',
        description: `Case assigned to ${selectedCopilot?.name}. They will contact you within 24 hours.`,
      });
      
      // Close modal and refresh applications
      setShowAgriCopilotModal(false);
      setSelectedApplicationId(null);
      await fetchPendingApplications();
      
    } catch (error: any) {
      console.error('❌ Error assigning to AgriCopilot:', error);
      toast({
        title: 'Assignment Failed',
        description: error.message || 'Failed to assign case to AgriCopilot',
        variant: "destructive",
      });
    } finally {
      setAssigningToCopilot(null);
    }
  };

  // Handle direct approve/reject actions (for reject button)
  const handleVerifyApplication = async (appId: string, action: 'reject') => {
    try {
      console.log(`🔄 ${action === 'reject' ? 'Rejecting' : 'Processing'} application: ${appId}`);
      
      // Add to processing set for reject action
      setProcessingPlots(prev => new Set(prev.add(appId)));
      
      const statusUpdate = {
        status: action === 'reject' ? 'REJECTED' : 'APPROVED',
        notes: action === 'reject' ? 'Rejected by admin' : 'Approved by admin'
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
        title: action === 'reject' ? 'Application Rejected' : 'Application Approved',
        description: `Application ${appId} has been ${action}d successfully.`,
        variant: action === 'reject' ? 'destructive' : 'default',
      });
      
      // Refresh the pending applications list
      await fetchPendingApplications();
      
    } catch (error: any) {
      console.error(`❌ Error ${action}ing application:`, error);
      toast({
        title: `${action === 'reject' ? 'Rejection' : 'Approval'} Failed`,
        description: error.message || `Failed to ${action} application`,
        variant: "destructive",
      });
    } finally {
      // Remove from processing set
      setProcessingPlots(prev => {
        const newSet = new Set(prev);
        newSet.delete(appId);
        return newSet;
      });
    }
  };

  // Fetch pending applications when admin tab is accessed
  useEffect(() => {
    if (activeTab === 'admin') {
      fetchPendingApplications();
    }
  }, [activeTab]);

  // Helper function for priority badges
  // const getPriorityBadge = (priority: string) => {
  //   switch (priority) {
  //     case 'high':
  //       return <Badge className="bg-red-100 text-red-800">High Priority</Badge>;
  //     case 'medium':
  //       return <Badge className="bg-yellow-100 text-yellow-800">Medium</Badge>;
  //     case 'low':
  //       return <Badge className="bg-green-100 text-green-800">Low</Badge>;
  //     default:
  //       return <Badge variant="secondary">Normal</Badge>;
  //   }
  // };

  return (
    <div className="min-h-screen field-gradient">
      <div className="max-w-7xl mx-auto px-4 py-4">
        <AgriChatAgent />
        {/* Header with Back Button - Reduced padding */}
        <div className="mb-4">
          <div className="flex items-center gap-4 mb-3">
            {onBackToMapping && (
              <Button 
                variant="outline" 
                onClick={onBackToMapping}
                className="flex items-center gap-2"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Land Mapping
              </Button>
            )}
            <div>
              <h1 className="text-2xl font-bold">Land Onboarding & Registration</h1>
              <p className="text-muted-foreground text-sm">భూమి రిజిస్ట్రేషన్ మరియు ధృవీకరణ</p>
            </div>
          </div>
        </div>

        {/* Tab Navigation - Reduced margin */}
        <div className="flex flex-wrap gap-2 mb-4 border-b">
          <Button
            variant={activeTab === 'register' ? 'default' : 'ghost'}
            onClick={() => setActiveTab('register')}
            className="rounded-t-lg rounded-b-none"
          >
            <MapPin className="w-4 h-4 mr-2" />
            Register New Plot
          </Button>
          <Button
            variant={activeTab === 'admin' ? 'default' : 'ghost'}
            onClick={() => setActiveTab('admin')}
            className="rounded-t-lg rounded-b-none"
          >
            <FileText className="w-4 h-4 mr-2" />
            Verification ({adminLoading ? '...' : pendingApplications.length})
          </Button>
          <Button
            variant={activeTab === 'plots' ? 'default' : 'ghost'}
            onClick={() => setActiveTab('plots')}
            className="rounded-t-lg rounded-b-none"
          >
            <User className="w-4 h-4 mr-2" />
            My Plots ({plotsLoading ? '...' : myPlots.length})
          </Button>
          
        </div>

        {/* Tab Content - Reduced spacing */}
        <div className="space-y-4">
          
          {/* Register New Plot Tab */}
          {activeTab === 'register' && (
            <div>
              <LandRegistrationForm onPlotRegistered={handlePlotRegistered} />
            </div>
          )}

          {/* My Plots Tab */}
          {activeTab === 'plots' && (
            <div className="grid gap-4">
              {/* Header with refresh button */}
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-xl font-semibold">Registered Plots according to survey number</h2>
                  <p className="text-muted-foreground text-sm">Manage your land plots and their verification status</p>
                </div>
                <Button 
                  variant="outline" 
                  onClick={refetchPlots}
                  disabled={plotsLoading}
                  className="flex items-center gap-2"
                  aria-label="Refresh Plots"
                >
                  {plotsLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <MapPin className="w-4 h-4" />
                  )}
                  Refresh
                </Button>
              </div>

              {/* Error State */}
              {plotsError && (
                <Card className="border-red-200 bg-red-50">
                  <CardContent className="flex items-center justify-between p-4">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="w-5 h-5 text-red-500" />
                      <div>
                        <p className="text-red-800 font-medium">Error loading plots</p>
                        <p className="text-red-600 text-sm">{plotsError}</p>
                        {retryCount > 0 && (
                          <p className="text-red-500 text-xs">Retry attempts: {retryCount}/3</p>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={refetchPlots}
                        disabled={plotsLoading}
                      >
                        {plotsLoading ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          'Refresh'
                        )}
                      </Button>
                      {retryCount < 3 && (
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={retryFetch}
                          disabled={plotsLoading}
                          className="text-blue-600 border-blue-200 hover:bg-blue-50"
                        >
                          Auto Retry
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Loading State */}
              {plotsLoading ? (
                <div className="flex justify-center items-center py-12">
                  <Loader2 className="w-8 h-8 animate-spin text-gray-500" />
                  <span className="ml-2 text-gray-500">Loading your plots...</span>
                </div>
              ) : (
                <>
                  {/* Plots Grid */}
                  <div className="grid gap-4 md:grid-cols-2">
                    {myPlots.map((plot) => (
                      <Card key={plot.id} className="hover:shadow-md transition-shadow">
                        <CardHeader className="pb-3">
                          <div className="flex items-start justify-between">
                            <div>
                              <CardTitle className="text-lg">{plot.name}</CardTitle>
                              {/* <CardDescription>{plot.id}</CardDescription> */}
                            </div>
                            <Badge 
                              variant={plot.status === 'verified' || plot.status === 'approved' ? 'default' : 'secondary'}
                              className={
                                plot.status === 'verified' || plot.status === 'approved' ? 'bg-green-500' : 
                                plot.status === 'rejected' ? 'bg-red-500' : 
                                plot.status === 'assign_agri_copilot' ? 'bg-orange-500' :
                                'bg-yellow-500'
                              }
                            >
                              {plot.status === 'verified' || plot.status === 'approved' ? (
                                <CheckCircle className="w-3 h-3 mr-1" />
                              ) : plot.status === 'rejected' ? (
                                <AlertTriangle className="w-3 h-3 mr-1" />
                              ) : (
                                <Clock className="w-3 h-3 mr-1" />
                              )}
                              {plot.status === 'verified' ? 'Verified' : 
                               plot.status === 'approved' ? 'Approved' :
                               plot.status === 'rejected' ? 'Rejected' :
                               plot.status === 'pending_approval' ? 'Pending' :
                               plot.status === 'assign_agri_copilot' ? 'Agri Copilot Review' :
                               plot.status.charAt(0).toUpperCase() + plot.status.slice(1)}
                            </Badge>
                          </div>
                        </CardHeader>
                        <CardContent className="pt-0">
                          <div className="space-y-2 text-sm">
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Area:</span>
                              <span className="font-medium">{plot.area || 'Not specified'}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Location:</span>
                              <span className="font-medium">{plot.location}</span>
                            </div>
                            {plot.ownerName && (
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">Owner:</span>
                                <span className="font-medium">{plot.ownerName}</span>
                              </div>
                            )}
                            {plot.surveyNo && (
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">Survey No:</span>
                                <span className="font-mono text-xs">{plot.surveyNo}</span>
                              </div>
                            )}
                          </div>
                          <div className="flex gap-2 mt-4">
                            <Button variant="outline" size="sm" className="flex-1">
                              View Details
                            </Button>
                            <Button variant="outline" size="sm" className="flex-1">
                              Edit Plot
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>

                  {/* Empty State */}
                  {myPlots.length === 0 && !plotsLoading && (
                    <Card className="text-center py-12">
                      <CardContent>
                        <MapPin className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                        <h3 className="text-lg font-semibold mb-2">No Plots Registered</h3>
                        <p className="text-muted-foreground mb-4">Start by registering your first land plot</p>
                        <Button onClick={() => setActiveTab('register')}>
                          Register New Plot
                        </Button>
                      </CardContent>
                    </Card>
                  )}
                </>
              )}
            </div>
          )}

          {/* Admin Verification Tab */}
          {activeTab === 'admin' && (
            <div className="grid gap-4">
              {/* Header with refresh button */}
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-xl font-semibold"> Verification Panel</h2>
                  <p className="text-muted-foreground text-sm">Review and verify land ownership applications</p>
                </div>
                <Button 
                  variant="outline" 
                  onClick={fetchPendingApplications}
                  disabled={adminLoading}
                  className="flex items-center gap-2"
                  aria-label="Refresh Verification Panel"
                >
                  {adminLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <FileText className="w-4 h-4" />
                  )}
                  Refresh
                </Button>
              </div>

              {/* Loading State */}
              {adminLoading ? (
                <Card>
                  <CardContent className="p-6 text-center">
                    <Loader2 className="w-8 h-8 mx-auto mb-4 animate-spin text-blue-500" />
                    <h3 className="text-lg font-medium mb-2">Loading Applications...</h3>
                    <p className="text-gray-600">Fetching pending applications from server</p>
                  </CardContent>
                </Card>
              ) : adminError ? (
                <Card>
                  <CardContent className="p-6 text-center">
                    <XCircle className="w-8 h-8 mx-auto mb-4 text-red-500" />
                    <h3 className="text-lg font-medium mb-2">Error Loading Applications</h3>
                    <p className="text-gray-600 mb-4">{adminError}</p>
                    <Button onClick={fetchPendingApplications} variant="outline">
                      Try Again
                    </Button>
                  </CardContent>
                </Card>
              ) : pendingApplications.length === 0 ? (
                <Card className="text-center py-12">
                  <CardContent>
                    <Clock className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-semibold mb-2">No Pending Applications</h3>
                    <p className="text-muted-foreground">All applications have been processed</p>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4">
                  {pendingApplications.map((app) => (
                    <Card key={app.id} className="border-l-4 border-l-yellow-500">
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between">
                          <div>
                            <CardTitle className="text-lg">{app.plotName}</CardTitle>
                            <CardDescription>
                              Owner: {app.ownerName} • {app.size} • {app.location}
                            </CardDescription>
                          </div>
                          <div className="flex gap-2">
                            {/* {getPriorityBadge(app.priority)} */}
                            <Badge variant="outline">
                              <Clock className="w-3 h-3 mr-1" />
                              {app.submittedDate}
                            </Badge>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="pt-0">
                        <div className="grid md:grid-cols-2 gap-4">
                          <div>
                            <h4 className="font-semibold mb-2">Plot Information</h4>
                            <div className="space-y-1 text-sm">
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">Area:</span>
                                <span>{app.size}</span>
                              </div>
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
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">Survey Number:</span>
                                <span className="font-mono text-xs">{app.surveyNo || 'N/A'}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">Soil Type:</span>
                                <span>{app.soilType || 'Unknown'}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">Water Source:</span>
                                <span>{app.waterSource || 'Unknown'}</span>
                              </div>
                            </div>
                          </div>
                          
                          <div>
                            <h4 className="font-semibold mb-2">Submitted Documents</h4>
                            <div className="space-y-1">
                              {app.documents.map((doc, index) => (
                                <div key={index} className="flex items-center gap-2 text-sm">
                                  <CheckCircle className="w-3 h-3 text-green-500" />
                                  <span>{doc}</span>
                                </div>
                              ))}
                            </div>
                            {app.cropHistory && (
                              <div className="mt-3">
                                <h4 className="font-semibold mb-1">Crop History</h4>
                                <p className="text-sm text-muted-foreground">{app.cropHistory}</p>
                              </div>
                            )}
                          </div>
                        </div>
                        
                        <div className="flex justify-between items-center pt-4 border-t mt-4">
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
                              disabled={processingPlots.has(app.id)}
                              className="text-red-600 hover:text-red-700"
                            >
                              {processingPlots.has(app.id) ? (
                                <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                              ) : (
                                <XCircle className="w-3 h-3 mr-1" />
                              )}
                              {processingPlots.has(app.id) ? 'Rejecting...' : 'Reject'}
                            </Button>
                            <Button 
                              size="sm"
                              onClick={() => handleProceedToApprove(app.id)}
                              disabled={processingPlots.has(app.id)}
                              className="bg-green-600 hover:bg-green-700 disabled:bg-gray-400"
                            >
                              {processingPlots.has(app.id) ? (
                                <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                              ) : (
                                <CheckCircle2 className="w-3 h-3 mr-1" />
                              )}
                              {processingPlots.has(app.id) 
                                ? (app.status === "ASSIGN_AGRI_COPILOT" ? 'Assigning...' : 'Processing...') 
                                : (app.status === "ASSIGN_AGRI_COPILOT" ? 'Assign Agri coplit' : 'Proceed to Approve')
                              }
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}

        </div>
      </div>

      {/* AgriCopilot Assignment Modal */}
      {showAgriCopilotModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-6 border-b">
              <div>
                <h2 className="text-xl font-semibold">Assign to AgriCopilot</h2>
                <p className="text-sm text-muted-foreground mt-1">
                  Select an agricultural expert to review this case
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setShowAgriCopilotModal(false);
                  setSelectedApplicationId(null);
                }}
                className="h-8 w-8 p-0"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            {/* Modal Content */}
            <div className="p-6 max-h-[70vh] overflow-y-auto">
              {copilotLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
                  <span className="ml-3 text-gray-600">Loading nearby AgriCopilots...</span>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="text-sm text-muted-foreground mb-4">
                    Found {agriCopilots.length} agricultural experts in your area
                  </div>
                  
                  {agriCopilots.map((copilot) => (
                    <Card
                      key={copilot.id}
                      className={`cursor-pointer transition-all hover:shadow-md border-2 ${
                        copilot.availability === 'available' 
                          ? 'border-green-200 hover:border-green-300' 
                          : copilot.availability === 'busy'
                          ? 'border-yellow-200 hover:border-yellow-300'
                          : 'border-gray-200 hover:border-gray-300 opacity-60'
                      }`}
                      onClick={() => copilot.availability === 'available' && assignToAgriCopilot(copilot.id)}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-start gap-4">
                          {/* Profile Image */}
                          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-green-400 to-blue-500 flex items-center justify-center text-white font-bold text-lg">
                            {copilot.name.split(' ').map(n => n[0]).join('')}
                          </div>
                          
                          {/* Copilot Info */}
                          <div className="flex-1">
                            <div className="flex items-start justify-between">
                              <div>
                                <h3 className="font-semibold text-lg">{copilot.name}</h3>
                                <p className="text-sm text-muted-foreground">{copilot.specialization}</p>
                                <div className="flex items-center gap-4 mt-2 text-sm">
                                  <div className="flex items-center gap-1">
                                    <MapPinIcon className="w-3 h-3" />
                                    <span>{copilot.location}</span>
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <span className="text-muted-foreground">Distance:</span>
                                    <span className="font-medium">{copilot.distance} km</span>
                                  </div>
                                </div>
                              </div>
                              
                              {/* Status Badge */}
                              <Badge 
                                variant="outline"
                                className={
                                  copilot.availability === 'available' 
                                    ? 'border-green-500 text-green-700 bg-green-50' 
                                    : copilot.availability === 'busy'
                                    ? 'border-yellow-500 text-yellow-700 bg-yellow-50'
                                    : 'border-gray-500 text-gray-700 bg-gray-50'
                                }
                              >
                                {copilot.availability === 'available' ? '🟢 Available' : 
                                 copilot.availability === 'busy' ? '🟡 Busy' : 
                                 '🔴 Offline'}
                              </Badge>
                            </div>
                            
                            {/* Contact & Stats */}
                            <div className="flex items-center justify-between mt-3">
                              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                                <div className="flex items-center gap-1">
                                  <Phone className="w-3 h-3" />
                                  <span>{copilot.phone}</span>
                                </div>
                                <div className="flex items-center gap-1">
                                  <Mail className="w-3 h-3" />
                                  <span>{copilot.email}</span>
                                </div>
                              </div>
                              
                              <div className="flex items-center gap-4 text-sm">
                                <div className="text-center">
                                  <div className="font-semibold">⭐ {copilot.rating}</div>
                                  <div className="text-xs text-muted-foreground">Rating</div>
                                </div>
                                <div className="text-center">
                                  <div className="font-semibold">{copilot.completedCases}</div>
                                  <div className="text-xs text-muted-foreground">Cases</div>
                                </div>
                              </div>
                            </div>
                            
                            {/* Assign Button */}
                            <div className="mt-4 flex justify-end">
                              <Button
                                size="sm"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  assignToAgriCopilot(copilot.id);
                                }}
                                disabled={
                                  copilot.availability !== 'available' || 
                                  assigningToCopilot === copilot.id
                                }
                                className={
                                  copilot.availability === 'available' 
                                    ? 'bg-green-600 hover:bg-green-700' 
                                    : ''
                                }
                              >
                                {assigningToCopilot === copilot.id ? (
                                  <>
                                    <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                                    Assigning...
                                  </>
                                ) : (
                                  copilot.availability === 'available' 
                                    ? 'Assign Case' 
                                    : copilot.availability === 'busy' 
                                    ? 'Currently Busy' 
                                    : 'Offline'
                                )}
                              </Button>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        .field-gradient {
          background: linear-gradient(to bottom right, var(--background) 0%, var(--muted) 100%);
        }
      `}</style>
    </div>
  );
};

export default LandOnboarding;