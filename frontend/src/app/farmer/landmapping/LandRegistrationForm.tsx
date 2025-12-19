'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Checkbox } from '../ui/checkbox';
import { MapCanvas } from './MapCanvasSimple';
import { RegistrationStatusPanel } from './RegistrationStatusPanel';
import { AdminVerificationPanel } from './AdminVerificationPanel';
import { MapPin, Upload, Save, AlertCircle, X, FileText, Loader2 } from 'lucide-react';
import { useToast } from '../ui/use-toast';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000';

// Helper function to get authentication token from tab-isolated sessionStorage (tagged)
const getAuthToken = (): string | null => {
  if (typeof window === 'undefined') return null;
  
  // First try tab-isolated token with tagged key format
  const tabId = sessionStorage.getItem('_agri_tab_id');
  console.log("🔑 [LandRegistration] Tab ID for token retrieval:", tabId);
  
  if (tabId) {
    // Build the exact key we're looking for
    // NOTE: tabId might already include "tab_" prefix, so construct key carefully
    const expectedKey = `access_token__${tabId}`;
    console.log("🔑 [LandRegistration] Looking for key:", expectedKey);
    
    // Try the correct tab-isolated key format (double underscore)
    const tabToken = sessionStorage.getItem(expectedKey);
    console.log("🔑 [LandRegistration] Tab-isolated access_token found:", tabToken ? "yes (✓)" : "no (✗)");
    
    if (tabToken) {
      console.log("🔑 [LandRegistration] ✅ Successfully retrieved token from tab-isolated key!");
      return tabToken;
    }
    
    // Debug: Log all sessionStorage keys to understand structure
    console.log("🔑 [LandRegistration] DEBUG - All sessionStorage keys with 'access_token':");
    for (let i = 0; i < sessionStorage.length; i++) {
      const key = sessionStorage.key(i);
      if (key && key.includes('access_token')) {
        const value = sessionStorage.getItem(key);
        console.log(`  - ${key}: ${value ? '(token found)' : '(empty)'}`);
      }
    }
  }
  
  // Get tab ID for sessionStorage isolation
  const getTabId = (): string => {
    if (typeof window === 'undefined') return '';
    let tabId = sessionStorage.getItem('_agri_tab_id');
    if (!tabId) {
      tabId = `tab_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      sessionStorage.setItem('_agri_tab_id', tabId);
    }
    return tabId;
  };
  
  // Fallback to standard keys in sessionStorage only
  console.log("🔑 [LandRegistration] Attempting token retrieval...");
  const fallbackToken = (
    sessionStorage.getItem(`access_token__${getTabId()}`) ||
    sessionStorage.getItem('access_token') ||
    sessionStorage.getItem('token') ||
    sessionStorage.getItem('authToken')
  );
  console.log("🔑 [LandRegistration] Token found:", fallbackToken ? "yes (✓)" : "no");
  return fallbackToken;
};

// Helper: Extract user id from sessionStorage/URL (tab-isolated)
const resolveUserId = (): string | null => {
  try {
    if (typeof window === 'undefined') return null;
    
    // Get tab ID
    let tabId = sessionStorage.getItem('_agri_tab_id');
    if (!tabId) {
      tabId = `tab_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      sessionStorage.setItem('_agri_tab_id', tabId);
    }
    
    // Try tab-isolated user object first
    let raw = sessionStorage.getItem(`user__${tabId}`);
    if (raw) {
      try {
        const obj = JSON.parse(raw);
        const candidate = obj?.id || obj?.user_id || obj?.farmer_id;
        if (typeof candidate === 'string' && candidate.length > 0) return candidate;
      } catch {}
    }
    
    // Try direct keys
    const tryKeys = (keys: string[]) => {
      for (const k of keys) {
        const v = sessionStorage.getItem(k);
        if (v) return v;
      }
      return null;
    };
    
    const direct = tryKeys(['user_id','userId','farmer_id','farmerId']);
    if (direct) return direct;
    
    // Try object keys
    const objectKeys = ['currentUser','user','loggedInUser'];
    for (const ok of objectKeys) {
      raw = sessionStorage.getItem(ok);
      if (raw) {
        try {
          const obj = JSON.parse(raw);
          const candidate = obj?.id || obj?.user_id || obj?.farmer_id || obj?.user?.id || obj?.user?.user_id;
          if (typeof candidate === 'string' && candidate.length > 0) return candidate;
        } catch {}
      }
    }
    
    // Try URL parameters
    const url = new URL(window.location.href);
    const qp = url.searchParams.get('user_id') || url.searchParams.get('userId') || url.searchParams.get('farmer_id');
    if (qp) return qp;
    
    return null;
  } catch { return null; }
};

// Debug helper: Log all storage keys related to auth
const debugAuthStorage = () => {
  if (typeof window === 'undefined') return;
  console.log('🔍 [LandRegistration] DEBUG: Auth Storage Contents');
  console.log('--- SessionStorage (Tab-Isolated) ---');
  for (let i = 0; i < sessionStorage.length; i++) {
    const key = sessionStorage.key(i);
    if (key && (key.includes('token') || key.includes('tab') || key.includes('user') || key.includes('_agri'))) {
      const value = sessionStorage.getItem(key);
      const preview = value ? (value.length > 50 ? value.substring(0, 50) + '...' : value) : '(empty)';
      console.log(`  ${key}: ${preview}`);
    }
  }
};

interface LandRegistrationFormProps {
  onPlotRegistered: () => void;
}

