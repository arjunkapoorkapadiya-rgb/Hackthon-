export interface DrugInteractionResult {
  safetyTier: 'SAFE TO COMBINE' | 'DOSE ADJUSTMENT REQUIRED' | 'CONTRAINDICATED — AVOID';
  oneLineSummary: string;
  metabolicMechanism: string;
  exactClinicalAction: string;
  safeAlternative: string;
}

export interface SymptomTriageItem {
  id: string;
  title: string;
  commonRegimens: string;
  levels: {
    [key: number]: {
      urgencyBadge: string;
      urgencyTone: 'emerald' | 'amber' | 'rose';
      headlineAction: string;
      atHomeProtocol: string;
      clinicalReliefMed: string;
    };
  };
}

export interface CyclePhaseItem {
  id: string;
  dayRange: string;
  phaseTitle: string;
  energyPercent: number;
  immuneStatus: string;
  patientTip: string;
  nutritionFocus: string;
  caregiverTasks: string[];
}

export interface TrialAndGrantMatch {
  id: string;
  biomarkerTag: string;
  trialIdentifier: string;
  trialTitle: string;
  mechanismSummary: string;
  responseBenchmark: string;
  financialGrantProgram: string;
  estimatedPatientCopay: string;
}

export const ONCOLOGY_DRUG_LIST = [
  'Osimertinib (Tagrisso 80mg)',
  'Venetoclax (Venclexta 400mg)',
  '5-Fluorouracil / Capecitabine',
  'Irinotecan (FOLFIRINOX)',
  'Lorlatinib (Lorbrena 100mg)',
  'Tamoxifen (20mg Daily)',
];

export const CO_MED_OR_GENE_LIST = [
  'Posaconazole / Voriconazole',
  'St. John’s Wort / Rifampin',
  'Grapefruit / Seville Orange',
  'DPYD c.2846A>T Gene Variant',
  'UGT1A1 *28/*28 Gene Variant',
  'Paroxetine / Fluoxetine (SSRI)',
  'Acetaminophen (Tylenol)',
];

export const INSTANT_INTERACTION_MATRIX: Record<string, DrugInteractionResult> = {
  'Venetoclax (Venclexta 400mg)__Posaconazole / Voriconazole': {
    safetyTier: 'DOSE ADJUSTMENT REQUIRED',
    oneLineSummary: 'Posaconazole blocks Venetoclax breakdown, raising blood levels 4-fold.',
    metabolicMechanism: 'Strong CYP3A4 enzyme inhibition slows hepatic clearance of Venetoclax.',
    exactClinicalAction: 'Reduce Venetoclax dose by 75% (from 400 mg down to 70–100 mg once daily).',
    safeAlternative: 'Use standard 400 mg Venetoclax only if switched to an echinocandin (Micafungin).',
  },
  '5-Fluorouracil / Capecitabine__DPYD c.2846A>T Gene Variant': {
    safetyTier: 'DOSE ADJUSTMENT REQUIRED',
    oneLineSummary: 'Heterozygous DPYD slows 5-FU clearance by 50%, risking severe toxicity at full dose.',
    metabolicMechanism: 'Reduced dihydropyrimidine dehydrogenase (DPD) liver enzyme activity.',
    exactClinicalAction: 'Mandatory 50% reduction in Cycle 1 starting dose of 5-FU or Capecitabine (CPIC Guideline).',
    safeAlternative: 'If homozygous DPD-deficient, avoid 5-FU completely; use Uridine Triacetate as emergency antidote.',
  },
  'Irinotecan (FOLFIRINOX)__UGT1A1 *28/*28 Gene Variant': {
    safetyTier: 'DOSE ADJUSTMENT REQUIRED',
    oneLineSummary: 'UGT1A1 *28/*28 homozygosity impairs clearance of active SN-38 metabolite.',
    metabolicMechanism: 'Reduced hepatic glucuronidation of SN-38 into inactive SN-38G.',
    exactClinicalAction: 'Reduce Irinotecan starting dose by 30% and confirm Total Bilirubin < 1.5x ULN.',
    safeAlternative: 'Administer prophylactic G-CSF (Pegfilgrastim) and keep Loperamide/Atropine on hand.',
  },
  'Osimertinib (Tagrisso 80mg)__St. John’s Wort / Rifampin': {
    safetyTier: 'CONTRAINDICATED — AVOID',
    oneLineSummary: 'St. John’s Wort and Rifampin strip Osimertinib from the bloodstream by >75%.',
    metabolicMechanism: 'Potent CYP3A4 induction accelerates breakdown of Osimertinib before it reaches tumor cells.',
    exactClinicalAction: 'Discontinue St. John’s Wort immediately; never combine with strong CYP3A4 inducers.',
    safeAlternative: 'Use non-CYP3A4 mood support (Escitalopram or Sertraline after ECG QTc check).',
  },
  'Lorlatinib (Lorbrena 100mg)__St. John’s Wort / Rifampin': {
    safetyTier: 'CONTRAINDICATED — AVOID',
    oneLineSummary: 'Combining Lorlatinib with strong CYP3A inducers triggers severe acute liver injury.',
    metabolicMechanism: 'Rapid hepatotoxic reactive metabolite formation in 83% of healthy volunteers within 3 days.',
    exactClinicalAction: 'Stop CYP3A inducer at least 3 plasma half-lives (10–14 days) before starting Lorlatinib.',
    safeAlternative: 'Use non-interacting antibiotics/supplements and Rosuvastatin for Lorlatinib lipid control.',
  },
  'Tamoxifen (20mg Daily)__Paroxetine / Fluoxetine (SSRI)': {
    safetyTier: 'CONTRAINDICATED — AVOID',
    oneLineSummary: 'Paroxetine and Fluoxetine block Tamoxifen conversion into its active cancer-fighting form.',
    metabolicMechanism: 'Potent CYP2D6 inhibition prevents conversion of Tamoxifen to active Endoxifen.',
    exactClinicalAction: 'Switch antidepressant away from strong CYP2D6 inhibitors while on Tamoxifen.',
    safeAlternative: 'Venlafaxine (Effexor), Escitalopram (Lexapro), or Citalopram do not block CYP2D6.',
  },
};

