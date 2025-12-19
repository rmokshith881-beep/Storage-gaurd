'use client';

import React, { useState, useEffect } from 'react';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export default function SchedulesPage() {
  const [schedules, setSchedules] = useState<any[]>([]);
  const [fertilizerOrders, setFertilizerOrders] = useState<any[]>([]);
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [editingScheduleId, setEditingScheduleId] = useState<string | null>(null);
  const [scheduleForm, setScheduleForm] = useState({
    booking_type: 'service',
    service_type: '',
    task_details: '',
    scheduled_date: '',
    start_time: '',
    end_time: '',
    return_date: '',
    max_capacity: 1,
    current_bookings: 0,
    is_available: true,
    sla_terms: '',
    status: 'new'
  });

  // Fetch schedules on component mount
  useEffect(() => {
    // Always fetch from API
    fetchSchedules();
    fetchFertilizerOrders();
  }, []);

  const fetchSchedules = async () => {
    try {
      // Parse user object from sessionStorage
      const userStr = sessionStorage.getItem('user');
      let finalUserId = null;
      
      if (userStr) {
        try {
          const user = JSON.parse(userStr);
          finalUserId = user.id;
        } catch (e) {
          console.error('Failed to parse user from localStorage:', e);
        }
      }
      
      if (!finalUserId) {
        console.error('User ID not found. Please log in.');
        return;
      }
      
      const response = await fetch(`${API_BASE_URL}/vendor/schedules?user_id=${finalUserId}`);
      
      if (response.ok) {
        const data = await response.json();
        setSchedules(data);
      } else {
        const errorData = await response.json().catch(() => ({ detail: response.statusText }));
        console.error('Failed to fetch schedules:', errorData.detail || response.statusText);
        // Set empty schedules on error
        setSchedules([]);
      }
    } catch (error) {
      console.error('Error fetching schedules:', error);
      // Set empty schedules on error
      setSchedules([]);
    }
  };

  const fetchFertilizerOrders = async () => {
    try {
      // Parse user object from sessionStorage to get user_id
      const userStr = sessionStorage.getItem('user');
      let userId = null;
      
      if (userStr) {
        try {
          const user = JSON.parse(userStr);
          userId = user.id;
        } catch (e) {
          console.error('Failed to parse user from localStorage:', e);
        }
      }
      
      if (!userId) {
        console.error('User ID not found. Please log in.');
        return;
      }
      
      // First, fetch vendor_id using user_id
      console.log('🔍 Fetching vendor_id for user_id:', userId);
      const vendorResponse = await fetch(`${API_BASE_URL}/nutridose_marketplace/vendor-by-user?user_id=${userId}`);
      
      if (!vendorResponse.ok) {
        const errorData = await vendorResponse.json().catch(() => ({ detail: vendorResponse.statusText }));
        console.error('Failed to fetch vendor info:', errorData.detail || vendorResponse.statusText);
        setFertilizerOrders([]);
        return;
      }
      
      const vendorData = await vendorResponse.json();
      const vendorId = vendorData.vendor_id;
      console.log('✅ Found vendor_id:', vendorId);
      
      // Now fetch orders using vendor_id
      const response = await fetch(`${API_BASE_URL}/nutridose_marketplace/vendor-orders?vendor_id=${vendorId}`);
      
      if (response.ok) {
        const data = await response.json();
        console.log('✅ Fetched fertilizer orders:', data.length, 'orders');
        setFertilizerOrders(data);
      } else {
        const errorData = await response.json().catch(() => ({ detail: response.statusText }));
        console.error('Failed to fetch fertilizer orders:', errorData.detail || response.statusText);
        setFertilizerOrders([]);
      }
    } catch (error) {
      console.error('Error fetching fertilizer orders:', error);
      setFertilizerOrders([]);
    }
  };

  const handleScheduleInputChange = React.useCallback((e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setScheduleForm(prev => ({
        ...prev,
        [name]: checked
      }));
    } else if (type === 'number') {
      setScheduleForm(prev => ({
        ...prev,
        [name]: parseInt(value) || 0
      }));
    } else {
      setScheduleForm(prev => ({
        ...prev,
        [name]: value
      }));
    }
  }, []);

  const handleScheduleSubmit = React.useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    // API mode
    try {
      // Parse user object from sessionStorage
      const userStr = sessionStorage.getItem('user');
      let finalUserId = null;
      
      if (userStr) {
        try {
          const user = JSON.parse(userStr);
          finalUserId = user.id;
        } catch (e) {
          console.error('Failed to parse user from sessionStorage:', e);
        }
      }
      
      if (!finalUserId) {
        alert('User ID not found. Please log in again.');
        return;
      }
      
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(finalUserId)) {
        alert('Invalid user ID format. Please log in again.');
        return;
      }
      
      const payload = {
        user_id: finalUserId,
        booking_type: scheduleForm.booking_type,
        service_type: scheduleForm.service_type,
        task_details: scheduleForm.task_details,
        scheduled_date: scheduleForm.scheduled_date,
        start_time: scheduleForm.start_time || null,
        end_time: scheduleForm.end_time || null,
        return_date: scheduleForm.return_date || null,
        max_capacity: scheduleForm.max_capacity,
        current_bookings: scheduleForm.current_bookings,
        is_available: scheduleForm.is_available,
        sla_terms: scheduleForm.sla_terms,
        status: scheduleForm.status
      };

      const response = await fetch(`${API_BASE_URL}/vendor/schedules`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to create schedule');
      }

      const result = await response.json();
      console.log('Schedule created:', result);
      
      alert('Schedule created successfully!');
      setIsScheduleModalOpen(false);
      setEditingScheduleId(null);
      
      setScheduleForm({
        booking_type: 'service',
        service_type: '',
        task_details: '',
        scheduled_date: '',
        start_time: '',
        end_time: '',
        return_date: '',
        max_capacity: 1,
        current_bookings: 0,
        is_available: true,
        sla_terms: '',
        status: 'new'
      });
      
      fetchSchedules();
    } catch (error) {
      console.error('Error creating schedule:', error);
      alert(`Failed to create schedule: ${error instanceof Error ? error.message : 'Please try again.'}`);
    }
  }, [scheduleForm, fetchSchedules]);

  const handleEditSchedule = (schedule: any) => {
    setScheduleForm({
      booking_type: schedule.booking_type,
      service_type: schedule.service_type,
      task_details: schedule.task_details || '',
      scheduled_date: schedule.scheduled_date,
      start_time: schedule.start_time || '',
      end_time: schedule.end_time || '',
      return_date: schedule.return_date || '',
      max_capacity: schedule.max_capacity,
      current_bookings: schedule.current_bookings,
      is_available: schedule.is_available,
      sla_terms: schedule.sla_terms || '',
      status: schedule.status
    });
    setEditingScheduleId(schedule.id);
    setIsScheduleModalOpen(true);
  };

  const handleUpdateSchedule = React.useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingScheduleId) return;

    try {
      // Parse user object from sessionStorage
      const userStr = sessionStorage.getItem('user');
      let finalUserId = null;
      
      if (userStr) {
        try {
          const user = JSON.parse(userStr);
          finalUserId = user.id;
        } catch (e) {
          console.error('Failed to parse user from sessionStorage:', e);
        }
      }
      
      if (!finalUserId) {
        alert('User ID not found. Please log in again.');
        return;
      }
      
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(finalUserId)) {
        alert('Invalid user ID format. Please log in again.');
        return;
      }
      
      const payload = {
        user_id: finalUserId,
        booking_type: scheduleForm.booking_type,
        service_type: scheduleForm.service_type,
        task_details: scheduleForm.task_details,
        scheduled_date: scheduleForm.scheduled_date,
        start_time: scheduleForm.start_time || null,
        end_time: scheduleForm.end_time || null,
        return_date: scheduleForm.return_date || null,
        max_capacity: scheduleForm.max_capacity,
        current_bookings: scheduleForm.current_bookings,
        is_available: scheduleForm.is_available,
        sla_terms: scheduleForm.sla_terms,
        status: scheduleForm.status
      };

      const response = await fetch(`${API_BASE_URL}/vendor/schedules/${editingScheduleId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to update schedule');
      }

      alert('Schedule updated successfully!');
      setIsScheduleModalOpen(false);
      setEditingScheduleId(null);
      
      setScheduleForm({
        booking_type: 'service',
        service_type: '',
        task_details: '',
        scheduled_date: '',
        start_time: '',
        end_time: '',
        return_date: '',
        max_capacity: 1,
        current_bookings: 0,
        is_available: true,
        sla_terms: '',
        status: 'new'
      });
      
      fetchSchedules();
    } catch (error) {
      console.error('Error updating schedule:', error);
      alert(`Failed to update schedule: ${error instanceof Error ? error.message : 'Please try again.'}`);
    }
  }, [editingScheduleId, scheduleForm, fetchSchedules]);

  const handleDeleteSchedule = async (scheduleId: string) => {
    if (!confirm('Are you sure you want to delete this schedule?')) return;

    try {
      const response = await fetch(`${API_BASE_URL}/vendor/schedules/${scheduleId}`, {
        method: 'DELETE'
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to delete schedule');
      }

      alert('Schedule deleted successfully!');
      fetchSchedules();
    } catch (error) {
      console.error('Error deleting schedule:', error);
      alert(`Failed to delete schedule: ${error instanceof Error ? error.message : 'Please try again.'}`);
    }
  };

  const ScheduleModal = React.useMemo(() => {
    if (!isScheduleModalOpen) return null;
    
    return (
      <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-xl shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
          <div className="p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-800">{editingScheduleId ? 'Edit' : 'Create'} Vendor Schedule</h2>
              <button 
                onClick={() => {
                  setIsScheduleModalOpen(false);
                  setEditingScheduleId(null);
                }}
                className="text-gray-500 hover:text-gray-700 text-2xl font-light"
              >
                ×
              </button>
            </div>
            
            <form onSubmit={editingScheduleId ? handleUpdateSchedule : handleScheduleSubmit} className="space-y-6">
              {/* Booking Type */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Booking Type <span className="text-red-500">*</span>
                </label>
                <select
                  name="booking_type"
                  value={scheduleForm.booking_type}
                  onChange={handleScheduleInputChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                  required
                >
                  <option value="service">Service</option>
                  <option value="delivery">Delivery</option>
                  <option value="rental">Rental</option>
                </select>
                <p className="mt-1 text-xs text-gray-500">Select the type of booking</p>
              </div>

              {/* Service Type and Status Row */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Service Type <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="service_type"
                    value={scheduleForm.service_type}
                    onChange={handleScheduleInputChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                    placeholder="e.g., Fertilizer Delivery, Equipment Rental"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Status
                  </label>
                  <select
                    name="status"
                    value={scheduleForm.status}
                    onChange={handleScheduleInputChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                  >
                    <option value="new">New</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
              </div>

              {/* Task Details */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Task Details
                </label>
                <textarea
                  name="task_details"
                  value={scheduleForm.task_details}
                  onChange={handleScheduleInputChange}
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                  placeholder="Enter detailed description of the task..."
                />
              </div>

              {/* Date and Time Fields */}
              <div className="border-t pt-4">
                <h3 className="text-md font-semibold text-gray-800 mb-4">Date & Time Information</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Scheduled Date <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="date"
                      name="scheduled_date"
                      value={scheduleForm.scheduled_date}
                      onChange={handleScheduleInputChange}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                      required
                    />
                  </div>

                  {scheduleForm.booking_type === 'rental' && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Return Date
                      </label>
                      <input
                        type="date"
                        name="return_date"
                        value={scheduleForm.return_date}
                        onChange={handleScheduleInputChange}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                      />
                      <p className="mt-1 text-xs text-gray-500">Required for equipment rental</p>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Start Time
                    </label>
                    <input
                      type="time"
                      name="start_time"
                      value={scheduleForm.start_time}
                      onChange={handleScheduleInputChange}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                    />
                    <p className="mt-1 text-xs text-gray-500">For delivery slots and rental start</p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      End Time
                    </label>
                    <input
                      type="time"
                      name="end_time"
                      value={scheduleForm.end_time}
                      onChange={handleScheduleInputChange}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                    />
                    <p className="mt-1 text-xs text-gray-500">For delivery slots and rental end</p>
                  </div>
                </div>
              </div>

              {/* Capacity Management */}
              {(scheduleForm.booking_type === 'delivery' || scheduleForm.booking_type === 'service') && (
                <div className="border-t pt-4">
                  <h3 className="text-md font-semibold text-gray-800 mb-4">Capacity Management</h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Max Capacity
                      </label>
                      <input
                        type="number"
                        name="max_capacity"
                        value={scheduleForm.max_capacity}
                        onChange={handleScheduleInputChange}
                        min="1"
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                      />
                      <p className="mt-1 text-xs text-gray-500">Max orders/bookings for this slot</p>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Current Bookings
                      </label>
                      <input
                        type="number"
                        name="current_bookings"
                        value={scheduleForm.current_bookings}
                        onChange={handleScheduleInputChange}
                        min="0"
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                        readOnly
                      />
                      <p className="mt-1 text-xs text-gray-500">Auto-calculated</p>
                    </div>

                    <div className="flex items-center">
                      <label className="flex items-center space-x-2 cursor-pointer">
                        <input
                          type="checkbox"
                          name="is_available"
                          checked={scheduleForm.is_available}
                          onChange={handleScheduleInputChange}
                          className="w-5 h-5 text-green-600 border-gray-300 rounded focus:ring-green-500"
                        />
                        <span className="text-sm font-medium text-gray-700">Available</span>
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {/* Service Terms */}
              <div className="border-t pt-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  SLA Terms
                </label>
                <textarea
                  name="sla_terms"
                  value={scheduleForm.sla_terms}
                  onChange={handleScheduleInputChange}
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                  placeholder="Enter service level agreement terms..."
                />
                <p className="mt-1 text-xs text-gray-500">Define delivery timelines, service guarantees, etc.</p>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end space-x-3 pt-4 border-t">
                <button
                  type="button"
                  onClick={() => {
                    setIsScheduleModalOpen(false);
                    setEditingScheduleId(null);
                  }}
                  className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                >
                  {editingScheduleId ? 'Update Schedule' : 'Create Schedule'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    );
  }, [isScheduleModalOpen, editingScheduleId, scheduleForm, handleScheduleInputChange, handleScheduleSubmit, handleUpdateSchedule]);

  return (
    <div className="p-6">
      {ScheduleModal}
      
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Vendor Schedules & Orders</h1>
          <p className="text-sm text-gray-500 mt-1">Manage your service schedules and fertilizer orders</p>
        </div>
        <button
          onClick={() => setIsScheduleModalOpen(true)}
          className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center gap-2"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Create Schedule
        </button>
      </div>

      {/* Fertilizer Orders Section */}
      {fertilizerOrders.length > 0 && (
        <div className="mb-8">
          <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
            </svg>
            Fertilizer Orders ({fertilizerOrders.length})
          </h2>
          <div className="bg-white rounded-xl shadow-lg overflow-hidden border border-gray-100">
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead className="bg-gradient-to-r from-green-600 to-green-500">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-white uppercase">Order ID</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-white uppercase">Customer</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-white uppercase">Products</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-white uppercase">Delivery Address</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-white uppercase">Delivery Date</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-white uppercase">Amount</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-white uppercase">Status</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-white uppercase">Payment</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-100">
                  {fertilizerOrders.map((order) => (
                    <tr key={order.order_id} className="hover:bg-green-50 transition-colors">
                      <td className="px-6 py-4 text-sm text-gray-900 font-mono">
                        {order.order_id.substring(0, 8)}...
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm font-medium text-gray-900">{order.customer_name}</div>
                        <div className="text-xs text-gray-500">{order.customer_phone}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900">
                          {order.items.map((item: any, idx: number) => (
                            <div key={idx}>
                              {item.product_name} × {item.quantity} {item.unit}
                            </div>
                          ))}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {order.delivery_address ? (
                          <div className="text-sm text-gray-700 max-w-xs">
                            <svg className="w-4 h-4 inline mr-1 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                            </svg>
                            {order.delivery_address}
                          </div>
                        ) : (
                          <span className="text-xs text-gray-400">No address</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {order.delivery_date ? (
                          <span className="font-medium text-green-700">{order.delivery_date}</span>
                        ) : (
                          <span className="text-gray-400">Not set</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm font-semibold text-gray-900">
                        ₹{order.total_amount.toFixed(2)}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-3 py-1 text-xs font-medium rounded-full ${
                          order.status === 'completed' ? 'bg-green-100 text-green-800' :
                          order.status === 'confirmed' ? 'bg-blue-100 text-blue-800' :
                          order.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                          order.status === 'cancelled' ? 'bg-red-100 text-red-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {order.status}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-3 py-1 text-xs font-medium rounded-full ${
                          order.payment_status === 'completed' ? 'bg-green-100 text-green-800' :
                          order.payment_status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                          order.payment_status === 'failed' ? 'bg-red-100 text-red-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {order.payment_status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Service Schedules Section */}
      <div>
        <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
          <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          Service Schedules ({schedules.length})
        </h2>

        {schedules.length === 0 ? (
          <div className="bg-white rounded-xl shadow-lg p-12 text-center">
            <div className="text-gray-400 mb-4">
              <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-gray-700 mb-2">No Service Schedules Yet</h3>
            <p className="text-gray-500 mb-4">Create your first schedule to manage bookings, deliveries, and rentals.</p>
            <button
              onClick={() => setIsScheduleModalOpen(true)}
              className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
            >
              Create Your First Schedule
            </button>
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-lg overflow-hidden border border-gray-100">
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead className="bg-gradient-to-r from-green-600 to-green-500">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-white uppercase">Type</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-white uppercase">Service</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-white uppercase">Date</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-white uppercase">Time</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-white uppercase">Capacity</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-white uppercase">Status</th>
                    <th className="px-6 py-4 text-right text-xs font-semibold text-white uppercase">Actions</th>
                  </tr>
                </thead>
              <tbody className="bg-white divide-y divide-gray-100">
                {schedules.map((schedule) => (
                  <tr key={schedule.id} className="hover:bg-green-50 transition-colors">
                    <td className="px-6 py-4 text-sm text-gray-900 capitalize font-medium">{schedule.booking_type}</td>
                    <td className="px-6 py-4 text-sm text-gray-900">{schedule.service_type}</td>
                    <td className="px-6 py-4 text-sm text-gray-900">{schedule.scheduled_date}</td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {schedule.start_time && schedule.end_time 
                        ? `${schedule.start_time} - ${schedule.end_time}`
                        : schedule.start_time || 'N/A'
                      }
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {schedule.current_bookings}/{schedule.max_capacity}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 text-xs font-medium rounded-full ${
                        schedule.status === 'completed' ? 'bg-green-100 text-green-800' :
                        schedule.status === 'in_progress' ? 'bg-yellow-100 text-yellow-800' :
                        schedule.status === 'confirmed' ? 'bg-blue-100 text-blue-800' :
                        schedule.status === 'cancelled' ? 'bg-red-100 text-red-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {schedule.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right space-x-3">
                      <button
                        onClick={() => handleEditSchedule(schedule)}
                        className="text-green-600 hover:text-green-800 font-medium text-sm hover:underline"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDeleteSchedule(schedule.id)}
                        className="text-red-600 hover:text-red-800 font-medium text-sm hover:underline"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
