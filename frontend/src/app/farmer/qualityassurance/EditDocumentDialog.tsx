'use client';

import { useState, useEffect } from "react";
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
import { FileText, Upload } from "lucide-react";
import { api } from "@/lib/axios";
import { RawDocument } from "../../../lib/api/documents";

interface EditDocumentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
  document: RawDocument | null;
}

const EditDocumentDialog = ({ open, onOpenChange, onSuccess, document }: EditDocumentDialogProps) => {
  const [formData, setFormData] = useState({
    name: '',
    document_type: '',
    description: '',
    department: '',
    tags: ''
  });
  const [uploading, setUploading] = useState(false);

  // Pre-fill form when document changes
  useEffect(() => {
    if (document) {
      const meta = document.metadata || {};
      setFormData({
        name: document.name || '',
        document_type: document.document_type || '',
        description: meta.description || '',
        department: meta.department || '',
        tags: meta.tags ? (Array.isArray(meta.tags) ? meta.tags.join(', ') : meta.tags) : ''
      });
    }
  }, [document]);

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!document) return;

    // Basic validation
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
      // Prepare update payload
      const updatePayload: any = {
        name: formData.name.trim(),
        document_type: formData.document_type
      };

      // Build metadata object
      const metadata: any = {};
      
      if (formData.description) {
        metadata.description = formData.description;
      }
      if (formData.department) {
        metadata.department = formData.department;
      }
      if (formData.tags) {
        metadata.tags = formData.tags.split(',').map(t => t.trim()).filter(Boolean);
      }

      // Only include metadata if there are fields
      if (Object.keys(metadata).length > 0) {
        updatePayload.metadata = metadata;
      }

      // Make the API call
      const response = await api.patch(`/api/v1/documents/${document.id}`, updatePayload, {
        headers: {
          'Content-Type': 'application/json'
        }
      });

      console.log('Document updated successfully:', response.data);

      // Reset form
      setFormData({
        name: '',
        document_type: '',
        description: '',
        department: '',
        tags: ''
      });

      // Close dialog
      onOpenChange(false);

      // Call success callback to refresh the list
      if (onSuccess) {
        onSuccess();
      }

      alert('Document updated successfully!');
    } catch (error: any) {
      console.error('Error updating document:', error);
      const errorMsg = error?.response?.data?.detail || error?.message || 'Failed to update document';
      alert(`Error: ${errorMsg}`);
    } finally {
      setUploading(false);
    }
  };

  const handleCancel = () => {
    setFormData({
      name: '',
      document_type: '',
      description: '',
      department: '',
      tags: ''
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Edit Document
          </DialogTitle>
          <DialogDescription>
            Update document information and metadata
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Information */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-gray-700">Basic Information</h3>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <Label htmlFor="edit-name">
                  Document Name <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="edit-name"
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  placeholder="Enter document name"
                  required
                />
              </div>

              <div>
                <Label htmlFor="edit-type">
                  Document Type <span className="text-red-500">*</span>
                </Label>
                <Select
                  value={formData.document_type}
                  onValueChange={(value) => handleInputChange('document_type', value)}
                >
                  <SelectTrigger id="edit-type">
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="sop">SOP (Standard Operating Procedure)</SelectItem>
                    <SelectItem value="specification">Specification</SelectItem>
                    <SelectItem value="report">Report</SelectItem>
                    <SelectItem value="certificate">Certificate</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="edit-department">Department</Label>
                <Input
                  id="edit-department"
                  value={formData.department}
                  onChange={(e) => handleInputChange('department', e.target.value)}
                  placeholder="e.g., Quality Assurance"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="edit-description">Description</Label>
              <Textarea
                id="edit-description"
                value={formData.description}
                onChange={(e) => handleInputChange('description', e.target.value)}
                placeholder="Brief description of the document"
                rows={3}
              />
            </div>
          </div>

          {/* Additional Details */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-gray-700">Additional Details</h3>
            
            <div>
              <Label htmlFor="edit-tags">Tags (comma-separated)</Label>
              <Input
                id="edit-tags"
                value={formData.tags}
                onChange={(e) => handleInputChange('tags', e.target.value)}
                placeholder="e.g., ISO, Quality, Certification"
              />
            </div>
          </div>

          {/* Current File Info */}
          {document && (
            <div className="space-y-2 p-4 bg-gray-50 rounded-lg">
              <h3 className="text-sm font-semibold text-gray-700">Current File</h3>
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <FileText className="w-4 h-4" />
                <span>{document.name}</span>
              </div>
              <p className="text-xs text-gray-500">
                Note: File replacement is not available. To change the file, please upload a new document.
              </p>
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={handleCancel}
              disabled={uploading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={uploading}
              className="bg-green-600 hover:bg-green-700"
            >
              {uploading ? (
                <>
                  <Upload className="w-4 h-4 mr-2 animate-spin" />
                  Updating...
                </>
              ) : (
                'Update Document'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default EditDocumentDialog;
