/**
 * Deterministic Red-Flag Symptom Triage Checklist for Oncology Patients.
 * Zero AI guesswork: strictly rule-based reminders aligned with public oncology
 * safety guidance (CDC, NCI, NHS, NCCN patient education).
 *
 * SAFETY: Educational checklist only — never replaces emergency medical care
 * or calling your oncology team's 24/7 triage line.
 */

export type TriageUrgencyTier = 'emergency_er' | 'call_oncology_same_day' | 'monitor_and_log';

export interface RedFlagChecklistItem {
  id: string;
  tier: TriageUrgencyTier;
  symptom: string;
  whyItMatters: string;
  actionStep: string;
  sourceLabel: string;
  sourceUrl: string;
}

export const RED_FLAG_TRIAGE_ITEMS: RedFlagChecklistItem[] = [
  {
    id: 'fever-neutropenia',
    tier: 'emergency_er',
    symptom: 'Fever of 100.4°F (38.0°C) or higher, chills, or shaking during chemotherapy',
    whyItMatters:
      'During chemotherapy, fever can be the only early sign of a serious infection when white blood cells are low.',
    actionStep:
      'Call your oncology clinic immediately or go to the nearest emergency department. Do not wait until morning or mask a fever with medication unless your doctor specifically instructed you to.',
    sourceLabel: 'CDC — Preventing Infections in Cancer Patients',
    sourceUrl: 'https://www.cdc.gov/cancer-preventing-infections/index.html',
  },
  {
    id: 'breathing-chest-pain',
    tier: 'emergency_er',
    symptom: 'New chest pain, sudden shortness of breath, or throat tightness that does not pass',
    whyItMatters:
      'Can reflect heart, lung, blood clot, infusion reaction, or severe airway issues requiring immediate evaluation.',
    actionStep: 'Call emergency services (e.g., 911 in the U.S.) or go to emergency care right away.',
    sourceLabel: 'NCI — Nerve & Treatment Side Effects',
    sourceUrl: 'https://www.cancer.gov/about-cancer/treatment/side-effects/nerve-problems',
  },
  {
    id: 'uncontrolled-bleeding-neuro',
    tier: 'emergency_er',
    symptom: 'Uncontrolled bleeding, sudden confusion, severe new weakness, or inability to stay awake',
    whyItMatters:
      'Signals potentially urgent bleeding, clotting, infection, or neurological complications.',
    actionStep: 'Seek emergency medical evaluation immediately.',
    sourceLabel: 'NHS — Peripheral Neuropathy & Urgent Signs',
    sourceUrl: 'https://www.nhs.uk/conditions/peripheral-neuropathy/',
  },
  {
    id: 'dehydration-gi',
    tier: 'call_oncology_same_day',
    symptom: 'Unable to keep fluids down for 24 hours, persistent diarrhea, or dark urine/dizziness',
    whyItMatters:
      'Dehydration and electrolyte loss can develop rapidly during chemotherapy or radiation.',
    actionStep: 'Call your oncology nurse or triage line the same day for supportive instructions.',
    sourceLabel: 'NCCN Guidelines for Patients',
    sourceUrl: 'https://www.nccn.org/patientresources/patient-resources/guidelines-for-patients',
  },
  {
    id: 'worsening-neuropathy',
    tier: 'call_oncology_same_day',
    symptom: 'New numbness/tingling causing dropped objects, trouble buttoning clothes, or balance slips',
    whyItMatters:
      'Early reporting lets your oncology team evaluate peripheral neuropathy before symptoms become persistent.',
    actionStep: 'Call your oncology care team to discuss before your next scheduled infusion.',
    sourceLabel: 'NCI — Nerve Problems (Peripheral Neuropathy)',
    sourceUrl: 'https://www.cancer.gov/about-cancer/treatment/side-effects/nerve-problems',
  },
  {
    id: 'oxaliplatin-cold-exposure',
    tier: 'monitor_and_log',
    symptom: 'Brief finger tingling or mild jaw tightness after cold air/chilled drink (resolves quickly)',
    whyItMatters:
      'Acute cold sensitivity is commonly reported with oxaliplatin, though persistent or worsening episodes should always be discussed.',
    actionStep:
      'Warm hands gently, cover mouth/nose outdoors, switch to room-temperature drinks, and log duration and cycle day in WinterCare.',
    sourceLabel: 'Cancer Research UK — Oxaliplatin',
    sourceUrl: 'https://www.cancerresearchuk.org/about-cancer/treatment/drugs/oxaliplatin',
  },
  {
    id: 'mild-fatigue-dry-skin',
    tier: 'monitor_and_log',
    symptom: 'Mild fatigue, dry winter skin, or mild reduced appetite while still drinking fluids',
    whyItMatters:
      'Tracking daily patterns helps your team spot trends early without unnecessary stress between visits.',
    actionStep:
      'Record symptoms in WinterCare or Daily Care and include them in your next 1-Page Appointment Brief.',
    sourceLabel: 'NCCN Guidelines for Patients',
    sourceUrl: 'https://www.nccn.org/patientresources/patient-resources/guidelines-for-patients',
  },
];

export function evaluateSelectedRedFlags(selectedIds: string[]): {
  highestTier: TriageUrgencyTier | 'none';
  headline: string;
  guidance: string;
  matchedItems: RedFlagChecklistItem[];
} {
  const idSet = new Set(selectedIds);
  const matched = RED_FLAG_TRIAGE_ITEMS.filter((item) => idSet.has(item.id));

  if (matched.some((i) => i.tier === 'emergency_er')) {
    return {
      highestTier: 'emergency_er',
      headline: 'Seek Emergency / Immediate Evaluation',
      guidance:
        'You selected an emergency red-flag symptom. Contact your oncology emergency line immediately or seek emergency medical care — do not wait for this app.',
      matchedItems: matched,
    };
  }
  if (matched.some((i) => i.tier === 'call_oncology_same_day')) {
    return {
      highestTier: 'call_oncology_same_day',
      headline: 'Call Your Oncology Care Team Today',
      guidance:
        'One or more selected symptoms should be reviewed promptly by your oncology nurse or triage line before your next visit.',
      matchedItems: matched,
    };
  }
  if (matched.length > 0) {
    return {
      highestTier: 'monitor_and_log',
      headline: 'Monitor, Protect Comfort & Log for Next Visit',
      guidance:
        'No urgent red flags selected from this list. Continue logging observations and call your clinic immediately if symptoms intensify.',
      matchedItems: matched,
    };
  }
  return {
    highestTier: 'none',
    headline: 'Select any symptoms you are experiencing right now',
    guidance:
      'This checklist uses fixed public safety thresholds — never AI guesses. If you ever feel unsure or unsafe, call your care team or emergency services.',
    matchedItems: [],
  };
}
