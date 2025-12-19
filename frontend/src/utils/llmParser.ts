/**
 * Fallback parser for LLM markdown responses
 * Extracts structured data when backend hasn't parsed it yet
 */

export interface NutrientRecommendation {
  name: string;
  telugu?: string;
  current: number;
  required: number;
  deficiency: number;
  application: string;
  cost?: string;
  timing: string;
  status: 'urgent' | 'moderate' | 'low';
}

export interface FertilizerPlan {
  product_name?: string;
  application_type?: string;
  type?: string;
  application_rate?: string;
  timing?: string;
  application_timing?: string;
  application_method?: string;
  method?: string;
}

export interface ApplicationSchedule {
  week: number;
  action: string;
  status: string;
  date: string;
  type: string;
  stage: string;
  weather: string;
  notes: string;
}

/**
 * Parse nutrient recommendations from markdown text
 */
export function parseNutrientRecommendations(markdown: string): NutrientRecommendation[] {
  const recommendations: NutrientRecommendation[] = [];
  
  // 1) Try extracting explicit numeric quantities from the schedule's "Estimated Quantities" blocks
  //    Matches lines like: "Nitrogen (N): 20-30 kg/ha" (kg/ha optional)
  const quantityPattern = /\b(Nitrogen|Phosphorus|Potassium|Sulfur|Zinc)\s*(?:\((?:N|P2O5|K2O|S|Zn)\))?\s*:\s*(\d+(?:\.\d+)?)\s*(?:-|to)?\s*(\d+(?:\.\d+)?)?\s*kg(?:\/ha)?/ig;
  const requiredByName: Record<string, number> = {};
  let qMatch: RegExpExecArray | null;
  while ((qMatch = quantityPattern.exec(markdown)) !== null) {
    const label = (qMatch[1] || '').toLowerCase();
    const min = parseFloat(qMatch[2]);
    const max = qMatch[3] ? parseFloat(qMatch[3]) : min;
    const avg = (min + max) / 2;
    const norm = label.startsWith('phosphorus') ? 'Phosphorus'
               : label.startsWith('potassium') ? 'Potassium'
               : label.startsWith('sulfur') ? 'Sulfur'
               : label.startsWith('zinc') ? 'Zinc'
               : 'Nitrogen';
    requiredByName[norm] = Math.max(requiredByName[norm] || 0, avg);
  }

  const teluguMap: Record<string, string> = {
    Nitrogen: 'నైట్రోజన్',
    Phosphorus: 'భాస్వరం',
    Potassium: 'పొటాషియం',
    Sulfur: 'గంధకం',
    Zinc: 'జింక్',
  };

  for (const name of Object.keys(requiredByName)) {
    const required = requiredByName[name];
    recommendations.push({
      name,
      telugu: teluguMap[name] || '',
      current: 0,
      required,
      deficiency: required,
      application: `Apply ${name}`,
      cost: '',
      timing: 'Split application',
      status: 'moderate',
    });
  }

  if (recommendations.length > 0) {
    return recommendations;
  }

  // 2) Fallback to older format under "### 3. FERTILIZER RECOMMENDATIONS" with bold labels
  const nutrients = [
    { name: 'Nitrogen', aliases: ['nitrogen', 'n'], telugu: 'నైట్రోజన్' },
    { name: 'Phosphorus', aliases: ['phosphorus', 'p', 'p2o5'], telugu: 'భాస్వరం' },
    { name: 'Potassium', aliases: ['potassium', 'k', 'k2o'], telugu: 'పొటాషియం' },
    { name: 'Sulfur', aliases: ['sulfur', 's'], telugu: 'గంధకం' },
    { name: 'Zinc', aliases: ['zinc', 'zn'], telugu: 'జింక్' },
  ];
  
  // Extract from "### 3. FERTILIZER RECOMMENDATIONS" section
  const fertSection = markdown.match(/###\s*3\.\s*FERTILIZER RECOMMENDATIONS[\s\S]*?(?=###|$)/i);
  if (!fertSection) return recommendations;
  
  const sectionText = fertSection[0];
  
  for (const nutrient of nutrients) {
    for (const alias of nutrient.aliases) {
      const pattern = new RegExp(`\\*\\*${alias}.*?:\\*\\*\\s*(\\d+(?:\\.\\d+)?)\\s*-?\\s*(\\d+(?:\\.\\d+)?)?\\s*kg`, 'i');
      const match = sectionText.match(pattern);
      
      if (match) {
        const min = parseFloat(match[1]);
        const max = match[2] ? parseFloat(match[2]) : min;
        const avg = (min + max) / 2;
        
        recommendations.push({
          name: nutrient.name,
          telugu: nutrient.telugu,
          current: 0,
          required: avg,
          deficiency: avg,
          application: `Apply ${nutrient.name}`,
          cost: '',
          timing: 'Split application',
          status: 'moderate'
        });
        break;
      }
    }
  }
  
  return recommendations;
}

/**
 * Parse fertilizer plan from markdown
 */
export function parseFertilizerPlan(markdown: string): FertilizerPlan[] {
  const plan: FertilizerPlan[] = [];
  
  const scheduleSection = markdown.match(/###\s*2\.\s*NUTRIENT APPLICATION SCHEDULE[\s\S]*?(?=###|$)/i);
  if (!scheduleSection) return plan;
  
  const sectionText = scheduleSection[0];
  const stagePattern = /\*\s+\*\*Stage\s+(\d+):\s+(.*?)\*\*[\s\S]*?\*\s+\*\*Timing:\*\*\s+(.*?)(?=\n\s+\*|$)/gi;
  
  let match;
  while ((match = stagePattern.exec(sectionText)) !== null) {
    const stageName = match[2].trim();
    const timing = match[3].trim();
    
    plan.push({
      application_type: stageName,
      type: getApplicationType(stageName),
      timing: timing.substring(0, 200),
      application_timing: timing.substring(0, 200),
      product_name: 'Mixed fertilizer',
      application_rate: 'As per soil test',
      application_method: getMethodFromStage(stageName),
      method: getMethodFromStage(stageName)
    });
  }
  
  return plan;
}

/**
 * Parse application schedule
 */
export function parseApplicationSchedule(markdown: string, fertilizerPlan?: FertilizerPlan[]): ApplicationSchedule[] {
  const schedule: ApplicationSchedule[] = [];
  const plan = fertilizerPlan || parseFertilizerPlan(markdown);
  
  let weekCounter = 1;
  for (let i = 0; i < plan.length; i++) {
    const item = plan[i];
    schedule.push({
      week: weekCounter,
      action: item.application_type || `Application ${i + 1}`,
      status: 'scheduled',
      date: extractDateFromTiming(item.timing || ''),
      type: item.type || 'fertilizer',
      stage: item.application_type || '',
      weather: 'Monitor conditions',
      notes: item.application_method || ''
    });
    weekCounter += estimateWeeksBetween(i, plan.length);
  }
  
  return schedule;
}

/**
 * Parse cost breakdown
 */
export function parseCostBreakdown(markdown: string): { total_cost: number; breakdown: Record<string, number>; roi_estimate: number } {
  const result = {
    total_cost: 0,
    breakdown: {} as Record<string, number>,
    roi_estimate: 0
  };
  
  const costSection = markdown.match(/###\s*6\.\s*COST-BENEFIT ANALYSIS[\s\S]*?(?=###|$)/i);
  if (!costSection) return result;
  
  const sectionText = costSection[0];
  
  // Extract individual costs
  const costPattern = /\*\s+\*\*([A-Za-z\s]+)\s*\(.*?\):\*\*.*?Cost:\s*\$(\d+)\s*-\s*\$(\d+)/g;
  let match;
  let total = 0;
  
  while ((match = costPattern.exec(sectionText)) !== null) {
    const nutrient = match[1].trim();
    const minCost = parseInt(match[2]);
    const maxCost = parseInt(match[3]);
    const avgCost = (minCost + maxCost) / 2;
    result.breakdown[nutrient] = avgCost;
    total += avgCost;
  }
  
  // Extract total
  const totalMatch = sectionText.match(/Total.*?Cost.*?\$(\d+)\s*-\s*\$(\d+)/i);
  if (totalMatch) {
    const minTotal = parseInt(totalMatch[1]);
    const maxTotal = parseInt(totalMatch[2]);
    result.total_cost = (minTotal + maxTotal) / 2;
  } else {
    result.total_cost = total;
  }
  
  // Extract ROI
  const roiMatch = sectionText.match(/ROI.*?(\d+)%/i);
  if (roiMatch) {
    result.roi_estimate = parseFloat(roiMatch[1]);
  }
  
  return result;
}

// Helper functions
function getApplicationType(stageName: string): string {
  const lower = stageName.toLowerCase();
  if (lower.includes('basal') || lower.includes('pre-plant')) return 'basal';
  if (lower.includes('foliar')) return 'foliar';
  return 'top-dress';
}

function getMethodFromStage(stageName: string): string {
  const lower = stageName.toLowerCase();
  if (lower.includes('foliar')) return 'Foliar spray';
  if (lower.includes('basal')) return 'Broadcast and incorporate';
  return 'Broadcast into water';
}

function extractDateFromTiming(timing: string): string {
  const dayMatch = timing.match(/(\d+)-?(\d+)?\s*(?:DAT|DAS|days)/i);
  if (dayMatch) {
    return `Day ${dayMatch[1]}`;
  }
  return 'As scheduled';
}

function estimateWeeksBetween(index: number, total: number): number {
  if (index === 0) return 3;
  if (index < total - 1) return 3;
  return 4;
}
