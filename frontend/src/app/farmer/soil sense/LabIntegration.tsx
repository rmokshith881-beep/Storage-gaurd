import React, { useState, useEffect } from 'react';
import { Button } from "../ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Badge } from "../ui/badge";
import { 
  ArrowLeft, 
  FileText,
  Download
} from "lucide-react";
import AgriChatAgent from "../AgriChatAgent";
import AgriAIPilotSidePeek from "../AgriAIPilotSidePeek";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000'; 

// Helper function to get authentication token from tab-isolated sessionStorage
const getAuthToken = (): string | null => {
  if (typeof window === 'undefined') return null;
  
  // Get tab ID for sessionStorage isolation
  const tabId = sessionStorage.getItem('_agri_tab_id');
  
  if (tabId) {
    // Try tab-isolated token first (double underscore format)
    const tabToken = sessionStorage.getItem(`access_token__${tabId}`);
    if (tabToken) {
      return tabToken;
    }
  }
  
  // Fallback to standard keys in sessionStorage only
  return (
    sessionStorage.getItem('access_token') ||
    sessionStorage.getItem('token') ||
    sessionStorage.getItem('authToken') ||
    null
  );
};

interface LabIntegrationProps {
  onBackToSoilSense?: () => void;
  authToken?: string | null;
  services?: Array<{
    title: string;
    titleTelugu: string;
    description: string;
    descriptionTelugu: string;
    duration: string;
    price: string;
    icon: React.ElementType;
    available: boolean;
  }>;
  reports?: Array<{
    id: string;
    labName: string;
    testType: string;
    sampleDate: string;
    reportDate: string;
    status: string;
    cost: string;
    plots: string[];
  }>;
}

