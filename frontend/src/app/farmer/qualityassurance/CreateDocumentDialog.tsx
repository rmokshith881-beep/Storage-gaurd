'use client';

import { useState } from "react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Textarea } from "../ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { FileText, Upload, X } from "lucide-react";
import { api } from "@/lib/axios";

interface CreateDocumentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

const CreateDocumentDialog = ({ open, onOpenChange, onSuccess }: CreateDocumentDialogProps) => {
  const [formData, setFormData] = useState({
    name: '',
    document_type: '',
    description: '',
    version: '1.0',
    department: '',
    tags: '',
    review_cycle_days: '365'
  });
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleRemoveFile = () => {
    setFile(null);
    const fileInput = document.getElementById('file-upload') as HTMLInputElement;
    if (fileInput) fileInput.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name.trim()) {
      alert('Please enter a document name');
      return;
    }

    if (!formData.document_type) {
      alert('Please select a document type');
      return;
    }

    setUploading(true);
    try {
      // Prepare document data
      const documentData: any = {
        name: formData.name.trim(),
        document_type: formData.document_type.toLowerCase(),
        description: formData.description.trim() || null,
        version: formData.version || '1.0',
        department: formData.department.trim() || null,
        review_cycle_days: parseInt(formData.review_cycle_days) || 365,
        metadata: {
          tags: formData.tags ? formData.tags.split(',').map(t => t.trim()).filter(Boolean) : [],
          created_via: 'web_ui'
        }
      };

      // If file is attached, upload it
      if (file) {
        const uploadFormData = new FormData();
        uploadFormData.append('file', file);
        uploadFormData.append('name', documentData.name);
        uploadFormData.append('document_type', documentData.document_type);
        if (documentData.description) uploadFormData.append('description', documentData.description);
        if (documentData.department) uploadFormData.append('department', documentData.department);
        uploadFormData.append('version', documentData.version);
        uploadFormData.append('review_cycle_days', String(documentData.review_cycle_days));
        uploadFormData.append('metadata', JSON.stringify(documentData.metadata));

        await api.post('/api/v1/documents/upload', uploadFormData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      } else {
        // Create document without file
        await api.post('/api/v1/documents/', documentData);
      }

      // Reset form
      setFormData({
        name: '',
        document_type: '',
        description: '',
        version: '1.0',
        department: '',
        tags: '',
        review_cycle_days: '365'
      });
      setFile(null);
      
      onOpenChange(false);
      if (onSuccess) onSuccess();
    } catch (error: any) {
      console.error('Error creating document:', error);
      alert(error?.response?.data?.detail || error?.message || 'Failed to create document');
    } finally {
      setUploading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <FileText className="w-5 h-5 text-green-600" />
            Create New Document | కొత్త పత్రాన్ని సృష్టించండి
          </DialogTitle>
          <DialogDescription>
            Fill in the document details below. Fields marked with * are required.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Information */}
          <div className="space-y-4">
            <h3 className="font-semibold text-sm text-gray-700 border-b pb-2">
              📄 Basic Information | ప్రాథమిక సమాచారం
            </h3>

            <div className="space-y-2">
              <Label htmlFor="name" className="flex items-center gap-1">
                Document Name <span className="text-red-500">*</span>
                <span className="text-gray-500 text-xs ml-1">| పత్రం పేరు</span>
              </Label>
              <Input
                id="name"
                placeholder="e.g., Quality Management Procedure"
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="document_type" className="flex items-center gap-1">
                  Document Type <span className="text-red-500">*</span>
                  <span className="text-gray-500 text-xs ml-1">| రకం</span>
                </Label>
                <Select value={formData.document_type} onValueChange={(val) => handleInputChange('document_type', val)}>
                  <SelectTrigger id="document_type">
                    <SelectValue placeholder="Select type..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="sop">SOP - Standard Operating Procedure</SelectItem>
                    <SelectItem value="policy">Policy Document</SelectItem>
                    <SelectItem value="form">Form Template</SelectItem>
                    <SelectItem value="manual">Manual / Guide</SelectItem>
                    <SelectItem value="report">Report</SelectItem>
                    <SelectItem value="certificate">Certificate</SelectItem>
                    <SelectItem value="specification">Technical Specification</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="version" className="flex items-center gap-1">
                  Version
                  <span className="text-gray-500 text-xs ml-1">| వెర్షన్</span>
                </Label>
                <Input
                  id="version"
                  placeholder="1.0"
                  value={formData.version}
                  onChange={(e) => handleInputChange('version', e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description" className="flex items-center gap-1">
                Description
                <span className="text-gray-500 text-xs ml-1">| వివరణ</span>
              </Label>
              <Textarea
                id="description"
                placeholder="Briefly describe the purpose and content of this document..."
                value={formData.description}
                onChange={(e) => handleInputChange('description', e.target.value)}
                rows={3}
              />
            </div>
          </div>

          {/* Additional Details */}
          <div className="space-y-4">
            <h3 className="font-semibold text-sm text-gray-700 border-b pb-2">
              ℹ️ Additional Details | అదనపు వివరాలు
            </h3>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="department" className="flex items-center gap-1">
                  Department / Owner
                  <span className="text-gray-500 text-xs ml-1">| విభాగం</span>
                </Label>
                <Input
                  id="department"
                  placeholder="e.g., Quality Assurance"
                  value={formData.department}
                  onChange={(e) => handleInputChange('department', e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="review_cycle_days" className="flex items-center gap-1">
                  Review Cycle (days)
                  <span className="text-gray-500 text-xs ml-1">| సమీక్ష చక్రం</span>
                </Label>
                <Input
                  id="review_cycle_days"
                  type="number"
                  placeholder="365"
                  value={formData.review_cycle_days}
                  onChange={(e) => handleInputChange('review_cycle_days', e.target.value)}
                  min="1"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="tags" className="flex items-center gap-1">
                Tags (comma-separated)
                <span className="text-gray-500 text-xs ml-1">| ట్యాగ్‌లు</span>
              </Label>
              <Input
                id="tags"
                placeholder="e.g., quality, procedure, certification"
                value={formData.tags}
                onChange={(e) => handleInputChange('tags', e.target.value)}
              />
            </div>
          </div>

          {/* File Upload */}
          <div className="space-y-4">
            <h3 className="font-semibold text-sm text-gray-700 border-b pb-2">
              📎 File Upload | ఫైల్ అప్‌లోడ్
            </h3>

            <div className="space-y-2">
              <Label htmlFor="file-upload" className="flex items-center gap-1">
                Attach Document File (optional)
                <span className="text-gray-500 text-xs ml-1">| ఫైల్ జత చేయండి</span>
              </Label>
              <div className="flex items-center gap-2">
                <Input
                  id="file-upload"
                  type="file"
                  onChange={handleFileChange}
                  accept=".pdf,.doc,.docx,.xls,.xlsx,.txt"
                  className="flex-1"
                />
                {file && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleRemoveFile}
                    className="flex items-center gap-1"
                  >
                    <X className="w-3 h-3" />
                    Remove
                  </Button>
                )}
              </div>
              {file && (
                <div className="text-sm text-gray-600 flex items-center gap-2">
                  <FileText className="w-4 h-4" />
                  <span>{file.name} ({(file.size / 1024).toFixed(2)} KB)</span>
                </div>
              )}
              <p className="text-xs text-gray-500">
                Supported formats: PDF, Word, Excel, Text. Max size: 10MB
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={uploading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="bg-green-600 hover:bg-green-700 text-white"
              disabled={uploading}
            >
              {uploading ? (
                <>
                  <Upload className="w-4 h-4 mr-2 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <FileText className="w-4 h-4 mr-2" />
                  Create Document
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default CreateDocumentDialog;
