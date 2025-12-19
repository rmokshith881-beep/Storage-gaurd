// // Mock login function to demonstrate saving JWT token to localStorage
// const mockLogin = async () => {
//   // Simulate login API call
//   const res = await fetch(`${API_BASE_URL}/login`, {
//     method: 'POST',
//     headers: { 'Content-Type': 'application/json' },
//     body: JSON.stringify({
//       email: 'test@example.com',
//       password: 'password123',
//     }),
//   });
//   if (res.ok) {
//     const data = await res.json();
//     // Save JWT token to localStorage
//     if (data.access_token) {
//       localStorage.setItem('jwtToken', data.access_token);
//       console.log('✅ JWT token saved to localStorage:', data.access_token);
//     } else {
//       console.warn('No access_token found in login response');
//     }
//   } else {
//     console.error('Login failed:', res.status);
//   }
// }

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Calendar } from '../ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { CalendarIcon, FileText, Users } from 'lucide-react';
import { format } from 'date-fns';
import { useToast } from '../ui/use-toast';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000';


interface LeaseCreationFormProps {
  onLeaseCreated?: () => void;
  jwtToken?: string;
}

export const LeaseCreationForm: React.FC<LeaseCreationFormProps> = ({ onLeaseCreated, jwtToken }) => {
  const { toast } = useToast();
  // State for PDF generation status
  const [pdfStatus, setPdfStatus] = useState<'idle' | 'generating' | 'success' | 'error'>("idle");
  const [pdfMessage, setPdfMessage] = useState<string>("");
  const [formData, setFormData] = useState({
    plotId: '',
    farmerName: '',
    farmerContact: '',
    leaseType: '',
    duration: '',
    startDate: undefined as Date | undefined,
    endDate: undefined as Date | undefined,
    rentAmount: '',
    revenueShare: '',
    // terms and specialConditions removed — use a single acceptance checkbox below
  });

  const [availablePlots, setAvailablePlots] = useState<Array<{
    id: string;
    plot_name: string;
    area: number;
    village: string;
    district: string;
    state: string;
    owner_name: string;
  }>>([]);

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const [isSubmitting, setIsSubmitting] = useState(false);

  // Whether the user has accepted the standard terms
  const [termsAccepted, setTermsAccepted] = useState(false);

  // Standard terms text (shown to user when creating lease)
  const STANDARD_TERMS = `1. Rent Payment

Due Date: The Lessee agrees to pay the rent on or before the due date specified in the agreement. A grace period, if any, should be clearly mentioned.

Late Payment Penalty: Failure to pay rent on time will incur a late fee. The amount of the late fee or penalty and its terms (such as after how many days late) must be stated.

Payment Method: All rent payments should be made using a method agreed upon by both parties (e.g., bank transfer, cheque, etc.).

2. Security Deposit

Amount: The Lessee must provide a security deposit, which will be held by the Lessor to cover any damages or unpaid rent during the term of the lease.

Return of Deposit: Upon termination of the lease, the Lessor will return the security deposit, minus any deductions for damages or unpaid obligations, within a specified period (typically 30 days).

Use of Deposit: The deposit may be used by the Lessor for any necessary repairs or to cover outstanding rent at the end of the lease.

3. Maintenance of Property

Lessee's Responsibility: The Lessee is responsible for maintaining the property in a good condition and ensuring no damage occurs due to negligence. This includes regular cleaning and upkeep of fixtures and fittings.

Lessor's Responsibility: The Lessor is responsible for major structural repairs and ensuring that the property meets health and safety standards. Any defects must be repaired promptly.

Repairs: The Lessee must inform the Lessor of any damage or required repairs as soon as they arise.

4. Alterations to the Property

Prohibited Modifications: The Lessee may not make any structural changes to the property (e.g., adding or removing walls, making major changes to plumbing, wiring, etc.) without the Lessor's prior written consent.

Minor Alterations: Minor changes, such as decorating or installing temporary fixtures, can be made with the Lessor’s consent, but the property must be returned to its original state upon lease termination unless agreed otherwise.

5. Use of the Property

Permitted Use: The Lessee must use the property solely for its intended purpose (residential, commercial, etc.). Unauthorized use or activities (e.g., subletting or business operations not allowed under the lease) are prohibited.

Illegal Activities: The Lessee agrees not to engage in illegal activities on the property, and any violation may lead to immediate termination of the lease.

6. Subleasing

Prohibition: The Lessee may not sublease or assign the lease or any part of the leased property to another party without the Lessor's written approval.

Approval Process: If the Lessee seeks to sublet or assign the lease, the Lessor must have the option to review and approve the subtenant and their terms.

7. Insurance

Lessee’s Insurance: The Lessee may be required to carry renter’s insurance to cover their personal belongings and liability while on the premises.

Lessor’s Insurance: The Lessor should maintain property insurance to cover the structure of the building and common areas (if applicable). However, the Lessor's insurance does not cover the Lessee's personal belongings.

8. Entry & Inspection by Lessor

Right to Inspect: The Lessor has the right to enter the property with prior notice (typically 24-48 hours) to inspect its condition, carry out necessary repairs, or show the property to prospective tenants or buyers.

Emergency Access: In the case of an emergency (e.g., water leak, fire, etc.), the Lessor may access the property without prior notice.

9. Termination of Lease

Notice of Termination: Either party must provide written notice if they wish to terminate the lease, typically 30 to 60 days before the end of the lease term (check local laws).

Early Termination: If the Lessee wishes to terminate the lease before the agreed period, they may be required to pay an early termination fee or forfeit their deposit.

Lessor’s Right to Terminate: The Lessor may terminate the lease immediately if the Lessee violates any key terms, such as failure to pay rent, causing property damage, or using the property for illegal purposes.

10. Governing Law & Dispute Resolution

Jurisdiction: The lease agreement shall be governed by the laws of the jurisdiction where the property is located. Any legal matters will be resolved within this jurisdiction.

Dispute Resolution: Both parties agree to resolve disputes through negotiation first, and if necessary, mediation or arbitration. In case of failure, disputes will be handled in the court system as per local laws.

11. Force Majeure

Definition: Neither the Lessor nor the Lessee will be held responsible for delays or failure to perform obligations under this lease due to circumstances beyond their control, such as natural disasters, government actions, or other unforeseen events.

Notification: Both parties must notify the other party immediately if they are unable to fulfill their obligations due to force majeure events.

12. Property Return at Lease Expiry

Vacancy: Upon lease expiration or termination, the Lessee agrees to vacate the property, remove all personal property, and return the keys and any other property belonging to the Lessor.

Condition of Property: The property must be left in good condition (except for normal wear and tear). The Lessor has the right to inspect the property upon return and deduct costs from the security deposit if necessary for repairs.

13. Quiet Enjoyment

The Lessee has the right to peaceful and uninterrupted possession of the leased property throughout the lease term, provided the Lessee adheres to all terms of the lease.

14. Changes to Lease Agreement

Amendments: Any changes or amendments to this lease agreement must be made in writing and signed by both parties. Oral modifications are not valid.

Notices: Any notice required by the lease agreement (e.g., rent reminders, termination notices) must be provided in writing to the addresses stated in the agreement.`;

  // Helper function to get JWT token from tab-isolated sessionStorage
  const getJwtToken = () => {
    if (jwtToken) {
      return jwtToken;
    }
    
    // Get tab ID
    let tabId = sessionStorage.getItem('_agri_tab_id');
    if (!tabId) {
      tabId = `tab_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      sessionStorage.setItem('_agri_tab_id', tabId);
    }
    
    const token = sessionStorage.getItem(`access_token__${tabId}`) || sessionStorage.getItem('access_token');
    if (!token) {
      console.warn('JWT access_token not found in sessionStorage.');
    } else {
      console.log('✅ [LeaseCreationForm] Using access_token from sessionStorage:', token.substring(0, 20) + '...');
    }
    return token;
  };

  // Fetch available plots on component mount
  useEffect(() => {
    console.log("🚀 LeaseCreationForm component mounted, fetching plots...");
    const fetchPlots = async () => {
      try {
        console.log("📡 Making request to fetch plots...");
        const token = getJwtToken();
        const res = await fetch(`${API_BASE_URL}/lease-management/available-plots`, {
          headers: token ? {
            'Authorization': `Bearer ${token}`,
          } : {},
        });
        if (res.ok) {
          const plots = await res.json();
          console.log("✅ Plots fetched successfully:", plots);
          // If backend returns array of strings, convert to array of objects with plot_name
          if (Array.isArray(plots) && typeof plots[0] === 'string') {
            setAvailablePlots(plots.map((name, id) => ({
              id: String(id),
              plot_name: name,
              area: 0,
              village: '',
              district: '',
              state: '',
              owner_name: '',
            })));
          } else {
            setAvailablePlots(plots);
          }
        } else {
          console.error("❌ Failed to fetch plots:", res.status);
        }
      } catch (err) {
        console.error("💥 Error fetching plots:", err);
      }
    };
    fetchPlots();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    console.log("🔥 handleSubmit called - Button clicked!");
    e.preventDefault();
    if (isSubmitting) {
      console.log("⚠️ Already submitting, returning early");
      return;
    }
    console.log("✅ Setting isSubmitting to true");
    setIsSubmitting(true);
    // Validation
    console.log("🔍 Validating form data:", formData);
    // Check each field individually for better debugging
    const missingFields = [];
    if (!formData.plotId) missingFields.push("Plot ID");
    if (!formData.farmerName) missingFields.push("Farmer Name");
    if (!formData.leaseType) missingFields.push("Lease Type");
    if (!formData.startDate) missingFields.push("Start Date");
    if (!formData.endDate) missingFields.push("End Date");
    if (!termsAccepted) missingFields.push("Accept Standard Terms & Conditions");
    console.log("❌ Missing fields:", missingFields);
    if (missingFields.length > 0) {
      toast({
        title: "Required Fields Missing",
        description: `Please fill in: ${missingFields.join(", ")}`,
        variant: "destructive",
      });
      setIsSubmitting(false);
      return;
    }
    console.log("✅ Validation passed, proceeding with API call...");
    // Prepare payload matching backend LandLeaseRequest
    const payload = {
      plot_id: formData.plotId,
      lessee_name: formData.farmerName,
      lessee_contact: formData.farmerContact,
      lease_type: formData.leaseType,
      lease_duration: formData.duration,
      start_date: formData.startDate!.toISOString().split('T')[0], // YYYY-MM-DD format
      end_date: formData.endDate!.toISOString().split('T')[0],
      // send the standard terms only if the user accepted them
      standard_terms: termsAccepted ? STANDARD_TERMS : null,
      // special conditions removed per design; backend accepts null
      special_conditions: null,
      rent_amount: formData.leaseType === 'cash_rent' && formData.rentAmount ? parseFloat(formData.rentAmount) : null,
      rent_frequency: formData.leaseType === 'cash_rent' ? 'monthly' : null,
      security_deposit: null // Can be added later if needed
    };
    console.log("🚀 About to prepare payload...");
    try {
      console.log("🚀 Sending lease request to backend...", payload);
      console.log("📋 Payload details:", {
        plot_id: payload.plot_id,
        lease_type: payload.lease_type,
        dates: `${payload.start_date} to ${payload.end_date}`
      });
      const token = getJwtToken();
      if (!token) {
        console.warn('❌ JWT access_token not found in sessionStorage.');
      } else {
        console.log('✅ [LeaseCreationForm] Using access_token from sessionStorage:', token.substring(0, 20) + '...');
      }
      const res = await fetch(`${API_BASE_URL}/lease-management/create-lease`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });
      console.log("📥 Response received:", res.status, res.statusText);
      if (!res.ok) {
        const error = await res.json();
        console.error("❌ Backend validation error:", error);
        let errorMessage = "An error occurred while creating the lease.";
        if (error.detail) {
          if (Array.isArray(error.detail)) {
            // Pydantic validation errors
            errorMessage = error.detail.map((err: any) => 
              `${err.loc?.join('.')} - ${err.msg}`
            ).join('; ');
          } else if (typeof error.detail === 'string') {
            errorMessage = error.detail;
          } else if (typeof error.detail === 'object') {
            errorMessage = JSON.stringify(error.detail);
          }
        } else if (typeof error === 'object') {
          errorMessage = JSON.stringify(error);
        } else if (typeof error === 'string') {
          errorMessage = error;
        }
        toast({
          title: "Lease Creation Failed",
          description: errorMessage,
          variant: "destructive",
        });
        setIsSubmitting(false);
        return;
      }
      const data = await res.json();
      console.log("🎉 Lease created successfully:", data);

      // Handle PDF status from backend response
      if (data && data.agreement_document_id) {
        setPdfStatus('success');
        setPdfMessage('Agreement PDF generated successfully!');
      } else {
        setPdfStatus('generating');
        setPdfMessage('Agreement is being generated...');
      }

      // Hide popup after a short delay
      setTimeout(() => {
        setPdfStatus('idle');
        setPdfMessage('');
      }, 2500);

      // Reset form on success
      setFormData({
        plotId: '',
        farmerName: '',
        farmerContact: '',
        leaseType: '',
        duration: '',
        startDate: undefined,
        endDate: undefined,
        rentAmount: '',
        revenueShare: '',
      });
      // Reset acceptance checkbox
      setTermsAccepted(false);
      setIsSubmitting(false);
      // Call the callback to refresh parent component
      if (onLeaseCreated) {
        onLeaseCreated();
      }
    } catch (err: any) {
      console.error("❌ Network Error:", err);
      toast({
        title: "Network Error",
        description: err.message || "Could not connect to server.",
        variant: "destructive",
      });
      setIsSubmitting(false);
    }
  };


  return (
    <>
      {/* PDF Generation Popup */}
      {pdfStatus !== 'idle' && (
        <div
          style={{
            position: 'fixed',
            top: '30%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            zIndex: 9999,
            background: '#fff',
            border: '1px solid #ccc',
            borderRadius: 8,
            padding: '2rem 2.5rem',
            boxShadow: '0 4px 24px rgba(0,0,0,0.18)',
            minWidth: 320,
            textAlign: 'center',
          }}
        >
          {pdfStatus === 'generating' && (
            <>
              <FileText className="w-8 h-8 mb-2 animate-spin text-green-600 mx-auto" />
              <div style={{ fontWeight: 600, fontSize: 18 }}>{pdfMessage}</div>
            </>
          )}
          {pdfStatus === 'success' && (
            <>
              <FileText className="w-8 h-8 mb-2 text-green-600 mx-auto" />
              <div style={{ fontWeight: 600, fontSize: 18, color: '#16a34a' }}>{pdfMessage}</div>
            </>
          )}
          {pdfStatus === 'error' && (
            <>
              <FileText className="w-8 h-8 mb-2 text-red-600 mx-auto" />
              <div style={{ fontWeight: 600, fontSize: 18, color: '#dc2626' }}>{pdfMessage}</div>
            </>
          )}
        </div>
      )}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="w-5 h-5" />
            Create New Lease Agreement
          </CardTitle>
          <CardDescription>
            Set up a new leasing agreement for your verified land plots
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Plot Selection */}
            <div>
              <Label htmlFor="plotId">Select Plot *</Label>
              <Select value={formData.plotId} onValueChange={(value) => {
                const selectedPlot = availablePlots.find(plot => plot.id === value);
                console.log('Selected plot_id (UUID):', value);
                if (selectedPlot) {
                  console.log('Selected plot object:', selectedPlot);
                }
                handleInputChange('plotId', value);
              }}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a verified plot" />
                </SelectTrigger>
                <SelectContent>
                  {availablePlots.length > 0 ? (
                    availablePlots.map((plot) => (
                      <SelectItem key={plot.id} value={plot.id}>
                        {plot.plot_name}
                      </SelectItem>
                    ))
                  ) : (
                    <SelectItem value="no-plots" disabled>
                      No plots available for leasing
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>

            {/* Farmer Details */}
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <Label htmlFor="farmerName">Farmer/Lessee Name *</Label>
                <Input
                  id="farmerName"
                  value={formData.farmerName}
                  onChange={(e) => handleInputChange('farmerName', e.target.value)}
                  placeholder="Full name"
                  required
                />
              </div>
              <div>
                <Label htmlFor="farmerContact">Contact Number *</Label>
                <Input
                  id="farmerContact"
                  value={formData.farmerContact}
                  onChange={(e) => handleInputChange('farmerContact', e.target.value)}
                  placeholder="+91 9876543210"
                  required
                />
              </div>
            </div>

            {/* Lease Type */}
            <div>
              <Label htmlFor="leaseType">Lease Type *</Label>
              <Select value={formData.leaseType} onValueChange={(value) => handleInputChange('leaseType', value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select lease type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash_rent">Fixed Rent</SelectItem>
                  <SelectItem value="sharecropping">Revenue Sharing/Sharecropping</SelectItem>
                  <SelectItem value="seasonal">Seasonal Lease</SelectItem>
                  <SelectItem value="annual">Annual Lease</SelectItem>
                  <SelectItem value="multi_year">Multi-Year Lease</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Duration and Dates */}
            <div className="grid gap-4 md:grid-cols-3">
              <div>
                <Label htmlFor="duration">Lease Duration</Label>
                <Select value={formData.duration} onValueChange={(value) => handleInputChange('duration', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select duration" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1-year">1 Year</SelectItem>
                    <SelectItem value="2-years">2 Years</SelectItem>
                    <SelectItem value="3-years">3 Years</SelectItem>
                    <SelectItem value="5-years">5 Years</SelectItem>
                    <SelectItem value="custom">Custom</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Start Date</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="w-full justify-start text-left font-normal">
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {formData.startDate ? format(formData.startDate, "PPP") : "Select date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={formData.startDate}
                      onSelect={(date) => {
                        console.log("📅 Start date selected:", date);
                        handleInputChange('startDate', date);
                      }}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>

              <div>
                <Label>End Date</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="w-full justify-start text-left font-normal">
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {formData.endDate ? format(formData.endDate, "PPP") : "Select date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={formData.endDate}
                      onSelect={(date) => {
                        console.log("📅 End date selected:", date);
                        handleInputChange('endDate', date);
                      }}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>
            </div>

            {/* Financial Terms */}
            {formData.leaseType === 'cash_rent' && (
              <div>
                <Label htmlFor="rentAmount">Monthly Rent Amount (₹)</Label>
                <Input
                  id="rentAmount"
                  value={formData.rentAmount}
                  onChange={(e) => handleInputChange('rentAmount', e.target.value)}
                  placeholder="Enter monthly rent"
                  type="number"
                />
              </div>
            )}

            {formData.leaseType === 'sharecropping' && (
              <div>
                <Label htmlFor="revenueShare">Revenue Share (%)</Label>
                <Select value={formData.revenueShare} onValueChange={(value) => handleInputChange('revenueShare', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select revenue sharing model" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="50-50">50-50 (Equal Share)</SelectItem>
                    <SelectItem value="60-40">60-40 (Farmer-Owner)</SelectItem>
                    <SelectItem value="70-30">70-30 (Farmer-Owner)</SelectItem>
                    <SelectItem value="custom">Custom Agreement</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Terms acceptance checkbox + visible standard terms (read-only) */}
            <div>
              <label className="flex flex-col gap-2">
                <div className="flex items-start gap-2">
                  <input
                    type="checkbox"
                    checked={termsAccepted}
                    onChange={(e) => setTermsAccepted(e.target.checked)}
                    className="mt-1 h-4 w-4"
                  />
                  <span className="font-medium">I accept the Terms & Conditions</span>
                </div>
                <div className="mt-2 max-h-48 overflow-auto text-sm p-3 border rounded bg-gray-50 whitespace-pre-wrap">
                  {STANDARD_TERMS}
                </div>
              </label>
            </div>

            {/* Submit Buttons */}
            <div className="flex gap-4">
              <Button 
                type="submit" 
                className="bg-green-600 hover:bg-green-700" 
                disabled={isSubmitting || !termsAccepted}
                onClick={() => console.log("🎯 Button clicked directly!")}
              >
                {isSubmitting ? (
                  <>
                    <FileText className="w-4 h-4 mr-2 animate-spin" />
                    Creating Lease...
                  </>
                ) : (
                  <>
                    <FileText className="w-4 h-4 mr-2" />
                    Generate Agreement
                  </>
                )}
              </Button>
              {/* Add a button to trigger mock login for demonstration */}
              
            </div>
          </form>
        </CardContent>
      </Card>
    </>
  );
}

export default LeaseCreationForm;