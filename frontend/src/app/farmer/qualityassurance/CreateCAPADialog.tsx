'use client';

import { useState } from 'react';
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { X } from "lucide-react";

export interface CreateCAPAFormData {
  title: string;
  description?: string;
  capa_type: 'corrective' | 'preventive';
  priority: 'high' | 'medium' | 'low';
  root_cause?: string;
  source?: string;
  assigned_to?: string;
  due_date?: string;
  batch_id?: string;
  test_id?: string;
}

interface CreateCAPADialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateCAPAFormData) => Promise<void>;
}

export default function CreateCAPADialog({ isOpen, onClose, onSubmit }: CreateCAPADialogProps) {
  const [formData, setFormData] = useState<CreateCAPAFormData>({
    title: '',
    description: '',
    capa_type: 'corrective',
    priority: 'medium',
    root_cause: '',
    source: '',
    assigned_to: '',
    due_date: '',
    batch_id: '',
    test_id: ''
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.title.trim()) {
      newErrors.title = 'Title is required';
    } else if (formData.title.length < 5) {
      newErrors.title = 'Title must be at least 5 characters';
    } else if (formData.title.length > 200) {
      newErrors.title = 'Title must not exceed 200 characters';
    }

    if (!formData.capa_type) {
      newErrors.capa_type = 'CAPA type is required';
    }

    if (!formData.priority) {
      newErrors.priority = 'Priority is required';
    }

    if (formData.description && formData.description.length > 1000) {
      newErrors.description = 'Description must not exceed 1000 characters';
    }

    if (formData.root_cause && formData.root_cause.length > 500) {
      newErrors.root_cause = 'Root cause must not exceed 500 characters';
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
      // Remove empty optional fields
      const submitData: any = {
        title: formData.title,
        capa_type: formData.capa_type,
        priority: formData.priority
      };

      if (formData.description?.trim()) submitData.description = formData.description;
      if (formData.root_cause?.trim()) submitData.root_cause = formData.root_cause;
      if (formData.source?.trim()) submitData.source = formData.source;
      if (formData.assigned_to?.trim()) submitData.assigned_to = formData.assigned_to;
      if (formData.due_date) submitData.due_date = formData.due_date;
      
      // Only add batch_id and test_id if they look like valid UUIDs
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (formData.batch_id?.trim() && uuidRegex.test(formData.batch_id.trim())) {
        submitData.batch_id = formData.batch_id.trim();
      }
      if (formData.test_id?.trim() && uuidRegex.test(formData.test_id.trim())) {
        submitData.test_id = formData.test_id.trim();
      }

      console.log('Submitting CAPA data:', submitData);
      await onSubmit(submitData);
      console.log('CAPA created successfully');
      
      // Reset form
      setFormData({
        title: '',
        description: '',
        capa_type: 'corrective',
        priority: 'medium',
        root_cause: '',
        source: '',
        assigned_to: '',
        due_date: '',
        batch_id: '',
        test_id: ''
      });
      setErrors({});
      onClose();
    } catch (error: any) {
      console.error('Error creating CAPA:', error);
      const errorMessage = error?.response?.data?.detail || error?.message || 'Failed to create CAPA';
      setErrors({ submit: errorMessage });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (field: keyof CreateCAPAFormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-white">
        <div className="sticky top-0 bg-white border-b p-4 flex justify-between items-center">
          <h2 className="text-2xl font-bold text-gray-900">
            Create New CAPA | కొత్త CAPA సృష్టించండి
          </h2>
          <Button variant="ghost" size="sm" onClick={onClose} disabled={isSubmitting}>
            <X className="w-5 h-5" />
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Error Alert */}
          {errors.submit && (
            <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded">
              {errors.submit}
            </div>
          )}

          {/* Section 1: Basic Information */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900 border-b pb-2">
              Basic Information | ప్రాథమిక సమాచారం
            </h3>

            {/* Title */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Title <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => handleChange('title', e.target.value)}
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.title ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="Enter CAPA title (e.g., 'Soil pH deviation in Batch #B-001')"
                disabled={isSubmitting}
              />
              {errors.title && <p className="text-sm text-red-600 mt-1">{errors.title}</p>}
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => handleChange('description', e.target.value)}
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.description ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="Detailed description of the issue or opportunity"
                rows={3}
                disabled={isSubmitting}
              />
              {errors.description && <p className="text-sm text-red-600 mt-1">{errors.description}</p>}
            </div>

            {/* CAPA Type and Priority */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  CAPA Type <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.capa_type}
                  onChange={(e) => handleChange('capa_type', e.target.value)}
                  className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    errors.capa_type ? 'border-red-500' : 'border-gray-300'
                  }`}
                  disabled={isSubmitting}
                >
                  <option value="corrective">Corrective | దిద్దుబాటు</option>
                  <option value="preventive">Preventive | నివారణ</option>
                </select>
                {errors.capa_type && <p className="text-sm text-red-600 mt-1">{errors.capa_type}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Priority <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.priority}
                  onChange={(e) => handleChange('priority', e.target.value)}
                  className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    errors.priority ? 'border-red-500' : 'border-gray-300'
                  }`}
                  disabled={isSubmitting}
                >
                  <option value="high">High | అధిక</option>
                  <option value="medium">Medium | మధ్యస్థ</option>
                  <option value="low">Low | తక్కువ</option>
                </select>
                {errors.priority && <p className="text-sm text-red-600 mt-1">{errors.priority}</p>}
              </div>
            </div>
          </div>

          {/* Section 2: Analysis & Source */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900 border-b pb-2">
              Analysis & Source | విశ్లేషణ & మూలం
            </h3>

            {/* Root Cause */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Root Cause Analysis
              </label>
              <textarea
                value={formData.root_cause}
                onChange={(e) => handleChange('root_cause', e.target.value)}
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.root_cause ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="Describe the root cause of the issue"
                rows={3}
                disabled={isSubmitting}
              />
              {errors.root_cause && <p className="text-sm text-red-600 mt-1">{errors.root_cause}</p>}
            </div>

            {/* Source */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Source
              </label>
              <input
                type="text"
                value={formData.source}
                onChange={(e) => handleChange('source', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Source of the issue (e.g., 'Internal Audit', 'Customer Complaint')"
                disabled={isSubmitting}
              />
            </div>
          </div>

          {/* Section 3: Assignment & Timeline */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900 border-b pb-2">
              Assignment & Timeline | నియామకం & కాలక్రమం
            </h3>

            {/* Assigned To */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Assigned To
              </label>
              <input
                type="text"
                value={formData.assigned_to}
                onChange={(e) => handleChange('assigned_to', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Name or username of the person responsible"
                disabled={isSubmitting}
              />
            </div>

            {/* Due Date */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Due Date
              </label>
              <input
                type="date"
                value={formData.due_date}
                onChange={(e) => handleChange('due_date', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                min={new Date().toISOString().split('T')[0]}
                disabled={isSubmitting}
              />
            </div>
          </div>

          {/* Section 4: Related References */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900 border-b pb-2">
              Related References | సంబంధిత సూచనలు
            </h3>

            <div className="grid grid-cols-2 gap-4">
              {/* Batch ID */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Batch ID
                </label>
                <input
                  type="text"
                  value={formData.batch_id}
                  onChange={(e) => handleChange('batch_id', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Related batch UUID"
                  disabled={isSubmitting}
                />
                <p className="text-xs text-gray-500 mt-1">UUID format</p>
              </div>

              {/* Test ID */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Test ID
                </label>
                <input
                  type="text"
                  value={formData.test_id}
                  onChange={(e) => handleChange('test_id', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Related test UUID"
                  disabled={isSubmitting}
                />
                <p className="text-xs text-gray-500 mt-1">UUID format</p>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel | రద్దు చేయండి
            </Button>
            <Button
              type="submit"
              className="bg-green-600 hover:bg-green-700 text-white"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Creating...' : 'Create CAPA | CAPA సృష్టించండి'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
