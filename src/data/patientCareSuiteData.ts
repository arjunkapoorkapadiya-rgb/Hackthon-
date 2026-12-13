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
    oneLineSummary: 'Posaconazole slows Venetoclax breakdown, raising blood exposure substantially.',
    metabolicMechanism: 'Strong CYP3A4 enzyme inhibition slows hepatic clearance of Venetoclax.',
    exactClinicalAction: 'Discuss the FDA-labeled ~75% Venetoclax dose reduction with your oncologist and pharmacist before combining.',
    safeAlternative: 'Your care team may alternatively evaluate a non-CYP3A4 antifungal (such as an echinocandin) when clinically appropriate.',
  },
  '5-Fluorouracil / Capecitabine__DPYD c.2846A>T Gene Variant': {
    safetyTier: 'DOSE ADJUSTMENT REQUIRED',
    oneLineSummary: 'Heterozygous DPYD slows 5-FU clearance by ~50%, raising toxicity risk at standard full doses.',
    metabolicMechanism: 'Reduced dihydropyrimidine dehydrogenase (DPD) liver enzyme activity.',
    exactClinicalAction: 'Review CPIC guideline recommendations for a ~50% Cycle 1 starting dose reduction with your oncology pharmacist.',
    safeAlternative: 'Confirm genotype status with your oncologist prior to Cycle 1; never alter prescribed chemotherapy doses independently.',
  },
  'Irinotecan (FOLFIRINOX)__UGT1A1 *28/*28 Gene Variant': {
    safetyTier: 'DOSE ADJUSTMENT REQUIRED',
    oneLineSummary: 'UGT1A1 *28/*28 homozygosity impairs clearance of the active SN-38 metabolite.',
    metabolicMechanism: 'Reduced hepatic glucuronidation of SN-38 into inactive SN-38G.',
    exactClinicalAction: 'Ask your oncologist whether a starting dose reduction and baseline bilirubin review are recommended.',
    safeAlternative: 'Your oncology team may discuss supportive growth factor and anti-diarrheal protocols alongside dosing.',
  },
  'Osimertinib (Tagrisso 80mg)__St. John’s Wort / Rifampin': {
    safetyTier: 'CONTRAINDICATED — AVOID',
    oneLineSummary: 'St. John’s Wort and Rifampin can sharply reduce Osimertinib blood levels.',
    metabolicMechanism: 'Potent CYP3A4 induction accelerates breakdown of Osimertinib before it reaches tumor cells.',
    exactClinicalAction: 'Flag any St. John’s Wort or strong CYP3A4 inducer to your oncology pharmacist promptly—do not combine without review.',
    safeAlternative: 'Ask your clinician about non-CYP3A4-inducing mood or infection alternatives (with QTc monitoring if relevant).',
  },
  'Lorlatinib (Lorbrena 100mg)__St. John’s Wort / Rifampin': {
    safetyTier: 'CONTRAINDICATED — AVOID',
    oneLineSummary: 'Combining Lorlatinib with strong CYP3A inducers carries a documented risk of serious liver injury.',
    metabolicMechanism: 'Strong CYP3A induction was associated with severe transaminase elevations in clinical pharmacology studies.',
    exactClinicalAction: 'Review all supplements and antibiotics with your oncology pharmacist; labeling specifies a washout period before Lorlatinib.',
    safeAlternative: 'Ask your oncology team about non-inducing alternatives and baseline liver/lipid monitoring.',
  },
  'Tamoxifen (20mg Daily)__Paroxetine / Fluoxetine (SSRI)': {
    safetyTier: 'CONTRAINDICATED — AVOID',
    oneLineSummary: 'Paroxetine and Fluoxetine can block conversion of Tamoxifen into its active form.',
    metabolicMechanism: 'Potent CYP2D6 inhibition lowers conversion of Tamoxifen to active Endoxifen.',
    exactClinicalAction: 'Ask your prescribing clinician and pharmacist before making any antidepressant changes while taking Tamoxifen.',
    safeAlternative: 'Clinicians often discuss lower-CYP2D6-inhibiting options such as venlafaxine or citalopram/escitalopram.',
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
      oneLineSummary: `St. John’s Wort can accelerate liver clearance and lower ${drug} blood levels.`,
      metabolicMechanism: 'Strong PXR-mediated induction of CYP3A4 and P-glycoprotein.',
      exactClinicalAction: 'Tell your oncology pharmacist promptly if you take St. John’s Wort so they can advise safe next steps.',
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
        headlineAction: 'Contact your oncology team today before your next dose so they can evaluate for drug-induced pneumonitis/ILD.',
        atHomeProtocol: 'Rest upright, check pulse oximetry if available, and keep your treatment wallet card handy.',
        clinicalReliefMed: 'Clinicians commonly evaluate chest imaging and prompt systemic corticosteroids if early ILD is suspected.',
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

export interface NutritionRemedyItem {
  id: string;
  struggleTitle: string;
  commonTriggers: string;
  whyItHappens: string;
  instantKitchenFixes: string[];
  bestCalmingFoods: string[];
  foodsToPause: string[];
}

export const ONCOLOGY_NUTRITION_REMEDIES: NutritionRemedyItem[] = [
  {
    id: 'metallic-taste',
    struggleTitle: 'Metallic or "Cardboard" Taste in Mouth (Dysgeusia)',
    commonTriggers: 'Cisplatin, Carboplatin, Oxaliplatin, Cyclophosphamide, Taxanes',
    whyItHappens: 'Platinum and taxane medicines temporarily stun fast-dividing taste bud receptor cells on the tongue.',
    instantKitchenFixes: [
      'Switch immediately from metal forks/spoons to bamboo, wood, or BPA-free plastic utensils.',
      'Rinse mouth with 1/2 tsp baking soda + 1/4 tsp salt in warm water 15 minutes before meals to reset taste buds.',
      'Add a squeeze of fresh lemon, lime, or a drop of maple syrup to balance bitter/metallic notes (skip citrus if mouth sores are present).',
    ],
    bestCalmingFoods: [
      'Chilled Greek yogurt parfaits with honey & soft berries',
      'Eggs scrambled with olive oil and mild herbs (rosemary/basil)',
      'Smooth hummus, avocado toast, and creamy Mashed potatoes',
    ],
    foodsToPause: [
      'Canned foods stored in uncoated metal tins',
      'Red meat (beef/steak often tastes strongly metallic; swap for poultry, tofu, or white fish)',
    ],
  },
  {
    id: 'mouth-sores-mucositis',
    struggleTitle: 'Tender Gums or Mouth Sores (Oral Mucositis)',
    commonTriggers: '5-Fluorouracil (5-FU), Capecitabine, Everolimus, Methotrexate, Doxorubicin',
    whyItHappens: 'Oral lining cells renew every 5–7 days; targeted & chemo drugs temporarily thin the protective mucosal layer.',
    instantKitchenFixes: [
      'Swish and spit warm baking-soda + salt water 4 to 6 times daily after every snack.',
      'Ask your oncologist for Dexamethasone alcohol-free swish-and-spit solution (SWISH trial reduces Everolimus/chemo sores by >80%) or "Magic Mouthwash".',
      'Use an ultra-soft baby toothbrush and alcohol-free toothpaste (Biotène).',
    ],
    bestCalmingFoods: [
      'Silky bone-broth or butternut squash soup served lukewarm',
      'Banana-oat-protein smoothies sipped without a straw',
      'Custard, pudding, cottage cheese, and soft scrambled eggs',
    ],
    foodsToPause: [
      'Crunchy chips, crusty bread, pretzels, and raw hard vegetables',
      'Acidic tomatoes, orange juice, vinegar dressings, and spicy chili/pepper',
    ],
  },
  {
    id: 'nausea-odor-sensitivity',
    struggleTitle: 'Strong Kitchen Odors Triggering Nausea Waves',
    commonTriggers: 'AC-T, Cisplatin, FOLFIRINOX, Enhertu (T-DXd), Olaparib',
    whyItHappens: 'Hot food steam releases volatile aroma compounds that stimulate the vagal nausea reflex.',
    instantKitchenFixes: [
      'Serve meals chilled or at room temperature—cold foods release 80% fewer smell molecules than hot foods.',
      'Eat 5 to 6 tiny snack portions throughout the day so your stomach is never completely empty or overly full.',
      'Sip fresh ginger-infused water or chew crystallized ginger 20 minutes before meals.',
    ],
    bestCalmingFoods: [
      'Chilled overnight oats with almond butter and sliced banana',
      'Cold poached chicken salad or chilled tofu cubes with mild sesame',
      'Dry sourdough toast, salted crackers, and clear apple-electrolyte ice pops',
    ],
    foodsToPause: [
      'Greasy fried foods, heavy cream sauces, and sizzling garlic/onion fumes',
      'Lying flat within 45 minutes after eating',
    ],
  },
  {
    id: 'neutropenic-food-safety',
    struggleTitle: 'Low White Blood Count (Neutropenic) Safe-Food Rules',
    commonTriggers: 'Days 7–12 post-infusion (Nadir Window) on any myelosuppressive regimen',
    whyItHappens: 'When Absolute Neutrophil Count (ANC) dips below 1,000/µL, your gut lining needs extra protection from foodborne bacteria.',
    instantKitchenFixes: [
      'Cook all meats, poultry, fish, and eggs thoroughly (no runny yolks or rare steak during nadir week).',
      'Wash all fresh fruit under running water and peel apples, peaches, or cucumbers.',
      'Choose single-serve pasteurized yogurt and freshly cooked meals over restaurant salad bars.',
    ],
    bestCalmingFoods: [
      'Freshly simmered chicken noodle or lentil soup (steaming hot, then cooled to comfort)',
      'Baked salmon with steamed white rice and cooked carrots',
      'Pasteurized whey or plant-protein shakes blended with peeled banana',
    ],
    foodsToPause: [
      'Raw sushi, oysters, unpasteurized cheeses, and cold deli-counter meats',
      'Unwashed raw sprouts, buffet trays, and raw honey',
    ],
  },
];

export interface BiomarkerDataPoint {
  dateLabel: string;
  value: number;
  clinicalEventNote?: string;
}

export interface BiomarkerTrendAnalysis {
  id: string;
  markerName: string;
  unit: string;
  normalReference: string;
  normalUpperLimit?: number;
  dataPoints: BiomarkerDataPoint[];
  trendStatusBadge: string;
  trendTone: 'emerald' | 'amber' | 'blue';
  calmPlainEnglishTakeaway: string;
  clinicalInterpretation: string;
  recommendedNextStep: string;
}

export const PRESET_BIOMARKER_TRENDS: BiomarkerTrendAnalysis[] = [
  {
    id: 'trend-cea-lung',
    markerName: 'CEA (Carcinoembryonic Antigen — EGFR+ Lung)',
    unit: 'ng/mL',
    normalReference: '0.0 – 3.0 ng/mL',
    normalUpperLimit: 3.0,
    dataPoints: [
      {
        dateLabel: 'Baseline (Day 0)',
        value: 42.8,
        clinicalEventNote: 'Pre-treatment baseline before starting Osimertinib 80mg QD',
      },
      {
        dateLabel: 'Week 2',
        value: 29.5,
        clinicalEventNote: 'Early 31% reduction; cough already improving',
      },
      {
        dateLabel: 'Week 4',
        value: 18.4,
        clinicalEventNote: '57% reduction from baseline; Cycle 2 labs normal',
      },
      {
        dateLabel: 'Week 8',
        value: 6.2,
        clinicalEventNote: '85% reduction; CT shows 62% primary tumor shrinkage',
      },
      {
        dateLabel: 'Week 12',
        value: 2.4,
        clinicalEventNote: '94% drop — Normalized below 3.0 ng/mL reference threshold!',
      },
      {
        dateLabel: 'Week 16',
        value: 1.8,
        clinicalEventNote: 'Sustained deep molecular & radiographic remission',
      },
    ],
    trendStatusBadge: 'STRONG TREATMENT RESPONSE — NORMALIZED (1.8 ng/mL)',
    trendTone: 'emerald',
    calmPlainEnglishTakeaway:
      'In this synthetic example, CEA declined by 96% into the typical reference range (1.8 ng/mL), a pattern clinicians review alongside follow-up scans.',
    clinicalInterpretation:
      'A log-linear decline from 42.8 to 1.8 ng/mL (<3.0 ng/mL ULN) over 16 weeks is an encouraging biochemical pattern that oncologists interpret alongside radiographic imaging.',
    recommendedNextStep:
      'Review this lab trend with your oncologist alongside scheduled CT imaging before making any changes to therapy.',
  },
  {
    id: 'trend-ca199-flare',
    markerName: 'CA 19-9 (Pancreatic / Biliary — Early Cycle 1 Flare then Drop)',
    unit: 'U/mL',
    normalReference: '0 – 37 U/mL',
    normalUpperLimit: 37,
    dataPoints: [
      {
        dateLabel: 'Baseline (Day 0)',
        value: 1480,
        clinicalEventNote: 'Post-biliary stent baseline prior to Cycle 1 mFOLFIRINOX',
      },
      {
        dateLabel: 'Day 14 (Cycle 1)',
        value: 1710,
        clinicalEventNote: 'Transient early marker rise (+15%) seen in some Cycle 1 tumor-lysis flares',
      },
      {
        dateLabel: 'Week 4 (Cycle 2)',
        value: 980,
        clinicalEventNote: 'Clear downward turn (-34% below baseline)',
      },
      {
        dateLabel: 'Week 8 (Cycle 4)',
        value: 410,
        clinicalEventNote: '72% reduction; abdominal pain improved',
      },
      {
        dateLabel: 'Week 12 (Cycle 6)',
        value: 145,
        clinicalEventNote: '90% reduction from baseline in synthetic example',
      },
      {
        dateLabel: 'Week 16 (Cycle 8)',
        value: 34,
        clinicalEventNote: 'Within <37 U/mL reference range — discuss maintenance options with team',
      },
    ],
    trendStatusBadge: 'SYNTHETIC EXAMPLE: EARLY FLARE PATTERN -> 98% DECLINE',
    trendTone: 'blue',
    calmPlainEnglishTakeaway:
      'In this synthetic example, an early Day 14 bump was followed by a 98% drop—a known "biochemical flare" pattern worth discussing with your oncologist.',
    clinicalInterpretation:
      'A transient 10–25% rise in CA 19-9 during the first 2–3 weeks of chemotherapy can occasionally occur from acute antigen release ("biochemical flare"), so clinicians interpret early values in context with subsequent trends and imaging.',
    recommendedNextStep:
      'Discuss any early lab fluctuation with your oncologist and review follow-up imaging before drawing conclusions from a single reading.',
  },
  {
    id: 'trend-ca125-kelim',
    markerName: 'CA-125 (Ovarian KELIM Chemosensitivity Example)',
    unit: 'U/mL',
    normalReference: '< 35 U/mL',
    normalUpperLimit: 35,
    dataPoints: [
      {
        dateLabel: 'Pre-Chemo',
        value: 890,
        clinicalEventNote: 'Diagnostic baseline prior to systemic therapy',
      },
      {
        dateLabel: 'Cycle 1 (Day 21)',
        value: 310,
        clinicalEventNote: 'Rapid 65% drop after Cycle 1',
      },
      {
        dateLabel: 'Cycle 2 (Day 42)',
        value: 88,
        clinicalEventNote: '90% reduction; favorable KELIM kinetic slope example',
      },
      {
        dateLabel: 'Cycle 3 (Day 63)',
        value: 24,
        clinicalEventNote: 'Below 35 U/mL reference threshold prior to interval evaluation',
      },
      {
        dateLabel: 'Post-Op Cycle 4',
        value: 11,
        clinicalEventNote: 'Sustained low value in synthetic reference series',
      },
    ],
    trendStatusBadge: 'SYNTHETIC EXAMPLE: FAVORABLE CA-125 KINETIC DECLINE',
    trendTone: 'emerald',
    calmPlainEnglishTakeaway:
      'In this synthetic example, CA-125 fell steeply into the reference range (24 U/mL) by Cycle 3—a kinetic pattern oncologists evaluate alongside scans.',
    clinicalInterpretation:
      'Rapid early CA-125 clearance (modeled by the published KELIM elimination rate constant during the first 100 days) is studied in oncology as a supportive indicator of chemosensitivity alongside imaging and pathology.',
    recommendedNextStep:
      'Review serial CA-125 kinetics, imaging, and any BRCA/HRD testing with your gynecologic oncology team.',
  },
];

export type SupportedLanguageCode = 'en' | 'es' | 'hi' | 'zh' | 'ar' | 'fr';

export interface LanguageOption {
  code: SupportedLanguageCode;
  label: string;
  speechLang: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'en', label: 'English', speechLang: 'en-US' },
  { code: 'es', label: 'Español', speechLang: 'es-ES' },
  { code: 'hi', label: 'हिन्दी (Hindi)', speechLang: 'hi-IN' },
  { code: 'zh', label: '中文 (Mandarin)', speechLang: 'zh-CN' },
  { code: 'ar', label: 'العربية (Arabic)', speechLang: 'ar-SA' },
  { code: 'fr', label: 'Français', speechLang: 'fr-FR' },
];