export function LookupInstantInteraction(drug: string, coMed: string): DrugInteractionResult {
  const exactKey = `${drug}__${coMed}`;
  if (INSTANT_INTERACTION_MATRIX[exactKey]) {
    return INSTANT_INTERACTION_MATRIX[exactKey];
  }
  if (coMed.includes('Acetaminophen')) {
    return {
      safetyTier: 'SAFE TO COMBINE',
      oneLineSummary: `Standard Acetaminophen (up to 2,000 mg/day) does not interfere with ${drug}.`,
      metabolicMechanism: 'Cleared primarily via hepatic sulfation/glucuronidation without CYP3A4 competition.',
      exactClinicalAction: 'Check temperature BEFORE taking Acetaminophen so it does not mask a neutropenic fever.',
      safeAlternative: 'Safe preferred analgesic over NSAIDs (Ibuprofen/Naproxen) which affect platelets and kidneys.',
    };
  }
  if (coMed.includes('Grapefruit')) {
    return {
      safetyTier: 'CONTRAINDICATED — AVOID',
      oneLineSummary: `Grapefruit furanocoumarins block intestinal CYP3A4, spiking ${drug} toxicity.`,
      metabolicMechanism: 'Irreversible inactivation of small-bowel CYP3A4 and P-gp efflux pumps for up to 72 hours.',
      exactClinicalAction: 'Avoid grapefruit juice, pomelos, and Seville oranges throughout oral targeted therapy.',
      safeAlternative: 'Sweet Valencia oranges, lemons, berries, and apples are 100% safe.',
    };
  }
  if (coMed.includes('St. John')) {
    return {
      safetyTier: 'CONTRAINDICATED — AVOID',
      oneLineSummary: `St. John’s Wort accelerates liver clearance and lowers ${drug} efficacy.`,
      metabolicMechanism: 'Strong PXR-mediated induction of CYP3A4 and P-glycoprotein.',
      exactClinicalAction: 'Stop St. John’s Wort immediately to protect anti-cancer drug levels.',
      safeAlternative: 'Discuss non-interacting supportive care options with your oncology pharmacist.',
    };
  }
  return {
    safetyTier: 'DOSE ADJUSTMENT REQUIRED',
    oneLineSummary: `Monitor enzyme and organ clearance when pairing ${drug} with ${coMed}.`,
    metabolicMechanism: 'Overlapping hepatic CYP3A4 or pharmacogenomic clearance pathway.',
    exactClinicalAction: 'Verify baseline hepatic panel, QTcF interval, and CPIC genotype dosing rules.',
    safeAlternative: 'Click "Run Live AI Interaction Check" below for a custom molecular breakdown.',
  };
}

