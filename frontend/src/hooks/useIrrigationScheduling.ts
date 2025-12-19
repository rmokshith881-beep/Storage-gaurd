// Irrigation Scheduling Hook
import { useState, useEffect, useCallback } from 'react';
import type {
  IrrigationEvent,
  ETData,
  SoilMoistureData,
  CropStageData,
  WaterUsageData,
  CreateScheduleRequest,
  UpdateScheduleRequest
} from '@/lib/irrigation-scheduling-api';
import {
  fetchIrrigationSchedules,
  fetchETData,
  fetchSoilMoisture,
  fetchCropStage,
  fetchWaterUsage,
  createIrrigationSchedule,
  updateIrrigationSchedule
} from '@/lib/irrigation-scheduling-api';

interface LoadingState {
  schedule: boolean;
  et: boolean;
  soilMoisture: boolean;
  cropStage: boolean;
  waterUsage: boolean;
}

interface ErrorState {
  schedule: Error | null;
  et: Error | null;
  soilMoisture: Error | null;
  cropStage: Error | null;
  waterUsage: Error | null;
}

export function useIrrigationScheduling(fieldId: string) {
  const [schedule, setSchedule] = useState<IrrigationEvent[]>([]);
  const [etData, setEtData] = useState<ETData | null>(null);
  const [soilMoisture, setSoilMoisture] = useState<SoilMoistureData[]>([]);
  const [cropStage, setCropStage] = useState<CropStageData | null>(null);
  const [waterUsage, setWaterUsage] = useState<WaterUsageData | null>(null);
  
  const [loading, setLoading] = useState<LoadingState>({
    schedule: true,
    et: true,
    soilMoisture: true,
    cropStage: true,
    waterUsage: true
  });

  const [error, setError] = useState<ErrorState>({
    schedule: null,
    et: null,
    soilMoisture: null,
    cropStage: null,
    waterUsage: null
  });

  // Fetch irrigation schedules
  const loadSchedules = useCallback(async () => {
    if (!fieldId) return;
    
    setLoading(prev => ({ ...prev, schedule: true }));
    setError(prev => ({ ...prev, schedule: null }));
    
    try {
      const data = await fetchIrrigationSchedules(fieldId);
      setSchedule(data);
    } catch (err) {
      setError(prev => ({ ...prev, schedule: err as Error }));
    } finally {
      setLoading(prev => ({ ...prev, schedule: false }));
    }
  }, [fieldId]);

  // Fetch ET data
  const loadETData = useCallback(async () => {
    if (!fieldId) return;
    
    setLoading(prev => ({ ...prev, et: true }));
    setError(prev => ({ ...prev, et: null }));
    
    try {
      const data = await fetchETData(fieldId);
      setEtData(data);
    } catch (err) {
      setError(prev => ({ ...prev, et: err as Error }));
    } finally {
      setLoading(prev => ({ ...prev, et: false }));
    }
  }, [fieldId]);

  // Fetch soil moisture
  const loadSoilMoisture = useCallback(async () => {
    if (!fieldId) return;
    
    setLoading(prev => ({ ...prev, soilMoisture: true }));
    setError(prev => ({ ...prev, soilMoisture: null }));
    
    try {
      const data = await fetchSoilMoisture(fieldId);
      setSoilMoisture(data);
    } catch (err) {
      setError(prev => ({ ...prev, soilMoisture: err as Error }));
    } finally {
      setLoading(prev => ({ ...prev, soilMoisture: false }));
    }
  }, [fieldId]);

  // Fetch crop stage
  const loadCropStage = useCallback(async () => {
    if (!fieldId) return;
    
    setLoading(prev => ({ ...prev, cropStage: true }));
    setError(prev => ({ ...prev, cropStage: null }));
    
    try {
      const data = await fetchCropStage(fieldId);
      setCropStage(data);
    } catch (err) {
      setError(prev => ({ ...prev, cropStage: err as Error }));
    } finally {
      setLoading(prev => ({ ...prev, cropStage: false }));
    }
  }, [fieldId]);

  // Fetch water usage
  const loadWaterUsage = useCallback(async () => {
    if (!fieldId) return;
    
    setLoading(prev => ({ ...prev, waterUsage: true }));
    setError(prev => ({ ...prev, waterUsage: null }));
    
    try {
      const data = await fetchWaterUsage(fieldId);
      setWaterUsage(data);
    } catch (err) {
      setError(prev => ({ ...prev, waterUsage: err as Error }));
    } finally {
      setLoading(prev => ({ ...prev, waterUsage: false }));
    }
  }, [fieldId]);

  // Create new schedule
  const createSchedule = useCallback(async (data: CreateScheduleRequest) => {
    try {
      const newSchedule = await createIrrigationSchedule(data);
      setSchedule(prev => [...prev, newSchedule]);
      return newSchedule;
    } catch (err) {
      setError(prev => ({ ...prev, schedule: err as Error }));
      throw err;
    }
  }, []);

  // Update existing schedule
  const updateSchedule = useCallback(async (scheduleId: string, data: UpdateScheduleRequest) => {
    try {
      const updatedSchedule = await updateIrrigationSchedule(scheduleId, data);
      setSchedule(prev => 
        prev.map(s => s.id === scheduleId ? updatedSchedule : s)
      );
      return updatedSchedule;
    } catch (err) {
      setError(prev => ({ ...prev, schedule: err as Error }));
      throw err;
    }
  }, []);

  // Refresh all data
  const refreshSchedule = useCallback(async (fieldId: string) => {
    await Promise.all([
      loadSchedules(),
      loadETData(),
      loadSoilMoisture(),
      loadCropStage(),
      loadWaterUsage()
    ]);
  }, [loadSchedules, loadETData, loadSoilMoisture, loadCropStage, loadWaterUsage]);

  // Load data on mount and when fieldId changes
  useEffect(() => {
    if (fieldId) {
      loadSchedules();
      loadETData();
      loadSoilMoisture();
      loadCropStage();
      loadWaterUsage();
    }
  }, [fieldId, loadSchedules, loadETData, loadSoilMoisture, loadCropStage, loadWaterUsage]);

  return {
    schedule,
    etData,
    soilMoisture,
    cropStage,
    waterUsage,
    loading,
    error,
    createSchedule,
    updateSchedule,
    refreshSchedule
  };
}