export interface TranslatedReportCards {
  headlineSummary: string;
  calmNarrativeOverview: string;
  treatmentMatchTitle: string;
  treatmentMatchExplanation: string;
  stageReassurance: string;
  question1: string;
  question2: string;
}

export const MULTILINGUAL_PRESET_TRANSLATIONS: Record<
  SupportedLanguageCode,
  Record<string, TranslatedReportCards>
> = {
  en: {},
  es: {
    'report-colon-resection': {
      headlineSummary:
        'Su cirugía extirpó el tumor por completo — y su prueba genética encontró un ajuste de dosis del 50% para mantenerlo seguro.',
      calmNarrativeOverview:
        'Los bordes quirúrgicos están 100% limpios (R0). Debido a que usted porta la variante genética DPYD, comenzar la quimioterapia preventiva al 50% de la dosis lo protege de efectos secundarios sin perder eficacia.',
      treatmentMatchTitle: '3 meses de tratamiento preventivo suave con Capecitabina al 50% de dosis.',
      treatmentMatchExplanation:
        'Su hígado procesa el 5-FU a la mitad de velocidad, por lo que media dosis le brinda exactamente la protección completa.',
      stageReassurance: 'El tumor fue extirpado con bordes limpios; el tratamiento corto elimina cualquier célula microscópica.',
      question1: '¿Podemos comenzar mi Capecitabina con la reducción segura del 50% por mi gen DPYD?',
      question2: '¿Soy candidato para el plan corto de 3 meses (4 ciclos) para proteger mis nervios?',
    },
    'report-nsclc-pathology': {
      headlineSummary:
        'Respire tranquilo: Este tipo de pulmón tiene un interruptor EGFR que responde a una pastilla diaria suave.',
      calmNarrativeOverview:
        'Debido a que sus células tienen el interruptor EGFR Exón 19, una tableta dirigida diaria (Osimertinib) apaga la señal de crecimiento sin quimioterapia tradicional fuerte.',
      treatmentMatchTitle: 'Osimertinib (Tagrisso) — 1 tableta diaria en casa.',
      treatmentMatchExplanation: 'El objetivo más sensible y tratable en el cuidado pulmonar moderno.',
      stageReassurance: 'El 91% de las lesiones responden directamente a la tableta diaria.',
      question1: '¿Cuándo puedo comenzar la tableta diaria de Osimertinib?',
      question2: '¿Puede la pastilla diaria tratar los pequeños puntos sin necesitar radiación?',
    },
    'report-breast-biopsy': {
      headlineSummary:
        'Buenas noticias en su informe: Sus células son 92% sensibles a hormonas, lo que le brinda opciones de pastillas suaves y muy eficaces.',
      calmNarrativeOverview:
        'Sus células dependen del estrógeno para crecer. Bloquear ese estrógeno con una pastilla diaria más un bloqueador del ciclo celular detiene el crecimiento suavemente.',
      treatmentMatchTitle: 'Letrozol + Ribociclib (tabletas dirigidas diarias en casa).',
      treatmentMatchExplanation: 'Corta el suministro de combustible hormonal sin caída severa del cabello.',
      stageReassurance: 'Localizado en mama y ganglio axilar — altamente tratable y curable.',
      question1: '¿Puedo usar tabletas bloqueadoras de hormonas más Ribociclib como tratamiento principal?',
      question2: '¿Qué significa mi estado HER2-Bajo si necesitamos otra opción en el futuro?',
    },
  },
  hi: {
    'report-colon-resection': {
      headlineSummary:
        'आपकी सर्जरी ने ट्यूमर को पूरी तरह से हटा दिया है — और आपके जीन टेस्ट ने आपकी सुरक्षा के लिए 50% खुराक समायोजन ढूंढ लिया है।',
      calmNarrativeOverview:
        'सर्जरी के किनारे 100% साफ (R0) हैं। क्योंकि आपमें DPYD जीन वेरिएंट है, इसलिए 50% खुराक पर निवारक दवा शुरू करना आपको बिना किसी नुकसान के पूरी सुरक्षा देता है।',
      treatmentMatchTitle: '50% सुरक्षित कैपेसिटाबिन खुराक के साथ 3 महीने की हल्की निवारक देखभाल।',
      treatmentMatchExplanation:
        'आपका लिवर इस दवा को आधी गति से प्रोसेस करता है, इसलिए आधी खुराक आपको पूरा लाभ और सुरक्षा देती है।',
      stageReassurance: 'ट्यूमर पूरी तरह निकल चुका है; यह छोटा कोर्स बची हुई सूक्ष्म कोशिकाओं को साफ करता है।',
      question1: 'क्या हम मेरे DPYD जीन के अनुसार 50% सुरक्षित खुराक पर दवा शुरू कर सकते हैं?',
      question2: 'क्या मैं नसों की सुरक्षा के लिए 3 महीने (4 साइकिल) के छोटे कोर्स के लिए उपयुक्त हूँ?',
    },
    'report-nsclc-pathology': {
      headlineSummary:
        'गहरी सांस लें: इस फेफड़े के प्रकार में एक विशेष EGFR स्विच है जो रोज़ाना की एक सरल गोली से ठीक होता है।',
      calmNarrativeOverview:
        'क्योंकि आपकी कोशिकाओं में EGFR Exon 19 स्विच है, इसलिए घर पर ली जाने वाली एक लक्षित गोली (Osimertinib) बिना कठिन कीमोथेरेपी के बीमारी को नियंत्रित करती है।',
      treatmentMatchTitle: 'ओसिमर्टिनिब (Tagrisso) — घर पर रोज़ाना 1 गोली।',
      treatmentMatchExplanation: 'फेफड़ों की देखभाल में सबसे तेज़ी से प्रतिक्रिया देने वाला लक्ष्य।',
      stageReassurance: '91% हिस्से सीधे इस दैनिक लक्षित गोली पर सकारात्मक प्रतिक्रिया देते हैं।',
      question1: 'मैं रोज़ाना की ओसिमर्टिनिब टैबलेट कब शुरू कर सकता हूँ?',
      question2: 'क्या यह दैनिक गोली बिना रेडिएशन के पूरे शरीर में काम कर सकती है?',
    },
    'report-breast-biopsy': {
      headlineSummary:
        'आपकी रिपोर्ट में अच्छी खबर: आपकी कोशिकाएं 92% हार्मोन-संवेदनशील हैं, जिससे आपको सरल और अत्यधिक प्रभावी गोलियों का विकल्प मिलता है।',
      calmNarrativeOverview:
        'आपकी कोशिकाएं बढ़ने के लिए एस्ट्रोजन पर निर्भर करती हैं। रोज़ाना की गोली से उस हार्मोन को रोकना कोशिकाओं की वृद्धि को कोमलता से रोक देता है।',
      treatmentMatchTitle: 'लेट्रोज़ोल + रिबोसिक्लिब (घर पर ली जाने वाली दैनिक गोलियां)।',
      treatmentMatchExplanation: 'बिना कठोर दुष्प्रभावों के कोशिकाओं का ईंधन रोक देती है।',
      stageReassurance: 'यह पूरी तरह से इलाज योग्य और ठीक होने योग्य स्थिति में है।',
      question1: 'क्या मैं मुख्य उपचार के रूप में हार्मोन-ब्लॉकिंग टैबलेट और रिबोसिक्लिब ले सकती हूँ?',
      question2: 'भविष्य के विकल्पों के लिए मेरे HER2-Low परिणाम का क्या अर्थ है?',
    },
  },
  zh: {
    'report-colon-resection': {
      headlineSummary:
        '您的手术已完全切除肿瘤——基因检测还发现了一项重要的50%剂量调整方案，以确保您的安全。',
      calmNarrativeOverview:
        '手术切缘100%干净（R0）。由于您携带DPYD基因变异，将预防性化疗起始剂量减半（50%）既能提供完整疗效，又能避免严重副作用。',
      treatmentMatchTitle: '3个月温和预防疗程（卡培他滨50%安全起始剂量）。',
      treatmentMatchExplanation: '您的肝脏代谢氟尿嘧啶的速度是常人的一半，因此半量即可达到理想的治疗浓度。',
      stageReassurance: '肿瘤已彻底切除，短期预防用药仅用于清除微小的残留细胞。',
      question1: '我们是否可以根据CPIC指南，以50%的安全剂量开始使用卡培他滨？',
      question2: '我是否适合采用3个月（4个周期）的短疗程方案以减少手脚麻木？',
    },
    'report-nsclc-pathology': {
      headlineSummary:
        '请深呼吸放轻松：这种肺部类型带有特定的EGFR开关，每天在家服用一片温和的靶向药即可有效控制。',
      calmNarrativeOverview:
        '因为您的细胞带有EGFR 19号外显子突变，每日口服一片奥希替尼（Tagrisso）就能精准关闭肿瘤生长信号，无需传统高强度化疗。',
      treatmentMatchTitle: '奥希替尼 (Osimertinib / Tagrisso) — 每日在家口服1片。',
      treatmentMatchExplanation: '这是肺部精准医疗中反应率最高、最温和的靶点。',
      stageReassurance: '91%的病灶对这种每日口服靶向药有直接反应。',
      question1: '我什么时候可以开始服用每日一次的奥希替尼片剂？',
      question2: '这种靶向药能否直接控制微小病灶而无需脑部放疗？',
    },
    'report-breast-biopsy': {
      headlineSummary:
        '报告中的好消息：您的细胞对激素有92%的高敏感度，为您提供温和且高效的口服靶向药选择。',
      calmNarrativeOverview:
        '这些细胞依赖雌激素生长。通过每日口服内分泌药配合CDK4/6抑制剂，就能温和且强效地阻断其营养来源。',
      treatmentMatchTitle: '来曲唑 + 瑞波西利 (每日在家口服靶向药)。',
      treatmentMatchExplanation: '切断雌激素燃料供应，同时避免传统化疗的脱发与重度疲劳。',
      stageReassurance: '局限于乳腺及同侧淋巴结——治愈率和长期控制率极高。',
      question1: '我可以使用口服激素阻断剂加瑞波西利作为主要治疗方案吗？',
      question2: '我的HER2低表达（HER2-Low）状态对未来的备选方案意味着什么？',
    },
  },
  ar: {
    'report-colon-resection': {
      headlineSummary:
        'أزالت الجراحة الورم بالكامل — وكشف فحص الجينات عن تعديل مهم بنسبة 50% في الجرعة للحفاظ على سلامتك.',
      calmNarrativeOverview:
        'حواف الجراحة نظيفة تماماً بنسبة 100%. ونظراً لوجود متغير جين DPYD لديك، فإن بدء العلاج الوقائي بنصف الجرعة يحميك من الأعراض الجانبية مع الحفاظ على الفعالية الكاملة.',
      treatmentMatchTitle: 'علاج وقائي لطيف لمدة 3 أشهر بجرعة آمنة مخفضة 50%.',
      treatmentMatchExplanation: 'يقوم الكبد لديك بمعالجة الدواء بنصف السرعة المعتادة، لذا فإن نصف الجرعة يمنحك التركيز العلاجي المثالي.',
      stageReassurance: 'تم استئصال الورم بالكامل، والعلاج القصير يهدف فقط لتأمين الشفاء التام.',
      question1: 'هل يمكننا بدء دواء كابيسيتابين بتخفيض آمن بنسبة 50% وفقاً لجين DPYD؟',
      question2: 'هل تناسبني خطة الـ 3 أشهر القصيرة لحماية الأعصاب من التنميل؟',
    },
    'report-nsclc-pathology': {
      headlineSummary:
        'خذ نفساً عميقاً: هذا النوع يستجيب لحبة دواء يومية لطيفة تستهدف مفتاح EGFR بدقة.',
      calmNarrativeOverview:
        'لأن الخلايا تحتوي على طفرة EGFR Exon 19، فإن قرصاً يومياً موجهاً (أوسيميرتينيب) يوقف إشارة النمو في المنزل دون الحاجة للعلاج الكيميائي القاسي.',
      treatmentMatchTitle: 'أوسيميرتينيب (Tagrisso) — قرص واحد يومياً في المنزل.',
      treatmentMatchExplanation: 'الهدف الأكثر استجابة ولطفاً في علاجات الرئة الحديثة.',
      stageReassurance: '91% من البؤر تستجيب مباشرة للقرص الموجه اليومي.',
      question1: 'متى يمكنني البدء في تناول قرص أوسيميرتينيب اليومي؟',
      question2: 'هل يعالج القرص اليومي النقاط الصغيرة دون الحاجة إلى جلسات إشعاع؟',
    },
    'report-breast-biopsy': {
      headlineSummary:
        'أخبار مطمئنة في تقريرك: الخلايا حساسة للهرمونات بنسبة 92%، مما يمنحك خيارات أقراص منزلية لطيفة وفعالة جداً.',
      calmNarrativeOverview:
        'تعتمد هذه الخلايا على هرمون الإستروجين للنمو. إيقاف هذا الهرمون بحبة يومية مع مثبط دورة الخلية يوقف النمو بلطف وأمان.',
      treatmentMatchTitle: 'ليتروزول + ريبوسيكليب (أقراص موجهة يومية في المنزل).',
      treatmentMatchExplanation: 'يقطع الوقود الهرموني عن الخلايا دون آثار العلاج الكيميائي التقليدي.',
      stageReassurance: 'موضعي وقابل للعلاج والشفاء بنسبة عالية جداً.',
      question1: 'هل يمكنني استخدام أقراص تثبيط الهرمونات مع ريبوسيكليب كعلاج أساسي؟',
      question2: 'ماذا تعني نتيجة HER2-Low إذا احتجنا لخيارات إضافية مستقبلاً؟',
    },
  },
  fr: {
    'report-colon-resection': {
      headlineSummary:
        'Votre chirurgie a retiré la tumeur complètement — et votre test génétique a identifié un ajustement de dose de 50 % pour votre sécurité.',
      calmNarrativeOverview:
        'Les marges chirurgicales sont 100 % saines (R0). Comme vous portez le variant DPYD, débuter le traitement préventif à demi-dose (50 %) vous protège des effets secondaires tout en gardant la pleine efficacité.',
      treatmentMatchTitle: 'Traitement préventif doux de 3 mois avec Capécitabine réduite de 50 %.',
      treatmentMatchExplanation:
        'Votre foie élimine le médicament deux fois moins vite : une demi-dose suffit donc pour obtenir l’effet protecteur complet.',
      stageReassurance: 'La tumeur est entièrement retirée ; ce court traitement élimine toute cellule microscopique.',
      question1: 'Pouvons-nous débuter la Capécitabine avec la réduction de sécurité de 50 % liée au gène DPYD ?',
      question2: 'Suis-je éligible au protocole court de 3 mois (4 cycles) pour préserver mes nerfs ?',
    },
    'report-nsclc-pathology': {
      headlineSummary:
        'Respirez sereinement : ce type pulmonaire possède un interrupteur EGFR qui répond à un simple comprimé quotidien.',
      calmNarrativeOverview:
        'Vos cellules présentant la cible EGFR Exon 19, un comprimé ciblé quotidien (Osimertinib) bloque le signal de croissance à domicile sans chimiothérapie lourde.',
      treatmentMatchTitle: 'Osimertinib (Tagrisso) — 1 comprimé par jour à la maison.',
      treatmentMatchExplanation: 'La cible la plus sensible et la mieux tolérée en oncologie thoracique.',
      stageReassurance: '91 % des lésions répondent directement au comprimé ciblé quotidien.',
      question1: 'Quand puis-je commencer le comprimé quotidien d’Osimertinib ?',
      question2: 'Le comprimé quotidien peut-il traiter les petites lésions sans radiothérapie ?',
    },
    'report-breast-biopsy': {
      headlineSummary:
        'Bonne nouvelle dans votre rapport : vos cellules sont sensibles aux hormones à 92 %, ouvrant la voie à des comprimés doux et très efficaces.',
      calmNarrativeOverview:
        'Vos cellules dépendent des œstrogènes. Bloquer cette hormone avec un comprimé quotidien associé à un inhibiteur du cycle cellulaire stoppe leur croissance en douceur.',
      treatmentMatchTitle: 'Létrozole + Ribociclib (comprimés ciblés quotidiens à domicile).',
      treatmentMatchExplanation: 'Coupe le carburant hormonal sans les effets lourds de la chimiothérapie.',
      stageReassurance: 'Localisé et hautement traitable avec d’excellentes chances de guérison.',
      question1: 'Puis-je bénéficier des comprimés anti-hormonaux avec Ribociclib comme traitement principal ?',
      question2: 'Que signifie mon statut HER2-Faible pour nos options futures ?',
    },
  },
};

