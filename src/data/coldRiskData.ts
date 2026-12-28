/**
 * Winter Cold-Exposure Risk Check helper.
 * Pairs user-entered outdoor temperature / exposure details with verified
 * oxaliplatin cold-sensitivity and peripheral neuropathy precautions.
 */

export type ColdRiskLevel = 'low' | 'moderate' | 'high';

export interface ColdRiskAssessment {
  level: ColdRiskLevel;
  headline: string;
  checklist: string[];
  disclaimer: string;
}

export function evaluateWinterColdRisk(params: {
  tempCelsius: number;
  windy: boolean;
  onOxaliplatinOrPlatinum: boolean;
  recentInfusionWithin5Days: boolean;
  hasExistingNeuropathy: boolean;
}): ColdRiskAssessment {
  const { tempCelsius, windy, onOxaliplatinOrPlatinum, recentInfusionWithin5Days, hasExistingNeuropathy } = params;
  const safeTemp = Number.isFinite(tempCelsius) ? tempCelsius : 10;

  let score = 0;
  if (safeTemp <= 0) score += 3;
  else if (safeTemp <= 8) score += 2;
  else if (safeTemp <= 15) score += 1;
  if (windy) score += 1;
  if (onOxaliplatinOrPlatinum) score += 2;
  if (recentInfusionWithin5Days) score += 2;
  if (hasExistingNeuropathy) score += 1;

  if (score >= 6) {
    return {
      level: 'high',
      headline: 'High Cold-Sensitivity Precaution Window',
      checklist: [
        'Cover nose and mouth with a soft wool scarf or neck gaiter before stepping outside so inhaled air warms first.',
        'Wear insulated gloves and warm non-slip boots; avoid touching bare metal handles or frozen items.',
        'Choose room-temperature or warm drinks rather than chilled beverages.',
        'Pre-warm car interiors briefly and keep outdoor trips short if tingling starts.',
      ],
      disclaimer:
        'Educational comfort & safety reminder based on public oxaliplatin/neuropathy guidance — not a clinical risk prediction.',
    };
  }
  if (score >= 3) {
    return {
      level: 'moderate',
      headline: 'Moderate Cold-Precaution Reminder',
      checklist: [
        'Pack light insulated gloves for cool surfaces, refrigerators, or windy errands.',
        'Test warm tap water with an unaffected area (like an elbow) if fingers feel numb.',
        'Log any brief tingling or jaw tightness in WinterCare to discuss with your team.',
      ],
      disclaimer:
        'Educational comfort & safety reminder — contact your oncology clinic if cold-triggered symptoms linger or worsen.',
    };
  }
  return {
    level: 'low',
    headline: 'Standard Comfort & Balance Precautions',
    checklist: [
      'Continue keeping hands and feet comfortable around cold drinks, tile floors, or freezers.',
      'Check wet walkways carefully if you experience any numbness or balance changes.',
    ],
    disclaimer:
      'Educational reminder only — individual cold sensitivity varies across cycles.',
  };
}
