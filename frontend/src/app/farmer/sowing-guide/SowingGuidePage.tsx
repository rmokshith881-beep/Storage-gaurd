'use client';
/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable no-unused-vars */

import { useState, useEffect } from "react";
import { Button } from "../ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "../ui/card";
import { Badge } from "../ui/badge";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";
import { Checkbox } from "../ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Textarea } from "../ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../ui/dialog";
import { useToast } from "../../hooks/use-toast";
import {
  Sprout,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Tractor,
  BarChart3,
  Camera,
  FileText,
  Target,
  MapPin,
  Calendar,
  Users,
  Star,
  Phone,
  Eye,
  ShoppingCart,
  Package,
  Mail,
  CreditCard,
  Shield,
  Award,
  MessageSquare,
  Search,
  Edit2,
  MessageCircle
} from "lucide-react";
import AgriChatAgent from "../AgriChatAgent";
import AgriAIPilotSidePeek from "../seed planner/seedplannersidepeek";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000';

const SowingGuidePage = () => {
  const { toast } = useToast();
  
  // Helper: Get auth token from sessionStorage with tab-isolated key
  const getAuthToken = (): string | null => {
    try {
      const tabId = typeof window !== 'undefined' ? sessionStorage.getItem('_agri_tab_id') : null;
      if (tabId) {
        const taggedTokenKey = `access_token__${tabId}`;
        const token = typeof window !== 'undefined' ? sessionStorage.getItem(taggedTokenKey) : null;
        if (token) {
          console.log('🔑 [SowingGuide] ✅ Retrieved token from tab-isolated key');
          return token;
        }
      }
      
      const token = typeof window !== 'undefined' ? sessionStorage.getItem('access_token') : null;
      if (token) {
        console.log('🔑 [SowingGuide] ✅ Retrieved token from standard key');
        return token;
      }
      
      console.log('⚠️ [SowingGuide] No auth token found in sessionStorage');
      return null;
    } catch (error) {
      console.error('❌ [SowingGuide] Error retrieving auth token:', error);
      return null;
    }
  };

  // Helper: Resolve user ID from sessionStorage with tab-isolated tagged objects
  const resolveUserId = (): string | null => {
    try {
      // 1. FIRST: Try tagged user object user__${tabId}
      const tabId = typeof window !== 'undefined' ? sessionStorage.getItem('_agri_tab_id') : null;
      if (tabId) {
        const taggedUserKey = `user__${tabId}`;
        const taggedUserStr = typeof window !== 'undefined' ? sessionStorage.getItem(taggedUserKey) : null;
        if (taggedUserStr) {
          const userObj = JSON.parse(taggedUserStr);
          const userId = userObj?.id || userObj?.user_id;
          if (userId) {
            console.log('🔑 [SowingGuide] ✅ RESOLVED from tagged user object:', userId);
            return userId;
          }
        }
      }

      // 2. Try direct keys in sessionStorage
      const directKeys = ['user_id', 'userId', 'farmer_id', 'farmerId'];
      for (const key of directKeys) {
        const value = typeof window !== 'undefined' ? sessionStorage.getItem(key) : null;
        if (value && value.length > 0) {
          console.log('🔑 [SowingGuide] ✅ RESOLVED from direct key:', key);
          return value;
        }
      }

      // 3. Try user objects in sessionStorage
      const userObjectKeys = ['currentUser', 'user', 'loggedInUser'];
      for (const key of userObjectKeys) {
        const userStr = typeof window !== 'undefined' ? sessionStorage.getItem(key) : null;
        if (userStr) {
          try {
            const userObj = JSON.parse(userStr);
            const userId = userObj?.id || userObj?.user_id || userObj?.farmer_id;
            if (userId) {
              console.log('🔑 [SowingGuide] ✅ RESOLVED from user object:', key);
              return userId;
            }
          } catch (e) {
            // Not JSON
          }
        }
      }

      // 4. Try JWT decode from sessionStorage
      const tokenKeys = ['token', 'access_token', 'auth_token'];
      for (const key of tokenKeys) {
        const token = typeof window !== 'undefined' ? sessionStorage.getItem(key) : null;
        if (token && token.includes('.')) {
          try {
            const parts = token.split('.');
            if (parts.length === 3) {
              const decoded = JSON.parse(atob(parts[1]));
              const userId = decoded.sub || decoded.user_id || decoded.id;
              if (userId) {
                console.log('🔑 [SowingGuide] ✅ RESOLVED from JWT token:', key);
                return userId;
              }
            }
          } catch (e) {
            // Decoding failed
          }
        }
      }

      // 5. URL fallback
      const url = new URL(window.location.href);
      const qp = url.searchParams.get('user_id') || url.searchParams.get('userId') || url.searchParams.get('farmer_id');
      if (qp) {
        console.log('🔑 [SowingGuide] ✅ RESOLVED from URL parameter');
        return qp;
      }

      console.log('❌ [SowingGuide] Could not resolve userId from any sessionStorage source');
      return null;
    } catch (error) {
      console.error('❌ [SowingGuide] Error in resolveUserId:', error);
      return null;
    }
  };

  const [completedTasks, setCompletedTasks] = useState<string[]>([]);
  const [deviations, setDeviations] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState("tasks");
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [orderDialogOpen, setOrderDialogOpen] = useState(false);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [callDialogOpen, setCallDialogOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<any>(null);
  const [selectedVendor, setSelectedVendor] = useState<any>(null);
  const [isPilotSidePeekExpanded, setIsPilotSidePeekExpanded] = useState(false);

  // Filter states
  const [priceFilter, setPriceFilter] = useState("all");
  const [distanceFilter, setDistanceFilter] = useState("all");
  const [sortBy, setSortBy] = useState("recommended");
  const [ratingFilter, setRatingFilter] = useState("all");
  const [availabilityFilter, setAvailabilityFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");

  // Backend-driven state
  const [plotId, setPlotId] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [plots, setPlots] = useState<Array<{id:string,name:string,area?:number}>>([]);
  const [plans, setPlans] = useState<any[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [guidedTasks, setGuidedTasks] = useState<any[]>([]);
  const [cropSnapshot, setCropSnapshot] = useState<any>(null);
  const [inputBom, setInputBom] = useState<any[]>([]);
  const [criticalTasks, setCriticalTasks] = useState<any[]>([]);
  const [irrigationSchedule, setIrrigationSchedule] = useState<any[]>([]);
  const [totalSowingCost, setTotalSowingCost] = useState<string | number | null>(null);
  const [sowingMethod, setSowingMethod] = useState<string | null>(null);
  const [guideMeta, setGuideMeta] = useState<any>(null);
  const [acquiredMap, setAcquiredMap] = useState<Record<number, boolean>>({});
  const [isGenerating, setIsGenerating] = useState(false);

  // Task assignments and AgriCopilot integration
  const [taskAssignments, setTaskAssignments] = useState<any[]>([]);
  const [availableCopilots, setAvailableCopilots] = useState<any[]>([]);
  const [selectedCopilot, setSelectedCopilot] = useState<any>(null);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [selectedTaskForAssignment, setSelectedTaskForAssignment] = useState<any>(null);
  const [isEditingAssignment, setIsEditingAssignment] = useState(false);
  const [currentAssignment, setCurrentAssignment] = useState<any>(null);
  
  // Enhanced booking state for comprehensive slot management
  const [selectedSlot, setSelectedSlot] = useState<any>(null);
  const [selectedSlots, setSelectedSlots] = useState<any[]>([]);
  const [bookingMode, setBookingMode] = useState<'single' | 'multiple' | 'fullday'>('single');
  const [timeFilter, setTimeFilter] = useState<string>('all');
  const [selectedWeekDay, setSelectedWeekDay] = useState<string>('all');
  const [taskDescription, setTaskDescription] = useState<string>('');
  const [loadingSlots, setLoadingSlots] = useState(false);

  // Helper to get currently selected plan
  const currentPlan = selectedPlan ? plans.find(p => p.id === selectedPlan) : null;

  // Fetch crop plans when plotId changes
  const fetchPlans = async () => {
    if (!plotId) {
      console.log('No plotId, skipping plan fetch');
      return;
    }
    
    const token = getAuthToken();
    const headers = {
      ...(token && { 'Authorization': `Bearer ${token}` })
    };
    
    console.log(`📋 [SowingGuide] Fetching plans for plot: ${plotId}, user: ${userId}, Token: ${token ? '✓' : '✗'}`);
    try {
      const url = `${API_BASE_URL}/sowing/select?plot_id=${plotId}${userId ? `&user_id=${userId}` : ''}`;
      console.log('Fetching plans from:', url);
      
      const response = await fetch(url, { headers });
      const data = await response.json();
      console.log('Plans response:', data);
      
      if (data.status === 'success') {
        console.log(`✅ [SowingGuide] Found ${data.plans?.length || 0} plans`);
        setPlans(data.plans || []);
      } else {
        console.warn('Plans fetch unsuccessful:', data);
        setPlans([]);
      }
    } catch (error) {
      console.error("❌ [SowingGuide] Error fetching plans:", error);
      toast({ title: "Error", description: "Failed to load crop plans" });
      setPlans([]);
    }
  };

  // Fetch plots for the resolved user
  const fetchPlots = async (explicitUserId?: string) => {
    try {
      const uid = explicitUserId ?? userId;
      if (!uid) return;
      const token = getAuthToken();
      const headers = {
        ...(token && { 'Authorization': `Bearer ${token}` })
      };
      const res = await fetch(`${API_BASE_URL}/plots?user_id=${encodeURIComponent(uid)}`, { headers });
      if (!res.ok) return;
      const data = await res.json();
      if (data && data.plots) setPlots(data.plots);
    } catch (e) { console.warn('Could not load plots', e); }
  };

  useEffect(() => {
    if (plotId) {
      fetchPlans();
    }
  }, [plotId, userId]);

  // When plot changes, clear selected plan and previous guide data
  useEffect(() => {
    setSelectedPlan(null);
    setGuidedTasks([]);
    setCropSnapshot(null);
    setInputBom([]);
  }, [plotId]);

  // Load user id and plots on mount for SowingGuidePage
  useEffect(() => {
    try {
      const uid = resolveUserId();
      if (uid) setUserId(uid);
      if (uid) fetchPlots(uid);
      // fallback: try sessionStorage selectedPlotId
      const ss = sessionStorage.getItem('selectedPlotId');
      if (ss && !plotId) setPlotId(ss);
    } catch { }
  }, []);

  // Fetch farmer's assigned tasks when My Bookings tab is opened
  useEffect(() => {
    if (activeTab === 'mybookings' && selectedPlan && userId) {
      fetchFarmerAssignedTasks();
    }
  }, [activeTab, selectedPlan, userId]);

  // Generate sowing guide
  const handleGenerateGuide = async () => {
    if (!selectedPlan) {
      toast({
        title: "Select a crop",
        description: "Please select a crop plan first",
        variant: "default",
      });
      return;
    }
    
    setIsGenerating(true);
    try {
      const token = getAuthToken();
      const headers = {
        ...(token && { 'Authorization': `Bearer ${token}` })
      };
      
      // Generate guide 
      const genUrl = `${API_BASE_URL}/sowing/select/${selectedPlan}/generate${userId ? `?user_id=${encodeURIComponent(userId)}` : ''}`;
      const genResponse = await fetch(genUrl, { method: "POST", headers });
      const genData = await genResponse.json();

      // Regardless of immediate success flag, attempt to fetch the saved guide
      await fetchGuide(selectedPlan);

      if (genData.status === "success") {
        toast({
          title: "Success",
          description: "Generated sowing guide successfully",
        });
      }
    } catch (error) {
      console.error("Error generating guide:", error);
      toast({
        title: "Error",
        description: "Failed to generate sowing guide. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  // Sowing event form
  const [sowingDate, setSowingDate] = useState<string>("");
  const [seedVariety, setSeedVariety] = useState<string>("");
  const [seedBatch, setSeedBatch] = useState<string>("");
  const [seedingMethod, setSeedingMethod] = useState<string>("manual");
  const [quantityUsed, setQuantityUsed] = useState<string>("");

 
  // Sample plot data for germination audit
  const samplePlots = [
    { plotId: "P1", expectedSeeds: 67, germinatedSeeds: 58, percentage: 87 },
    { plotId: "P2", expectedSeeds: 67, germinatedSeeds: 61, percentage: 91 },
    { plotId: "P3", expectedSeeds: 67, germinatedSeeds: 55, percentage: 82 },
    { plotId: "P4", expectedSeeds: 67, germinatedSeeds: 59, percentage: 88 },
    { plotId: "P5", expectedSeeds: 67, germinatedSeeds: 63, percentage: 94 },
    { plotId: "P6", expectedSeeds: 67, germinatedSeeds: 57, percentage: 85 },
    { plotId: "P7", expectedSeeds: 67, germinatedSeeds: 60, percentage: 90 },
    { plotId: "P8", expectedSeeds: 67, germinatedSeeds: 52, percentage: 78 },
    { plotId: "P9", expectedSeeds: 67, germinatedSeeds: 64, percentage: 96 },
    { plotId: "P10", expectedSeeds: 67, germinatedSeeds: 58, percentage: 87 }
  ];

  // Deviation alerts
  const deviationAlerts = [
    {
      id: "D1",
      task: "Land Leveling",
      deviation: "Variation exceeds ±3cm in 15% of field",
      severity: "medium",
      impact: "May affect irrigation uniformity",
      correctiveAction: "Re-level affected areas before sowing",
      status: "action_required",
      reportedBy: "Field Supervisor",
      reportedDate: "2024-03-12"
    },
    {
      id: "D2",
      task: "Germination Audit",
      deviation: "Plot P3 & P8 showing <85% germination",
      severity: "high",
      impact: "Reduced plant population in 20% area",
      correctiveAction: "Gap filling with extra seeds in affected areas",
      status: "in_progress",
      reportedBy: "AgriPilot Drone",
      reportedDate: "2024-03-20"
    }
  ];

  // Fetch task assignments for the selected plan
  const fetchTaskAssignments = async () => {
    if (!selectedPlan) {
      console.log('⚠️ No selected plan, skipping assignment fetch');
      return;
    }
    const token = getAuthToken();
    const headers = {
      ...(token && { 'Authorization': `Bearer ${token}` })
    };
    console.log(`📥 [SowingGuide] Fetching assignments for plan: ${selectedPlan}, Token: ${token ? '✓' : '✗'}`);
    try {
      const response = await fetch(`${API_BASE_URL}/sowing/${selectedPlan}/task-assignments`, { headers });
      if (!response.ok) {
        console.log('⚠️ Failed to fetch assignments, using empty array');
        setTaskAssignments([]);
        return;
      }
      const data = await response.json();
      console.log('📩 Raw API response for task assignments:', data);
      if (data.status === 'success') {
        // Extract actual assignments from the new format
        const actualAssignments = data.task_assignments
          .filter((task: any) => task.is_assigned && task.assignment_details)
          .map((task: any) => ({
            task_id: task.task_id,
            task_title: task.task_title,
            task_description: task.task_description,
            task_type: task.task_type,
            copilot_id: task.assignment_details.copilot_id,
            copilot_name: task.assignment_details.copilot_name,
            copilot_phone: task.assignment_details.copilot_phone,
            slot_date: task.assignment_details.scheduled_date,
            slot_time: task.assignment_details.scheduled_time,
            status: task.assignment_details.status,
            booking_confirmed: task.assignment_details.booking_confirmed,
            assignment_id: task.assignment_details.assignment_id
          }));
        
        console.log('✅ Task assignments loaded successfully');
        console.log('📊 Assignment count:', actualAssignments.length);
        actualAssignments.forEach((a: any, i: number) => {
          console.log(`  [${i}] Task: "${a.task_title || a.task_id}", Copilot: "${a.copilot_name}"`);
        });
        setTaskAssignments(actualAssignments);
      } else {
        console.warn('⚠️ API response not success:', data);
        setTaskAssignments([]);
      }
    } catch (error) {
      console.error('❌ [SowingGuide] Error fetching task assignments:', error);
      setTaskAssignments([]);
    }
  };

  // Fetch farmer's assigned tasks from My Bookings endpoint (for My Bookings tab)
  const fetchFarmerAssignedTasks = async () => {
    if (!selectedPlan || !userId) {
      console.log('⚠️ Missing plan or userId for fetching farmer assigned tasks');
      return;
    }
    
    const token = getAuthToken();
    const headers = {
      ...(token && { 'Authorization': `Bearer ${token}` })
    };
    
    console.log(`📥 [SowingGuide] Fetching farmer's assigned tasks for plan: ${selectedPlan}, farmer: ${userId}, Token: ${token ? '✓' : '✗'}`);
    try {
      const response = await fetch(
        `${API_BASE_URL}/sowing/${selectedPlan}/farmer/${userId}/assigned-tasks`,
        { headers }
      );
      
      if (!response.ok) {
        console.log('⚠️ Failed to fetch farmer assigned tasks');
        setTaskAssignments([]);
        return;
      }
      
      const data = await response.json();
      console.log('📩 Farmer assigned tasks response:', data);
      
      if (data.status === 'success' && data.assigned_tasks) {
        // Transform API response to match taskAssignments format
        const formattedTasks = data.assigned_tasks.map((task: any) => ({
          task_id: task.task_id,
          task_title: task.task_title,
          task_description: task.task_description,
          task_type: task.task_type,
          task_priority: task.task_priority,
          copilot_id: task.copilot_id,
          copilot_name: task.copilot_name,
          copilot_phone: task.copilot_phone,
          copilot_email: task.copilot_email,
          slot_date: task.slot_date,
          slot_time: task.slot_time,
          status: task.status,
          booking_confirmed: task.booking_confirmed,
          required_equipment: task.required_equipment,
          special_instructions: task.special_instructions,
          duration_hours: task.duration_hours,
          assignment_id: task.id
        }));
        
        console.log('✅ Farmer assigned tasks loaded:', formattedTasks.length);
        formattedTasks.forEach((t: any, i: number) => {
          console.log(`  [${i}] ${t.task_title} with ${t.copilot_name} on ${t.slot_date}`);
        });
        
        setTaskAssignments(formattedTasks);
      } else {
        console.log('ℹ️ No assigned tasks found or empty response');
        setTaskAssignments([]);
      }
    } catch (error) {
      console.error('Error fetching farmer assigned tasks:', error);
      setTaskAssignments([]);
    }
  };

  // Helper: Check if a task is already assigned
  const getTaskAssignment = (task: any) => {
    const taskId = task.id || task.title || '';
    const taskTitle = (task.title || '').toLowerCase().trim();
    
    console.log('🔍 Checking assignment for task:', { taskId, taskTitle });
    console.log('📋 Available assignments:', taskAssignments);
    
    // Try multiple matching strategies with the new structure
    const assignment = taskAssignments.find(assignment => {
      const assignmentTaskId = (assignment.task_id || '').toLowerCase().trim();
      const assignmentTaskTitle = (assignment.task_title || '').toLowerCase().trim();
      const assignmentTaskDesc = (assignment.task_description || '').toLowerCase().trim();
      
      // Strategy 1: Direct task ID match (most reliable)
      if (assignmentTaskId === taskId.toLowerCase().trim()) {
        console.log('✅ MATCH: Direct ID match', { assignmentTaskId, taskId });
        return true;
      }
      
      // Strategy 2: Task title exact match
      if (assignmentTaskTitle === taskTitle) {
        console.log('✅ MATCH: Title exact match', { assignmentTaskTitle, taskTitle });
        return true;
      }
      
      // Strategy 3: Task title contains or is contained in assignment title
      if (assignmentTaskTitle.includes(taskTitle) || taskTitle.includes(assignmentTaskTitle)) {
        console.log('✅ MATCH: Title partial match', { assignmentTaskTitle, taskTitle });
        return true;
      }
      
      // Strategy 4: Check if task description contains task title
      if (assignmentTaskDesc.includes(taskTitle) || taskTitle.includes(assignmentTaskDesc.split(' ')[0])) {
        console.log('✅ MATCH: Description contains title', { assignmentTaskDesc, taskTitle });
        return true;
      }
      
      // Strategy 5: Check for common significant words (length > 4)
      const taskWords = taskTitle.split(/\s+/).filter((word: string) => word.length > 4);
      const assignmentWords = assignmentTaskTitle.split(/\s+/).filter((word: string) => word.length > 4);
      const commonWords = taskWords.filter((word: string) => 
        assignmentWords.some((aWord: string) => aWord.includes(word) || word.includes(aWord))
      );
      
      if (commonWords.length >= 1) {
        console.log('✅ MATCH: Common significant words', { commonWords, taskTitle, assignmentTaskTitle });
        return true;
      }
      
      return false;
    });
    
    if (!assignment) {
      console.log('❌ No assignment found for task:', taskTitle);
    } else {
      console.log('✅ Assignment matched successfully:', assignment);
    }
    return assignment;
  };

  // Helper: Open assignment modal (new or edit)
  const openAssignmentModal = (task: any) => {
    const existingAssignment = getTaskAssignment(task.id || task.title);
    
    setSelectedTaskForAssignment(task);
    setCurrentAssignment(existingAssignment);
    setIsEditingAssignment(!!existingAssignment);
    
    // If editing, pre-select the assigned copilot
    if (existingAssignment) {
      const assignedCopilot = availableCopilots.find(c => c.id === existingAssignment.copilot_id);
      if (assignedCopilot) {
        setSelectedCopilot(assignedCopilot);
      }
    } else {
      setSelectedCopilot(null);
    }
    
    // Reset slot selections
    setSelectedSlots([]);
    setSelectedSlot(null);
    setBookingMode('single');
    
    setShowBookingModal(true);
  };

  // Fetch available AgriCopilots for the selected plan
  const fetchAvailableCopilots = async () => {
    if (!selectedPlan) return;
    const token = getAuthToken();
    const headers = {
      ...(token && { 'Authorization': `Bearer ${token}` })
    };
    try {
      const response = await fetch(`${API_BASE_URL}/sowing/${selectedPlan}/agri-copilots/available`, { headers });
      if (!response.ok) return;
      const data = await response.json();
      if (data.status === 'success') {
        setAvailableCopilots(data.copilots || []);
      }
    } catch (error) {
      console.error('Error fetching available copilots:', error);
    }
  };

  // Helper: Toggle slot selection for multiple booking
  const toggleSlotSelection = (slot: any, dateKey: string) => {
    if (bookingMode === 'single') {
      setSelectedSlot({...slot, date: dateKey, time: slot.time || slot.slot_time});
      setSelectedSlots([{...slot, date: dateKey, time: slot.time || slot.slot_time}]);
    } else if (bookingMode === 'fullday') {
      // Full day mode: Select all available slots for this date
      const allSlotsForDate = selectedCopilot.available_slots.filter((s: any) => {
        const sDate = s.date || s.slot_date;
        return sDate === dateKey && !s.is_booked;
      });
      
      const slotsWithDate = allSlotsForDate.map((s: any) => ({
        ...s,
        date: dateKey,
        time: s.time || s.slot_time
      }));
      
      setSelectedSlots(slotsWithDate);
      if (slotsWithDate.length > 0) {
        setSelectedSlot(slotsWithDate[0]);
      }
    } else {
      // Multiple mode: Toggle individual slots
      const slotWithDate = {...slot, date: dateKey, time: slot.time || slot.slot_time};
      const isSelected = selectedSlots.some(s => s.id === slot.id);
      
      if (isSelected) {
        setSelectedSlots(selectedSlots.filter(s => s.id !== slot.id));
      } else {
        setSelectedSlots([...selectedSlots, slotWithDate]);
      }
      
      // Update selectedSlot to the first selected slot
      if (selectedSlots.length > 0 || !isSelected) {
        setSelectedSlot(isSelected ? selectedSlots[0] : slotWithDate);
      }
    }
  };

  // Helper: Check if slot is selected
  const isSlotSelected = (slotId: number) => {
    return selectedSlots.some(s => s.id === slotId);
  };

  // Helper: Group slots by date (enhanced to show all upcoming days)
  const groupSlotsByDate = (slots: any[]) => {
    const grouped: Record<string, any[]> = {};
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Reset to start of day for comparison
    
    slots.forEach(slot => {
      // Backend returns 'date' field, but we also check for 'slot_date' for compatibility
      const date = slot.date || slot.slot_date;
      
      if (!date) {
        console.warn('Slot missing date:', slot);
        return;
      }
      
      const slotDate = new Date(date);
      slotDate.setHours(0, 0, 0, 0);
      
      // Only include slots from today onwards
      if (slotDate >= today) {
        if (!grouped[date]) {
          grouped[date] = [];
        }
        grouped[date].push(slot);
      }
    });
    
    // Sort dates chronologically
    const sortedGrouped: Record<string, any[]> = {};
    Object.keys(grouped)
      .sort((a, b) => new Date(a).getTime() - new Date(b).getTime())
      .forEach(date => {
        // Sort slots within each date by time
        sortedGrouped[date] = grouped[date].sort((a, b) => {
          const timeA = a.time || a.slot_time || '00:00';
          const timeB = b.time || b.slot_time || '00:00';
          return timeA.localeCompare(timeB);
        });
      });
    
    return sortedGrouped;
  };

  // Assign task to AgriCopilot with enhanced booking
  const assignTaskToCopilot = async () => {
    if (!selectedCopilot || !selectedSlot || !userId || !selectedTaskForAssignment) {
      toast({
        title: "Missing Information",
        description: "Please select a copilot, time slot, and provide task details.",
        variant: "destructive"
      });
      return;
    }

    try {
      // For multiple slots, book them one by one
      const token = getAuthToken();
      const headers = {
        'Content-Type': 'application/json',
        ...(token && { 'Authorization': `Bearer ${token}` })
      };
      const slotsToBook = selectedSlots.length > 0 ? selectedSlots : [selectedSlot];
      
      for (const slot of slotsToBook) {
        const response = await fetch(`${API_BASE_URL}/sowing/${selectedPlan}/assign-task`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            task_id: selectedTaskForAssignment.id,
            copilot_id: selectedCopilot.id,
            slot_id: slot.id,
            farmer_id: userId
          })
        });
        
        const data = await response.json();
        if (data.status !== 'success') {
          throw new Error(data.message || `Failed to book slot ${slot.time}`);
        }
      }

      console.log('✅ [SowingGuide] Task assigned successfully with token:', token ? '✓' : '✗');
      toast({
        title: "Task Assigned Successfully!",
        description: `${slotsToBook.length} slot${slotsToBook.length > 1 ? 's' : ''} booked with ${selectedCopilot.name}`,
      });
      
      // Reset and refresh
      setSelectedSlots([]);
      setSelectedSlot(null);
      setSelectedCopilot(null);
      setTaskDescription('');
      fetchTaskAssignments();
      fetchAvailableCopilots();
      setShowBookingModal(false);
      
    } catch (error) {
      console.error('❌ [SowingGuide] Error assigning task:', error);
      toast({
        title: "Assignment Failed",
        description: error instanceof Error ? error.message : "Failed to assign task to AgriCopilot. Please try again.",
        variant: "destructive"
      });
    }
  };

// ... (rest of the code remains the same)
  // Dynamic vendor data from backend
  const [sowingVendors, setSowingVendors] = useState<any[]>([]);
  const [isLoadingVendors, setIsLoadingVendors] = useState(false);

  // Fetch vendors for the selected plan with optional task filtering
  const fetchSowingVendors = async (taskType?: string) => {
    if (!selectedPlan) {
      console.log('No selected plan, skipping vendor fetch');
      return;
    }
    
    const token = getAuthToken();
    const headers = {
      ...(token && { 'Authorization': `Bearer ${token}` })
    };
    
    console.log(`📦 [SowingGuide] Fetching vendors for plan: ${selectedPlan}${taskType ? ` with task type: ${taskType}` : ''}, Token: ${token ? '✓' : '✗'}`);
    setIsLoadingVendors(true);
    
    try {
      const url = `${API_BASE_URL}/sowing/${selectedPlan}/vendors${taskType ? `?task_type=${taskType}` : ''}`;
      const response = await fetch(url, { headers });
      if (!response.ok) {
        if (response.status === 404) {
          console.warn(`Plan ${selectedPlan} not found, using fallback vendors`);
          setSowingVendors([]); // This will trigger fallback vendors
          return;
        }
        console.error('❌ [SowingGuide] Failed to fetch vendors:', response.status, response.statusText);
        return;
      }
      
      const data = await response.json();
      console.log('Vendor response:', data);
      
      if (data.status === 'success') {
        const transformedVendors = transformVendorData(data.vendors || []);
        console.log(`Fetched ${transformedVendors.length} vendors`);
        setSowingVendors(transformedVendors);
        
        // Store additional metadata for display
        if (data.required_equipment) {
          console.log('Required equipment:', data.required_equipment);
        }
      } else {
        console.warn('Vendor fetch unsuccessful:', data);
        setSowingVendors([]); // Trigger fallback
      }
    } catch (error) {
      console.error('Error fetching sowing vendors:', error);
      setSowingVendors([]); // Trigger fallback on error
    } finally {
      setIsLoadingVendors(false);
    }
  };

  // Transform backend vendor data to match frontend expectations
  const transformVendorData = (backendVendors: any[]) => {
    return backendVendors.map(vendor => {
      // Calculate average price from products
      const avgPrice = vendor.products?.length > 0 
        ? Math.round(vendor.products.reduce((sum: number, p: any) => sum + (p.price || 0), 0) / vendor.products.length)
        : 2500;
      
      // Extract services from specializations and products
      const services = [
        ...(vendor.specializes_in || ["General Services"]),
        ...(vendor.products?.slice(0, 3).map((p: any) => p.category) || [])
      ].filter((service, index, arr) => arr.indexOf(service) === index).slice(0, 5);

      return {
        id: vendor.id,
        name: vendor.name,
        contact_name: vendor.contact_name || vendor.name,
        distance: `${Math.floor(Math.random() * 15) + 2} km`, // Mock distance for now
        rating: vendor.rating || 4.0,
        reviews: Math.floor(vendor.rating * 50) + 25, // Reviews based on rating
        speciality: vendor.specializes_in?.join(", ") || vendor.business_type || "Agricultural Services",
        phone: vendor.phone,
        whatsapp: vendor.phone, // Use phone as whatsapp fallback
        email: vendor.email,
        address: `${vendor.city}, ${vendor.state}`,
        services: services,
        price: `₹${avgPrice.toLocaleString()}/service`, // Dynamic pricing from products
        availability: vendor.verified ? "Available" : "Contact for availability",
        sla: "1-3 days",
        certifications: vendor.verified ? ["Verified Vendor", "Quality Assured"] : ["Registered"],
        experience: `${Math.floor(vendor.rating * 2) + 3}+ years`,
        completedProjects: Math.floor(vendor.rating * 100) + 50,
        equipment: vendor.products?.map((p: any) => ({
          name: p.name,
          model: p.specifications?.model || "Professional",
          description: p.description
        })) || [{ name: "Agricultural Equipment", model: "Standard", description: "Professional farming equipment" }],
        paymentMethods: ["Cash", "UPI", "Bank Transfer", "Credit Card"],
        insurance: "Comprehensive coverage",
        minBooking: "0.5 acre",
        pastProjects: [],
        pricing: {
          basic: { 
            name: "Standard Package", 
            price: `₹${avgPrice.toLocaleString()}/service`, 
            includes: services.slice(0, 3) 
          }
        },
        equipment_match: vendor.equipment_match || 0.7,
        verified: vendor.verified,
        product_count: vendor.product_count || 0,
        products: vendor.products || []
      };
    });
  };

  // Fallback vendor data (only used if backend fails)
  const fallbackVendors = [
    {
      id: "fallback-1",
      name: "Local Sowing Service",
      contact_name: "Local Service Provider",
      distance: "5 km",
      rating: 4.2,
      reviews: 89,
      speciality: "General Sowing Services",
      phone: "+91 98765 43210",
      whatsapp: "+91 98765 43210",
      email: "contact@localsowing.com",
      address: "Local Area",
      services: ["Sowing", "Basic Land Prep"],
      price: "₹2,500/acre",
      availability: "Available",
      sla: "2-3 days",
      certifications: ["Registered Service"],
      experience: "8 years",
      completedProjects: 150,
      equipment: [
        { name: "Standard Planter", model: "Local Model", description: "Basic sowing equipment" }
      ],
      paymentMethods: ["Cash", "UPI"],
      insurance: "Basic coverage",
      minBooking: "1 acre",
      pastProjects: [],
      pricing: {
        basic: { name: "Standard Package", price: "₹2,500/acre", includes: ["Basic Sowing"] }
      },
      equipment_match: 0.7,
      verified: true
    }
  ];

  // Use backend vendors if available, otherwise fallback
  const displayVendors = sowingVendors.length > 0 ? sowingVendors : fallbackVendors;

  const handleOrderNow = (task: any) => {
    setSelectedTask(task);
    setSelectedVendor(displayVendors[0]); // Default to first vendor
    setOrderDialogOpen(true);
  };

  const handleViewDetails = (task: any) => {
    setSelectedTask(task);
    setSelectedVendor(displayVendors[0]); // Default to first vendor
    setDetailsDialogOpen(true);
  };

  const handleCallVendor = (task: any) => {
    setSelectedTask(task);
    setCallDialogOpen(true);
  };

  const handlePlaceOrder = () => {
    (async () => {
      if (!selectedTask || !selectedVendor || !selectedPlan || !userId) {
        toast({ title: "Missing information", description: "Select a task, vendor and ensure you're signed in.", variant: "destructive" });
        return;
      }

      // Find an assignment for the selected task
      const assignment = getTaskAssignment(selectedTask) || currentAssignment;
      if (!assignment || !assignment.id) {
        toast({ title: "No assignment", description: "Please assign a copilot/slot for this task before booking vendor products.", variant: "destructive" });
        return;
      }

      // Pick the first available product from the vendor (UI can be improved later)
      const product = selectedVendor.products?.[0];
      if (!product) {
        toast({ title: "No products", description: "Selected vendor has no listed products.", variant: "destructive" });
        return;
      }

      try {
        const token = getAuthToken();
        const url = `${API_BASE_URL}/sowing/${selectedPlan}/task/${selectedTask.id}/book-product`;
        const payload = {
          task_assignment_id: assignment.id,
          vendor_id: selectedVendor.id,
          product_id: product.id,
          product_name: product.name,
          quantity: 1,
          unit_price: product.price || 0
        };

        const headers = {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` })
        };

        const resp = await fetch(url, {
          method: 'POST',
          headers,
          body: JSON.stringify(payload)
        });

        const data = await resp.json();
        if (!resp.ok) {
          console.error('❌ [SowingGuide] Booking failed:', data);
          toast({ title: 'Booking failed', description: data.detail || 'Failed to place booking', variant: 'destructive' });
          return;
        }

        console.log('✅ [SowingGuide] Booking placed with token:', token ? '✓' : '✗');
        toast({ title: 'Booking placed', description: `Booked ${product.name} with ${selectedVendor.name}` });
        setOrderDialogOpen(false);

        // Refresh assignments/vendors/bookings where appropriate
        fetchTaskAssignments();
        fetchSowingVendors();
      } catch (err) {
        console.error('❌ [SowingGuide] Error placing booking:', err);
        toast({ title: 'Booking error', description: (err as Error).message || 'Unexpected error', variant: 'destructive' });
      }
    })();
  };

  // Filter and sort vendors
  const getFilteredVendors = () => {
    let filtered = [...displayVendors];

    // Apply search filter
    if (searchTerm) {
      filtered = filtered.filter(vendor =>
        vendor.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        vendor.speciality.toLowerCase().includes(searchTerm.toLowerCase()) ||
        vendor.services.some((service: string) => service.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }

    // Apply price filter
    if (priceFilter !== "all") {
      const priceValue = (vendor: any) => parseInt(vendor.price.replace(/[₹,/acre]/g, ''));
      if (priceFilter === "under-1500") filtered = filtered.filter(v => priceValue(v) < 1500);
      if (priceFilter === "1500-2000") filtered = filtered.filter(v => priceValue(v) >= 1500 && priceValue(v) <= 2000);
      if (priceFilter === "above-2000") filtered = filtered.filter(v => priceValue(v) > 2000);
    }

    // Apply distance filter
    if (distanceFilter !== "all") {
      const distanceValue = (vendor: any) => parseFloat(vendor.distance.replace(' km', ''));
      if (distanceFilter === "under-3km") filtered = filtered.filter(v => distanceValue(v) < 3);
      if (distanceFilter === "3-5km") filtered = filtered.filter(v => distanceValue(v) >= 3 && distanceValue(v) <= 5);
      if (distanceFilter === "above-5km") filtered = filtered.filter(v => distanceValue(v) > 5);
    }

    // Apply rating filter
    if (ratingFilter !== "all") {
      if (ratingFilter === "4.5-plus") filtered = filtered.filter(v => v.rating >= 4.5);
      if (ratingFilter === "4-4.5") filtered = filtered.filter(v => v.rating >= 4 && v.rating < 4.5);
    }

    // Apply availability filter
    if (availabilityFilter !== "all") {
      filtered = filtered.filter(v => v.availability.toLowerCase() === availabilityFilter.toLowerCase());
    }

    // Apply sorting
    if (sortBy === "price-low-high") {
      filtered.sort((a, b) => {
        const priceA = parseInt(a.price.replace(/[₹,/acre]/g, ''));
        const priceB = parseInt(b.price.replace(/[₹,/acre]/g, ''));
        return priceA - priceB;
      });
    } else if (sortBy === "price-high-low") {
      filtered.sort((a, b) => {
        const priceA = parseInt(a.price.replace(/[₹,/acre]/g, ''));
        const priceB = parseInt(b.price.replace(/[₹,/acre]/g, ''));
        return priceB - priceA;
      });
    } else if (sortBy === "distance-near") {
      filtered.sort((a, b) => {
        const distA = parseFloat(a.distance.replace(' km', ''));
        const distB = parseFloat(b.distance.replace(' km', ''));
        return distA - distB;
      });
    } else if (sortBy === "distance-far") {
      filtered.sort((a, b) => {
        const distA = parseFloat(a.distance.replace(' km', ''));
        const distB = parseFloat(b.distance.replace(' km', ''));
        return distB - distA;
      });
    } else if (sortBy === "rating-high") {
      filtered.sort((a, b) => b.rating - a.rating);
    } else if (sortBy === "experience-high") {
      filtered.sort((a, b) => {
        const expA = parseInt(a.experience.replace(' years', ''));
        const expB = parseInt(b.experience.replace(' years', ''));
        return expB - expA;
      });
    }

    return filtered;
  };

  // Attempt to get plotId from query param or sessionStorage
  useEffect(() => {
    try {
      const url = new URL(window.location.href);
      const pid = url.searchParams.get('plotId');
      if (pid) {
        setPlotId(pid);
        try { sessionStorage.setItem('selectedPlotId', pid); } catch { }
        return;
      }
      const ss = sessionStorage.getItem('selectedPlotId');
      if (ss) setPlotId(ss);
    } catch { }
  }, []);

  // Helper: fetch guide for a plan id and populate UI
  const fetchGuide = async (planIdToFetch: string) => {
    setIsLoading(true);
    setError(null);
    const token = getAuthToken();
    const headers = {
      ...(token && { 'Authorization': `Bearer ${token}` })
    };
    try {
      const res = await fetch(`${API_BASE_URL}/sowing/guide/${planIdToFetch}`, { headers });
      if (!res.ok) {
        setGuidedTasks([]);
        setCropSnapshot(null);
        setInputBom([]);
        return;
      }
      const data = await res.json();
      console.log('Response data: ', data);
      console.log('Guide object keys:', Object.keys(data.guide || {}));
      console.log('Guide structure:', JSON.stringify(data.guide, null, 2).substring(0, 500));
      
      if (data.status === 'success') {
        const guide = data.guide || {};

        // Crop snapshot and meta
        if (data.input_context && data.input_context.profile) {
          setCropSnapshot(data.input_context.profile || null);
          setSeedVariety(data.input_context.profile.variety || "");
        }
        setGuideMeta({
          guide_created_at: guide.guide_created_at || data.guide_created_at || null,
          sowing_id: data.sowing_id || null,
          plan_id: data.plan_id || null,
          plot_id: data.plot_id || null,
        });

        // Build tasks list from pre_sowing_activities and main_field_sowing
        const tasks: any[] = [];
        const normalizePhaseLabel = (val: string): string => {
          const v = (val || '').toLowerCase().trim();
          if (v === 'land preparation' || v === 'land_preparation' || v === 'land prep') return 'Land Preparation';
          if (v === 'seed preparation' || v === 'seed_preparation' || v === 'seed prep') return 'Seed Preparation';
          if (v === 'nursery preparation' || v === 'nursery_preparation' || v === 'nursery') return 'Nursery Preparation';
          if (v === 'sowing' || v === 'main sowing' || v === 'main field sowing') return 'Sowing';
          if (v === 'establishment' || v === 'post-sowing' || v === 'post sowing') return 'Establishment';
          return val || '';
        };
        const normalizeStep = (step: any, prefix = '') => {
          const id = step.id || `${prefix}${step.step_number || Math.random().toString(36).slice(2,8)}`;
          const phaseFromPrefix = step.phase || (
            prefix.startsWith('land_') ? 'Land Preparation' :
            prefix.startsWith('seed_') ? 'Seed Preparation' :
            prefix.startsWith('nur_') ? 'Nursery Preparation' :
            prefix.startsWith('main_') ? 'Sowing' : ''
          );
          return {
            id,
            title: step.activity || step.title || `Step ${step.step_number || ''}`,
            description: step.description || (step.procedure ? (Array.isArray(step.procedure) ? step.procedure.join('; ') : step.procedure) : ''),
            phase: normalizePhaseLabel(phaseFromPrefix || ''),
            priority: step.priority || 'medium',
            timing: step.timing || step.window || '',
            timing_code: step.timing_code || step.timingCode || null,
            timing_value: (typeof step.timing_value === 'number' ? step.timing_value : (parseInt(step.timing_value, 10) || null)),
            duration: step.duration || '',
            equipment: step.equipment_needed || step.equipment || [],
            inputs_needed: step.inputs_needed || step.materials_needed || [],
            cost_estimate: step.cost_estimate || step.total_cost || step.stage_subtotal || null,
            dependencies: step.dependencies || [],
            critical: !!step.critical,
            optional: !!step.optional,
            conditions: step.conditions || '',
            operation_key: step.operation_key || step.operationKey || null,
            step_number: (typeof step.step_number === 'number' ? step.step_number : (parseInt(step.step_number, 10) || null)),
            raw: step,
          };
        };

        try {
          const pre = guide.pre_sowing_activities || {};
          const land = pre.land_preparation?.steps || [];
          console.log('Land preparation steps count:', land.length);
          for (const s of land) tasks.push(normalizeStep(s, 'land_'));
          const seedPrep = pre.seed_preparation?.steps || [];
          console.log('Seed preparation steps count:', seedPrep.length);
          for (const s of seedPrep) tasks.push(normalizeStep(s, 'seed_'));
          const nursery = pre.nursery_preparation?.steps || [];
          console.log('Nursery preparation steps count:', nursery.length);
          for (const s of nursery) tasks.push(normalizeStep(s, 'nur_'));
        } catch (e) { 
          console.error('Error parsing pre_sowing_activities:', e);
        }

        const mainSteps = (guide.main_field_sowing && guide.main_field_sowing.sowing_steps) || [];
        for (const s of mainSteps) tasks.push(normalizeStep(s, 'main_'));

        // include any legacy guided_tasks array
        if (Array.isArray(guide.guided_tasks)) {
          for (const t of guide.guided_tasks) tasks.push(normalizeStep(t, 'g_'));
        }

        // Critical tasks summary
        const critical = Array.isArray(guide.critical_tasks_summary) ? guide.critical_tasks_summary : [];
        const criticalNorm = critical.map((c: any, idx: number) => ({
          id: `critical_${idx}_${(c.task||'').replace(/\s+/g,'_')}`,
          title: c.task || c.title || 'Critical task',
          description: c.why_critical || '',
          phase: normalizePhaseLabel(c.phase || ''),
          priority: c.priority || 'high',
          timing: c.timing || '',
          timing_code: c.timing_code || c.timingCode || null,
          timing_value: (typeof c.timing_value === 'number' ? c.timing_value : (parseInt(c.timing_value, 10) || null)),
          duration: c.duration || '',
          equipment: c.equipment || [],
          critical: true,
          optional: !!c.optional,
          conditions: c.conditions || '',
          operation_key: c.operation_key || c.operationKey || null,
          raw: c,
        }));

        // Sort tasks chronologically by phase and timing
        const phaseOrder: Record<string, number> = {
          'Land Preparation': 1,
          'Seed Preparation': 2,
          'Nursery Preparation': 3,
          'Sowing': 4,
          'Establishment': 5,
          'Critical': 0, // Critical tasks shown first
        };

        const extractTimingRank = (timing: string): number => {
          if (!timing) return 2500; // Unknown timing -> after day-of
          const t = timing.toLowerCase();
          // 20-15 DBS -> pick first number as rank (higher = earlier)
          const dbs = t.match(/(\d+)[\s-]*dbs/);
          if (dbs) return 1000 - parseInt(dbs[1], 10); // invert to sort earlier first later by ascending compare
          // e.g., "2 days before sowing"
          const daysBefore = t.match(/(\d+)\s*(?:day|days)\s*before/);
          if (daysBefore) return 1000 - parseInt(daysBefore[1], 10);
          // immediate wording
          if (t.includes('immediately before') || t.includes('just before')) return 1000; // ~0 DBS
          if (t.includes('day of') || t.includes('0 dbs') || t.includes('on sowing day')) return 1000;
          // DAS (after sowing) -> should come after 0 DBS.
          const das = t.match(/(\d+)[\s-]*das/);
          if (das) return 2000 + parseInt(das[1], 10);
          const daysAfter = t.match(/(\d+)\s*(?:day|days)\s*after/);
          if (daysAfter) return 2000 + parseInt(daysAfter[1], 10);
          if (t.includes('before')) return 1200; // generic before (place before day-of but after explicit DBS)
          if (t.includes('after')) return 2200;  // generic after
          return 3000; // unknown
        };

        // Merge critical tasks into tasks (no pinning at top). If duplicate title+phase exists, mark as critical.
        const keyFor = (x: any) => {
          const phase = x.phase || '';
          if (x.operation_key) return `${x.operation_key}|${phase}`;
          return `${(x.title||'').trim().toLowerCase()}|${phase}`;
        };
        const taskMap = new Map<string, any>();
        for (const t of tasks) taskMap.set(keyFor(t), t);
        for (const c of criticalNorm) {
          const k = keyFor(c);
          if (taskMap.has(k)) {
            taskMap.get(k).critical = true;
          } else {
            taskMap.set(k, c);
          }
        }
        const unified = Array.from(taskMap.values());

        const sortedUnified = unified.sort((a, b) => {
          const phaseA = phaseOrder[a.phase || ''] ?? 999;
          const phaseB = phaseOrder[b.phase || ''] ?? 999;
          if (phaseA !== phaseB) return phaseA - phaseB;

          const rankFromCode = (x: any): number | null => {
            const code = (x.timing_code || '').toUpperCase();
            const val = typeof x.timing_value === 'number' ? x.timing_value : null;
            if (!code) return null;
            if (code === 'DBS' && typeof val === 'number') return 1000 - val;
            if (code === 'DAY_OF') return 1000;
            if (code === 'DAS' && typeof val === 'number') return 2000 + val;
            return null;
          };
          const rankA = rankFromCode(a) ?? extractTimingRank(a.timing || '');
          const rankB = rankFromCode(b) ?? extractTimingRank(b.timing || '');
          if (rankA !== rankB) return rankA - rankB;

          // Fallback by step_number if available
          const snA = typeof a.step_number === 'number' ? a.step_number : 9999;
          const snB = typeof b.step_number === 'number' ? b.step_number : 9999;
          if (snA !== snB) return snA - snB;

          // Stable tie-breaker by title
          return (a.title||'').localeCompare(b.title||'');
        });

        setGuidedTasks(sortedUnified);
        setCriticalTasks(criticalNorm);

        // Input BOM
        if (guide.input_bom_staged && Array.isArray(guide.input_bom_staged.stages)) {
          setInputBom(guide.input_bom_staged.stages);
        } else {
          setInputBom([]);
        }

        // Irrigation schedule
        const irrigation = guide.irrigation_post_sowing?.schedule || guide.irrigation_plan?.schedule || [];
        setIrrigationSchedule(Array.isArray(irrigation) ? irrigation : []);

        // Sowing method and totals
        setSowingMethod(guide.sowing_method || guide.main_field_sowing?.method || null);
        setTotalSowingCost(guide.total_sowing_cost || guide.input_bom_staged?.total_all_stages || null);

      } else {
        setGuidedTasks([]);
        setCropSnapshot(null);
        setInputBom([]);
      }
    } catch (e: any) {
      setError('Failed to load sowing guide');
      setGuidedTasks([]);
      setCropSnapshot(null);
      setInputBom([]);
    } finally {
      setIsLoading(false);
    }
  };

  // When selected plan changes, attempt to load existing guide for that plan
  useEffect(() => {
    if (!selectedPlan) {
      console.log('No selected plan in useEffect');
      return;
    }
    console.log(`Selected plan changed to: ${selectedPlan}`);
    fetchGuide(selectedPlan);
    fetchTaskAssignments();
    fetchAvailableCopilots();
    fetchSowingVendors();
  }, [selectedPlan]);

  const toggleTaskCompletion = (taskId: string) => {
    setCompletedTasks(prev =>
      prev.includes(taskId)
        ? prev.filter(id => id !== taskId)
        : [...prev, taskId]
    );
  };

  const canStartTask = (task: any) => {
    return true;
  };

  // Use enhanced tasks if backend tasks are empty
  const tasksToDisplay = guidedTasks;

  const toggleAcquired = (idx: number) => {
    setAcquiredMap(prev => ({ ...prev, [idx]: !prev[idx] }));
  };

  const submitSowingEvent = async () => {
    try {
      if (!plotId || !currentPlan?.id || !sowingDate) return;
      const token = getAuthToken();
      const body = {
        plot_id: plotId,
        plan_id: currentPlan.id,
        sowing_date: new Date(sowingDate).toISOString(),
        seed_variety: seedVariety || (cropSnapshot?.variety || undefined),
        seed_batch_number: seedBatch || undefined,
        seeding_method: seedingMethod || undefined,
        quantity_used: quantityUsed ? Number(quantityUsed) : undefined
      };
      const headers = {
        'Content-Type': 'application/json',
        ...(token && { 'Authorization': `Bearer ${token}` })
      };
      const res = await fetch(`${API_BASE_URL}/sowing/event`, {
        method: 'POST',
        headers,
        body: JSON.stringify(body)
      });
      if (res.ok) {
        console.log('🔑 [SowingGuide] Sowing event saved with token:', token ? '✓' : '✗');
      }
    } catch (e) {
      console.error('❌ [SowingGuide] Failed to save sowing event:', e);
    }
  };

  const nextIrrigationNote = (() => {
    const cal = currentPlan ? (currentPlan.crop_calendar || {}) : {};
    return (cal && cal.irrigation) ? String(cal.irrigation) : null;
  })();

  return (
    <div className="min-h-screen field-gradient">

      <AgriChatAgent />
      <AgriAIPilotSidePeek
        agentType="SowingGuide"
        agentName="Sowing & Establishment Guide"
        agentNameTelugu="వేయడం మరియు స్థాపన మార్గదర్శకం"
        services={[]}
        copilots={availableCopilots}
        // isExpanded={isPilotSidePeekExpanded}
        // onToggleExpanded={() => setIsPilotSidePeekExpanded(!isPilotSidePeekExpanded)}
      />

      <div className="ml-0 min-h-screen">
        <div className="max-w-7xl mx-auto px-1 py-2">
          {/* Crop Selection and Guide Generation */}
          <Card className="agri-card mb-6">
            <CardHeader>
              <CardTitle>Select Crop Plan | పంట ప్రణాళికను ఎంచుకోండి</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex gap-4 items-end w-full">
                <div className="w-1/3">
                  <Label htmlFor="plot-select">Plot</Label>
                  <select
                    id="plot-select"
                    className="w-full border rounded px-2 py-2 text-sm"
                    value={plotId || ""}
                    onChange={(e) => {
                      const v = e.target.value || null;
                      setPlotId(v);
                      try { if (v) sessionStorage.setItem('selectedPlotId', v); } catch {}
                    }}
                  >
                    <option value="">-- Select a plot --</option>
                    {plots.map((p) => (
                      <option key={p.id} value={p.id}>{p.name}{p.area ? ` — ${p.area} acres` : ''}</option>
                    ))}
                  </select>
                </div>

                <div className="w-1/3">
                  <Label htmlFor="plan-select">Crop Plan</Label>
                  <Select
                    value={selectedPlan || ""}
                    onValueChange={(value) => setSelectedPlan(value)}
                  >
                    <SelectTrigger id="plan-select">
                      <SelectValue placeholder="Select a crop plan..." />
                    </SelectTrigger>
                    <SelectContent>
                      {plans.map((plan) => (
                        <SelectItem key={plan.id} value={plan.id}>
                          {plan.primary_crop} ({plan.season} {plan.year})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="w-1/3 flex items-center">
                  <Button 
                    onClick={handleGenerateGuide}
                    disabled={!selectedPlan || isGenerating}
                  >
                    {isGenerating ? "Generating..." : "Get Recommendations"}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Guide Summary (Critical tasks, method and cost) */}
          {/* <Card className="agri-card mb-6">
            <CardHeader>
              <CardTitle>Guide Summary | మార్గదర్శక సారాంశం</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                <div className="p-3 bg-muted/10 rounded-lg">
                  <p className="text-sm text-muted-foreground">Sowing Method</p>
                  <p className="font-semibold">{sowingMethod || (cropSnapshot?.sowing_method || '—')}</p>
                </div>
                <div className="p-3 bg-muted/10 rounded-lg">
                  <p className="text-sm text-muted-foreground">Estimated Cost</p>
                  <p className="font-semibold">{totalSowingCost ? `₹${totalSowingCost}` : '—'}</p>
                </div>
                <div className="p-3 bg-muted/10 rounded-lg">
                  <p className="text-sm text-muted-foreground">Guide Generated</p>
                  <p className="font-semibold">{guideMeta?.guide_created_at ? new Date(guideMeta.guide_created_at).toLocaleString() : '—'}</p>
                </div>
              </div>

              {criticalTasks.length > 0 && (
                <div className="mb-4">
                  <h4 className="font-semibold mb-2">Critical Tasks</h4>
                  <div className="space-y-2">
                    {criticalTasks.map((c: any) => (
                      <div key={c.id} className="p-3 border rounded-lg bg-destructive/5">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-semibold">{c.title}</p>
                            <p className="text-sm text-muted-foreground">{c.timing}</p>
                          </div>
                          <div className="text-sm">{c.description}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {inputBom.length > 0 && (
                <div>
                  <h4 className="font-semibold mb-2">Materials & BOM (summary)</h4>
                  <div className="grid md:grid-cols-3 gap-3">
                    {inputBom.slice(0,3).map((stage: any, idx: number) => (
                      <div key={idx} className="p-3 border rounded-lg">
                        <p className="font-semibold">{stage.stage_name || `Stage ${idx+1}`}</p>
                        <p className="text-sm text-muted-foreground">Items: {Array.isArray(stage.items) ? stage.items.length : 0}</p>
                        <p className="text-sm">Subtotal: {stage.stage_subtotal || '—'}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card> */}

          {/* Progress Overview */}
          <Card className="agri-card mb-6">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold">Overall Progress | మొత్తం పురోగతి</h2>
                <Badge className="bg-primary text-primary-foreground">
                  {tasksToDisplay.length ? Math.round((completedTasks.length / tasksToDisplay.length) * 100) : 0}% Complete
                </Badge>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center p-3 bg-muted/30 rounded-lg">
                  <p className="text-2xl font-bold text-primary">{completedTasks.length}</p>
                  <p className="text-sm text-muted-foreground">Tasks Completed</p>
                </div>
                <div className="text-center p-3 bg-muted/30 rounded-lg">
                  <p className="text-2xl font-bold text-warning">{deviationAlerts.length}</p>
                  <p className="text-sm text-muted-foreground">Deviations</p>
                </div>
                <div className="text-center p-3 bg-muted/30 rounded-lg">
                  <p className="text-2xl font-bold text-success">87%</p>
                  <p className="text-sm text-muted-foreground">Avg Germination</p>
                </div>
                <div className="text-center p-3 bg-muted/30 rounded-lg">
                  <p className="text-2xl font-bold text-accent">5 days</p>
                  <p className="text-sm text-muted-foreground">Time Remaining</p>
                </div>
              </div>
            </div>
          </Card>

          {/* Filters Section */}
          <Card className="agri-card mb-6">
            <div className="p-6">
              <div className="flex items-center gap-2 mb-4">
                <Target className="w-5 h-5 text-primary" />
                <h3 className="text-lg font-bold">Vendor Filters & Search</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-6 gap-4 mb-4">
                <div className="md:col-span-2">
                  <Label htmlFor="search" className="text-sm font-medium mb-2 block">
                    Search Vendors
                  </Label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="search"
                      placeholder="Search by name, service, location..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="price-filter" className="text-sm font-medium mb-2 block">
                    Price Range
                  </Label>
                  <Select value={priceFilter} onValueChange={setPriceFilter}>
                    <SelectTrigger id="price-filter">
                      <SelectValue placeholder="All Prices" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Prices</SelectItem>
                      <SelectItem value="under-1500">Under ₹1,500</SelectItem>
                      <SelectItem value="1500-2000">₹1,500 - ₹2,000</SelectItem>
                      <SelectItem value="above-2000">Above ₹2,000</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="distance-filter" className="text-sm font-medium mb-2 block">
                    Distance
                  </Label>
                  <Select value={distanceFilter} onValueChange={setDistanceFilter}>
                    <SelectTrigger id="distance-filter">
                      <SelectValue placeholder="All Distances" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Distances</SelectItem>
                      <SelectItem value="under-3km">Under 3 km</SelectItem>
                      <SelectItem value="3-5km">3 - 5 km</SelectItem>
                      <SelectItem value="above-5km">Above 5 km</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="sort-by" className="text-sm font-medium mb-2 block">
                    Sort By
                  </Label>
                  <Select value={sortBy} onValueChange={setSortBy}>
                    <SelectTrigger id="sort-by">
                      <SelectValue placeholder="Recommended" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="recommended">Recommended</SelectItem>
                      <SelectItem value="price-low-high">Price: Low to High</SelectItem>
                      <SelectItem value="price-high-low">Price: High to Low</SelectItem>
                      <SelectItem value="distance-near">Distance: Nearest First</SelectItem>
                      <SelectItem value="distance-far">Distance: Farthest First</SelectItem>
                      <SelectItem value="rating-high">Highest Rated</SelectItem>
                      <SelectItem value="experience-high">Most Experienced</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="rating-filter" className="text-sm font-medium mb-2 block">
                    Rating
                  </Label>
                  <Select value={ratingFilter} onValueChange={setRatingFilter}>
                    <SelectTrigger id="rating-filter">
                      <SelectValue placeholder="All Ratings" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Ratings</SelectItem>
                      <SelectItem value="4.5-plus">4.5+ Stars</SelectItem>
                      <SelectItem value="4-4.5">4.0 - 4.5 Stars</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between">
                <p className="text-sm text-muted-foreground">
                  Showing {getFilteredVendors().length} of {displayVendors.length} vendors
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setPriceFilter("all");
                    setDistanceFilter("all");
                    setSortBy("recommended");
                    setRatingFilter("all");
                    setAvailabilityFilter("all");
                    setSearchTerm("");
                  }}
                >
                  Reset Filters
                </Button>
              </div>
            </div>
          </Card>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <TabsList className="grid w-full grid-cols-6">
              <TabsTrigger value="tasks">Guided Tasks</TabsTrigger>
              <TabsTrigger value="mybookings" className="flex items-center gap-2">
                <Badge className="bg-orange-500 text-white text-xs">{taskAssignments.length}</Badge>
                My Bookings
              </TabsTrigger>
              <TabsTrigger value="germination">Germination Audit</TabsTrigger>
              <TabsTrigger value="marketplace">Vendor Marketplace</TabsTrigger>
              <TabsTrigger value="deviations">Deviations</TabsTrigger>
              <TabsTrigger value="reports">Reports</TabsTrigger>
            </TabsList>

            {/* Guided Tasks Tab */}
            <TabsContent value="tasks">
              {/* Assignment Summary */}
              {taskAssignments.length > 0 && (
                <Card className="agri-card mb-6 border-blue-200 bg-blue-50/30">
                  <div className="p-4">
                    <div className="flex items-center gap-2 mb-3">
                      <Users className="w-5 h-5 text-blue-600" />
                      <h3 className="text-lg font-semibold text-blue-800">Current AgriCopilot Assignments</h3>
                      <Badge className="bg-blue-100 text-blue-800">{taskAssignments.length}</Badge>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {taskAssignments.map((assignment, index) => (
                        <div key={index} className="bg-white p-3 rounded-lg border border-blue-200 shadow-sm">
                          <div className="flex items-center gap-2 mb-2">
                            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                            <p className="font-semibold text-sm text-gray-800">{assignment.task_type || assignment.task_id}</p>
                          </div>
                          <div className="text-xs text-gray-600 space-y-1">
                            <p><strong>👨‍🌾 AgriCopilot:</strong> {assignment.copilot_name}</p>
                            <p><strong>📅 Scheduled:</strong> {new Date(assignment.slot_date).toLocaleDateString()} at {assignment.slot_time}</p>
                            <p><strong>📞 Contact:</strong> {assignment.copilot_phone}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </Card>
              )}

              {isLoading ? (
                <div className="flex items-center justify-center p-12">
                  <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
                    <p className="text-muted-foreground">Loading tasks...</p>
                  </div>
                </div>
              ) : !plotId ? (
                <Card className="agri-card">
                  <div className="p-12 text-center">
                    <Sprout className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-xl font-bold mb-2">No Plot Selected</h3>
                    <p className="text-muted-foreground">Select a plot in Seed Planner or Crop Planning to view sowing guide.</p>
                  </div>
                </Card>
              ) : tasksToDisplay.length === 0 ? (
                <Card className="agri-card">
                  <div className="p-12 text-center">
                    <Sprout className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-xl font-bold mb-2">No Tasks Available</h3>
                    <p className="text-muted-foreground">No stored crop calendar for this selection yet.</p>
                  </div>
                </Card>
              ) : (
                <div className="space-y-6">
                  {tasksToDisplay.map((task: any) => {
                    const isCompleted = completedTasks.includes(task.id);
                    const canStart = canStartTask(task);
                    const assignment = getTaskAssignment(task);
                    
                    return (
                      <Card key={task.id} className={`agri-card relative transition-all ${
                        assignment 
                          ? 'border-2 border-green-500 bg-gradient-to-br from-green-50 via-green-50/30 to-green-100/20 shadow-xl shadow-green-200' 
                          : isCompleted 
                            ? 'bg-success/5 border-success/20' 
                            : canStart 
                              ? '' 
                              : 'opacity-60'
                      }`}>
                        {/* Assignment Status Ribbon */}
                        {assignment && (
                          <div className="absolute top-0 right-0 z-10">
                            <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-4 py-2 rounded-bl-lg rounded-tr-lg shadow-lg font-bold text-sm flex items-center gap-2 border-l-4 border-green-400">
                              <div className="flex items-center gap-1.5">
                                <div className="w-2 h-2 bg-green-300 rounded-full animate-pulse"></div>
                                <Users className="w-4 h-4" />
                                ASSIGNED
                              </div>
                            </div>
                            <div className="absolute -bottom-2 right-4 bg-white border-2 border-blue-500 rounded-full px-2 py-0.5 text-xs font-bold text-blue-600 shadow-md">
                              ✓ Active
                            </div>
                          </div>
                        )}
                        
                        <div className="p-6">
                          <div className="flex items-start justify-between mb-4">
                            <div className="flex items-start gap-4">
                              <div className="mt-1">
                                {assignment ? (
                                  <div className="relative">
                                    <Users className="w-6 h-6 text-blue-600" />
                                    <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-white"></div>
                                  </div>
                                ) : isCompleted ? (
                                  <CheckCircle2 className="w-6 h-6 text-success" />
                                ) : canStart ? (
                                  <Clock className="w-6 h-6 text-warning" />
                                ) : (
                                  <Clock className="w-6 h-6 text-muted-foreground" />
                                )}
                              </div>

                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-2">
                                  <h3 className="text-xl font-bold">{task.title}</h3>
                                  {task.titleTelugu && <span className="text-accent font-semibold">| {task.titleTelugu}</span>}
                                  <Badge variant={
                                    task.priority === 'critical' ? 'destructive' :
                                      task.priority === 'high' ? 'default' : 'secondary'
                                  }>
                                    {task.priority || 'medium'}
                                  </Badge>
                                  
                                  {/* Assignment Status Badge */}
                                  {(() => {
                                    if (assignment) {
                                      return (
                                        <Badge className="bg-gradient-to-r from-blue-500 to-blue-600 text-white border-2 border-blue-700 px-3 py-1.5 text-sm font-semibold shadow-lg animate-pulse">
                                          <div className="w-2 h-2 bg-green-300 rounded-full mr-2 inline-block"></div>
                                          👨‍🌾 {assignment.copilot_name}
                                        </Badge>
                                      );
                                    }
                                    return null;
                                  })()}
                                </div>

                                {/* Prominent Assignment Status */}
                                {assignment && (
                                  <div className="mb-4 p-4 bg-gradient-to-r from-blue-100 via-blue-50 to-green-50 border-l-4 border-blue-600 rounded-r-lg shadow-md border-2 border-blue-200">
                                    <div className="flex items-center gap-3 mb-2">
                                      <div className="flex items-center justify-center w-6 h-6 bg-green-500 rounded-full animate-pulse">
                                        <span className="text-white text-xs">✓</span>
                                      </div>
                                      <span className="text-blue-900 font-bold text-base">
                                        🌾 ASSIGNED TO AGRICOPILOT: {assignment.copilot_name}
                                      </span>
                                    </div>
                                    <div className="flex flex-col md:flex-row gap-3 text-sm">
                                      <div className="flex items-center gap-2">
                                        <span className="text-lg">📅</span>
                                        <div>
                                          <p className="text-blue-700 font-semibold">{new Date(assignment.slot_date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</p>
                                          <p className="text-blue-600 text-xs">at {assignment.slot_time}</p>
                                        </div>
                                      </div>
                                      <div className="flex items-center gap-2">
                                        <span className="text-lg">📞</span>
                                        <div>
                                          <p className="text-blue-700 font-semibold">{assignment.copilot_phone}</p>
                                          <p className="text-blue-600 text-xs">Contact for updates</p>
                                        </div>
                                      </div>
                                      <div className="flex items-center gap-2">
                                        <span className="text-lg">✅</span>
                                        <div>
                                          <p className="text-blue-700 font-semibold">Confirmed</p>
                                          <p className="text-blue-600 text-xs">Task scheduled</p>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                )}

                                <p className="text-muted-foreground mb-3">{task.description}</p>

                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm mb-4">
                                  <div>
                                    <p className="text-muted-foreground">Phase</p>
                                    <p className="font-semibold">{task.phase || '—'}</p>
                                  </div>
                                  <div>
                                    <p className="text-muted-foreground">Duration</p>
                                    <p className="font-semibold">{task.duration || '—'}</p>
                                  </div>
                                  <div>
                                    <p className="text-muted-foreground">Equipment</p>
                                    <p className="font-semibold">{Array.isArray(task.equipment) ? task.equipment.join(", ") : '—'}</p>
                                  </div>
                                  <div>
                                    <p className="text-muted-foreground">Status</p>
                                    <Badge variant={isCompleted ? 'default' : canStart ? 'secondary' : 'outline'}>
                                      {isCompleted ? 'Completed' : canStart ? 'Ready' : 'Waiting'}
                                    </Badge>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Assignment Section */}
                          {assignment ? (
                            <div className="space-y-3 pt-4 border-t border-gray-200">
                              {/* Assignment Notification */}
                              <div className="bg-gradient-to-r from-green-50 to-blue-50 border-2 border-green-200 rounded-lg p-4">
                                <div className="flex items-start gap-3">
                                  <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                                    <Users className="w-3 h-3 text-white" />
                                  </div>
                                  <div className="flex-1">
                                    <div className="flex items-center gap-2 mb-1">
                                      <span className="font-bold text-green-800">✅ Task Already Assigned</span>
                                      <Badge className="bg-green-100 text-green-800 text-xs">Confirmed</Badge>
                                    </div>
                                    <p className="text-sm text-gray-700 mb-2">
                                      This task has been assigned to <span className="font-semibold text-blue-700">{assignment.copilot_name}</span>
                                    </p>
                                    <div className="flex items-center gap-4 text-xs text-gray-600">
                                      <span className="flex items-center gap-1">
                                        <Calendar className="w-3 h-3" />
                                        {assignment.slot_date}
                                      </span>
                                      <span className="flex items-center gap-1">
                                        <Clock className="w-3 h-3" />
                                        {assignment.slot_time}
                                      </span>
                                      {assignment.copilot_phone && (
                                        <span className="flex items-center gap-1">
                                          <Phone className="w-3 h-3" />
                                          {assignment.copilot_phone}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </div>
                               
                              {/* Assignment Action Buttons */}
                              <div className="flex gap-2">
                                <Button
                                  onClick={() => openAssignmentModal(task)}
                                  className="flex-1 bg-orange-500 hover:bg-orange-600 text-white border-orange-500 gap-2"
                                  size="sm"
                                >
                                  <Edit2 className="w-4 h-4" />
                                  Reassign / Edit
                                </Button>
                                {assignment.copilot_phone && (
                                  <Button
                                    onClick={() => window.open(`tel:${assignment.copilot_phone}`, '_self')}
                                    variant="outline"
                                    size="sm"
                                    className="gap-2 border-green-300 text-green-600 hover:bg-green-50"
                                  >
                                    <Phone className="w-4 h-4" />
                                    Call
                                  </Button>
                                )}
                              </div>
                            </div>
                          ) : (
                            <div className="pt-4 border-t border-gray-200">
                              <Button
                                onClick={() => openAssignmentModal(task)}
                                className="agri-button-primary gap-2"
                                disabled={!availableCopilots.length}
                              >
                                <Users className="w-4 h-4" />
                                🌾 Assign AgriCopilot
                              </Button>
                            </div>
                          )}

                          {/* Action Buttons */}
                          <div className="flex gap-3 pt-4">
                            <Button
                              className="agri-button-primary"
                              disabled={!canStart}
                              onClick={() => handleOrderNow(task)}
                            >
                              <ShoppingCart className="w-4 h-4 mr-2" />
                              Order Now
                            </Button>

                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleViewDetails(task)}
                            >
                              <Eye className="w-4 h-4 mr-2" />
                              View Details
                            </Button>

                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleCallVendor(task)}
                            >
                              <Phone className="w-4 h-4 mr-2" />
                              Call Vendor
                            </Button>

                            <Button variant="outline" size="sm">
                              <Camera className="w-4 h-4 mr-1" />
                              Add Photo
                            </Button>
                          </div>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              )}
            </TabsContent>

            {/* My Bookings Tab */}
            <TabsContent value="mybookings">
              {taskAssignments.length === 0 ? (
                <Card className="agri-card">
                  <div className="p-12 text-center">
                    <Calendar className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-xl font-bold mb-2">No AgriCopilot Bookings Yet</h3>
                    <p className="text-muted-foreground mb-6">You haven't assigned any AgriCopilots to tasks yet. Go to Guided Tasks and click "Assign AgriCopilot" to book a specialist.</p>
                    <Button onClick={() => setActiveTab('tasks')} className="gap-2">
                      <Tractor className="w-4 h-4" />
                      Go to Guided Tasks
                    </Button>
                  </div>
                </Card>
              ) : (
                <div className="space-y-6">
                  <div className="flex items-center justify-between mb-6">
                    <div>
                      <h2 className="text-3xl font-bold text-gray-800">Your AgriCopilot Bookings 🌾</h2>
                      <p className="text-gray-600 mt-1">Manage your assigned tasks and schedule</p>
                    </div>
                    <Badge variant="secondary" className="bg-green-100 text-green-800 px-4 py-2 text-lg">
                      {taskAssignments.length} Active Booking{taskAssignments.length !== 1 ? 's' : ''}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 mb-6">
                    <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-lg border border-blue-200">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-blue-600 font-semibold">Total Bookings</p>
                          <p className="text-3xl font-bold text-blue-900">{taskAssignments.length}</p>
                        </div>
                        <Users className="w-8 h-8 text-blue-500 opacity-50" />
                      </div>
                    </div>
                    <div className="bg-gradient-to-br from-green-50 to-green-100 p-4 rounded-lg border border-green-200">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-green-600 font-semibold">Confirmed</p>
                          <p className="text-3xl font-bold text-green-900">{taskAssignments.filter((a: any) => a.status === 'confirmed' || a.booking_confirmed).length}</p>
                        </div>
                        <CheckCircle2 className="w-8 h-8 text-green-500 opacity-50" />
                      </div>
                    </div>
                    <div className="bg-gradient-to-br from-orange-50 to-orange-100 p-4 rounded-lg border border-orange-200">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-orange-600 font-semibold">Upcoming</p>
                          <p className="text-3xl font-bold text-orange-900">{taskAssignments.filter((a: any) => new Date(a.slot_date) >= new Date()).length}</p>
                        </div>
                        <Calendar className="w-8 h-8 text-orange-500 opacity-50" />
                      </div>
                    </div>
                    <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-4 rounded-lg border border-purple-200">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-purple-600 font-semibold">Completed</p>
                          <p className="text-3xl font-bold text-purple-900">{taskAssignments.filter((a: any) => new Date(a.slot_date) < new Date()).length}</p>
                        </div>
                        <CheckCircle2 className="w-8 h-8 text-purple-500 opacity-50" />
                      </div>
                    </div>
                  </div>
                  
                  {taskAssignments.map((assignment: any, index: number) => (
                    <Card key={index} className="agri-card border-2 border-green-500 bg-gradient-to-br from-green-50 via-white to-blue-50/10 shadow-lg hover:shadow-xl transition-shadow">
                      <div className="p-6">
                        {/* Header Section */}
                        <div className="flex items-start justify-between mb-6 pb-4 border-b border-gray-200">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                              <h3 className="text-2xl font-bold text-gray-800">{assignment.task_description || assignment.task_title || assignment.task_type || assignment.task_id}</h3>
                              <Badge className="bg-green-500 text-white ml-2">✓ Confirmed</Badge>
                            </div>
                            <p className="text-sm text-gray-500 ml-6 mt-1">Task Type: <span className="font-semibold text-gray-700">{assignment.task_type || 'Agricultural Task'}</span></p>
                          </div>
                          <div className="flex gap-2">
                            <Button onClick={() => openAssignmentModal({id: assignment.task_id, title: assignment.task_description})} size="sm" className="gap-2 bg-green-600 hover:bg-green-700 text-white">
                              <Edit2 className="w-4 h-4" />
                              Change Copilot 🔄
                            </Button>
                          </div>
                        </div>

                        {/* 4-Column Grid Layout */}
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-4">
                          {/* Column 1: AgriCopilot Info (Blue) */}
                          <div className="bg-blue-50 p-5 rounded-lg border border-blue-200 shadow-sm">
                            <div className="flex items-center gap-2 mb-3">
                              <Users className="w-5 h-5 text-blue-600" />
                              <span className="font-bold text-blue-800 text-sm">AgriCopilot</span>
                            </div>
                            <p className="text-lg font-bold text-gray-800 mb-1">{assignment.copilot_name}</p>
                            <p className="text-xs text-gray-600 mb-3">ID: {assignment.copilot_id?.slice(0, 8)}...</p>
                            <Badge className="bg-blue-100 text-blue-800 text-xs">Verified ✓</Badge>
                          </div>

                          {/* Column 2: Schedule Info (Orange) */}
                          <div className="bg-orange-50 p-5 rounded-lg border border-orange-200 shadow-sm">
                            <div className="flex items-center gap-2 mb-3">
                              <Calendar className="w-5 h-5 text-orange-600" />
                              <span className="font-bold text-orange-800 text-sm">Schedule</span>
                            </div>
                            <p className="text-lg font-bold text-gray-800 mb-1">{new Date(assignment.slot_date).toLocaleDateString('en-IN', {month: 'short', day: 'numeric', year: '2-digit'})}</p>
                            <p className="text-base font-semibold text-orange-600">{assignment.slot_time}</p>
                          </div>

                          {/* Column 3: Contact Info (Green) */}
                          <div className="bg-green-50 p-5 rounded-lg border border-green-200 shadow-sm">
                            <div className="flex items-center gap-2 mb-3">
                              <Phone className="w-5 h-5 text-green-600" />
                              <span className="font-bold text-green-800 text-sm">Contact</span>
                            </div>
                            <p className="text-lg font-bold text-gray-800 mb-1">{assignment.copilot_phone}</p>
                            <p className="text-xs text-gray-600 mt-2">Call to discuss</p>
                          </div>

                          {/* Column 4: Status Info (Purple) */}
                          <div className="bg-purple-50 p-5 rounded-lg border border-purple-200 shadow-sm">
                            <div className="flex items-center gap-2 mb-3">
                              <CheckCircle2 className="w-5 h-5 text-purple-600" />
                              <span className="font-bold text-purple-800 text-sm">Status</span>
                            </div>
                            <p className="text-lg font-bold text-gray-800 mb-1">Confirmed</p>
                            <Badge className={new Date(assignment.slot_date) >= new Date() ? 'bg-purple-100 text-purple-800 text-xs' : 'bg-gray-100 text-gray-800 text-xs'}>
                              {new Date(assignment.slot_date) >= new Date() ? 'Upcoming' : 'Completed'}
                            </Badge>
                          </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="mt-6 pt-4 border-t border-gray-200 flex flex-wrap gap-2">
                          <Button className="flex-1 min-w-[140px] bg-green-600 hover:bg-green-700 gap-2 text-white">
                            <Phone className="w-4 h-4" />
                            Call AgriCopilot
                          </Button>
                          <Button variant="outline" className="flex-1 min-w-[140px] gap-2 border-gray-300 hover:bg-gray-50">
                            <MessageCircle className="w-4 h-4" />
                            Send Message
                          </Button>
                          <Button variant="outline" className="flex-1 min-w-[140px] gap-2 border-gray-300 hover:bg-gray-50">
                            <MapPin className="w-4 h-4" />
                            View Location
                          </Button>
                          <Button variant="outline" className="flex-1 min-w-[140px] gap-2 border-gray-300 hover:bg-gray-50">
                            <CheckCircle2 className="w-4 h-4" />
                            Mark Done
                          </Button>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>

            {/* Germination Audit Tab */}
            <TabsContent value="germination">
              <div className="space-y-6">
                <Card className="agri-card">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <BarChart3 className="w-5 h-5 text-primary" />
                      Germination Audit Results | మొలకల తనిఖీ ఫలితాలు
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                      <div className="p-4 bg-success/10 rounded-lg border border-success/20 text-center">
                        <p className="text-3xl font-bold text-success">87%</p>
                        <p className="text-sm text-muted-foreground">Average Germination</p>
                      </div>
                      <div className="p-4 bg-warning/10 rounded-lg border border-warning/20 text-center">
                        <p className="text-3xl font-bold text-warning">2</p>
                        <p className="text-sm text-muted-foreground">Plots Below Target</p>
                      </div>
                      <div className="p-4 bg-primary/10 rounded-lg border border-primary/20 text-center">
                        <p className="text-3xl font-bold text-primary">8</p>
                        <p className="text-sm text-muted-foreground">Plots Above Target</p>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="border-b border-border">
                            <th className="text-left py-2">Plot ID</th>
                            <th className="text-left py-2">Expected Seeds</th>
                            <th className="text-left py-2">Germinated</th>
                            <th className="text-left py-2">Percentage</th>
                            <th className="text-left py-2">Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {samplePlots.map((plot) => (
                            <tr key={plot.plotId} className="border-b border-border/50">
                              <td className="py-2 font-semibold">{plot.plotId}</td>
                              <td className="py-2">{plot.expectedSeeds}</td>
                              <td className="py-2">{plot.germinatedSeeds}</td>
                              <td className="py-2">
                                <span className={`font-semibold ${plot.percentage >= 85 ? 'text-success' : 'text-destructive'}`}>
                                  {plot.percentage}%
                                </span>
                              </td>
                              <td className="py-2">
                                <Badge variant={plot.percentage >= 85 ? 'default' : 'destructive'}>
                                  {plot.percentage >= 85 ? 'Pass' : 'Fail'}
                                </Badge>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* Vendor Marketplace Tab */}
            <TabsContent value="marketplace">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2">
                  <Card className="agri-card">
                    <CardHeader>
                      <CardTitle>Sowing Service Marketplace | వేయడం సేవల మార్కెట్‌ప్లేస్</CardTitle>
                      <div className="flex flex-wrap gap-2 mt-4">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => fetchSowingVendors()}
                          className="text-xs"
                        >
                          All Services
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => fetchSowingVendors('land_preparation')}
                          className="text-xs"
                        >
                          Land Preparation
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => fetchSowingVendors('seed_management')}
                          className="text-xs"
                        >
                          Seed Management
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => fetchSowingVendors('sowing')}
                          className="text-xs"
                        >
                          Sowing Services
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => fetchSowingVendors('irrigation')}
                          className="text-xs"
                        >
                          Irrigation
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        {isLoadingVendors ? (
                          <div className="text-center py-8">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
                            <p className="text-muted-foreground">Loading service providers...</p>
                          </div>
                        ) : getFilteredVendors().length === 0 ? (
                          <div className="text-center py-8">
                            <ShoppingCart className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                            <h3 className="text-lg font-semibold mb-2">No Service Providers Found</h3>
                            <p className="text-muted-foreground">
                              {selectedPlan ? 'No vendors available for this plan. Using fallback providers.' : 'Please select a crop plan to view service providers.'}
                            </p>
                          </div>
                        ) : (
                          getFilteredVendors().map((vendor, index) => (
                          <div key={index} className="p-4 border border-border rounded-lg hover:shadow-md transition-shadow">
                            <div className="flex justify-between items-start mb-3">
                              <div>
                                <h4 className="font-semibold">{vendor.name}</h4>
                                <div className="flex items-center gap-2 mt-1">
                                  <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                                  <span className="text-sm">{vendor.rating}</span>
                                  <span className="text-xs text-muted-foreground">({vendor.reviews} reviews)</span>
                                  <Badge variant="outline">{vendor.experience}</Badge>
                                  <MapPin className="w-3 h-3 text-muted-foreground" />
                                  <span className="text-xs text-muted-foreground">{vendor.distance}</span>
                                </div>
                                <p className="text-sm text-muted-foreground mt-1">{vendor.speciality}</p>
                              </div>
                              <div className="text-right">
                                <p className="font-bold text-primary">{vendor.price}</p>
                                <Badge className={vendor.availability === 'In Stock' ? 'bg-success text-success-foreground' :
                                  vendor.availability === 'Available' ? 'bg-primary text-primary-foreground' :
                                    'bg-warning text-warning-foreground'}>
                                  {vendor.availability}
                                </Badge>
                              </div>
                            </div>

                            <div className="grid grid-cols-3 gap-3 mb-3">
                              {vendor.services.slice(0, 3).map((service: string, sIndex: number) => (
                                <Badge key={sIndex} variant="outline" className="text-xs justify-center">
                                  {service}
                                </Badge>
                              ))}
                            </div>

                            {/* Product Information from MongoDB */}
                            {vendor.products && vendor.products.length > 0 && (
                              <div className="mb-3 p-2 bg-muted/30 rounded-lg">
                                <p className="text-xs font-semibold mb-2 text-muted-foreground">
                                  Available Products ({vendor.product_count})
                                </p>
                                <div className="grid grid-cols-2 gap-2">
                                  {vendor.products.slice(0, 4).map((product: any, pIndex: number) => (
                                    <div key={pIndex} className="text-xs p-2 bg-background rounded border">
                                      <p className="font-semibold truncate">{product.name}</p>
                                      <p className="text-muted-foreground truncate">{product.category}</p>
                                      {product.price > 0 && (
                                        <p className="text-primary font-semibold">₹{product.price.toLocaleString()}</p>
                                      )}
                                    </div>
                                  ))}
                                </div>
                                {vendor.products.length > 4 && (
                                  <p className="text-xs text-muted-foreground mt-1">
                                    +{vendor.products.length - 4} more products available
                                  </p>
                                )}
                              </div>
                            )}

                            {/* Equipment Match Score */}
                            {vendor.equipment_match && (
                              <div className="mb-3">
                                <div className="flex items-center justify-between text-xs">
                                  <span className="text-muted-foreground">Equipment Match</span>
                                  <span className="font-semibold text-primary">
                                    {Math.round(vendor.equipment_match * 100)}%
                                  </span>
                                </div>
                                <div className="w-full bg-muted rounded-full h-1.5 mt-1">
                                  <div 
                                    className="bg-primary h-1.5 rounded-full transition-all duration-300" 
                                    style={{ width: `${vendor.equipment_match * 100}%` }}
                                  ></div>
                                </div>
                              </div>
                            )}

                            <div className="flex items-center justify-between mb-3 text-sm">
                              <div className="flex items-center gap-4">
                                <div>
                                  <p className="text-muted-foreground">SLA</p>
                                  <p className="font-semibold">{vendor.sla}</p>
                                </div>
                                <div>
                                  <p className="text-muted-foreground">Projects</p>
                                  <p className="font-semibold">{vendor.completedProjects}</p>
                                </div>
                                <div>
                                  <p className="text-muted-foreground">Certifications</p>
                                  <div className="flex gap-1 flex-wrap">
                                    {vendor.certifications.slice(0, 2).map((cert: string, cIndex: number) => (
                                      <Badge key={cIndex} variant="secondary" className="text-xs">
                                        {cert}
                                      </Badge>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            </div>

                            <div className="flex gap-2">
                              <Button size="sm" className="agri-button-primary flex-1">
                                <ShoppingCart className="w-4 h-4 mr-2" />
                                Order Now
                              </Button>
                              <Button size="sm" variant="outline">
                                <Phone className="w-4 h-4" />
                              </Button>
                              <Button size="sm" variant="outline">
                                <Eye className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                        )))}
                      </div>
                    </CardContent>
                  </Card>
                </div>

                <div className="space-y-6">
                  <Card className="agri-card">
                    <CardHeader>
                      <CardTitle>Service Request</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div>
                          <label className="text-sm font-medium">Service Type</label>
                          <Select>
                            <SelectTrigger>
                              <SelectValue placeholder="Select service" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="sowing">Complete Sowing Package</SelectItem>
                              <SelectItem value="leveling">Land Leveling Only</SelectItem>
                              <SelectItem value="planting">Precision Planting</SelectItem>
                              <SelectItem value="monitoring">Drone Monitoring</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div>
                          <label className="text-sm font-medium">Area (acres)</label>
                          <Input type="number" placeholder="Enter area" />
                        </div>

                        <div>
                          <label className="text-sm font-medium">Service Date</label>
                          <Select>
                            <SelectTrigger>
                              <SelectValue placeholder="Select date" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="today">Today</SelectItem>
                              <SelectItem value="tomorrow">Tomorrow</SelectItem>
                              <SelectItem value="week">This Week</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div>
                          <label className="text-sm font-medium">Special Requirements</label>
                          <Textarea placeholder="Crop type, seed variety, special instructions..." rows={3} />
                        </div>

                        <Button className="w-full agri-button-primary">
                          <Package className="w-4 h-4 mr-2" />
                          Request Service
                        </Button>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="agri-card">
                    <CardHeader>
                      <CardTitle>Recent Bookings</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3 text-sm">
                        <div className="flex justify-between items-center p-3 bg-success/10 rounded">
                          <div>
                            <p className="font-semibold">Precision Sowing - 25 acres</p>
                            <p className="text-xs text-muted-foreground">PrecisionSow Pro • ₹45,000</p>
                          </div>
                          <Badge className="bg-success text-success-foreground">Completed</Badge>
                        </div>

                        <div className="flex justify-between items-center p-3 bg-warning/10 rounded">
                          <div>
                            <p className="font-semibold">Land Leveling - 15 acres</p>
                            <p className="text-xs text-muted-foreground">AgriTech Services • ₹24,750</p>
                          </div>
                          <Badge className="bg-warning text-warning-foreground">In Progress</Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </TabsContent>

            {/* Deviations Tab */}
            <TabsContent value="deviations">
              <div className="space-y-6">
                {deviationAlerts.map((deviation) => (
                  <Card key={deviation.id} className={`agri-card border-l-4 ${deviation.severity === 'high' ? 'border-l-destructive' :
                    deviation.severity === 'medium' ? 'border-l-warning' : 'border-l-primary'
                    }`}>
                    <div className="p-6">
                      <div className="flex items-start justify-between mb-4">
                        <div>
                          <div className="flex items-center gap-2 mb-2">
                            <AlertTriangle className={`w-5 h-5 ${deviation.severity === 'high' ? 'text-destructive' :
                              deviation.severity === 'medium' ? 'text-warning' : 'text-primary'
                              }`} />
                            <h3 className="text-lg font-bold">{deviation.task}</h3>
                            <Badge variant={
                              deviation.severity === 'high' ? 'destructive' :
                                deviation.severity === 'medium' ? 'secondary' : 'default'
                            }>
                              {deviation.severity} severity
                            </Badge>
                          </div>

                          <p className="text-muted-foreground mb-2">{deviation.deviation}</p>
                          <p className="text-sm mb-3"><strong>Impact:</strong> {deviation.impact}</p>
                        </div>

                        <Badge variant={
                          deviation.status === 'action_required' ? 'destructive' :
                            deviation.status === 'in_progress' ? 'secondary' : 'default'
                        }>
                          {deviation.status.replace('_', ' ')}
                        </Badge>
                      </div>

                      <div className="p-4 bg-accent/10 rounded-lg border border-accent/20 mb-4">
                        <p className="font-semibold text-accent mb-1">Corrective Action:</p>
                        <p className="text-sm">{deviation.correctiveAction}</p>
                      </div>

                      <div className="flex items-center justify-between text-sm text-muted-foreground">
                        <span>Reported by: {deviation.reportedBy}</span>
                        <span>Date: {deviation.reportedDate}</span>
                      </div>

                      <div className="flex gap-3 mt-4">
                        <Button size="sm" className="agri-button-primary">
                          Take Action
                        </Button>
                        <Button size="sm" variant="outline">
                          Mark Resolved
                        </Button>
                        <Button size="sm" variant="outline">
                          Add Notes
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </TabsContent>

            {/* Reports Tab */}
            <TabsContent value="reports">
              <Card className="agri-card">
                <div className="p-6">
                  <h2 className="text-xl font-bold mb-6">Sowing & Establishment Report | వేయడం మరియు స్థాపన నివేదిక</h2>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="p-4 border border-border rounded-lg">
                      <h4 className="font-semibold mb-3">Task Completion Summary</h4>
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span>Land Preparation:</span>
                          <Badge variant="default">100%</Badge>
                        </div>
                        <div className="flex justify-between">
                          <span>Sowing:</span>
                          <Badge variant="secondary">75%</Badge>
                        </div>
                        <div className="flex justify-between">
                          <span>Establishment:</span>
                          <Badge variant="outline">25%</Badge>
                        </div>
                        <div className="flex justify-between">
                          <span>Overall Progress:</span>
                          <Badge variant="default">{tasksToDisplay.length ? Math.round((completedTasks.length / tasksToDisplay.length) * 100) : 0}%</Badge>
                        </div>
                      </div>
                    </div>

                    <div className="p-4 border border-border rounded-lg">
                      <h4 className="font-semibold mb-3">Quality Metrics</h4>
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span>Germination Rate:</span>
                          <span className="font-semibold text-success">87%</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Plant Population:</span>
                          <span className="font-semibold">58,200/acre</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Uniformity:</span>
                          <span className="font-semibold text-warning">Good</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Deviations:</span>
                          <span className="font-semibold text-warning">{deviationAlerts.length}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-3 mt-6">
                    <Button className="agri-button-primary">
                      <FileText className="w-4 h-4 mr-2" />
                      Generate Full Report
                    </Button>
                    <Button variant="outline">Export Data</Button>
                    <Button variant="outline">Share with AgriPilot</Button>
                  </div>
                </div>
              </Card>
            </TabsContent>
          </Tabs>

        </div>
      </div>

      {/* Order Now Dialog */}
      <Dialog open={orderDialogOpen} onOpenChange={setOrderDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl flex items-center gap-2">
              <ShoppingCart className="w-6 h-6 text-primary" />
              Place Order - {selectedTask?.title}
            </DialogTitle>
            <DialogDescription>
              Complete your service order with {selectedVendor?.name}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            {/* Vendor Selection */}
            <div>
              <Label className="text-base font-semibold mb-3 block">Select Service Provider</Label>
              <div className="space-y-3">
                {displayVendors.map((vendor) => (
                  <div
                    key={vendor.id}
                    className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${selectedVendor?.id === vendor.id
                      ? 'border-primary bg-primary/5'
                      : 'border-border hover:border-primary/50'
                      }`}
                    onClick={() => setSelectedVendor(vendor)}
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="font-semibold flex items-center gap-2">
                          {vendor.name}
                          <Badge variant="outline">{vendor.experience}</Badge>
                        </h4>
                        <div className="flex items-center gap-2 mt-1 text-sm">
                          <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                          <span>{vendor.rating}</span>
                          <span className="text-muted-foreground">• {vendor.distance}</span>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">{vendor.speciality}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-muted-foreground">Starting from</p>
                        <p className="text-2xl font-bold text-primary">{vendor.price}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Service Details */}
            <div className="border rounded-lg p-4 bg-muted/30">
              <h4 className="font-semibold mb-3">Service Details</h4>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">Service Type</p>
                  <p className="font-semibold">{selectedTask?.title}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Duration</p>
                  <p className="font-semibold">{selectedTask?.duration}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Equipment Required</p>
                  <p className="font-semibold">{selectedTask?.equipment?.join(", ")}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Service Level Agreement</p>
                  <p className="font-semibold">{selectedVendor?.sla}</p>
                </div>
              </div>
            </div>

            {/* Order Form */}
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Field Area (acres) *</Label>
                  <Input type="number" placeholder="Enter area" defaultValue="10" />
                </div>
                <div>
                  <Label>Preferred Date *</Label>
                  <Input type="date" />
                </div>
              </div>

              <div>
                <Label>Contact Number *</Label>
                <Input type="tel" placeholder="+91 XXXXX XXXXX" />
              </div>

              <div>
                <Label>Special Instructions (Optional)</Label>
                <Textarea
                  placeholder="Any specific requirements, crop variety details, field conditions, etc."
                  rows={3}
                />
              </div>

              <div className="border rounded-lg p-4 bg-accent/5">
                <div className="flex items-start gap-2">
                  <Shield className="w-5 h-5 text-primary mt-0.5" />
                  <div className="flex-1">
                    <p className="font-semibold mb-1">Service Guarantee</p>
                    <p className="text-sm text-muted-foreground">
                      {selectedVendor?.insurance} • Minimum booking: {selectedVendor?.minBooking}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Price Breakdown */}
            <div className="border rounded-lg p-4">
              <h4 className="font-semibold mb-3">Price Breakdown</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Service Rate</span>
                  <span className="font-semibold">{selectedVendor?.price}</span>
                </div>
                <div className="flex justify-between">
                  <span>Estimated Area</span>
                  <span>10 acres</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>GST (18%)</span>
                  <span>₹3,240</span>
                </div>
                <div className="border-t pt-2 mt-2 flex justify-between text-base font-bold">
                  <span>Total Estimate</span>
                  <span className="text-primary">₹21,240</span>
                </div>
              </div>
            </div>

            {/* Payment Methods */}
            <div>
              <Label className="text-base font-semibold mb-3 block">Payment Method</Label>
              <div className="grid grid-cols-2 gap-3">
                {selectedVendor?.paymentMethods?.map((method: string, idx: number) => (
                  <div key={idx} className="flex items-center gap-2 p-3 border rounded-lg hover:border-primary cursor-pointer">
                    <CreditCard className="w-4 h-4" />
                    <span className="text-sm">{method}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Terms & Conditions */}
            <div className="flex items-start gap-2">
              <Checkbox id="terms" />
              <label htmlFor="terms" className="text-sm text-muted-foreground leading-relaxed">
                I agree to the terms and conditions. The vendor will contact me to confirm the booking details and service schedule.
              </label>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3 pt-4">
              <Button
                className="agri-button-primary flex-1"
                onClick={handlePlaceOrder}
              >
                <ShoppingCart className="w-4 h-4 mr-2" />
                Place Order
              </Button>
              <Button
                variant="outline"
                onClick={() => setOrderDialogOpen(false)}
              >
                Cancel
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* View More Details Dialog */}
      <Dialog open={detailsDialogOpen} onOpenChange={setDetailsDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl flex items-center gap-2">
              <Package className="w-6 h-6 text-primary" />
              Equipment & Service Details
            </DialogTitle>
            <DialogDescription>
              Detailed information about equipment and services for {selectedTask?.title}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            {/* Vendor Info */}
            <div className="border rounded-lg p-4 bg-primary/5">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-xl font-bold mb-2">{selectedVendor?.name}</h3>
                  <div className="flex items-center gap-4 text-sm">
                    <div className="flex items-center gap-1">
                      <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                      <span className="font-semibold">{selectedVendor?.rating}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <MapPin className="w-4 h-4" />
                      <span>{selectedVendor?.distance}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Award className="w-4 h-4" />
                      <span>{selectedVendor?.experience}</span>
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm text-muted-foreground">Starting from</p>
                  <p className="text-2xl font-bold text-primary">{selectedVendor?.price}</p>
                </div>
              </div>
            </div>

            {/* Equipment Details */}
            <div>
              <h4 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <Tractor className="w-5 h-5 text-primary" />
                Equipment & Machinery
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {selectedVendor?.equipment?.map((equipment: any, idx: number) => (
                  <Card key={idx} className="overflow-hidden hover:shadow-lg transition-shadow">
                    <div className="aspect-video bg-gradient-to-br from-primary/10 to-accent/10 flex items-center justify-center">
                      <Tractor className="w-16 h-16 text-primary/40" />
                    </div>
                    <CardContent className="p-4">
                      <h5 className="font-semibold text-lg mb-1">{equipment.name}</h5>
                      <Badge variant="outline" className="mb-2">{equipment.model}</Badge>
                      <p className="text-sm text-muted-foreground">{equipment.description}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>

            {/* Services Offered */}
            <div>
              <h4 className="text-lg font-semibold mb-3 flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-success" />
                Services Included
              </h4>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {selectedVendor?.services?.map((service: string, idx: number) => (
                  <div key={idx} className="flex items-center gap-2 p-3 bg-muted/30 rounded-lg">
                    <CheckCircle2 className="w-4 h-4 text-success flex-shrink-0" />
                    <span className="text-sm font-medium">{service}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Certifications */}
            <div>
              <h4 className="text-lg font-semibold mb-3 flex items-center gap-2">
                <Award className="w-5 h-5 text-primary" />
                Certifications & Compliance
              </h4>
              <div className="flex flex-wrap gap-2">
                {selectedVendor?.certifications?.map((cert: string, idx: number) => (
                  <Badge key={idx} variant="secondary" className="text-sm py-2 px-3">
                    <Shield className="w-3 h-3 mr-1" />
                    {cert}
                  </Badge>
                ))}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3 pt-4 border-t">
              <Button
                className="agri-button-primary flex-1"
                onClick={() => {
                  setDetailsDialogOpen(false);
                  setOrderDialogOpen(true);
                }}
              >
                <ShoppingCart className="w-4 h-4 mr-2" />
                Book This Service
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setDetailsDialogOpen(false);
                  setCallDialogOpen(true);
                }}
              >
                <Phone className="w-4 h-4 mr-2" />
                Contact Vendor
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Call Vendor Dialog */}
      <Dialog open={callDialogOpen} onOpenChange={setCallDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl flex items-center gap-2">
              <Phone className="w-6 h-6 text-primary" />
              Contact Nearby Vendors
            </DialogTitle>
            <DialogDescription>
              Choose your preferred method to contact service providers
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {displayVendors.map((vendor) => (
              <Card key={vendor.id} className="overflow-hidden hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h4 className="font-semibold text-lg">{vendor.name}</h4>
                      <div className="flex items-center gap-2 mt-1 text-sm">
                        <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                        <span>{vendor.rating}</span>
                        <span className="text-muted-foreground">• {vendor.distance}</span>
                        <Badge variant="outline">{vendor.experience}</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">{vendor.speciality}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-primary">{vendor.price}</p>
                      <p className="text-xs text-muted-foreground">{vendor.sla}</p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {/* Phone Call */}
                    <Button
                      variant="outline"
                      className="w-full justify-start"
                      onClick={() => {
                        window.location.href = `tel:${vendor.phone}`;
                      }}
                    >
                      <Phone className="w-4 h-4 mr-3 text-primary" />
                      <div className="text-left">
                        <p className="font-semibold">Call Now</p>
                        <p className="text-xs text-muted-foreground">{vendor.phone}</p>
                      </div>
                    </Button>

                    {/* WhatsApp */}
                    <Button
                      variant="outline"
                      className="w-full justify-start"
                      onClick={() => {
                        const message = `Hi, I'm interested in ${selectedTask?.title} service. Can you provide more details?`;
                        const whatsappNumber = vendor.whatsapp || vendor.phone || '';
                        window.open(`https://wa.me/${whatsappNumber.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(message)}`, '_blank');
                      }}
                    >
                      <MessageSquare className="w-4 h-4 mr-3 text-success" />
                      <div className="text-left">
                        <p className="font-semibold">WhatsApp</p>
                        <p className="text-xs text-muted-foreground">{vendor.whatsapp}</p>
                      </div>
                    </Button>

                    {/* Email */}
                    <Button
                      variant="outline"
                      className="w-full justify-start"
                      onClick={() => {
                        window.location.href = `mailto:${vendor.email}?subject=Inquiry for ${selectedTask?.title} Service`;
                      }}
                    >
                      <Mail className="w-4 h-4 mr-3 text-accent" />
                      <div className="text-left">
                        <p className="font-semibold">Email</p>
                        <p className="text-xs text-muted-foreground">{vendor.email}</p>
                      </div>
                    </Button>
                  </div>

                  {/* Address */}
                  <div className="mt-3 pt-3 border-t">
                    <div className="flex items-start gap-2 text-sm">
                      <MapPin className="w-4 h-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="font-medium">Visit Office</p>
                        <p className="text-muted-foreground">{vendor.address}</p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}

            <div className="flex items-start gap-2 p-4 bg-accent/10 rounded-lg border border-accent/20">
              <Shield className="w-5 h-5 text-accent mt-0.5 flex-shrink-0" />
              <div className="text-sm">
                <p className="font-semibold mb-1">Contact Safety Tips</p>
                <ul className="text-muted-foreground space-y-1">
                  <li>• Verify vendor credentials before booking</li>
                  <li>• Discuss all terms and pricing clearly</li>
                  <li>• Get written quotation for services</li>
                  <li>• Check equipment condition before service starts</li>
                </ul>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* AgriCopilot Assignment Modal */}
      <Dialog open={showBookingModal} onOpenChange={setShowBookingModal}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl flex items-center gap-2">
              <Users className="w-6 h-6 text-primary" />
              {isEditingAssignment ? (
                <>
                  <span className="text-orange-600">🔄 Reassign AgriCopilot</span> - {selectedTaskForAssignment?.title}
                </>
              ) : (
                <>
                  🌾 Assign AgriCopilot - {selectedTaskForAssignment?.title}
                </>
              )}
            </DialogTitle>
            <DialogDescription>
              {isEditingAssignment ? (
                <div className="bg-orange-50 border border-orange-200 rounded-lg p-3 mt-2">
                  <div className="flex items-center gap-2 text-orange-800">
                    <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                    <span className="font-semibold">Currently assigned to: {currentAssignment?.copilot_name}</span>
                  </div>
                  <p className="text-sm text-orange-700 mt-1">
                    You can change the AgriCopilot or modify the schedule below. The previous assignment will be cancelled automatically.
                  </p>
                </div>
              ) : (
                'Select an AgriCopilot and time slot for this task. They will help you complete this farming activity.'
              )}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            {/* Task Details */}
            {selectedTaskForAssignment && (
              <div className="border rounded-lg p-4 bg-muted/30">
                <h4 className="font-semibold mb-3">Task Details</h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">Task</p>
                    <p className="font-semibold">{selectedTaskForAssignment.title}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Phase</p>
                    <p className="font-semibold">{selectedTaskForAssignment.phase || '—'}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Duration</p>
                    <p className="font-semibold">{selectedTaskForAssignment.duration || '—'}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Equipment Needed</p>
                    <p className="font-semibold">{Array.isArray(selectedTaskForAssignment.equipment) ? selectedTaskForAssignment.equipment.join(", ") : '—'}</p>
                  </div>
                </div>
                <div className="mt-3">
                  <p className="text-muted-foreground">Description</p>
                  <p className="text-sm">{selectedTaskForAssignment.description}</p>
                </div>
              </div>
            )}

            {/* Current Assignment Info (when editing) */}
            {isEditingAssignment && currentAssignment && (
              <div className="border rounded-lg p-4 bg-blue-50 border-blue-200">
                <h4 className="font-semibold mb-3 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-blue-600" />
                  Current Assignment
                </h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">Assigned AgriCopilot</p>
                    <p className="font-semibold">{currentAssignment.copilot_name}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Scheduled Date & Time</p>
                    <p className="font-semibold">
                      {new Date(currentAssignment.slot_date).toLocaleDateString()} at {currentAssignment.slot_time}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Contact</p>
                    <p className="font-semibold">{currentAssignment.copilot_phone}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Email</p>
                    <p className="font-semibold">{currentAssignment.copilot_email}</p>
                  </div>
                </div>
                <div className="mt-3 text-sm text-blue-700">
                  <p>Select a different AgriCopilot and time slot below to update this assignment.</p>
                </div>
              </div>
            )}

            {/* Available AgriCopilots */}
            <div>
              <h4 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <Users className="w-5 h-5 text-primary" />
                Available AgriCopilots ({availableCopilots.length})
              </h4>

              {availableCopilots.length === 0 ? (
                <div className="text-center py-8">
                  <Users className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No AgriCopilots Available</h3>
                  <p className="text-muted-foreground">There are no available AgriCopilots for this task at the moment.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {availableCopilots.map((copilot) => (
                    <Card key={copilot.id} className={`overflow-hidden transition-all ${
                      selectedCopilot?.id === copilot.id 
                        ? 'ring-2 ring-primary bg-primary/5 shadow-lg' 
                        : 'hover:shadow-lg'
                    }`}>
                      <CardContent className="p-4">
                        <div className="flex justify-between items-start mb-3">
                          <div>
                            <h5 className="font-semibold text-lg">{copilot.name}</h5>
                            <div className="flex items-center gap-2 mt-1 text-sm">
                              <Badge variant="outline">{copilot.custom_id}</Badge>
                              <span className="text-muted-foreground">• {copilot.city}, {copilot.state}</span>
                            </div>
                            <div className="flex items-center gap-2 mt-1">
                              <Shield className="w-4 h-4 text-success" />
                              <span className="text-sm text-success">Verified</span>
                            </div>
                          </div>
                        </div>

                        <div className="space-y-2 mb-4">
                          <div className="text-sm">
                            <p className="text-muted-foreground">Next Available</p>
                            <p className="font-semibold">
                              {copilot.next_available_date ? new Date(copilot.next_available_date).toLocaleDateString() : '—'}
                              {copilot.next_available_time && ` at ${copilot.next_available_time}`}
                            </p>
                          </div>
                          <div className="text-sm">
                            <p className="text-muted-foreground">Available Slots</p>
                            <p className="font-semibold">{copilot.available_slots_count} slots</p>
                          </div>
                        </div>

                        {/* Quick Book Button */}
                        <Button
                          onClick={() => {
                            console.log('Selecting copilot:', copilot.name);
                            setSelectedCopilot(copilot);
                            // Clear any previous slot selections
                            setSelectedSlots([]);
                            setSelectedSlot(null);
                            // Reset booking mode to single
                            setBookingMode('single');
                            // Scroll to booking interface after a short delay
                            setTimeout(() => {
                              const bookingSection = document.querySelector('[data-booking-interface]');
                              if (bookingSection) {
                                bookingSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
                              }
                            }, 100);
                          }}
                          className={`w-full ${
                            selectedCopilot?.id === copilot.id 
                              ? 'agri-button-secondary' 
                              : 'agri-button-primary'
                          }`}
                          size="sm"
                        >
                          <Calendar className="w-4 h-4 mr-2" />
                          {selectedCopilot?.id === copilot.id ? 'Selected - View Slots Below' : 'View All Slots & Book'}
                        </Button>

                        {/* Contact Info */}
                        <div className="flex gap-2 text-xs">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => window.location.href = `tel:${copilot.phone}`}
                          >
                            <Phone className="w-3 h-3 mr-1" />
                            Call
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => window.location.href = `mailto:${copilot.email}`}
                          >
                            <Mail className="w-3 h-3 mr-1" />
                            Email
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>

            {/* Enhanced Slot Booking Interface */}
            {selectedCopilot && (
              <div className="space-y-6 border-t pt-6" data-booking-interface>
                <div className="flex items-center justify-between">
                  <h4 className="text-lg font-semibold flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-primary" />
                    Book Slots with {selectedCopilot.name}
                  </h4>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedCopilot(null)}
                  >
                    Change Copilot
                  </Button>
                </div>

                {/* Booking Mode & Filters */}
                <div className="space-y-3">
                  {/* Booking Mode Toggle */}
                  <div className="p-3 bg-gradient-to-r from-blue-50 via-purple-50 to-orange-50 rounded-lg border">
                    <div className="mb-2">
                      <label className="text-sm font-semibold text-gray-800">Booking Mode</label>
                      <p className="text-xs text-gray-600">
                        {bookingMode === 'single' 
                          ? 'Select one slot (1 hour)' 
                          : bookingMode === 'multiple'
                          ? 'Select multiple consecutive slots'
                          : 'Book entire day (all available slots)'}
                      </p>
                    </div>
                    <div className="flex gap-2 flex-wrap">
                      <button
                        onClick={() => {
                          setBookingMode('single');
                          if (selectedSlots.length > 0) {
                            setSelectedSlot(selectedSlots[0]);
                            setSelectedSlots([selectedSlots[0]]);
                          }
                        }}
                        className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                          bookingMode === 'single'
                            ? 'bg-blue-500 text-white shadow-md'
                            : 'bg-white text-gray-700 hover:bg-gray-100 border'
                        }`}
                      >
                        ⏱️ Single Slot
                      </button>
                      <button
                        onClick={() => setBookingMode('multiple')}
                        className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                          bookingMode === 'multiple'
                            ? 'bg-purple-500 text-white shadow-md'
                            : 'bg-white text-gray-700 hover:bg-gray-100 border'
                        }`}
                      >
                        🕐 Multiple Slots
                      </button>
                      <button
                        onClick={() => setBookingMode('fullday')}
                        className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                          bookingMode === 'fullday'
                            ? 'bg-orange-500 text-white shadow-md'
                            : 'bg-white text-gray-700 hover:bg-gray-100 border'
                        }`}
                      >
                        📅 Full Day
                      </button>
                    </div>
                  </div>
                </div>

                {/* Time Slot Selection */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-sm font-medium flex items-center gap-2">
                      <Calendar className="w-4 h-4" />
                      Select Time Slot{bookingMode === 'multiple' ? 's' : ''} *
                    </label>
                    <div className="text-xs text-muted-foreground">
                      {(() => {
                        const groupedSlots = groupSlotsByDate(selectedCopilot.available_slots || []);
                        const dateCount = Object.keys(groupedSlots).length;
                        const totalSlots = Object.values(groupedSlots).flat().length;
                        const availableSlots = Object.values(groupedSlots).flat().filter((s: any) => !s.is_booked).length;
                        return `${dateCount} day${dateCount !== 1 ? 's' : ''} • ${availableSlots}/${totalSlots} slots available`;
                      })()}
                    </div>
                  </div>
                  {loadingSlots ? (
                    <div className="text-center py-8">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
                      <p className="text-muted-foreground">Loading available slots...</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {(() => {
                        const groupedSlots = groupSlotsByDate(selectedCopilot.available_slots || []);
                        
                        const dateEntries = Object.entries(groupedSlots);
                        
                        if (dateEntries.length === 0) {
                          return (
                            <div className="text-center py-8">
                              <Calendar className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                              <h3 className="text-lg font-semibold mb-2">No Future Slots Available</h3>
                              <p className="text-muted-foreground">
                                This AgriCopilot has no available slots for upcoming days. 
                                Please try selecting a different AgriCopilot or contact them directly.
                              </p>
                            </div>
                          );
                        }
                        
                        return dateEntries.map(([dateKey, slots]) => (
                        <div key={dateKey} className="border rounded-lg p-4">
                          <h4 className="font-semibold mb-3 flex items-center gap-2">
                            <Calendar className="w-4 h-4 text-primary" />
                            {new Date(dateKey).toLocaleDateString('en-US', { 
                              weekday: 'long', 
                              year: 'numeric', 
                              month: 'long', 
                              day: 'numeric' 
                            })}
                            <span className="text-sm text-muted-foreground">
                              ({slots.filter((s: any) => !s.is_booked).length} available)
                            </span>
                          </h4>
                          <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
                            {slots.map((slot: any) => {
                              const isSelected = isSlotSelected(slot.id);
                              return (
                                <button
                                  key={slot.id}
                                  onClick={() => !slot.is_booked && toggleSlotSelection(slot, dateKey)}
                                  disabled={slot.is_booked}
                                  className={`p-2 rounded-lg text-sm font-medium transition-all border ${
                                    slot.is_booked
                                      ? 'border-gray-300 bg-gray-200 opacity-60 cursor-not-allowed'
                                      : isSelected
                                      ? bookingMode === 'fullday'
                                        ? 'border-orange-500 bg-orange-50 shadow-md ring-2 ring-orange-200'
                                        : bookingMode === 'multiple'
                                        ? 'border-purple-500 bg-purple-50 shadow-md ring-2 ring-purple-200'
                                        : 'border-green-500 bg-green-50 shadow-md ring-2 ring-green-200'
                                      : 'border-blue-200 bg-white hover:border-blue-400 hover:bg-blue-50 hover:shadow'
                                  }`}
                                >
                                  <div className="text-center">
                                    <div className="font-semibold">{slot.time || slot.slot_time}</div>
                                    {slot.is_booked && (
                                      <div className="text-xs text-gray-500 mt-1">Booked</div>
                                    )}
                                  </div>
                                  {isSelected && (
                                    <div className={`text-xs mt-1 font-semibold ${
                                      bookingMode === 'fullday' 
                                        ? 'text-orange-600' 
                                        : bookingMode === 'multiple' 
                                        ? 'text-purple-600' 
                                        : 'text-green-600'
                                    }`}>
                                      Selected
                                    </div>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                        ));
                      })()}
                    </div>
                  )}
                </div>

                {/* Selected Slots Summary */}
                {selectedSlots.length > 0 && (
                  <div className="p-4 bg-primary/5 rounded-lg border border-primary/20">
                    <h4 className="font-semibold mb-2 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-primary" />
                      Selected Slots ({selectedSlots.length})
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {selectedSlots.map((slot, index) => (
                        <Badge key={index} variant="outline" className="text-xs">
                          {slot.date} at {slot.time}
                        </Badge>
                      ))}
                    </div>
                    <div className="mt-3 text-sm text-muted-foreground">
                      <p>Total Duration: {selectedSlots.length} hour{selectedSlots.length > 1 ? 's' : ''}</p>
                      <p>AgriCopilot: {selectedCopilot.name}</p>
                      <p>Task: {selectedTaskForAssignment?.title}</p>
                    </div>
                  </div>
                )}

                {/* Booking Actions */}
                <div className="flex gap-3 pt-4 border-t">
                  <Button
                    onClick={assignTaskToCopilot}
                    className="agri-button-primary"
                    disabled={!selectedSlot || selectedSlots.length === 0}
                  >
                    <Users className="w-4 h-4 mr-2" />
                    Book {selectedSlots.length} Slot{selectedSlots.length > 1 ? 's' : ''}
                  </Button>
                  <Button variant="outline" onClick={() => {
                    setSelectedSlots([]);
                    setSelectedSlot(null);
                  }}>
                    Clear Selection
                  </Button>
                  <Button variant="outline" onClick={() => {
                    setShowBookingModal(false);
                    setSelectedCopilot(null);
                    setSelectedSlots([]);
                    setSelectedSlot(null);
                  }}>
                    Cancel
                  </Button>
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SowingGuidePage;
