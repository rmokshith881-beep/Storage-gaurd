'use client';

import { useState } from 'react';
import { Button } from "../ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "../ui/dialog";
import { Label } from "../ui/label";
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";
import { createAudit, Audit } from '@/lib/api/audit';
import { AlertCircle } from 'lucide-react';

interface CreateAuditDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAuditCreated?: (audit: Audit) => void;
}

const CreateAuditDialog = ({ open, onOpenChange, onAuditCreated }: CreateAuditDialogProps) => {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    audit_type: 'internal',
    audit_standard: '',
    scope: '',
    priority: 'medium',
    scheduled_date: '',
    lead_auditor: '',
    audit_team: '',
    auditee_department: ''
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.title.trim()) {
      newErrors.title = 'Title is required';
    }

    if (!formData.audit_type) {
      newErrors.audit_type = 'Audit type is required';
    }

    if (!formData.scheduled_date) {
      newErrors.scheduled_date = 'Scheduled date is required';
    } else {
      const selectedDate = new Date(formData.scheduled_date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (selectedDate < today) {
        newErrors.scheduled_date = 'Scheduled date cannot be in the past';
      }
    }

    if (!formData.priority) {
      newErrors.priority = 'Priority is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      // Prepare audit data
      const auditData: Partial<Audit> = {
        title: formData.title.trim(),
        description: formData.description.trim() || undefined,
        audit_type: formData.audit_type,
        audit_standard: formData.audit_standard.trim() || undefined,
        scope: formData.scope.trim() || undefined,
        priority: formData.priority,
        scheduled_date: new Date(formData.scheduled_date).toISOString(),
        lead_auditor: formData.lead_auditor.trim() || undefined,
        audit_team: formData.audit_team.trim() ? formData.audit_team.split(',').map(m => m.trim()) : [],
        auditee_department: formData.auditee_department.trim() || undefined
      };

      const createdAudit = await createAudit(auditData);
      
      // Success
      alert('Audit created successfully!');
      
      // Reset form
      setFormData({
        title: '',
        description: '',
        audit_type: 'internal',
        audit_standard: '',
        scope: '',
        priority: 'medium',
        scheduled_date: '',
        lead_auditor: '',
        audit_team: '',
        auditee_department: ''
      });
      setErrors({});
      
      // Notify parent
      if (onAuditCreated) {
        onAuditCreated(createdAudit);
      }
      
      // Close dialog
      onOpenChange(false);
      
    } catch (error: any) {
      console.error('Error creating audit:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to create audit';
      alert(`Error: ${errorMessage}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-primary">
            Schedule New Audit | కొత్త ఆడిట్ షెడ్యూల్ చేయండి
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Section 1: Basic Information */}
          <div className="space-y-4 border-b pb-4">
            <h3 className="font-semibold text-lg">Basic Information | ప్రాథమిక సమాచారం</h3>
            
            <div>
              <Label htmlFor="title" className="text-sm font-medium">
                Audit Title | ఆడిట్ శీర్షిక <span className="text-red-500">*</span>
              </Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => handleChange('title', e.target.value)}
                placeholder="Enter audit title"
                className={errors.title ? 'border-red-500' : ''}
                disabled={isSubmitting}
              />
              {errors.title && (
                <p className="text-sm text-red-500 mt-1 flex items-center gap-1">
                  <AlertCircle className="w-4 h-4" />
                  {errors.title}
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="description" className="text-sm font-medium">
                Description | వివరణ
              </Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => handleChange('description', e.target.value)}
                placeholder="Enter audit description and objectives"
                rows={3}
                disabled={isSubmitting}
              />
            </div>
          </div>

          {/* Section 2: Audit Classification */}
          <div className="space-y-4 border-b pb-4">
            <h3 className="font-semibold text-lg">Audit Classification | ఆడిట్ వర్గీకరణ</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="audit_type" className="text-sm font-medium">
                  Audit Type | ఆడిట్ రకం <span className="text-red-500">*</span>
                </Label>
                <select
                  id="audit_type"
                  value={formData.audit_type}
                  onChange={(e) => handleChange('audit_type', e.target.value)}
                  className={`w-full px-3 py-2 border rounded-md ${errors.audit_type ? 'border-red-500' : 'border-gray-300'}`}
                  disabled={isSubmitting}
                >
                  <option value="internal">Internal Audit | అంతర్గత ఆడిట్</option>
                  <option value="external">External Audit | బాహ్య ఆడిట్</option>
                  <option value="surveillance">Surveillance Audit | నిఘా ఆడిట్</option>
                  <option value="certification">Certification Audit | ధ్రువీకరణ ఆడిట్</option>
                </select>
                {errors.audit_type && (
                  <p className="text-sm text-red-500 mt-1">{errors.audit_type}</p>
                )}
              </div>

              <div>
                <Label htmlFor="priority" className="text-sm font-medium">
                  Priority | ప్రాధాన్యత <span className="text-red-500">*</span>
                </Label>
                <select
                  id="priority"
                  value={formData.priority}
                  onChange={(e) => handleChange('priority', e.target.value)}
                  className={`w-full px-3 py-2 border rounded-md ${errors.priority ? 'border-red-500' : 'border-gray-300'}`}
                  disabled={isSubmitting}
                >
                  <option value="high">High | అధిక</option>
                  <option value="medium">Medium | మధ్యస్థ</option>
                  <option value="low">Low | తక్కువ</option>
                </select>
                {errors.priority && (
                  <p className="text-sm text-red-500 mt-1">{errors.priority}</p>
                )}
              </div>

              <div>
                <Label htmlFor="audit_standard" className="text-sm font-medium">
                  Audit Standard | ఆడిట్ ప్రమాణం
                </Label>
                <Input
                  id="audit_standard"
                  value={formData.audit_standard}
                  onChange={(e) => handleChange('audit_standard', e.target.value)}
                  placeholder="e.g., FSSAI, ISO 22000, Organic Certification"
                  disabled={isSubmitting}
                />
              </div>

              <div>
                <Label htmlFor="scheduled_date" className="text-sm font-medium">
                  Scheduled Date | షెడ్యూల్ తేదీ <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="scheduled_date"
                  type="date"
                  value={formData.scheduled_date}
                  onChange={(e) => handleChange('scheduled_date', e.target.value)}
                  className={errors.scheduled_date ? 'border-red-500' : ''}
                  disabled={isSubmitting}
                />
                {errors.scheduled_date && (
                  <p className="text-sm text-red-500 mt-1 flex items-center gap-1">
                    <AlertCircle className="w-4 h-4" />
                    {errors.scheduled_date}
                  </p>
                )}
              </div>
            </div>

            <div>
              <Label htmlFor="scope" className="text-sm font-medium">
                Audit Scope | ఆడిట్ పరిధి
              </Label>
              <Textarea
                id="scope"
                value={formData.scope}
                onChange={(e) => handleChange('scope', e.target.value)}
                placeholder="Describe what will be covered in this audit"
                rows={2}
                disabled={isSubmitting}
              />
            </div>
          </div>

          {/* Section 3: Team Assignment */}
          <div className="space-y-4">
            <h3 className="font-semibold text-lg">Team Assignment | బృంద కేటాయింపు</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="lead_auditor" className="text-sm font-medium">
                  Lead Auditor | ప్రధాన ఆడిటర్
                </Label>
                <Input
                  id="lead_auditor"
                  value={formData.lead_auditor}
                  onChange={(e) => handleChange('lead_auditor', e.target.value)}
                  placeholder="Enter lead auditor name"
                  disabled={isSubmitting}
                />
              </div>

              <div>
                <Label htmlFor="auditee_department" className="text-sm font-medium">
                  Auditee Department | ఆడిటీ విభాగం
                </Label>
                <Input
                  id="auditee_department"
                  value={formData.auditee_department}
                  onChange={(e) => handleChange('auditee_department', e.target.value)}
                  placeholder="Enter department to be audited"
                  disabled={isSubmitting}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="audit_team" className="text-sm font-medium">
                Audit Team Members | ఆడిట్ బృంద సభ్యులు
              </Label>
              <Input
                id="audit_team"
                value={formData.audit_team}
                onChange={(e) => handleChange('audit_team', e.target.value)}
                placeholder="Enter team members (comma-separated)"
                disabled={isSubmitting}
              />
              <p className="text-xs text-gray-500 mt-1">
                Separate multiple names with commas
              </p>
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="bg-green-600 hover:bg-green-700"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Creating...' : 'Schedule Audit'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default CreateAuditDialog;
