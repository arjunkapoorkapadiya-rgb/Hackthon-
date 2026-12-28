/**
 * CURA WinterCare — Treatment-aware winter oncology safety education,
 * neuropathy-aware precautions, and structured symptom logging utilities.
 *
 * SAFETY GUARDRAILS:
 * - Educational guidance only; never diagnoses, alters medications, or replaces oncology triage.
 * - Patient-logged observations never assert causation automatically.
 * - Care-team instructions entered by the user stay strictly separated from official education.
 */

import { getClinicalReferenceById, ClinicalReferenceEntry } from './clinicalReferences.ts';

export interface WinterCareGuidanceItem {
  id: string;
  category: 'cold_sensitivity' | 'neuropathy_safety' | 'escalation';
  title: string;
  treatmentContext: string;
  keyPoints: string[];
  whatThisDoesNotDo: string;
  source: ClinicalReferenceEntry;
}

export const WINTERCARE_GUIDANCE_ITEMS: WinterCareGuidanceItem[] = [
  {
    id: 'oxaliplatin-cold-dysesthesia',
    category: 'cold_sensitivity',
    title: 'Oxaliplatin & Acute Cold Sensitivity',
    treatmentContext: 'Common with oxaliplatin-based regimens (e.g., FOLFOX, CAPOX) during and for several days after infusion',
    keyPoints: [
      'Brief contact with cold air, chilled drinks, frozen foods, or cold surfaces can trigger tingling, pins-and-needles, or brief jaw/throat tightness.',
      'Cover your nose and mouth with a soft scarf or neck gaiter outdoors so cold air warms before reaching your throat.',
      'Drink room-temperature or warm liquids and keep insulated gloves near the refrigerator or freezer.',
      'Let cold tap water warm briefly before washing hands, and warm up cars before winter travel.',
    ],
    whatThisDoesNotDo:
      'Does not predict whether symptoms will occur for you or justify changing your chemotherapy schedule without your oncologist.',
    source: getClinicalReferenceById('cruk-oxaliplatin')!,
  },
  {
    id: 'neuropathy-winter-safety',
    category: 'neuropathy_safety',
    title: 'Peripheral Neuropathy & Winter Injury Prevention',
    treatmentContext: 'Relevant for platinum agents, taxanes, and other therapies linked to chemotherapy-induced peripheral neuropathy (CIPN)',
    keyPoints: [
      'Numbness or reduced temperature sensing can mask burns or frostbite—test bath or faucet water with an unaffected area (like an elbow) or thermometer.',
      'Wear warm, well-fitting, non-slip boots and cushioned wool socks to reduce slip/fall risk on icy or wet surfaces.',
      'Avoid placing very hot heating pads or boiling-water bottles directly against numb fingers or toes.',
      'Track any new difficulty buttoning clothing, picking up small objects, or maintaining balance to share at your next clinic visit.',
    ],
    whatThisDoesNotDo:
      'Does not diagnose nerve damage or replace a neurological exam or clinician-directed dose review.',
    source: getClinicalReferenceById('nhs-peripheral-neuropathy')!,
  },
  {
    id: 'neuropathy-reporting-escalation',
    category: 'escalation',
    title: 'When to Contact Your Oncology Care Team or Seek Urgent Care',
    treatmentContext: 'Applies across all systemic oncology therapies during winter months',
    keyPoints: [
      'Contact your oncology nurse or clinic if numbness, tingling, or cold-triggered pain persists longer between cycles or interferes with daily tasks.',
      'Seek urgent medical evaluation for severe throat/breathing difficulty that does not settle quickly, fever/chills during chemotherapy, chest pain, severe bleeding, or sudden falls/weakness.',
      'Never stop, pause, or change prescribed cancer medicines on your own—only your treating oncology team can adjust therapy safely.',
    ],
    whatThisDoesNotDo:
      'Does not triage emergencies automatically or replace calling your oncology clinic’s 24/7 line or local emergency services.',
    source: getClinicalReferenceById('nci-nerve-problems')!,
  },
];

export const WINTER_SYMPTOM_TYPES = [
  'Hand/finger tingling or pins-and-needles',
  'Foot/toe numbness or cold pain',
  'Throat or jaw tightness with cold air/drink',
  'Reduced grip or fine-motor difficulty',
  'Balance difficulty on cold/icy surfaces',
  'Skin dryness, cracking, or cold discomfort',
  'Other winter-related symptom',
] as const;

export type WinterSymptomSeverity = 'mild' | 'moderate' | 'severe';

export interface WinterSymptomLogEntry {
  id: string;
  recordedAt: string; // ISO date/time string
  symptomType: string;
  severity: WinterSymptomSeverity;
  duration: string;
  cycleDay: string;
  possibleColdExposure: string;
  notes: string;
  entryOrigin: 'patient_reported_observation';
}

export interface CareTeamInstructionNote {
  id: string;
  addedAt: string;
  clinicianOrTeam: string;
  instructionText: string;
  entryOrigin: 'patient_entered_care_team_instruction';
}

export const WINTERCARE_STORAGE_KEY_LOGS = 'cura_wintercare_logs_optin_v1';
export const WINTERCARE_STORAGE_KEY_INSTRUCTIONS = 'cura_wintercare_instructions_optin_v1';

/**
 * Formats patient-logged winter symptoms into a neutral, non-diagnostic summary
 * ready to copy or share with an oncology care team. Explicitly avoids claiming causation.
 */
export function buildShareableWinterCareSummary(params: {
  logs: WinterSymptomLogEntry[];
  careTeamInstructions: CareTeamInstructionNote[];
  cancerType?: string;
  currentMedication?: string;
}): string {
  const { logs, careTeamInstructions, cancerType, currentMedication } = params;
  const headerLines = [
    'CURA WinterCare — Patient-Logged Symptom Summary',
    `Generated: ${new Date().toISOString().slice(0, 10)}`,
    cancerType ? `Context (patient-entered): ${cancerType}` : null,
    currentMedication ? `Therapy (patient-entered): ${currentMedication}` : null,
    'Note: These are patient-reported observations for care-team discussion. This summary does not establish medical causation or provide a diagnosis.',
  ].filter(Boolean);

  const instructionLines =
    careTeamInstructions.length > 0
      ? [
          '',
          'MY CARE-TEAM INSTRUCTIONS (Patient-Entered):',
          ...careTeamInstructions.slice(0, 10).map(
            (item, idx) =>
              `${idx + 1}. [${item.clinicianOrTeam || 'Care Team'}] ${item.instructionText} (recorded ${item.addedAt.slice(0, 10)})`
          ),
        ]
      : [];

  const logLines =
    logs.length > 0
      ? [
          '',
          'LOGGED WINTER SYMPTOM OBSERVATIONS:',
          ...logs.slice(0, 30).map((log, idx) => {
            const parts = [
              `${idx + 1}. ${log.recordedAt.replace('T', ' ').slice(0, 16)} — ${log.symptomType} (${log.severity})`,
              log.duration ? `Duration: ${log.duration}` : null,
              log.cycleDay ? `Cycle day: ${log.cycleDay}` : null,
              log.possibleColdExposure ? `Possible cold exposure: ${log.possibleColdExposure}` : null,
              log.notes ? `Notes: ${log.notes}` : null,
            ].filter(Boolean);
            return parts.join(' | ');
          }),
        ]
      : ['', 'No winter symptom observations logged yet.'];

  return [...headerLines, ...instructionLines, ...logLines].join('\n');
}