export const LandRegistrationForm: React.FC<LandRegistrationFormProps> = ({ onPlotRegistered }) => {
  const { toast } = useToast();
  
  // User ID state (resolved from storage/URL)
  const [userId, setUserId] = useState<string | null>(null);
  
  const [formData, setFormData] = useState({
    plotName: '',
    ownerName: '',
    contactNumber: '',
    email: '',
    // passbookNumber: '',
    // size: '',
    // sizeUnit: 'acres',
    location: {
      village: '',
      mandal: '',
      district: '',
      state: 'Telangana',
    },
    soilType: '',
    waterSource: [] as string[],
    coordinates: {
      latitude: '',
      longitude: '',
    },
    documents: [] as { 
      name: string; 
      file: File; 
      type: string; 
      document_id?: string; 
      status: 'local' | 'uploading' | 'uploaded' | 'error';
      error_message?: string;
      extracted_info?: any;
      processing_status?: string;
      processing_stats?: any;
    }[],
    cropHistory: '',
    infrastructure: [] as string[],
  });

  const [isMapping, setIsMapping] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [plotIdForUpload, setPlotIdForUpload] = useState<string | null>(null);
  const [currentStep, setCurrentStep] = useState(1);
  const [isDraftSaved, setIsDraftSaved] = useState(false);
  const [draftData, setDraftData] = useState<any>(null);
  const [showStatusPanel, setShowStatusPanel] = useState(false);
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [navigateToAdmin, setNavigateToAdmin] = useState(false);
  const [autoVerifyProgress, setAutoVerifyProgress] = useState<{
    isRunning: boolean;
    currentPlot: string;
    totalPlots: number;
    processedPlots: number;
    status: string;
    results: any[];
  }>({
    isRunning: false,
    currentPlot: '',
    totalPlots: 0,
    processedPlots: 0,
    status: '',
    results: []
  });
  
  // User profile state for auto-population
  const [isLoadingUserProfile, setIsLoadingUserProfile] = useState(false);
  const [userProfileLoaded, setUserProfileLoaded] = useState(false);
  
  // File upload refs
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Initialize tab ID and resolve user ID from storage/URL (similar to CropPlanning)
  useEffect(() => {
    try {
      // Debug: Log all auth-related storage
      debugAuthStorage();
      
      // Initialize or get tab ID - IMPORTANT: Don't generate new one if exists!
      if (typeof window !== 'undefined') {
        let tabId = sessionStorage.getItem('_agri_tab_id');
        if (!tabId) {
          tabId = `tab_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
          sessionStorage.setItem('_agri_tab_id', tabId);
          console.log('🏷️ [LandRegistration] Initialized NEW tab ID:', tabId);
        } else {
          console.log('🏷️ [LandRegistration] Using EXISTING tab ID:', tabId);
          console.log('🏷️ [LandRegistration] Verifying tab ID matches stored tokens...');
          
          // Verify this tab ID has corresponding tokens in sessionStorage
          const expectedToken = `access_token__${tabId}`;
          const hasToken = sessionStorage.getItem(expectedToken);
          console.log(`🏷️ [LandRegistration] Token key ${expectedToken} exists: ${hasToken ? '✓' : '✗'}`);
        }
      }
      
      // Resolve user ID
      const uid = resolveUserId();
      if (uid) {
        setUserId(uid);
        console.log('👤 [LandRegistration] Resolved user ID:', uid);
      }
      
      // Listen for storage changes to sync userId across tabs
      const onStorage = () => {
        const nu = resolveUserId();
        if (nu && nu !== userId) {
          setUserId(nu);
          console.log('👤 [LandRegistration] User ID updated from storage event:', nu);
        }
      };
      
      window.addEventListener('storage', onStorage);
      return () => {
        try { window.removeEventListener('storage', onStorage); } catch {}
      };
    } catch (e) {
      console.error('❌ [LandRegistration] Error in tab ID/user ID initialization:', e);
    }
  }, []);

  // Helper function to check if any documents are currently uploading
  const hasUploadingDocuments = () => {
    return formData.documents.some(doc => doc.status === 'uploading');
  };

  // Helper function to check if all documents are successfully uploaded
  const allDocumentsUploaded = () => {
    if (formData.documents.length === 0) return false;
    return formData.documents.every(doc => doc.status === 'uploaded');
  };

  // Helper function to check if registration can proceed
  const canRegisterPlot = () => {
    return !hasUploadingDocuments() && (formData.documents.length === 0 || allDocumentsUploaded());
  };

  // Fetch user profile to auto-populate form fields
  const fetchUserProfile = async () => {
    if (userProfileLoaded) return; // Don't fetch if already loaded
    
    setIsLoadingUserProfile(true);
    try {
      let token = getAuthToken();
      
      // If tab token not found but tab ID exists, try direct sessionStorage key check
      if (!token) {
        console.warn('⚠️ [LandRegistration] Initial token retrieval failed, attempting direct key check...');
        const tabId = sessionStorage.getItem('_agri_tab_id');
        if (tabId) {
          const directKey = `access_token__tab_${tabId}`;
          console.log(`🔑 [LandRegistration] Trying direct key: ${directKey}`);
          token = sessionStorage.getItem(directKey);
          if (token) {
            console.log('✅ [LandRegistration] Token found via direct key check!');
          }
        }
      }
      
      // If still not found, retry after a short delay (timing issue)
      if (!token) {
        console.warn('⚠️ [LandRegistration] Token not found on first attempt, waiting 300ms and retrying...');
        await new Promise(resolve => setTimeout(resolve, 300));
        token = getAuthToken();
      }
      
      if (!token) {
        console.warn('⚠️ [LandRegistration] No authentication token found after retry, skipping user profile fetch');
        return;
      }

      const response = await fetch(`${API_BASE_URL}/land-registration/user-profile`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        if (response.status === 401) {
          console.warn('⚠️ Token expired or invalid, user needs to login again');
          toast({
            title: "Authentication Required", 
            description: "Please login again to auto-fill your details",
            variant: "destructive"
          });
        }
        throw new Error(`Failed to fetch user profile: ${response.status}`);
      }

      const userProfile = await response.json();
      console.log('✅ [LandRegistration] User profile fetched:', userProfile);

      // Auto-populate form with user data
      setFormData(prev => ({
        ...prev,
        ownerName: userProfile.full_name || prev.ownerName,
        contactNumber: userProfile.phone || prev.contactNumber,
        email: userProfile.email || prev.email,
        location: {
          ...prev.location,
          village: userProfile.city || prev.location.village,
          district: userProfile.district || userProfile.city || prev.location.district,
          state: userProfile.state || prev.location.state,
        }
      }));

      setUserProfileLoaded(true);
      
      toast({
        title: "Profile Loaded", 
        description: "Your details have been automatically filled from your profile",
        variant: "default"
      });

    } catch (error) {
      console.error('❌ Failed to fetch user profile:', error);
      // Don't show error toast for user profile fetch failure - it's optional
    } finally {
      setIsLoadingUserProfile(false);
    }
  };

  // Auto-fetch user profile when component mounts or when user ID changes
  useEffect(() => {
    if (userId) {
      fetchUserProfile();
    }
  }, [userId]); // Run when userId is available

  // API function to upload and process documents to backend (combined endpoint)
  const uploadDocumentToBackend = async (file: File, plotId: string, documentType: string) => {
    try {
      // Get authentication token
      const token = getAuthToken();
      if (!token) {
        throw new Error('Authentication token not found. Please login again.');
      }
      
      const formData = new FormData();
      formData.append('file', file);
      formData.append('plot_id', plotId);
      // Note: Backend doesn't use document_type parameter, but we keep it for frontend logic

      console.log('🚀 Uploading and processing document:', { 
        fileName: file.name, 
        plotId, 
        documentType,
        fileSize: file.size 
      });

      console.log('📡 Making fetch request to combined upload+process endpoint...');
      console.log('📦 FormData contents:', {
        file: file.name + ` (${file.size} bytes)`,
        plot_id: plotId
      });
      
      const response = await fetch(`${API_BASE_URL}/land-registration/process_land_document`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        body: formData,
      });
      
      console.log('📡 Fetch response received:', response.status, response.statusText);
      console.log('📡 Response headers:', Object.fromEntries(response.headers.entries()));

      if (!response.ok) {
        console.error(`❌ HTTP Error ${response.status}: ${response.statusText}`);
        let errorData;
        try {
          errorData = await response.json();
          console.error('❌ Error response body:', errorData);
        } catch (parseError) {
          console.error('❌ Could not parse error response as JSON');
          errorData = { detail: `HTTP ${response.status}: ${response.statusText}` };
        }
        throw new Error(errorData.detail || 'Upload and processing failed');
      }

      const result = await response.json();
      console.log('✅ Backend upload and processing success:', result);
      console.log('🔍 Document ID:', result.document_id);
      console.log('🔍 Processing status:', result.processing_status);
      console.log('🔍 Extracted info:', result.extracted_info);
      console.log('🔍 Full response structure:', JSON.stringify(result, null, 2));
      
      return {
        success: true,
        data: result,
        document_id: result.document_id,
        filename: result.filename,
        message: result.message,
        processing_status: result.processing_status,
        extracted_info: result.extracted_info,
        processing_stats: result.processing_stats
      };
    } catch (error: any) {
      console.error('❌ Backend upload and processing error:', error);
      console.error('❌ Error details:', {
        message: error.message,
        stack: error.stack,
        name: error.name
      });
      return {
        success: false,
        error: error.message || 'Upload and processing failed'
      };
    }
  };

  const handleInputChange = (field: string, value: any) => {
    if (field.includes('.')) {
      const [parent, child] = field.split('.');
      setFormData(prev => ({
        ...prev,
        [parent]: {
          ...prev[parent as keyof typeof prev] as any,
          [child]: value
        }
      }));
    } else {
      setFormData(prev => ({ ...prev, [field]: value }));
    }
  };

  const handleArrayChange = (field: string, value: string, checked: boolean) => {
    setFormData(prev => ({
      ...prev,
      [field]: checked 
        ? [...(prev[field as keyof typeof prev] as string[]), value]
        : (prev[field as keyof typeof prev] as string[]).filter(item => item !== value)
    }));
  };

  const handleCoordinatesSet = (lat: number, lng: number) => {
    setFormData(prev => ({
      ...prev,
      coordinates: {
        latitude: lat.toString(),
        longitude: lng.toString(),
      }
    }));
    setIsMapping(false);
    toast({
      title: "GPS Coordinates Set",
      description: `Location marked at ${lat.toFixed(6)}, ${lng.toFixed(6)}`,
    });
  };

  // File upload handlers
  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>, documentType: string) => {
    const file = event.target.files?.[0];
    console.log('handleFileUpload called:', { file: file?.name, documentType, fileSize: file?.size });
    
    if (!file) {
      console.log('No file selected');
      return;
    }

    // Validate file type
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
    console.log('File type:', file.type, 'Allowed:', allowedTypes.includes(file.type));
    
    if (!allowedTypes.includes(file.type)) {
      toast({
        title: "Invalid File Type",
        description: "Please upload PDF, JPG, or PNG files only",
        variant: "destructive",
      });
      return;
    }

    // Validate file size (max 10MB for PDFs, 5MB for images)
    const maxSize = file.type === 'application/pdf' ? 10 * 1024 * 1024 : 5 * 1024 * 1024;
    console.log(`📏 File size check: ${file.size} bytes, Max allowed: ${maxSize} bytes`);
    
    if (file.size > maxSize) {
      const maxSizeMB = maxSize / (1024 * 1024);
      console.log(`❌ File too large: ${(file.size / 1024 / 1024).toFixed(2)}MB > ${maxSizeMB}MB`);
      toast({
        title: "File Too Large",
        description: `Please upload files smaller than ${maxSizeMB}MB`,
        variant: "destructive",
      });
      return;
    }
    
    console.log(`✅ File size validation passed: ${(file.size / 1024 / 1024).toFixed(2)}MB`);

    // Check if we're replacing an existing document
    const replaceIndex = event.target.getAttribute('data-replace-index');
    console.log('🔄 Replace index:', replaceIndex);
    
    // Create new document object with uploading status
    const newDocument = {
      name: file.name,
      file: file,
      type: documentType,
      status: 'uploading' as const,
    };
    console.log('📄 Created new document object:', { name: newDocument.name, type: newDocument.type, status: newDocument.status });

    let documentIndex: number;

    if (replaceIndex !== null) {
      // Replace existing document
      documentIndex = parseInt(replaceIndex);
      console.log('🔄 Replacing document at index:', documentIndex);
      setFormData(prev => ({
        ...prev,
        documents: prev.documents.map((doc, i) => i === documentIndex ? newDocument : doc)
      }));
    } else {
      // Check if document type already exists
      const existingDocIndex = formData.documents.findIndex(doc => doc.type === documentType);
      console.log('🔍 Existing doc index for type', documentType + ':', existingDocIndex);
      
      if (existingDocIndex !== -1) {
        // Replace existing document of same type
        documentIndex = existingDocIndex;
        console.log('🔄 Replacing existing document of same type at index:', documentIndex);
        setFormData(prev => ({
          ...prev,
          documents: prev.documents.map((doc, i) => i === existingDocIndex ? newDocument : doc)
        }));
      } else {
        // Add new document
        documentIndex = formData.documents.length;
        console.log('➕ Adding new document at index:', documentIndex);
        setFormData(prev => ({
          ...prev,
          documents: [...prev.documents, newDocument]
        }));
      }
    }
    
    console.log('📊 Document array after update, length:', documentIndex + 1);

    // Show uploading toast
    toast({
      title: "Uploading Document",
      description: `Uploading ${file.name}...`,
    });

    // For demo purposes, use a temporary plot_id or get from registration
    // In real scenario, you'd either:
    // 1. Upload after plot registration, or
    // 2. Store files temporarily and associate them after registration
    console.log('📋 plotIdForUpload:', plotIdForUpload);
    const tempPlotId = plotIdForUpload || "temp_" + Date.now();
    console.log('📋 tempPlotId:', tempPlotId);

    // Upload to backend
    console.log('🚀 About to call uploadDocumentToBackend with:', { 
      fileName: file.name, 
      tempPlotId, 
      documentType 
    });
    const uploadResult = await uploadDocumentToBackend(file, tempPlotId, documentType);
    console.log('📦 Upload result received:', uploadResult);

    if (uploadResult.success) {
      console.log('📁 Document upload and processing successful! Document ID:', uploadResult.document_id);
      console.log('📊 Processing status:', uploadResult.processing_status);
      console.log('📋 Extracted info:', uploadResult.extracted_info);
      
      // Update document with backend response including extracted info
      setFormData(prev => ({
        ...prev,
        documents: prev.documents.map((doc, i) => 
          i === documentIndex ? {
            ...doc,
            status: 'uploaded' as const,
            document_id: uploadResult.document_id,
            extracted_info: uploadResult.extracted_info,
            processing_status: uploadResult.processing_status,
            processing_stats: uploadResult.processing_stats
          } : doc
        )
      }));

      console.log('📋 Updated documents state with document_id and extracted info:', uploadResult.document_id);

      // Show success message with processing info
      let description = `${uploadResult.filename} has been uploaded and processed`;
      if (uploadResult.extracted_info?.landowner_name) {
        description += ` - Owner: ${uploadResult.extracted_info.landowner_name}`;
      }
      if (uploadResult.extracted_info?.survey_no) {
        description += ` - Survey No: ${uploadResult.extracted_info.survey_no}`;
      }

      toast({
        title: "Document Uploaded & Processed Successfully",
        description: description,
      });
    } else {
      // Update document with error status
      setFormData(prev => ({
        ...prev,
        documents: prev.documents.map((doc, i) => 
          i === documentIndex ? {
            ...doc,
            status: 'error' as const,
            error_message: uploadResult.error,
          } : doc
        )
      }));

      toast({
        title: "Upload Failed",
        description: uploadResult.error || "Failed to upload document",
        variant: "destructive",
      });
    }

    // Reset file input attributes
    if (event.target) {
      event.target.value = '';
      event.target.removeAttribute('data-replace-index');
    }
  };

  const handleDocumentUploadClick = (documentType: string) => {
    console.log('handleDocumentUploadClick called with type:', documentType);
    console.log('fileInputRef.current:', fileInputRef.current);
    
    if (fileInputRef.current) {
      fileInputRef.current.setAttribute('data-document-type', documentType);
      console.log('About to click file input');
      fileInputRef.current.click();
    } else {
      console.error('fileInputRef.current is null');
    }
  };

  const removeDocument = (index: number) => {
    setFormData(prev => ({
      ...prev,
      documents: prev.documents.filter((_, i) => i !== index)
    }));
    
    toast({
      title: "Document Removed",
      description: "Document has been removed from the list",
    });
  };

  // Save as Draft functionality - Calls backend /register route
  const handleSaveAsDraft = async () => {
    // Basic validation for Step 1
    // if (!formData.plotName || !formData.ownerName || !formData.contactNumber || !formData.passbookNumber || !formData.size) {
    //   toast({
    //     title: "Required Fields Missing",
    //     description: "Please fill in all required fields (Plot Name, Owner Name, Contact Number, Passbook Number, and Size) before saving draft",
    //     variant: "destructive",
    //   });
    //   return;
    // }

    setIsSubmitting(true);

    // Prepare payload matching backend LandRegistrationRequest
    const payload = {
      plotName: formData.plotName,
      ownerName: formData.ownerName,
      contactNumber: formData.contactNumber,
      email: formData.email || undefined,
      // passbookNumber: formData.passbookNumber || undefined,
      // size: parseFloat(formData.size),
      // sizeUnit: formData.sizeUnit,
      location: {
        village: formData.location.village,
        mandal: formData.location.mandal,
        district: formData.location.district,
        state: formData.location.state,
      },
      soilType: formData.soilType || undefined,
      waterSource: formData.waterSource,
      coordinates: (formData.coordinates.latitude && formData.coordinates.longitude)
        ? {
            latitude: formData.coordinates.latitude,
            longitude: formData.coordinates.longitude,
          }
        : undefined,
      cropHistory: formData.cropHistory || undefined,
      infrastructure: formData.infrastructure,
    };

    try {
      console.log("💾 Saving draft to backend...", payload);
      
      // Get authentication token
      const token = getAuthToken();
      if (!token) {
        toast({
          title: "Authentication Required",
          description: "Please login to register a plot",
          variant: "destructive",
        });
        setIsSubmitting(false);
        return;
      }
      
      const res = await fetch(`${API_BASE_URL}/land-registration/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      console.log("📥 Draft response received:", res.status, res.statusText);

      if (!res.ok) {
        const error = await res.json();
        toast({
          title: "Draft Save Failed",
          description: error.detail || "Failed to save draft to server",
          variant: "destructive",
        });
        setIsSubmitting(false);
        return;
      }

      const data = await res.json();
      
      // Save plot_id for document uploads in Step 2
      if (data.plot_id) {
        setPlotIdForUpload(data.plot_id);
        console.log("✅ Plot registered! Plot ID:", data.plot_id);
      }

      // Save current form data as draft for UI display
      setDraftData(formData);
      setIsDraftSaved(true);
      setCurrentStep(2);
      setIsSubmitting(false);

      toast({
        title: "Draft Saved Successfully!",
        description: "Your plot has been registered in the system. Now upload your documents.",
      });

    } catch (err: any) {
      console.error("❌ Network Error:", err);
      toast({
        title: "Network Error",
        description: err instanceof Error ? err.message : "Could not connect to server.",
        variant: "destructive",
      });
      setIsSubmitting(false);
    }
  };



  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    
    // This is called from Step 2 "Register Plot" button
    setIsSubmitting(true);

    try {
      // Since documents are already processed during upload, just summarize the results
      const uploadedDocs = formData.documents.filter(doc => doc.status === 'uploaded');
      const totalDocs = formData.documents.length;
      
      console.log('📊 Registration completion summary:', {
        totalDocs,
        uploadedDocs: uploadedDocs.length,
        extractedInfo: uploadedDocs.map(doc => ({
          name: doc.name,
          processing_status: doc.processing_status,
          extracted_info: doc.extracted_info
        }))
      });

      // Show processing summary
      let processingSummary = "";
      const successfulProcessing = uploadedDocs.filter(doc => doc.processing_status === 'success');
      const failedProcessing = uploadedDocs.filter(doc => doc.processing_status === 'error');

      if (successfulProcessing.length > 0) {
        processingSummary += `Successfully processed ${successfulProcessing.length} document(s). `;
        
        // Show extracted information from the first successfully processed document
        const firstSuccess = successfulProcessing[0];
        if (firstSuccess.extracted_info) {
          const info = firstSuccess.extracted_info;
          console.log("📋 Final extracted land information:", info);
          
          toast({
            title: "Land Information Summary",
            description: `Owner: ${info.landowner_name || 'Not extracted'} | Survey No: ${info.survey_no || 'Not extracted'}`,
          });
        }
      }

      if (failedProcessing.length > 0) {
        processingSummary += `${failedProcessing.length} document(s) could not be processed. `;
        console.warn("Failed processing:", failedProcessing);
      }

      // Complete the registration process
      await new Promise(resolve => setTimeout(resolve, 1000));

      // 🚀 Registration: Start coordinate extraction for all related plots
      if (plotIdForUpload) {
        try {
          setAutoVerifyProgress({
            isRunning: true,
            currentPlot: plotIdForUpload,
            totalPlots: 0,
            processedPlots: 0,
            status: 'Starting Registration and coordinate extraction...',
            results: []
          });

          console.log("🔄 Starting Registration for plot:", plotIdForUpload);
          
          const autoVerifyRes = await fetch(`${API_BASE_URL}/auto-verify/auto-verify/${plotIdForUpload}`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
          });
          
          if (autoVerifyRes.ok) {
            const verifyData = await autoVerifyRes.json();
            console.log("✅ Registration completed:", verifyData);
            
            // Update progress with results
            setAutoVerifyProgress(prev => ({
              ...prev,
              isRunning: false,
              totalPlots: verifyData.total_plots || 1,
              processedPlots: verifyData.processed_plots || 1,
              status: 'Registration completed successfully!',
              results: verifyData.coordinate_results || []
            }));

            toast({
              title: "Registration Successful!",
              description: `Registration completed for ${verifyData.processed_plots || 1} plot(s). Coordinate extraction ${verifyData.coordinate_results?.length || 0} successful.`,
            });
          } else {
            const verifyError = await autoVerifyRes.json();
            console.warn("⚠️ Registration failed:", verifyError);
            
            setAutoVerifyProgress(prev => ({
              ...prev,
              isRunning: false,
              status: 'Registration failed',
              results: []
            }));
            
            toast({
              title: "Registration Failed",
              description: verifyError.detail?.message || "Plot registered but Registration failed. Manual approval required.",
              variant: "destructive",
            });
          }
        } catch (autoVerifyErr: any) {
          console.error("❌ Registration error:", autoVerifyErr);
          
          setAutoVerifyProgress(prev => ({
            ...prev,
            isRunning: false,
            status: 'Registration service error',
            results: []
          }));
          
          toast({
            title: "Registration Error",
            description: "Plot registered but Registration service unavailable.",
            variant: "destructive",
          });
        }
      }

      let description = "Your land plot registration is complete and submitted for verification.";
      if (totalDocs > 0) {
        description += ` ${uploadedDocs.length}/${totalDocs} documents have been uploaded and processed.`;
      }
      if (processingSummary) {
        description += ` ${processingSummary}`;
      }

      toast({
        title: "Registration Completed Successfully!",
        description: description,
      });
      
      setIsSubmitting(false);
      
      // Show status panel for a few seconds before navigating
      setShowStatusPanel(true);
      
      // Navigate to My Plots page after a short delay to show status
      setTimeout(() => {
        onPlotRegistered();
        setNavigateToAdmin(true);
      }, 3000);

    } catch (error: any) {
      console.error("❌ Registration completion error:", error);
      toast({
        title: "Registration Error",
        description: error.message || "Failed to complete registration process",
        variant: "destructive",
      });
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toggle buttons for different views */}
      <div className="flex justify-end gap-2 mb-4">
        <Button 
          variant={showAdminPanel ? "default" : "outline"}
          onClick={() => {
            setShowAdminPanel(!showAdminPanel);
            setShowStatusPanel(false);
          }}
          className="h-8 px-3 text-sm"
        >
          {showAdminPanel ? 'Hide Admin Panel' : 'Show Admin Panel'}
        </Button>
        <Button 
          variant={showStatusPanel ? "default" : "outline"}
          onClick={() => {
            setShowStatusPanel(!showStatusPanel);
            setShowAdminPanel(false);
          }}
          className="h-8 px-3 text-sm"
        >
          {showStatusPanel ? 'Hide Status' : 'View Status'}
        </Button>
      </div>

      {/* Show admin panel */}
      {showAdminPanel && (
        <AdminVerificationPanel />
      )}

      {/* Show status panel after successful registration */}
      {showStatusPanel && (
        <RegistrationStatusPanel 
          onRefresh={async () => {
            // Fix: Add JWT token to fetch for protected endpoints
            const token = getAuthToken();
            if (!token) {
              toast({
                title: "Authentication Required",
                description: "Please login to view plot status.",
                variant: "destructive",
              });
              return;
            }
            try {
              // Fetch pending approval plots
              const pendingRes = await fetch(`${API_BASE_URL}/land-registration/plots/pending-approval`, {
                method: 'GET',
                headers: {
                  'Authorization': `Bearer ${token}`,
                  'Content-Type': 'application/json',
                },
              });
              if (!pendingRes.ok) {
                const error = await pendingRes.json();
                toast({
                  title: "Failed to fetch pending approval plots",
                  description: error.detail || "Server error.",
                  variant: "destructive",
                });
                return;
              }
              const pendingData = await pendingRes.json();
              console.log('✅ Pending approval plots:', pendingData);

              // Fetch my plots (also protected)
              const myPlotsRes = await fetch(`${API_BASE_URL}/land-registration/my-plots`, {
                method: 'GET',
                headers: {
                  'Authorization': `Bearer ${token}`,
                  'Content-Type': 'application/json',
                },
              });
              if (!myPlotsRes.ok) {
                const error = await myPlotsRes.json();
                toast({
                  title: "Failed to fetch my plots",
                  description: error.detail || "Server error.",
                  variant: "destructive",
                });
                return;
              }
              const myPlotsData = await myPlotsRes.json();
              console.log('✅ My plots:', myPlotsData);
              // You can update state here if needed
            } catch (err) {
              toast({
                title: "Network Error",
                description: err instanceof Error ? err.message : "Could not connect to server.",
                variant: "destructive",
              });
            }
          }} 
        />
      )}

      {/* Registration progress popup */}
      {autoVerifyProgress.isRunning && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <Card className="w-96 max-w-md mx-4">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
                Registration in Progress
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="text-sm text-muted-foreground">
                {autoVerifyProgress.status}
              </div>
              
              {autoVerifyProgress.totalPlots > 0 && (
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Progress</span>
                    <span>{autoVerifyProgress.processedPlots}/{autoVerifyProgress.totalPlots} plots</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-primary h-2 rounded-full transition-all duration-300"
                      style={{ 
                        width: `${(autoVerifyProgress.processedPlots / autoVerifyProgress.totalPlots) * 100}%` 
                      }}
                    ></div>
                  </div>
                </div>
              )}

              {autoVerifyProgress.currentPlot && (
                <div className="text-sm">
                  <strong>Current Plot:</strong> {autoVerifyProgress.currentPlot}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
      
      {/* Registration results popup */}
      {!autoVerifyProgress.isRunning && autoVerifyProgress.results.length > 0 && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <Card className="w-96 max-w-md mx-4 max-h-96 overflow-y-auto">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-green-500"></div>
                Registration Results
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="text-sm text-muted-foreground">
                Coordinate extraction completed for {autoVerifyProgress.results.length} plot(s)
              </div>
              
              <div className="space-y-2">
                {autoVerifyProgress.results.map((result, index) => (
                  <div key={index} className="p-2 bg-gray-50 rounded text-sm">
                    <div><strong>Plot ID:</strong> {result.plot_id}</div>
                    <div><strong>Status:</strong> 
                      <span className={result.success ? 'text-green-600' : 'text-red-600'}>
                        {result.success ? ' ✅ Success' : ' ❌ Failed'}
                      </span>
                    </div>
                    {result.coordinates && (
                      <div><strong>Coordinates:</strong> {result.coordinates.length} points extracted</div>
                    )}
                    {result.error && (
                      <div className="text-red-600"><strong>Error:</strong> {result.error}</div>
                    )}
                  </div>
                ))}
              </div>

              <Button 
                onClick={() => setAutoVerifyProgress(prev => ({ ...prev, results: [] }))}
                className="w-full"
              >
                Close
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
      
      {/* Main registration form - only show when not viewing admin or status panels */}
      {!showAdminPanel && !showStatusPanel && (
        <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="w-5 h-5" />
            Land Plot Registration
            <span className="ml-auto text-sm font-normal text-muted-foreground">
              Step {currentStep} of 2
            </span>
          </CardTitle>
          <CardDescription className="flex items-center justify-between">
            <span>
              {currentStep === 1 
                ? "Fill in your land plot details and save as draft"
                : "Upload ownership documents to complete registration"
              }
            </span>
            {currentStep === 1 && (
              <Button
                type="button"
                variant="outline" 
                size="sm"
                onClick={() => {
                  setUserProfileLoaded(false); // Allow re-fetching
                  fetchUserProfile();
                }}
                disabled={isLoadingUserProfile}
                className="ml-4"
              >
                {isLoadingUserProfile ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Loading...
                  </>
                ) : (
                  <>
                    Auto-fill from Profile
                  </>
                )}
              </Button>
            )}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            
            {/* Step 1: Basic Information */}
            {currentStep === 1 && (
              <>
            {/* Basic Information */}
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <Label htmlFor="plotName">Plot Name *</Label>
                <Input
                  id="plotName"
                  value={formData.plotName}
                  onChange={(e) => handleInputChange('plotName', e.target.value)}
                  placeholder="e.g., North Field Plot"
                  required
                />
              </div>
              <div>
                <Label htmlFor="ownerName" className="flex items-center gap-2">
                  Landowner Name *
                  {userProfileLoaded && formData.ownerName && (
                    <span className="text-green-600 text-xs bg-green-50 px-2 py-1 rounded">Auto-filled</span>
                  )}
                </Label>
                <Input
                  id="ownerName"
                  value={formData.ownerName}
                  onChange={(e) => handleInputChange('ownerName', e.target.value)}
                  placeholder="Full name as per documents"
                  required
                  className={userProfileLoaded && formData.ownerName ? "border-green-300 bg-green-50" : ""}
                />
              </div>
              <div>
                <Label htmlFor="contact" className="flex items-center gap-2">
                  Contact Number *
                  {userProfileLoaded && formData.contactNumber && (
                    <span className="text-green-600 text-xs bg-green-50 px-2 py-1 rounded">Auto-filled</span>
                  )}
                </Label>
                <Input
                  id="contact"
                  value={formData.contactNumber}
                  onChange={(e) => handleInputChange('contactNumber', e.target.value)}
                  placeholder="+91 9876543210"
                  required
                  className={userProfileLoaded && formData.contactNumber ? "border-green-300 bg-green-50" : ""}
                />
              </div>
              <div>
                <Label htmlFor="email" className="flex items-center gap-2">
                  Email Address
                  {userProfileLoaded && formData.email && (
                    <span className="text-green-600 text-xs bg-green-50 px-2 py-1 rounded">Auto-filled</span>
                  )}
                </Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  className={userProfileLoaded && formData.email ? "border-green-300 bg-green-50" : ""}
                  placeholder="owner@example.com"
                />
              </div>
            </div>

            {/* Plot Size */}
            {/* <div className="grid gap-4 md:grid-cols-5">
              <div className="md:col-span-2">
                <Label htmlFor="passbookNumber">Passbook Number *</Label>
                <Input
                  id="passbookNumber"
                  value={formData.passbookNumber}
                  onChange={(e) => handleInputChange('passbookNumber', e.target.value)}
                  placeholder="e.g., T01234567891"
                  required
                />
              </div>
              <div className="md:col-span-2">
                <Label htmlFor="size">Plot Size *</Label>
                <Input
                  id="size"
                  value={formData.size}
                  onChange={(e) => handleInputChange('size', e.target.value)}
                  placeholder="e.g., 5.2"
                  required
                />
              </div>
              <div>
                <Label htmlFor="sizeUnit">Unit</Label>
                <Select value={formData.sizeUnit} onValueChange={(value) => handleInputChange('sizeUnit', value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="acres">Acres</SelectItem>
                    <SelectItem value="hectares">Hectares</SelectItem>
                    <SelectItem value="guntas">Guntas</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div> */}

            {/* Location */}
            <div>
              <Label className="text-base font-medium mb-3 block">Location Details</Label>
              <div className="grid gap-4 md:grid-cols-4">
                <div>
                  <Label htmlFor="village" className="flex items-center gap-2">
                    Village *
                    {userProfileLoaded && formData.location.village && (
                      <span className="text-green-600 text-xs bg-green-50 px-2 py-1 rounded">Auto-filled</span>
                    )}
                  </Label>
                  <Input
                    id="village"
                    value={formData.location.village}
                    onChange={(e) => handleInputChange('location.village', e.target.value)}
                    placeholder="Village name"
                    required
                    className={userProfileLoaded && formData.location.village ? "border-green-300 bg-green-50" : ""}
                  />
                </div>
                <div>
                  <Label htmlFor="mandal">Mandal</Label>
                  <Input
                    id="mandal"
                    value={formData.location.mandal}
                    onChange={(e) => handleInputChange('location.mandal', e.target.value)}
                    placeholder="Mandal name"
                  />
                </div>
                <div>
                  <Label htmlFor="district" className="flex items-center gap-2">
                    District
                    {userProfileLoaded && formData.location.district && (
                      <span className="text-green-600 text-xs bg-green-50 px-2 py-1 rounded">Auto-filled</span>
                    )}
                  </Label>
                  <Input
                    id="district"
                    value={formData.location.district}
                    onChange={(e) => handleInputChange('location.district', e.target.value)}
                    placeholder="District name"
                    className={userProfileLoaded && formData.location.district ? "border-green-300 bg-green-50" : ""}
                  />
                </div>
                <div>
                  <Label htmlFor="state" className="flex items-center gap-2">
                    State
                    {userProfileLoaded && formData.location.state && formData.location.state !== 'Telangana' && (
                      <span className="text-green-600 text-xs bg-green-50 px-2 py-1 rounded">Auto-filled</span>
                    )}
                  </Label>
                  <Select value={formData.location.state} onValueChange={(value) => handleInputChange('location.state', value)}>
                    <SelectTrigger className={userProfileLoaded && formData.location.state && formData.location.state !== 'Telangana' ? "border-green-300 bg-green-50" : ""}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Telangana">Telangana</SelectItem>
                      <SelectItem value="Andhra Pradesh">Andhra Pradesh</SelectItem>
                      <SelectItem value="Karnataka">Karnataka</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* GPS Mapping */}
            <div>
              <Label className="text-base font-medium mb-3 block">GPS Coordinates</Label>
              <div className="space-y-4">
                <div className="flex gap-4">
                  <Button
                    type="button"
                    variant={isMapping ? "secondary" : "outline"}
                    onClick={() => setIsMapping(!isMapping)}
                    className="flex items-center gap-2"
                  >
                    <MapPin className="w-4 h-4" />
                    {isMapping ? "Close Map" : "Open GPS Mapping"}
                  </Button>
                  {formData.coordinates.latitude && formData.coordinates.longitude && (
                    <div className="flex items-center gap-2 text-sm text-green-600">
                      <AlertCircle className="w-4 h-4" />
                      Coordinates: {formData.coordinates.latitude}, {formData.coordinates.longitude}
                    </div>
                  )}
                </div>
                
                {isMapping && (
                  <Card>
                    <CardContent className="p-4">
                      <MapCanvas onCoordinatesSet={handleCoordinatesSet} />
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>

            {/* Soil Type */}
            <div>
              <Label htmlFor="soilType">Soil Type</Label>
              <Select value={formData.soilType} onValueChange={(value) => handleInputChange('soilType', value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select soil type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="red-soil">Red Soil</SelectItem>
                  <SelectItem value="black-soil">Black Soil</SelectItem>
                  <SelectItem value="alluvial">Alluvial Soil</SelectItem>
                  <SelectItem value="clay">Clay Soil</SelectItem>
                  <SelectItem value="sandy">Sandy Soil</SelectItem>
                  <SelectItem value="loamy">Loamy Soil</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Water Sources */}
            <div>
              <Label className="text-base font-medium mb-3 block">Water Sources (Select all applicable)</Label>
              <div className="grid gap-2 md:grid-cols-3">
                {['Borewell', 'Canal', 'Tank/Pond', 'River', 'Rainwater Harvesting', 'Drip Irrigation'].map((source) => (
                  <div key={source} className="flex items-center space-x-2">
                    <Checkbox
                      id={`water-${source}`}
                      checked={formData.waterSource.includes(source)}
                      onCheckedChange={(checked: boolean) => handleArrayChange('waterSource', source, checked)}
                    />
                    <Label htmlFor={`water-${source}`}>{source}</Label>
                  </div>
                ))}
              </div>
            </div>

            {/* Infrastructure */}
            <div>
              <Label className="text-base font-medium mb-3 block">Existing Infrastructure</Label>
              <div className="grid gap-2 md:grid-cols-3">
                {['Storage Warehouse', 'Processing Unit', 'Equipment Shed', 'Boundary Fencing', 'Electricity Connection', 'Road Access'].map((infra) => (
                  <div key={infra} className="flex items-center space-x-2">
                    <Checkbox
                      id={`infra-${infra}`}
                      checked={formData.infrastructure.includes(infra)}
                      onCheckedChange={(checked: boolean) => handleArrayChange('infrastructure', infra, checked)}
                    />
                    <Label htmlFor={`infra-${infra}`}>{infra}</Label>
                  </div>
                ))}
              </div>
            </div>

            {/* Crop History */}
            <div>
              <Label htmlFor="cropHistory">Crop History (Last 3 years)</Label>
              <Textarea
                id="cropHistory"
                value={formData.cropHistory}
                onChange={(e) => handleInputChange('cropHistory', e.target.value)}
                placeholder="Describe the crops grown in the last 3 years, yield patterns, etc."
                rows={3}
              />
            </div>
              </>
            )}

            {/* Step 2: Document Upload */}
            {currentStep === 2 && (
              <>
            {/* Global Upload Status Indicator */}
            {hasUploadingDocuments() && (
              <Card className="border-yellow-200 bg-yellow-50">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <Loader2 className="w-5 h-5 animate-spin text-yellow-600" />
                    <div>
                      <p className="text-sm font-medium text-yellow-800">
                        Uploading and Processing Documents...
                      </p>
                      <p className="text-xs text-yellow-600">
                        Please wait while your documents are being uploaded and analyzed. Do not close this page.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Draft Summary */}
            {isDraftSaved && draftData && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg text-green-700">✅ Draft Saved Successfully</CardTitle>
                  <CardDescription>Review your plot information before uploading documents</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <p className="text-sm font-medium">Plot Name</p>
                      <p className="text-sm text-gray-600">{draftData.plotName}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium">Owner Name</p>
                      <p className="text-sm text-gray-600">{draftData.ownerName}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium">Size</p>
                      <p className="text-sm text-gray-600">{draftData.size} {draftData.sizeUnit}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium">Location</p>
                      <p className="text-sm text-gray-600">
                        {draftData.location.village}, {draftData.location.district}, {draftData.location.state}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Document Upload */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Document Upload</CardTitle>
                <CardDescription>Upload ownership documents for verification</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {/* Hidden file input */}
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={(e) => {
                      const documentType = e.target.getAttribute('data-document-type') || 'land-title';
                      console.log('File selected:', e.target.files?.[0]?.name, 'Type:', documentType);
                      handleFileUpload(e, documentType);
                    }}
                    accept=".pdf,.jpg,.jpeg,.png"
                    style={{ display: 'none' }}
                  />
                  
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className={`border-2 border-dashed rounded-lg p-4 text-center hover:border-primary/50 transition-colors ${
                      formData.documents.some(doc => doc.type === 'land-title') 
                        ? 'border-green-300 bg-green-50' 
                        : 'border-gray-300'
                    }`}>
                      <Upload className={`w-8 h-8 mx-auto mb-2 ${
                        formData.documents.some(doc => doc.type === 'land-title') 
                          ? 'text-green-500' 
                          : 'text-gray-400'
                      }`} />
                      <p className="text-sm text-gray-600 mb-2">Land Title/Patta Document</p>
                      
                      {formData.documents.some(doc => doc.type === 'land-title') ? (
                        <div className="space-y-2">
                          {(() => {
                            const landTitleDoc = formData.documents.find(doc => doc.type === 'land-title');
                            const statusColors = {
                              'local': 'bg-blue-100 border-blue-200',
                              'uploading': 'bg-yellow-100 border-yellow-200',
                              'uploaded': 'bg-green-100 border-green-200',
                              'error': 'bg-red-100 border-red-200'
                            };
                            const statusIcons = {
                              'local': '📁',
                              'uploading': '⏳',
                              'uploaded': '✅',
                              'error': '❌'
                            };
                            
                            return (
                              <div className={`p-2 rounded-md border ${statusColors[landTitleDoc?.status || 'local']}`}>
                                <p className="text-xs font-medium flex items-center gap-1">
                                  {statusIcons[landTitleDoc?.status || 'local']} 
                                  {landTitleDoc?.status === 'uploading' ? 'Uploading...' : 
                                   landTitleDoc?.status === 'uploaded' ? 'Uploaded to Server' : 
                                   landTitleDoc?.status === 'error' ? 'Upload Failed' : 'File Selected'}
                                </p>
                                <p className="text-xs font-mono break-all mt-1">
                                  {landTitleDoc?.name}
                                </p>
                                <p className="text-xs mt-1">
                                  Size: {((landTitleDoc?.file.size || 0) / 1024).toFixed(1)} KB
                                </p>
                                {landTitleDoc?.status === 'uploaded' && landTitleDoc.document_id && (
                                  <p className="text-xs text-green-600 mt-1">
                                    Document ID: {landTitleDoc.document_id.substring(0, 8)}...
                                  </p>
                                )}
                                {landTitleDoc?.status === 'error' && landTitleDoc.error_message && (
                                  <p className="text-xs text-red-600 mt-1">
                                    Error: {landTitleDoc.error_message}
                                  </p>
                                )}
                              </div>
                            );
                          })()}
                          <Button 
                            variant="outline" 
                            size="sm" 
                            type="button"
                            onClick={() => handleDocumentUploadClick('land-title')}
                            disabled={formData.documents.find(doc => doc.type === 'land-title')?.status === 'uploading'}
                          >
                            {formData.documents.find(doc => doc.type === 'land-title')?.status === 'uploading' ? (
                              <>
                                <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                                Uploading...
                              </>
                            ) : (
                              'Change Document'
                            )}
                          </Button>
                        </div>
                      ) : (
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="mt-2"
                          type="button"
                          onClick={() => {
                            console.log('Upload button clicked for land-title');
                            handleDocumentUploadClick('land-title');
                          }}
                        >
                          Upload Document
                        </Button>
                      )}
                    </div>
                    
                    {/*  */}
                  </div>

                  {/* Display uploaded documents */}
                  {formData.documents.length > 0 && (
                    <div className="mt-4">
                      <Label className="text-base font-medium mb-3 block">
                        Uploaded Documents ({formData.documents.length})
                      </Label>
                      <div className="space-y-3">
                        {formData.documents.map((doc, index) => {
                          const statusColors = {
                            'local': 'border-blue-200 bg-blue-50',
                            'uploading': 'border-yellow-200 bg-yellow-50',
                            'uploaded': 'border-green-200 bg-green-50',
                            'error': 'border-red-200 bg-red-50'
                          };
                          const statusBadgeColors = {
                            'local': 'bg-blue-100 text-blue-800',
                            'uploading': 'bg-yellow-100 text-yellow-800',
                            'uploaded': 'bg-green-100 text-green-800',
                            'error': 'bg-red-100 text-red-800'
                          };
                          const statusIcons = {
                            'local': '📁',
                            'uploading': '⏳',
                            'uploaded': '✅',
                            'error': '❌'
                          };
                          const statusLabels = {
                            'local': 'Local File',
                            'uploading': 'Uploading...',
                            'uploaded': 'Uploaded to Server',
                            'error': 'Upload Failed'
                          };
                          
                          return (
                            <div key={index} className={`flex items-center justify-between p-4 rounded-lg border ${statusColors[doc.status]}`}>
                              <div className="flex items-center gap-3">
                                <div className="p-2 bg-white rounded-lg border">
                                  <FileText className="w-5 h-5 text-gray-600" />
                                </div>
                                <div className="flex-1">
                                  <div className="flex items-center gap-2">
                                    <p className="text-sm font-medium">{doc.name}</p>
                                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs ${statusBadgeColors[doc.status]}`}>
                                      {statusIcons[doc.status]} {statusLabels[doc.status]}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-4 text-xs text-muted-foreground mt-1">
                                    <span className="capitalize font-medium">
                                      {doc.type.replace('-', ' ')}
                                    </span>
                                    <span>•</span>
                                    <span>{(doc.file.size / 1024).toFixed(1)} KB</span>
                                    <span>•</span>
                                    <span className="uppercase">
                                      {doc.file.name.split('.').pop()}
                                    </span>
                                    {doc.status === 'uploaded' && doc.document_id && (
                                      <>
                                        <span>•</span>
                                        <span className="text-green-600 font-mono">
                                          ID: {doc.document_id.substring(0, 8)}...
                                        </span>
                                      </>
                                    )}
                                    {doc.status === 'error' && doc.error_message && (
                                      <>
                                        <span>•</span>
                                        <span className="text-red-600">
                                          {doc.error_message}
                                        </span>
                                      </>
                                    )}
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    // Replace document functionality
                                    if (fileInputRef.current) {
                                      fileInputRef.current.setAttribute('data-document-type', doc.type);
                                      fileInputRef.current.setAttribute('data-replace-index', index.toString());
                                      fileInputRef.current.click();
                                    }
                                  }}
                                  disabled={doc.status === 'uploading' || hasUploadingDocuments()}
                                  className="text-xs"
                                >
                                  {doc.status === 'uploading' ? (
                                    <>
                                      <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                                      Uploading
                                    </>
                                  ) : (
                                    'Replace'
                                  )}
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => removeDocument(index)}
                                  disabled={doc.status === 'uploading'}
                                  className="text-destructive hover:text-destructive disabled:opacity-50"
                                  title={doc.status === 'uploading' ? 'Cannot remove while uploading' : 'Remove document'}
                                >
                                  <X className="w-4 h-4" />
                                </Button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="text-xs text-muted-foreground">
                    <p>• Supported formats: PDF, JPG, PNG</p>
                    <p>• Maximum file size: 5MB per document</p>
                    <p>• Documents are required for verification process</p>
                  </div>
                </div>
              </CardContent>
            </Card>
              </>
            )}

            {/* Action Buttons */}
            <div className="flex gap-4">
              {currentStep === 1 ? (
                <Button 
                  type="button" 
                  onClick={handleSaveAsDraft}
                  className="bg-blue-600 hover:bg-blue-700" 
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <Save className="w-4 h-4 mr-2 animate-spin" />
                      Saving Draft...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4 mr-2" />
                      Save as Draft
                    </>
                  )}
                </Button>
              ) : (
                <div className="flex flex-col gap-2">
                  <Button 
                    type="submit" 
                    className="bg-green-600 hover:bg-green-700" 
                    disabled={isSubmitting || hasUploadingDocuments() || !canRegisterPlot()}
                  >
                    {isSubmitting ? (
                      <>
                        <Save className="w-4 h-4 mr-2 animate-spin" />
                        Registering Plot...
                      </>
                    ) : hasUploadingDocuments() ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Processing Documents...
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4 mr-2" />
                        Register Plot
                      </>
                    )}
                  </Button>
                  
                  {/* Status message below the button */}
                  {hasUploadingDocuments() && (
                    <p className="text-xs text-yellow-600 text-center">
                      Please wait for all documents to finish uploading before proceeding
                    </p>
                  )}
                  {!hasUploadingDocuments() && formData.documents.length > 0 && !allDocumentsUploaded() && (
                    <p className="text-xs text-red-600 text-center">
                      Some documents failed to upload. Please retry or remove failed documents.
                    </p>
                  )}
                  {!hasUploadingDocuments() && formData.documents.length === 0 && (
                    <p className="text-xs text-gray-500 text-center">
                      You can register without documents, but uploading documents is recommended for verification.
                    </p>
                  )}
                  {allDocumentsUploaded() && formData.documents.length > 0 && (
                    <p className="text-xs text-green-600 text-center">
                      ✅ All documents uploaded successfully. Ready to register!
                    </p>
                  )}
                </div>
              )}
            </div>
          </form>
        </CardContent>
      </Card>
      )}
    </div>
  );
};