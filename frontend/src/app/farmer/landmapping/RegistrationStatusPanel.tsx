'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Clock, CheckCircle2, XCircle, FileText, RefreshCw } from 'lucide-react';
import { useToast } from '../ui/use-toast';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000';

interface PlotStatus {
  id: string;
  plotName: string;
  ownerName: string;
  status: string;
  submittedDate: string;
  size: string;
  location: string;
}

interface RegistrationStatusPanelProps {
  onRefresh?: () => void;
}

export const RegistrationStatusPanel: React.FC<RegistrationStatusPanelProps> = ({ onRefresh }) => {
  const { toast } = useToast();
  const [recentRegistrations, setRecentRegistrations] = useState<PlotStatus[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchRecentRegistrations();
  }, []);

  const fetchRecentRegistrations = async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      // Fetch pending applications first (user's own registrations would need user auth)
      const response = await fetch(`${API_BASE_URL}/land-registration/plots/pending-approval`);
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const data = await response.json();
      
      // Limit to recent 5 for summary display
      setRecentRegistrations(data.slice(0, 5));
      
    } catch (err: any) {
      console.error('❌ Error fetching registrations:', err);
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status.toLowerCase()) {
      case 'pending_approval':
        return <Badge className="bg-yellow-100 text-yellow-800"><Clock className="w-3 h-3 mr-1" />Pending</Badge>;
      case 'approved':
        return <Badge className="bg-green-100 text-green-800"><CheckCircle2 className="w-3 h-3 mr-1" />Approved</Badge>;
      case 'rejected':
        return <Badge className="bg-red-100 text-red-800"><XCircle className="w-3 h-3 mr-1" />Rejected</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const handleRefresh = () => {
    fetchRecentRegistrations();
    if (onRefresh) onRefresh();
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-center">
          <div>
            <CardTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5" />
              Registration Status
            </CardTitle>
            <CardDescription>
              Recent land plot registrations and their approval status
            </CardDescription>
          </div>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={handleRefresh}
            disabled={isLoading}
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="text-center py-8">
            <RefreshCw className="w-6 h-6 mx-auto mb-2 animate-spin text-blue-500" />
            <p className="text-sm text-gray-600">Loading registrations...</p>
          </div>
        ) : error ? (
          <div className="text-center py-8">
            <XCircle className="w-6 h-6 mx-auto mb-2 text-red-500" />
            <p className="text-sm text-red-600 mb-2">{error}</p>
            <Button variant="outline" size="sm" onClick={handleRefresh}>
              Try Again
            </Button>
          </div>
        ) : recentRegistrations.length === 0 ? (
          <div className="text-center py-8">
            <FileText className="w-6 h-6 mx-auto mb-2 text-gray-400" />
            <p className="text-sm text-gray-600">No registrations found</p>
          </div>
        ) : (
          <div className="space-y-3">
            {recentRegistrations.map((registration) => (
              <div 
                key={registration.id} 
                className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className="font-medium text-sm">{registration.plotName}</h4>
                    {getStatusBadge(registration.status)}
                  </div>
                  <div className="text-xs text-gray-600">
                    <span className="font-medium">{registration.ownerName}</span>
                    <span className="mx-1">•</span>
                    <span>{registration.size}</span>
                    <span className="mx-1">•</span>
                    <span>{registration.submittedDate}</span>
                  </div>
                </div>
              </div>
            ))}
            
            {recentRegistrations.length > 0 && (
              <div className="text-center pt-2 border-t">
                <Button variant="ghost" size="sm" className="text-xs">
                  View All Registrations
                </Button>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};