export const SYMPTOM_TRIAGE_ITEMS: SymptomTriageItem[] = [
  {
    id: 'fever-neutropenia',
    title: 'Fever / Chills (≥ 100.4°F / 38.0°C)',
    commonRegimens: 'FOLFOX, FOLFIRINOX, 7+3 AML, AC-T, Docetaxel, Venetoclax',
    levels: {
      1: {
        urgencyBadge: 'Check Temp & Call Clinic Today',
        urgencyTone: 'amber',
        headlineAction: 'Do NOT take Tylenol or Ibuprofen before calling—it can mask a neutropenic fever.',
        atHomeProtocol: 'Recheck oral temperature in 30 minutes and log your last infusion date.',
        clinicalReliefMed: 'Hold antipyretics until oncology triage confirms your Absolute Neutrophil Count (ANC).',
      },
      2: {
        urgencyBadge: 'Call 24/7 Oncology Triage Within 1 Hour',
        urgencyTone: 'rose',
        headlineAction: 'Any fever ≥ 100.4°F (38.0°C) during chemotherapy requires an urgent blood count & blood cultures.',
        atHomeProtocol: 'Prepare your medication list and have your caregiver ready to drive you in.',
        clinicalReliefMed: 'Empiric IV Cefepime or Piperacillin-Tazobactam within 60 minutes if ANC < 500/uL.',
      },
      3: {
        urgencyBadge: 'URGENT EMERGENCY — Go to ER Now',
        urgencyTone: 'rose',
        headlineAction: 'Fever with shaking chills, dizziness, or fast heart rate is a medical emergency.',
        atHomeProtocol: 'Tell the ER triage desk immediately: "I am on active cancer therapy with a fever."',
        clinicalReliefMed: 'Immediate sepsis protocol, STAT CBC with differential, and broad-spectrum IV antibiotics.',
      },
    },
  },
  {
    id: 'cold-neuropathy',
    title: 'Cold Sensitivity & Tingling Fingers',
    commonRegimens: 'Oxaliplatin (mFOLFOX6 / FOLFIRINOX), Paclitaxel, Bortezomib',
    levels: {
      1: {
        urgencyBadge: 'Expected Oxaliplatin Effect — Manage at Home',
        urgencyTone: 'emerald',
        headlineAction: 'Drink room-temperature or warm liquids only for 5 days after infusion.',
        atHomeProtocol: 'Wear gloves when reaching into the refrigerator or freezer; breathe through a warm scarf outdoors.',
        clinicalReliefMed: 'Warm herbal tea and gentle hand warming; resolves between cycles.',
      },
      2: {
        urgencyBadge: 'Notify Oncologist Before Next Cycle',
        urgencyTone: 'amber',
        headlineAction: 'Numbness lasting >14 days or trouble buttoning shirts signals cumulative neuropathy.',
        atHomeProtocol: 'Test fine-motor grip (buttoning a shirt or picking up a coin) and note duration.',
        clinicalReliefMed: 'Duloxetine (Cymbalta 30->60 mg) and a 20% Oxaliplatin/Taxane dose reduction or "STOP-and-GO" pause.',
      },
      3: {
        urgencyBadge: 'Call Triage Today',
        urgencyTone: 'rose',
        headlineAction: 'Difficulty walking, foot drop, or throat spasm feeling requires prompt dose modification.',
        atHomeProtocol: 'Sip warm water slowly; throat tightness from cold drinks is a harmless sensory reflex (laryngospasm mimic) that fades in minutes.',
        clinicalReliefMed: 'Hold neurotoxic agent and transition to 5-FU/Leucovorin maintenance.',
      },
    },
  },
  {
    id: 'dry-cough-ild',
    title: 'New Dry Cough or Shortness of Breath',
    commonRegimens: 'Enhertu (T-DXd), Osimertinib, Pembrolizumab / Nivolumab',
    levels: {
      1: {
        urgencyBadge: 'Prompt CT Check Required',
        urgencyTone: 'amber',
        headlineAction: 'Report even a mild new dry cough when on Enhertu (T-DXd), Osimertinib, or Immunotherapy.',
        atHomeProtocol: 'Check home pulse oximeter (SpO2) at rest and after walking across the room.',
        clinicalReliefMed: 'High-resolution Chest CT to screen for early Grade 1 pneumonitis/ILD.',
      },
      2: {
        urgencyBadge: 'Call Oncology Team Today',
        urgencyTone: 'rose',
        headlineAction: 'Hold current targeted/ADC dose until drug-induced pneumonitis is ruled out.',
        atHomeProtocol: 'Rest upright and monitor oxygen saturation.',
        clinicalReliefMed: 'Immediate systemic Prednisone (1 mg/kg/day) completely reverses early ILD.',
      },
      3: {
        urgencyBadge: 'URGENT — Immediate Medical Evaluation',
        urgencyTone: 'rose',
        headlineAction: 'Shortness of breath at rest or SpO2 < 92% requires immediate hospital evaluation.',
        atHomeProtocol: 'Go to the nearest emergency department and bring your immunotherapy/ADC wallet card.',
        clinicalReliefMed: 'High-dose IV Methylprednisolone (1–2 mg/kg/day) and oxygen support.',
      },
    },
  },
  {
    id: 'chemo-nausea',
    title: 'Nausea Waves or Reduced Appetite',
    commonRegimens: 'Cisplatin, AC, FOLFIRINOX, Zolbetuximab, T-DXd',
    levels: {
      1: {
        urgencyBadge: 'Take Scheduled Rescue Meds Now',
        urgencyTone: 'emerald',
        headlineAction: 'Take your rescue anti-nausea tablet at the very first hint of queasiness—do not wait.',
        atHomeProtocol: 'Small sips of ginger tea or electrolyte water every 15 minutes; avoid strong kitchen odors.',
        clinicalReliefMed: 'Ondansetron (Zofran 8 mg) or Olanzapine (5 mg at bedtime).',
      },
      2: {
        urgencyBadge: 'Alternate Anti-Nausea Pathways',
        urgencyTone: 'amber',
        headlineAction: 'Alternate two different classes of anti-nausea pills every 4–6 hours.',
        atHomeProtocol: 'Keep head elevated 30 degrees after eating bland dry toast or crackers.',
        clinicalReliefMed: 'Add Olanzapine 5–10 mg PO QHS + Prochlorperazine (Compazine) between Zofran doses.',
      },
      3: {
        urgencyBadge: 'Call Clinic for IV Hydration Today',
        urgencyTone: 'rose',
        headlineAction: 'Inability to keep fluids down for >24 hours requires outpatient IV fluids & IV antiemetics.',
        atHomeProtocol: 'Check for dark urine or dizziness when standing.',
        clinicalReliefMed: 'Outpatient 1L Normal Saline + IV Palonosetron / Fosaprepitant.',
      },
    },
  },
];