const LabIntegration = ({ onBackToSoilSense, authToken, services = [], reports = [] }: LabIntegrationProps) => {
  // 🚨 IMMEDIATE DEBUG - This should ALWAYS log when component loads
  console.log("🚨🚨🚨 [LabIntegration] COMPONENT IS LOADING!");
  console.log("🚨 [LabIntegration] authToken received:", authToken ? `YES (${authToken.substring(0, 20)}...)` : "NO");
  console.log("🚨 [LabIntegration] services prop:", services.length);
  console.log("🚨 [LabIntegration] reports prop:", reports.length);

  const [soilSenseServices] = useState(services);
  const [recentReports, setRecentReports] = useState(reports);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const base = API_BASE_URL;

  // Make debug function globally available for troubleshooting
  useEffect(() => {
    if (typeof window !== 'undefined') {
      (window as any).debugLabIntegrationAuth = () => {
        console.log("🔍 [LabIntegration Debug] All sessionStorage keys:");
        for (let i = 0; i < sessionStorage.length; i++) {
          const key = sessionStorage.key(i);
          if (key && (key.includes('token') || key.includes('_agri') || key.includes('auth'))) {
            const value = sessionStorage.getItem(key);
            console.log(`🔍 [LabIntegration Debug] ${key}: ${value ? '(present)' : '(null)'}`);
          }
        }
        const currentToken = getBestAuthToken();
        console.log(`🔍 [LabIntegration Debug] Current token result: ${currentToken ? 'Found token' : 'No token'}`);
        
        // Check token expiry if available
        if (currentToken) {
          try {
            const payload = JSON.parse(atob(currentToken.split('.')[1]));
            const exp = payload.exp * 1000;
            const now = Date.now();
            const timeLeft = exp - now;
            
            if (timeLeft < 0) {
              console.warn(`🔍 [LabIntegration Debug] ⚠️ Token expired ${Math.abs(timeLeft / 1000 / 60).toFixed(1)} minutes ago`);
            } else {
              console.log(`🔍 [LabIntegration Debug] ✅ Token valid for ${(timeLeft / 1000 / 60).toFixed(1)} more minutes`);
            }
          } catch (e) {
            console.warn("🔍 [LabIntegration Debug] ⚠️ Could not decode token:", e);
          }
        }
      };
    }
  }, []);

  // Helper to get the best available token
  const getBestAuthToken = (): string | null => {
    console.log("🔍 [LabIntegration] getBestAuthToken called");
    console.log("🔍 [LabIntegration] authToken prop:", authToken ? `present (${authToken.substring(0, 20)}...)` : "not provided");
    
    // First try the prop token if provided
    if (authToken) {
      console.log("🔍 [LabIntegration] Using authToken prop");
      return authToken;
    }
    
    // Fall back to sessionStorage
    console.log("🔍 [LabIntegration] No prop token, calling getAuthToken() for sessionStorage...");
    const sessionToken = getAuthToken();
    console.log("🔍 [LabIntegration] getAuthToken() returned:", sessionToken ? `found (${sessionToken.substring(0, 20)}...)` : "not found");
    
    // Debug: Log all sessionStorage keys to understand what's available
    if (!sessionToken) {
      console.log("🔍 [LabIntegration] No sessionToken, debugging sessionStorage contents:");
      console.log("🔍 [LabIntegration] Total sessionStorage keys:", sessionStorage.length);
      for (let i = 0; i < sessionStorage.length; i++) {
        const key = sessionStorage.key(i);
        if (key) {
          const value = sessionStorage.getItem(key);
          console.log(`🔍 [LabIntegration] Key: "${key}" = ${value ? (key.includes('token') ? `(token - ${value.substring(0, 20)}...)` : value) : '(null)'}`);
        }
      }
    }
    
    const finalToken = sessionToken ?? authToken ?? null;
    console.log("🔍 [LabIntegration] Final token decision:", finalToken ? `using token (${finalToken.substring(0, 20)}...)` : "NO TOKEN AVAILABLE");
    
    return finalToken;
  };

  useEffect(() => {
    let mounted = true;
    
    // Immediate debug logging
    console.log("🚀 [LabIntegration] useEffect starting");
    console.log("🚀 [LabIntegration] authToken prop received:", authToken ? `YES (${authToken.substring(0, 20)}...)` : "NO");
    console.log("🚀 [LabIntegration] base URL:", base);
    
    const fetchReports = async () => {
      console.log("🔄 [LabIntegration] fetchReports function starting");
      setLoading(true);
      setError(null);
      try {
        // Get authentication token - prefer prop, fallback to sessionStorage
        console.log("🔍 [LabIntegration] About to call getBestAuthToken()");
        const token = getBestAuthToken();
        console.log("🔍 [LabIntegration] getBestAuthToken() returned:", token ? `token found (${token.substring(0, 20)}...)` : "NO TOKEN");
        
        if (!token) {
          console.error("🚫 [LabIntegration] No token available - aborting fetch");
          throw new Error('Authentication token not found. Please log in again.');
        }
        
        console.log("🔑 [LabIntegration] Making API call with token:", token.substring(0, 20) + "...");
        console.log("🔑 [LabIntegration] Full API URL:", `${base}/soil-sense/reports`);
        
        // Test token validity first with a simple endpoint
        console.log("🧪 [LabIntegration] Testing token validity first...");
        const testRes = await fetch(`${base}/soil-sense/recommendations?plot_id=test`, {
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          }
        });
        console.log("🧪 [LabIntegration] Token test response status:", testRes.status);
        
        if (testRes.status === 401) {
          console.error("🚫 [LabIntegration] Token test failed with 401 - token is invalid");
          throw new Error('Authentication failed. Please log in again.');
        }
        
        // Now try the reports endpoint
        console.log("📊 [LabIntegration] Token test passed, now calling reports endpoint...");
        const res = await fetch(`${base}/soil-sense/reports`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
            'Accept': 'application/json',
            'Cache-Control': 'no-cache'
          }
        });
        
        console.log("📊 [LabIntegration] Reports API response status:", res.status);
        
        if (!res.ok) {
          const responseText = await res.text();
          console.error("❌ [LabIntegration] Error response body:", responseText);
          
          if (res.status === 401) {
            console.error("🚫 [LabIntegration] 401 Unauthorized - Token may be expired or invalid");
            throw new Error('Authentication failed. Token may be expired. Please log in again.');
          }
          throw new Error(`Failed to fetch reports: ${res.status} ${res.statusText}`);
        }
        
        const data = await res.json();
        console.log("📊 [LabIntegration] API response data type:", Array.isArray(data) ? `array with ${data.length} items` : typeof data);
        
        if (!mounted) return;
        
        if (Array.isArray(data)) {
          setRecentReports(data);
          console.log("✅ [LabIntegration] Successfully fetched", data.length, "reports");
        } else {
          setRecentReports([]);
          console.log("📊 [LabIntegration] No reports data or invalid format");
        }
      } catch (err: any) {
        if (!mounted) return;
        console.error("❌ [LabIntegration] Fetch error:", err);
        setError(err?.message || "Failed to fetch reports");
        setRecentReports([]);
      } finally {
        if (mounted) {
          console.log("🏁 [LabIntegration] fetchReports completed, setting loading to false");
          setLoading(false);
        }
      }
    };

    // Only fetch if we have a token
    console.log("🤔 [LabIntegration] Checking if we should fetch...");
    const token = getBestAuthToken();
    if (token) {
      console.log("✅ [LabIntegration] Token available, starting fetch");
      fetchReports();
    } else {
      console.warn("🚫 [LabIntegration] No token available, skipping fetch");
      setError("Authentication required. Please log in again.");
      setLoading(false);
    }

    return () => { 
      console.log("🧹 [LabIntegration] useEffect cleanup");
      mounted = false; 
    };
  }, [base, authToken]); // Re-run when authToken changes

  const getReportStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-success/10 text-success border-success/20';
      case 'in-progress': return 'bg-warning/10 text-warning border-warning/20';
      case 'pending': return 'bg-muted/10 text-muted-foreground border-muted/20';
      default: return 'bg-muted/10 text-muted-foreground border-muted/20';
    }
  };

  const handleDownload = (reportId: string) => {
    // Get authentication token for download - prefer prop, fallback to sessionStorage
    const token = getBestAuthToken();
    if (!token) {
      alert('Authentication token not found. Please log in again.');
      return;
    }
    
    console.log("🔑 [LabIntegration] Download with token:", token.substring(0, 20) + "...");
    
    // Create download URL with authentication
    const url = `${base}/soil-sense/download/${reportId}`;
    
    // For authenticated downloads, we need to fetch with auth headers
    fetch(url, {
      headers: {
        'Authorization': `Bearer ${token}`,
      }
    })
    .then(response => {
      console.log("🔑 [LabIntegration] Download response status:", response.status);
      if (!response.ok) {
        if (response.status === 401) {
          throw new Error('Authentication failed. Token may be expired. Please log in again.');
        }
        throw new Error(`Download failed: ${response.status}`);
      }
      return response.blob();
    })
    .then(blob => {
      // Create download link
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = `lab-report-${reportId}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(downloadUrl);
    })
    .catch(error => {
      console.error('Download error:', error);
      alert(`Failed to download report: ${error.message}`);
    });
  };

  return (
    <div className="min-h-screen field-gradient">
      
      <AgriChatAgent />
      <AgriAIPilotSidePeek
        agentType="SoilSense"
        agentName="Lab Integration"
        agentNameTelugu="ల్యాబ్ ఇంటిగ్రేషన్"
        services={soilSenseServices}
      />
      
      <div className="ml-0 min-h-screen">
        <div className="max-w-7xl mx-auto px-1 py-2">
          {/* Header with Back Button */}
          <div className="flex items-center gap-4 mb-6">
            <Button variant="outline" onClick={onBackToSoilSense} className="flex items-center gap-2">
              <ArrowLeft className="w-4 h-4" />
              Back to SoilSense
            </Button>
            <div className="flex-1">
              <h1 className="text-2xl font-bold">Lab Integration | ల్యాబ్ ఇంటిగ్రేషన్</h1>
            </div>
          </div>
          
          {/* Lab Reports Section */}
          <div className="space-y-6">
              <Card className="agri-card">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="w-5 h-5 text-primary" />
                    Recent Lab Reports | ఇటీవలి ల్యాబ్ రిపోర్ట్లు
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {loading && <div className="text-sm text-muted-foreground">Loading reports...</div>}
                    {error && <div className="text-sm text-red-600">{error}</div>}
                    {!loading && !recentReports?.length && !error && (
                      <div className="text-sm text-muted-foreground">No recent reports available.</div>
                    )}
                    {recentReports.map((report) => (
                      <div key={report.id} className="p-4 border border-border rounded-lg">
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <h4 className="font-semibold text-sm">{report.testType}</h4>
                            <p className="text-xs text-muted-foreground">Report ID: {report.id}</p>
                          </div>
                          <Badge className={getReportStatusColor(report.status)}>
                            {report.status.replace('-', ' ').charAt(0).toUpperCase() + report.status.slice(1)}
                          </Badge>
                        </div>
                        
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                          <div>
                            <p className="font-medium">Lab</p>
                            <p className="text-muted-foreground">{report.labName}</p>
                          </div>
                          <div>
                            <p className="font-medium">Sample Date</p>
                            <p className="text-muted-foreground">{report.sampleDate}</p>
                          </div>
                          <div>
                            <p className="font-medium">Report Date</p>
                            <p className="text-muted-foreground">{report.reportDate}</p>
                          </div>
                          <div>
                            <p className="font-medium">Cost</p>
                            <p className="text-muted-foreground">{report.cost}</p>
                          </div>
                        </div>
                        
                        <div className="mt-3">
                          <p className="text-sm font-medium">Plots Tested:</p>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {report.plots.map((plot: string, index: number) => (
                              <Badge key={index} variant="outline" className="text-xs">
                                {plot}
                              </Badge>
                            ))}
                          </div>
                        </div>
                        
                        {report.status === 'completed' && (
                          <div className="flex gap-2 mt-3">
                            <Button size="sm" variant="outline" onClick={() => handleDownload(report.id)}>
                              <Download className="w-3 h-3 mr-1" />
                              Download PDF
                            </Button>
                            <Button 
                              size="sm" 
                              variant="outline"
                              onClick={onBackToSoilSense}
                            >
                              View in Health Card
                            </Button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-4 justify-center mt-8">
            <Button onClick={onBackToSoilSense}>
              Request New Test
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LabIntegration;