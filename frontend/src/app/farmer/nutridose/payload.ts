import type { AnalysisPayload } from './types';

interface PayloadContext {
  selectedCrop?: string;
  selectedVariety?: string;
  targetYield?: number;
  soilAnalysis?: any;
  currentNutrients?: any;
  farmContext?: any;
  userPreferences?: any;
  deficiencies?: string[];
  growthStage?: string;
  weatherForecast?: any[];
  currentStage?: string;
  plantingDate?: string;
  areaHectares?: number;
  irrigationMethod?: string;
  previousCrop?: string;
  cropshieldAnalysis?: any;
  cropshieldSummary?: any;
}

// Builds a payload from dynamic sources (overrides and context) without crop- or region-specific hardcoding.
export const getDefaultPayload = (
  overrides?: Partial<AnalysisPayload>,
  context?: PayloadContext
): AnalysisPayload => {
  // Merge helper: apply only defined (non-undefined/null) values from override
  const mergeDefined = <T extends Record<string, any>>(base: T, override?: Partial<T>): T => {
    const result: T = { ...(base as any) };
    if (override && typeof override === 'object') {
      for (const [k, v] of Object.entries(override)) {
        if (v !== undefined && v !== null) {
          (result as any)[k] = v;
        }
      }
    }
    return result;
  };

  // Derive crop species/variety from overrides or context; avoid hardcoded crop types
  const species = (overrides?.crop_info as any)?.species
    || context?.selectedCrop?.toString().toLowerCase()
    || '';
  const variety = (overrides?.crop_info as any)?.variety
    || context?.selectedVariety;

  // Yield can come from overrides, context or a light heuristic per crop (kept generic and editable)
  const contextYield = context?.targetYield ? Number(context.targetYield) : NaN;
  const targetYield = (overrides?.crop_info as any)?.target_yield
    ?? (!Number.isNaN(contextYield) && contextYield > 0 ? contextYield : undefined)
    ?? undefined;

  // Prefer dynamic user-provided data from overrides or context; fall back to minimal shapes (no domain constants)
  const storedSoil = (overrides?.soil_analysis as any) || context?.soilAnalysis || {};
  const storedNutrients = (overrides?.current_nutrients as any) || context?.currentNutrients || {};
  const storedFarm = (overrides?.farm_context as any) || context?.farmContext || {};
  const storedPrefs = (overrides?.user_preferences as any) || context?.userPreferences || {};
  const storedDeficiencies = overrides?.deficiencies || context?.deficiencies || [];
  const storedGrowthStage = overrides?.growth_stage || context?.growthStage || 'unspecified';
  const storedWeather = overrides?.weather_forecast || context?.weatherForecast || [];

  // Build base without hardcoded agronomy numbers; rely on provided/context inputs
  // Read CropShield persisted outputs (LLM-derived) from context
  const csAnalysis = context?.cropshieldAnalysis;
  const csSummary = context?.cropshieldSummary;
  const csDetection = (csAnalysis as any)?.detection || (csAnalysis as any)?.classification || undefined;
  const csGuidance = (csAnalysis as any)?.guidance?.parsed || undefined;

  const base: AnalysisPayload = {
    soil_analysis: {
      // ...dynamic/optional fields filled from storedSoil
      ...(storedSoil as any),
    } as any,
    crop_info: {
      species,
      variety: variety as any,
      current_stage: (overrides?.crop_info as any)?.current_stage || context?.currentStage || 'unspecified',
      target_yield: targetYield,
      planting_date: (overrides?.crop_info as any)?.planting_date || context?.plantingDate,
      area_acres: (overrides?.crop_info as any)?.area_acres ?? context?.areaHectares ?? (storedFarm as any)?.farm_size_hectares,
    },
    current_nutrients: {
      ...(storedNutrients as any),
    } as any,
    deficiencies: storedDeficiencies as any,
    growth_stage: storedGrowthStage,
    target_yield: targetYield,
    farm_context: {
      ...(storedFarm as any),
      // Add farm-level properties
      irrigation_method: (overrides?.crop_info as any)?.irrigation_method || context?.irrigationMethod || (storedFarm as any)?.irrigation_type,
      previous_crop: (overrides?.crop_info as any)?.previous_crop || context?.previousCrop || 'unspecified',
      // CropShield bridge (read-only context, no derivation)
      // Only add CropShield fields if they have actual values (not undefined)
      ...(csDetection && {
        cropshield_detection: csDetection,
        diagnosed_issue: csDetection.diagnosis || csSummary?.predicted_class,
        diagnosed_category: csDetection.category,
        diagnosed_confidence: typeof csDetection.confidence === 'number' ? csDetection.confidence : csSummary?.confidence,
        diagnosed_severity_score: typeof csDetection.severity === 'number' ? csDetection.severity : undefined,
      }),
      ...(csGuidance && {
        cropshield_guidance: csGuidance,
        recommended_buffer_zone: csGuidance.buffer_zone,
        recommended_safety_period: csGuidance.safety_period_preharvest,
      }),
      // If we only have summary but no detection, still add basic info
      ...(!csDetection && csSummary && {
        diagnosed_issue: csSummary.predicted_class,
        diagnosed_confidence: csSummary.confidence,
      }),
    } as any,
    user_preferences: {
      ...(storedPrefs as any),
    } as any,
    weather_forecast: Array.isArray(storedWeather) ? storedWeather as any : [],
  };

  // Final shallow merge with explicit nested merges where applicable
  const merged: AnalysisPayload = {
    ...base,
    // Avoid top-level overwrite of nested objects with undefined by not spreading overrides first
    soil_analysis: mergeDefined(base.soil_analysis as any, overrides?.soil_analysis as any) as any,
    crop_info: mergeDefined(base.crop_info as any, overrides?.crop_info as any) as any,
    current_nutrients: mergeDefined(base.current_nutrients as any, overrides?.current_nutrients as any) as any,
    farm_context: mergeDefined(base.farm_context as any, overrides?.farm_context as any) as any,
    user_preferences: mergeDefined(base.user_preferences as any, overrides?.user_preferences as any) as any,
    weather_forecast: (overrides?.weather_forecast && Array.isArray(overrides.weather_forecast))
      ? overrides.weather_forecast as any
      : base.weather_forecast,
    deficiencies: (overrides?.deficiencies && Array.isArray(overrides.deficiencies))
      ? overrides.deficiencies
      : base.deficiencies,
    growth_stage: (overrides?.growth_stage as any) || base.growth_stage,
    target_yield: (overrides?.target_yield as any) || base.target_yield,
  };
  return merged;
};