export const CYCLE_ENERGY_PHASES: CyclePhaseItem[] = [
  {
    id: 'phase-1',
    dayRange: 'Days 1–2',
    phaseTitle: 'Infusion & Steroid Boost Window',
    energyPercent: 78,
    immuneStatus: 'Normal White Blood Counts',
    patientTip: 'Pre-medication steroids (Dexamethasone) often give a temporary burst of energy—pace yourself and hydrate early.',
    nutritionFocus: '8–10 glasses of room-temperature electrolyte water to flush kidneys.',
    caregiverTasks: [
      'Pick up scheduled Day 2–4 anti-nausea prescriptions (Olanzapine / Zofran)',
      'Set out room-temperature water bottles beside the bed',
      'Prepare light, low-odor protein meals',
    ],
  },
  {
    id: 'phase-2',
    dayRange: 'Days 3–6',
    phaseTitle: 'Steroid Wear-Off & Deep Rest Window',
    energyPercent: 40,
    immuneStatus: 'White Counts Beginning to Dip',
    patientTip: 'As infusion steroids leave your system on Day 3–4, a sudden fatigue wave is normal. Protect two 45-minute naps daily.',
    nutritionFocus: 'Warm bone broth, ginger tea, oatmeal, and easy-to-digest smoothies.',
    caregiverTasks: [
      'Handle all household calls and visitor boundaries so patient can rest',
      'Administer Day 4 Pegfilgrastim (Neulasta) + Claritin 10mg for bone-ache prevention',
      'Log morning and evening oral temperature',
    ],
  },
  {
    id: 'phase-3',
    dayRange: 'Days 7–11',
    phaseTitle: 'Nadir (Lowest Immune Count Window)',
    energyPercent: 52,
    immuneStatus: 'Nadir Window — Protect Against Infection',
    patientTip: 'Your neutrophils are at their lowest point (nadir) right now. Avoid crowded indoor spaces, raw sushi/deli meats, and anyone with a cold.',
    nutritionFocus: 'Fully cooked warm meals, washed peeled fruits, and high-protein soups.',
    caregiverTasks: [
      'Sanitize high-touch surfaces and enforce strict handwashing for family',
      'Watch closely for any temperature ≥ 100.4°F (38.0°C)',
      'Rinse with warm baking-soda + salt water 4x/day to prevent mouth sores',
    ],
  },
  {
    id: 'phase-4',
    dayRange: 'Days 12–21',
    phaseTitle: 'Marrow Recovery & Peak Energy Window',
    energyPercent: 92,
    immuneStatus: 'Blood Counts Rebounding Strongly',
    patientTip: 'Taste buds and stamina rebound here! Best week to schedule family outings, walks, and favorite meals before the next cycle.',
    nutritionFocus: 'Mediterranean protein-rich meals to rebuild muscle and hemoglobin.',
    caregiverTasks: [
      'Schedule pre-cycle blood draw 24–48 hours before next infusion',
      'Enjoy a favorite low-stress outdoor activity together',
      'Review checked questions in the Cura Report Decoder for your oncologist',
    ],
  },
];

