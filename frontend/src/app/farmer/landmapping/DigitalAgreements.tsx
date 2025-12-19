import React, { useEffect, useState, useCallback } from 'react';
// Simple Modal component for PDF viewing
const Modal: React.FC<{ open: boolean; onClose: () => void; children: React.ReactNode }> = ({ open, onClose, children }) => {
  if (!open) return null;
  return (
    <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', background: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ background: '#fff', borderRadius: 8, maxWidth: '90vw', maxHeight: '90vh', overflow: 'auto', position: 'relative', padding: 0 }}>
        <button onClick={onClose} style={{ position: 'absolute', top: 8, right: 8, zIndex: 2, background: '#eee', border: 'none', borderRadius: 4, padding: '4px 10px', cursor: 'pointer', fontWeight: 600 }}>Close</button>
        {children}
      </div>
    </div>
  );
};
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { FileText, Download, Eye, Edit, Calendar, User, Loader2, AlertTriangle } from 'lucide-react';

// AgreementData type for local use
type AgreementData = {
  lease_type: string;
  plot_name: { plot: string } | null;
  lessee_name: string;
  created_at: string;
  document_id: string;
};


export const DigitalAgreements: React.FC = () => {
  const [agreements, setAgreements] = useState<AgreementData[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [pdfModalOpen, setPdfModalOpen] = useState(false);
  const [pdfDocId, setPdfDocId] = useState<string | null>(null);

  // Fetch agreements from backend
  const fetchAgreements = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      // Get tab ID for sessionStorage isolation
      let tabId = sessionStorage.getItem('_agri_tab_id');
      if (!tabId) {
        tabId = `tab_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        sessionStorage.setItem('_agri_tab_id', tabId);
      }
      
      const accessToken = sessionStorage.getItem(`access_token__${tabId}`) || sessionStorage.getItem('access_token');
      const res = await fetch('http://localhost:8000/lease-management/agreements-list', {
        credentials: 'include',
        headers: {
          ...(accessToken ? { 'Authorization': `Bearer ${accessToken}` } : {})
        }
      });
      if (!res.ok) throw new Error('Failed to fetch agreements');
      const data = await res.json();
      const mapped = (data.documents || []).map((doc: any) => ({
        lease_type: doc.lease_type || '-',
        plot_name: doc.plot_name || null,
        lessee_name: doc.lessee_name || '-',
        created_at: doc.created_at || '-',
        document_id: doc.document_id || doc.id || '-',
      }));
      setAgreements(mapped);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load agreements');
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch on mount
  useEffect(() => {
    fetchAgreements();
  }, [fetchAgreements]);


  // Handle view PDF action
  const handleViewPdf = (agreement: AgreementData, e: React.MouseEvent) => {
    e.stopPropagation();
    setPdfDocId(agreement.document_id);
    setPdfModalOpen(true);
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Digital Agreements</h2>
            <p className="text-gray-600">Manage and track all lease agreements</p>
          </div>
        </div>
        <div className="flex items-center justify-center p-8">
          <Loader2 className="w-8 h-8 animate-spin text-green-600" />
          <span className="ml-2 text-gray-600">Loading agreements...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Digital Agreements</h2>
            <p className="text-gray-600">Manage and track all lease agreements</p>
          </div>
          <Button 
            className="bg-green-600 hover:bg-green-700"
            onClick={fetchAgreements}
          >
            <FileText className="w-4 h-4 mr-2" />
            Retry
          </Button>
        </div>
        <Card>
          <CardContent className="p-6 text-center">
            <AlertTriangle className="w-12 h-12 mx-auto mb-4 text-red-400" />
            <h3 className="text-lg font-medium mb-2 text-red-600">Error Loading Agreements</h3>
            <p className="text-gray-600 mb-4">{error}</p>
            <Button onClick={fetchAgreements} variant="outline">
              Try Again
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Log the required fields
  agreements.forEach((agreement) => {
    console.log('Agreement:', {
      lease_type: agreement.lease_type,
      plot: agreement.plot_name?.plot,
      lessee_name: agreement.lessee_name,
      created_at: agreement.created_at,
      document_id: agreement.document_id,
    });
  });

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Digital Agreements</h2>
          <p className="text-gray-600">Manage and track all lease agreements</p>
        </div>
      </div>

      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-600">
            {agreements.length} agreement{agreements.length !== 1 ? 's' : ''} found
          </span>
        </div>
        <Button 
          variant="outline" 
          size="sm" 
          onClick={fetchAgreements}
          disabled={loading}
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <>
              <FileText className="w-4 h-4 mr-1" />
              Refresh
            </>
          )}
        </Button>
      </div>

      <div className="grid gap-4">
        {agreements.map((agreement, idx) => {
          const signedDate = agreement.created_at ? agreement.created_at.split('T')[0] : '-';
          return (
            <Card key={agreement.document_id || idx} className="hover:shadow-lg transition-shadow cursor-pointer p-0">
              <div className="flex flex-row items-center p-4 gap-4">
                <div className="flex flex-col items-center justify-center mr-4">
                  <FileText className="w-10 h-10 text-green-600" />
                  <span className="mt-2 inline-block bg-green-100 text-green-800 text-xs font-semibold px-2 py-1 rounded-full">Signed</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs text-gray-500 font-medium">Agreement Type:</span>
                    <span className="font-semibold text-lg text-gray-900">{agreement.lease_type}</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-600 text-sm mb-1">
                    <span className="text-xs text-gray-500 font-medium">Farmer:</span>
                    <User className="w-4 h-4 mr-1" />
                    <span>{agreement.lessee_name}</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-600 text-sm mb-1">
                    <span className="text-xs text-gray-500 font-medium">Signed:</span>
                    <Calendar className="w-4 h-4 mr-1" />
                    <span>{signedDate}</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-600 text-sm mb-1">
                    <span className="text-xs text-gray-500 font-medium">Plot:</span>
                    <span>{agreement.plot_name?.plot || '-'}</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-400 text-xs">
                    <span className="text-xs text-gray-500 font-medium">ID:</span>
                    <span>{agreement.document_id}</span>
                  </div>
                </div>
                <div className="flex flex-col gap-2 ml-4">
                  <Button size="sm" variant="outline" onClick={(e) => handleViewPdf(agreement, e)}>
                    <Eye className="w-4 h-4 mr-1" /> View
                  </Button>
                  <Button size="sm" variant="outline" asChild>
                    <a
                      href={`http://localhost:8000/lease-management/download-pdf/${agreement.document_id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      download
                    >
                      <Download className="w-4 h-4 mr-1" /> Download
                    </a>
                  </Button>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
      {/* PDF Modal */}
      <Modal open={pdfModalOpen} onClose={() => setPdfModalOpen(false)}>
        {pdfDocId && (
          <iframe
            src={`http://localhost:8000/lease-management/view-lease-pdf-json/${pdfDocId}`}
            title="Lease Agreement PDF"
            style={{ width: '80vw', height: '80vh', border: 'none' }}
            allow="fullscreen"
          />
        )}
      </Modal>

      {agreements.length === 0 && !loading && (
        <Card>
          <CardContent className="p-6 text-center">
            <FileText className="w-12 h-12 mx-auto mb-4 text-gray-400" />
            <h3 className="text-lg font-medium mb-2">No Agreements Found</h3>
            <p className="text-gray-600 mb-4">Create your first lease agreement to get started</p>
            <div className="flex gap-2 justify-center">
              <Button className="bg-green-600 hover:bg-green-700">
                <FileText className="w-4 h-4 mr-2" />
                Create Agreement
              </Button>
              <Button variant="outline" onClick={fetchAgreements}>
                <FileText className="w-4 h-4 mr-2" />
                Refresh
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};