export interface PatientProfileData {
  patientName: string;
  ageAndSex: string;
  cancerType: string;
  staging: string;
  keyBiomarkerOrGene: string;
  currentPrimaryMedication: string;
  coMedicationOrPGxGene: string;
  preferredLanguage: SupportedLanguageCode;
  cityOrLocation: string;
  clinicalSummaryNotes: string;
}

export const DEFAULT_PATIENT_PROFILE: PatientProfileData = {
  patientName: 'Elena R.',
  ageAndSex: '54F (Never-Smoker)',
  cancerType: 'Non-Small Cell Lung Adenocarcinoma (NSCLC)',
  staging: 'Stage IVA (Pleural & Pulmonary)',
  keyBiomarkerOrGene: 'EGFR Exon 19 Deletion (delE746-A750)',
  currentPrimaryMedication: 'Osimertinib (Tagrisso 80mg)',
  coMedicationOrPGxGene: 'Acetaminophen (Tylenol)',
  preferredLanguage: 'en',
  cityOrLocation: 'Boston, MA',
  clinicalSummaryNotes:
    '54F never-smoker with right upper lobe lung adenocarcinoma, TTF-1+, EGFR Exon 19 deletion on daily Osimertinib 80mg; CEA normalized from 42.8 to 1.8 ng/mL.',
};

