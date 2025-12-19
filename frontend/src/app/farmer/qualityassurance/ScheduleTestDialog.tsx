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
import { Clock, Beaker } from "lucide-react";
import { api } from "@/lib/axios";

interface TestInfo {
  name: string;
  nameTelugu: string;
  duration: string;
  price: string;
  category: string;
}

interface ScheduleTestDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  testInfo: TestInfo | null;
}

interface SampleOption {
  id: string;
  sample_number: string;
  sample_type: string;
  collection_date: string | null;
  status: string;
}

interface BatchOption {
  id: string;
  batch_number: string;
  product_name: string;
  product_type: string;
  status: string;
  created_at: string | null;
}

const ScheduleTestDialog = ({ open, onOpenChange, testInfo }: ScheduleTestDialogProps) => {
  const [formData, setFormData] = useState({
    sampleId: '',
    batchNumber: '',
    scheduledDate: '',
    notes: '',
    urgency: 'normal'
  });
  const [submitting, setSubmitting] = useState(false);
  const [samples, setSamples] = useState<SampleOption[]>([]);
  const [batches, setBatches] = useState<BatchOption[]>([]);
  const [loadingResources, setLoadingResources] = useState(false);

  // Fetch available samples and batches when dialog opens
  useEffect(() => {
    if (open) {
      fetchTestResources();
    }
  }, [open]);

  const fetchTestResources = async () => {
    setLoadingResources(true);
    try {
      const response = await api.get('/api/v1/tests/resources');
      if (response.data?.success && response.data?.data) {
        setSamples(response.data.data.samples || []);
        setBatches(response.data.data.batches || []);
      }
    } catch (error) {
      console.error('Error fetching test resources:', error);
    } finally {
      setLoadingResources(false);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!testInfo) return;

    // Basic validation
    if (!formData.scheduledDate) {
      alert('Please select a date for the test');
      return;
    }

    setSubmitting(true);

    try {
      // Prepare test data for API
      const testPayload = {
        test_type: testInfo.name,
        sample_id: formData.sampleId || null,
        batch_id: formData.batchNumber || null,
        parameters: {
          test_name_telugu: testInfo.nameTelugu,
          category: testInfo.category,
          duration: testInfo.duration,
          price: testInfo.price,
          scheduled_date: formData.scheduledDate,
          urgency: formData.urgency,
          notes: formData.notes
        }
      };

      // Call the backend API
      const response = await api.post('/api/v1/tests/', testPayload);

      console.log('Test scheduled successfully:', response.data);

      alert(`Test "${testInfo.name}" scheduled successfully for ${formData.scheduledDate}!`);

      // Reset form
      setFormData({
        sampleId: '',
        batchNumber: '',
        scheduledDate: '',
        notes: '',
        urgency: 'normal'
      });

      onOpenChange(false);
    } catch (error: any) {
      console.error('Error scheduling test:', error);
      alert(`Error: ${error?.message || 'Failed to schedule test'}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = () => {
    setFormData({
      sampleId: '',
      batchNumber: '',
      scheduledDate: '',
      notes: '',
      urgency: 'normal'
    });
    onOpenChange(false);
  };

  // Get minimum date (today)
  const today = new Date().toISOString().split('T')[0];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Beaker className="w-5 h-5" />
            Schedule Test | పరీక్ష షెడ్యూల్
          </DialogTitle>
          <DialogDescription>
            Schedule a quality assurance test for your products
          </DialogDescription>
        </DialogHeader>

        {testInfo && (
          <div className="mt-2 p-3 bg-gray-50 rounded-lg border border-gray-200">
            <p className="font-semibold text-gray-900">{testInfo.name}</p>
            <p className="text-sm text-gray-600">{testInfo.nameTelugu}</p>
            <div className="flex gap-4 mt-2 text-sm">
              <span className="flex items-center gap-1 text-gray-700">
                <Clock className="w-4 h-4" />
                {testInfo.duration}
              </span>
              <span className="font-semibold text-primary">{testInfo.price}</span>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="sampleId">Sample (Optional)</Label>
              <select
                id="sampleId"
                value={formData.sampleId}
                onChange={(e) => handleInputChange('sampleId', e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                disabled={loadingResources}
              >
                <option value="">-- Select Sample --</option>
                {samples.map((sample) => (
                  <option key={sample.id} value={sample.id}>
                    {sample.sample_number} - {sample.sample_type}
                  </option>
                ))}
              </select>
              <p className="text-xs text-gray-500 mt-1">Link to an existing sample</p>
            </div>

            <div>
              <Label htmlFor="batchNumber">Batch (Optional)</Label>
              <select
                id="batchNumber"
                value={formData.batchNumber}
                onChange={(e) => handleInputChange('batchNumber', e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                disabled={loadingResources}
              >
                <option value="">-- Select Batch --</option>
                {batches.map((batch) => (
                  <option key={batch.id} value={batch.id}>
                    {batch.batch_number} - {batch.product_name}
                  </option>
                ))}
              </select>
              <p className="text-xs text-gray-500 mt-1">Leave empty if not linked to a batch</p>
            </div>
          </div>

          <div>
            <Label htmlFor="scheduledDate">
              Scheduled Date <span className="text-red-500">*</span>
            </Label>
            <Input
              id="scheduledDate"
              type="date"
              min={today}
              value={formData.scheduledDate}
              onChange={(e) => handleInputChange('scheduledDate', e.target.value)}
              required
            />
          </div>

          <div>
            <Label htmlFor="urgency">Urgency Level</Label>
            <select
              id="urgency"
              value={formData.urgency}
              onChange={(e) => handleInputChange('urgency', e.target.value)}
              className="w-full p-2 border rounded-md"
            >
              <option value="normal">Normal</option>
              <option value="high">High Priority</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>

          <div>
            <Label htmlFor="notes">Additional Notes</Label>
            <Textarea
              id="notes"
              value={formData.notes}
              onChange={(e) => handleInputChange('notes', e.target.value)}
              placeholder="Any special instructions or requirements..."
              rows={3}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={handleCancel}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submitting}
              className="bg-green-600 hover:bg-green-700"
            >
              {submitting ? 'Scheduling...' : 'Schedule Test'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default ScheduleTestDialog;
