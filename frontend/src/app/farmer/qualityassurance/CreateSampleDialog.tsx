'use client';

import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../ui/dialog';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Textarea } from '../ui/textarea';
import { Calendar } from '../ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Checkbox } from '../ui/checkbox';
import { CalendarIcon, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { api } from '@/lib/axios';

interface CreateSampleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

interface Batch {
  id: string;
  batch_number: string;
  product_type: string;
  status: string;
}

const SAMPLE_TYPES = [
  'grain',
  'wheat',
  'rice',
  'corn',
  'organic',
  'seed',
  'fertilizer',
  'soil',
  'water'
];

const TEST_TYPES = [
  { value: 'Heavy Metals', label: 'Heavy Metals | హెవీ మెటల్స్' },
  { value: 'Mycotoxins', label: 'Mycotoxins | మైకోటాక్సిన్స్' },
  { value: 'GMO Testing', label: 'GMO Testing | GMO టెస్టింగ్' },
  { value: 'Pesticide Residue', label: 'Pesticide Residue | పురుగు మందుల అవశేషాలు' },
  { value: 'Moisture Content', label: 'Moisture Content | తేమ శాతం' },
  { value: 'Protein Analysis', label: 'Protein Analysis | ప్రోటీన్ విశ్లేషణ' },
  { value: 'Nutritional Content', label: 'Nutritional Content | పోషక విషయం' }
];

const COLLECTION_METHODS = [
  'Random sampling',
  'Systematic sampling',
  'Stratified sampling',
  'Grab sampling',
  'Composite sampling'
];

export default function CreateSampleDialog({ open, onOpenChange, onSuccess }: CreateSampleDialogProps) {
  const [loading, setLoading] = useState(false);
  const [loadingBatches, setLoadingBatches] = useState(false);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [error, setError] = useState('');
  
  // Form state
  const [batchId, setBatchId] = useState('');
  const [sampleType, setSampleType] = useState('grain');
  const [collectionDate, setCollectionDate] = useState<Date>(new Date());
  const [collectionLocation, setCollectionLocation] = useState('');
  const [quantityGrams, setQuantityGrams] = useState('500');
  const [storageLocation, setStorageLocation] = useState('Lab Storage A');
  const [temperature, setTemperature] = useState('20°C');
  const [humidity, setHumidity] = useState('60%');
  const [selectedTests, setSelectedTests] = useState<string[]>(['Heavy Metals', 'Mycotoxins']);
  const [priority, setPriority] = useState('medium');
  const [dueDate, setDueDate] = useState<Date | undefined>(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000));
  const [collectionMethod, setCollectionMethod] = useState('Random sampling');
  const [visualNotes, setVisualNotes] = useState('');

  // Load batches on mount
  useEffect(() => {
    if (open) {
      loadBatches();
    }
  }, [open]);

  const loadBatches = async () => {
    setLoadingBatches(true);
    try {
      const response = await api.get('/api/v1/batches/', { params: { page: 1, size: 100 } });
      setBatches(response.data.batches || []);
      
      // Auto-select first batch if available
      if (response.data.batches && response.data.batches.length > 0) {
        setBatchId(response.data.batches[0].id);
      }
    } catch (err: any) {
      console.error('Failed to load batches:', err);
      // Create a default batch for testing
      setBatches([{
        id: '00000000-0000-0000-0000-000000000001',
        batch_number: 'W005',
        product_type: 'Organic Wheat',
        status: 'created'
      }]);
      setBatchId('00000000-0000-0000-0000-000000000001');
    } finally {
      setLoadingBatches(false);
    }
  };

  const handleTestToggle = (testValue: string) => {
    setSelectedTests(prev => 
      prev.includes(testValue)
        ? prev.filter(t => t !== testValue)
        : [...prev, testValue]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // Create sample
      const sampleData = {
        batch_id: batchId,
        sample_type: sampleType,
        collection_date: collectionDate.toISOString(),
        collection_location: collectionLocation || 'Storage Unit 1',
        collection_method: collectionMethod,
        quantity_grams: parseFloat(quantityGrams) || 500.0,
        storage_location: storageLocation,
        storage_conditions: {
          temperature,
          humidity
        },
        visual_inspection: visualNotes ? { notes: visualNotes } : {},
        metadata: {}
      };

      const response = await api.post('/api/v1/samples/', sampleData);
      const sampleId = response.data.id;

      // Assign tests if selected
      if (selectedTests.length > 0 && sampleId) {
        try {
          await api.post(`/api/v1/samples/${sampleId}/assign-tests`, {
            test_types: selectedTests,
            priority,
            due_date: dueDate?.toISOString()
          });
        } catch (testErr) {
          console.warn('Failed to assign tests, but sample created:', testErr);
        }
      }

      onSuccess();
      onOpenChange(false);
      resetForm();
    } catch (err: any) {
      console.error('Error creating sample:', err);
      setError(err.response?.data?.detail || 'Failed to create sample. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setSampleType('grain');
    setCollectionDate(new Date());
    setCollectionLocation('');
    setQuantityGrams('500');
    setStorageLocation('Lab Storage A');
    setTemperature('20°C');
    setHumidity('60%');
    setSelectedTests(['Heavy Metals', 'Mycotoxins']);
    setPriority('medium');
    setDueDate(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000));
    setCollectionMethod('Random sampling');
    setVisualNotes('');
    setError('');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold">
            Register New Sample | కొత్త నమూనా నమోదు
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
              {error}
            </div>
          )}

          {/* Section 1: Basic Information */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold border-b pb-2">Basic Information | ప్రాథమిక సమాచారం</h3>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="batch">Batch | బ్యాచ్ *</Label>
                <Select value={batchId} onValueChange={setBatchId} required>
                  <SelectTrigger id="batch">
                    <SelectValue placeholder={loadingBatches ? "Loading..." : "Select batch"} />
                  </SelectTrigger>
                  <SelectContent>
                    {batches.map(batch => (
                      <SelectItem key={batch.id} value={batch.id}>
                        {batch.batch_number} - {batch.product_type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="sampleType">Sample Type | నమూనా రకం *</Label>
                <Select value={sampleType} onValueChange={setSampleType} required>
                  <SelectTrigger id="sampleType">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SAMPLE_TYPES.map(type => (
                      <SelectItem key={type} value={type}>
                        {type.charAt(0).toUpperCase() + type.slice(1)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Section 2: Collection Details */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold border-b pb-2">Collection Details | సేకరణ వివరాలు</h3>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Collection Date | సేకరణ తేదీ *</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="w-full justify-start text-left">
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {collectionDate ? format(collectionDate, 'PPP') : 'Pick a date'}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar
                      mode="single"
                      selected={collectionDate}
                      onSelect={(date) => date && setCollectionDate(date)}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>

              <div className="space-y-2">
                <Label htmlFor="collectionLocation">Collection Location | సేకరణ స్థలం</Label>
                <Input
                  id="collectionLocation"
                  value={collectionLocation}
                  onChange={(e) => setCollectionLocation(e.target.value)}
                  placeholder="e.g., Storage Unit 1"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="collectionMethod">Collection Method | సేకరణ పద్ధతి</Label>
                <Select value={collectionMethod} onValueChange={setCollectionMethod}>
                  <SelectTrigger id="collectionMethod">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {COLLECTION_METHODS.map(method => (
                      <SelectItem key={method} value={method}>{method}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="quantity">Quantity (grams) | పరిమాణం (గ్రాములు)</Label>
                <Input
                  id="quantity"
                  type="number"
                  value={quantityGrams}
                  onChange={(e) => setQuantityGrams(e.target.value)}
                  placeholder="500"
                  min="0"
                  step="0.1"
                />
              </div>
            </div>
          </div>

          {/* Section 3: Storage Information */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold border-b pb-2">Storage Information | నిల్వ సమాచారం</h3>
            
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="storageLocation">Storage Location | నిల్వ స్థలం</Label>
                <Input
                  id="storageLocation"
                  value={storageLocation}
                  onChange={(e) => setStorageLocation(e.target.value)}
                  placeholder="Lab Storage A"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="temperature">Temperature | ఉష్ణోగ్రత</Label>
                <Input
                  id="temperature"
                  value={temperature}
                  onChange={(e) => setTemperature(e.target.value)}
                  placeholder="20°C"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="humidity">Humidity | తేమ</Label>
                <Input
                  id="humidity"
                  value={humidity}
                  onChange={(e) => setHumidity(e.target.value)}
                  placeholder="60%"
                />
              </div>
            </div>
          </div>

          {/* Section 4: Test Assignment */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold border-b pb-2">Test Assignment | పరీక్ష కేటాయింపు</h3>
            
            <div className="space-y-3">
              <Label>Scheduled Tests | షెడ్యూల్డ్ పరీక్షలు</Label>
              <div className="grid grid-cols-2 gap-3">
                {TEST_TYPES.map(test => (
                  <div key={test.value} className="flex items-center space-x-2">
                    <Checkbox
                      id={test.value}
                      checked={selectedTests.includes(test.value)}
                      onCheckedChange={() => handleTestToggle(test.value)}
                    />
                    <label
                      htmlFor={test.value}
                      className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                    >
                      {test.label}
                    </label>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="priority">Priority | ప్రాధాన్యత</Label>
                <Select value={priority} onValueChange={setPriority}>
                  <SelectTrigger id="priority">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low | తక్కువ</SelectItem>
                    <SelectItem value="medium">Medium | మధ్యస్థ</SelectItem>
                    <SelectItem value="high">High | ఎక్కువ</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Due Date | గడువు తేదీ</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="w-full justify-start text-left">
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {dueDate ? format(dueDate, 'PPP') : 'Pick a date'}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar
                      mode="single"
                      selected={dueDate}
                      onSelect={setDueDate}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>
            </div>
          </div>

          {/* Section 5: Additional Notes */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold border-b pb-2">Additional Notes | అదనపు గమనికలు</h3>
            
            <div className="space-y-2">
              <Label htmlFor="visualNotes">Visual Inspection Notes | దృశ్య తనిఖీ గమనికలు</Label>
              <Textarea
                id="visualNotes"
                value={visualNotes}
                onChange={(e) => setVisualNotes(e.target.value)}
                placeholder="Enter any visual inspection observations..."
                rows={3}
              />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading || !batchId} className="bg-green-600 hover:bg-green-700">
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {loading ? 'Creating...' : 'Register Sample'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