export const PRESET_PATIENT_PROFILES: { id: string; label: string; profile: PatientProfileData }[] = [
  {
    id: 'profile-lung-egfr',
    label: 'Elena (54F · EGFR+ Lung Stage IVA)',
    profile: DEFAULT_PATIENT_PROFILE,
  },
  {
    id: 'profile-colon-dpyd',
    label: 'Marcus (61M · Stage IIIB Colon · DPYD Carrier)',
    profile: {
      patientName: 'Marcus V.',
      ageAndSex: '61M (Post-Resection R0)',
      cancerType: 'Colorectal Adenocarcinoma (Sigmoid Colon)',
      staging: 'Stage IIIB (pT3 N1b M0 — Adjuvant)',
      keyBiomarkerOrGene: 'DPYD c.2846A>T Heterozygous (50% Dose Rule) · MSS',
      currentPrimaryMedication: '5-Fluorouracil / Capecitabine',
      coMedicationOrPGxGene: 'DPYD c.2846A>T Gene Variant',
      preferredLanguage: 'en',
      cityOrLocation: 'Houston, TX',
      clinicalSummaryNotes:
        '61M status-post R0 right/sigmoid colectomy for pT3 N1b M0 colon adenocarcinoma; heterozygous DPYD c.2846A>T carrier requiring mandatory 50% fluoropyrimidine dose adjustment on 3-month CAPOX.',
    },
  },
  {
    id: 'profile-pancreas-brca2',
    label: 'David (59M · BRCA2+ Pancreatic Stage IV)',
    profile: {
      patientName: 'David K.',
      ageAndSex: '59M (Post-Biliary Stent)',
      cancerType: 'Pancreatic Ductal Adenocarcinoma (PDAC)',
      staging: 'Stage IV (HRD-Positive / Platinum-Sensitive)',
      keyBiomarkerOrGene: 'Germline BRCA2 c.5946delT + KRAS G12D',
      currentPrimaryMedication: 'Irinotecan (FOLFIRINOX)',
      coMedicationOrPGxGene: 'UGT1A1 *28/*28 Gene Variant',
      preferredLanguage: 'en',
      cityOrLocation: 'New York, NY',
      clinicalSummaryNotes:
        '59M with BRCA2-deficient pancreatic head adenocarcinoma responding deeply to mFOLFIRINOX (CA 19-9 dropped from 1,480 to 34 U/mL), planning Olaparib 300mg BID maintenance.',
    },
  },
];