export const TRIAL_AND_GRANT_MATCHES: TrialAndGrantMatch[] = [
  {
    id: 'match-egfr',
    biomarkerTag: 'EGFR Exon 19 / L858R',
    trialIdentifier: 'FLAURA2 / MARIPOSA-2 (NCT04035486)',
    trialTitle: 'CNS-Active 3rd-Gen EGFR Inhibition + Bispecific EGFR-MET Blockade',
    mechanismSummary: 'Targets primary EGFR driver while preventing MET amplification and C797S clonal resistance.',
    responseBenchmark: '83% Overall Response · 91% Brain Metastasis Response',
    financialGrantProgram: 'AstraZeneca AZ&Me + PAN Foundation NSCLC Copay Grant',
    estimatedPatientCopay: '$0 / month commercial copay card or full foundation grant coverage',
  },
  {
    id: 'match-brca',
    biomarkerTag: 'BRCA1 / BRCA2 / HRD+',
    trialIdentifier: 'POLO / OlympiA / TALAPRO-2 (NCT03395197)',
    trialTitle: 'Synthetic Lethal PARP1/2 Trapping & Next-Gen Selective PARP1 Inhibition (Saruparib)',
    mechanismSummary: 'Locks PARP1 onto DNA replication forks in BRCA-deficient cells, triggering selective tumor collapse.',
    responseBenchmark: '65–74% Platinum + PARP Disease Control · 48% Recurrence Reduction',
    financialGrantProgram: 'Access360 + HealthWell Foundation Oncology Fund',
    estimatedPatientCopay: '$0 / month with biomarker-verified assistance',
  },
  {
    id: 'match-kras',
    biomarkerTag: 'KRAS G12D / G12C',
    trialIdentifier: 'RMC-6236 Pan-RAS(ON) / MRTX1133 (NCT05379985)',
    trialTitle: 'First-in-Class KRAS G12D Non-Covalent & Tri-Complex RAS(ON) Inhibitors',
    mechanismSummary: 'Directly silences active GTP-bound KRAS G12D in pancreatic, colorectal, and lung tumors.',
    responseBenchmark: 'Breakthrough objective tumor regressions in pre-treated PDAC & CRC',
    financialGrantProgram: 'Lazarex Cancer Foundation Travel & Trial Reimbursement Grant',
    estimatedPatientCopay: '100% trial drug covered + travel/lodging reimbursement',
  },
  {
    id: 'match-her2',
    biomarkerTag: 'HER2-Low (IHC 1+ / 2+) & HER2+',
    trialIdentifier: 'DESTINY-Breast06 / PanTumor02 (NCT04494425)',
    trialTitle: 'Trastuzumab Deruxtecan (T-DXd) Bystander-Effect Antibody-Drug Conjugate',
    mechanismSummary: 'Delivers membrane-permeable topoisomerase I payload across low-expressing HER2 tumors.',
    responseBenchmark: '57–79% Objective Response Rate across Breast, Gastric & Pan-Tumor',
    financialGrantProgram: 'Enhertu4U + Patient Advocate Foundation Co-Pay Relief',
    estimatedPatientCopay: '$0 out-of-pocket infusion copay support',
  },
];
