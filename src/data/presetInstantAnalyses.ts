export interface ReportAnalysisResult {
  headlineSummary: string;
  calmNarrativeOverview: string;
  anatomicalAndStageBreakdown: {
    primarySiteAndCellType: string;
    stageInPlainEnglish: string;
    whatTheStageMeansForTreatment: string;
  };
  lineByLineTranslations: {
    originalMedicalPhrase: string;
    plainEnglishMeaning: string;
    whyItMatters: string;
  }[];
  biomarkerAndGenomicInsights: {
    markerOrGene: string;
    resultValue: string;
    plainExplanation: string;
    matchedTargetedOrImmunotherapyOptions: string;
  }[];
  pharmacogenomicAndSafetyAlerts: string[];
  questionsForOncologist: {
    question: string;
    contextWhyToAsk: string;
  }[];
}

export interface DiagnosisSynthesisResult {
  primaryDiagnosis: {
    diseaseEntity: string;
    icd11AndHistologicalSubtype: string;
    estimatedStageOrRiskGroup: string;
    diagnosticConfidenceScore: string;
    pathophysiologicalSynthesis: string;
  };
  molecularAndBiomarkerDrivers: {
    biomarkerOrGene: string;
    observedAlteration: string;
    signalingPathwayImpact: string;
    therapeuticActionability: string;
  }[];
  differentialDiagnoses: {
    conditionName: string;
    likelihoodAlignment: string;
    supportingAndDistinguishingCriteria: string;
    definitiveRuleOutAssay: string;
  }[];
  precisionMedicationProtocols: {
    lineOfTherapy: string;
    regimenNameAndTrialBenchmark: string;
    agentsAndDosingSchedule: string;
    mechanismOfAction: string;
    expectedClinicalOutcomes: string;
    pharmacogenomicAndToxicityMonitoring: string;
  }[];
  immediateDiagnosticAndStabilizationSteps: {
    stepTitle: string;
    clinicalRationale: string;
  }[];
}

export const PRESET_REPORT_ANALYSES: Record<string, ReportAnalysisResult> = {
  'report-nsclc-pathology': {
    headlineSummary:
      'Take a deep breath: This lung type has a specific EGFR switch that responds to a gentle daily pill.',
    calmNarrativeOverview:
      'Because your cells have the EGFR Exon 19 switch, a daily targeted tablet (Osimertinib) can turn off the growth signal without harsh traditional chemo.',
    anatomicalAndStageBreakdown: {
      primarySiteAndCellType: 'Right upper lung gland cells (Adenocarcinoma)',
      stageInPlainEnglish: 'Treatable with a daily oral pill that reaches the whole body.',
      whatTheStageMeansForTreatment: '91% of spots respond directly to the daily targeted tablet.',
    },
    lineByLineTranslations: [
      {
        originalMedicalPhrase: 'EGFR Exon 19 deletion detected [Tier IA]',
        plainEnglishMeaning: 'We found the exact "on/off" switch driving these cells.',
        whyItMatters: 'Unlocking a daily pill made specifically for this switch.',
      },
      {
        originalMedicalPhrase: 'Adenocarcinoma, TTF-1 positive',
        plainEnglishMeaning: 'Confirms this started in the lung’s normal gland cells.',
        whyItMatters: 'Helps your doctor pick the right targeted medicine immediately.',
      },
    ],
    biomarkerAndGenomicInsights: [
      {
        markerOrGene: 'EGFR Exon 19 Switch',
        resultValue: 'Matched Target Found',
        plainExplanation: 'The most responsive target in lung care.',
        matchedTargetedOrImmunotherapyOptions: 'Osimertinib (Tagrisso) — 1 tablet daily at home.',
      },
    ],
    pharmacogenomicAndSafetyAlerts: [
      'Simple heart trace (ECG) check before your first pill; avoid St. John’s Wort.',
    ],
    questionsForOncologist: [
      {
        question: 'When can I start the daily Osimertinib tablet?',
        contextWhyToAsk: 'Gets you started on gentle, targeted home treatment quickly.',
      },
      {
        question: 'Can the daily pill treat the tiny spots without needing radiation?',
        contextWhyToAsk: 'Osimertinib works directly across the whole body.',
      },
    ],
  },
  'report-breast-biopsy': {
    headlineSummary:
      'Good news in your report: Your cells are 92% hormone-sensitive, giving you gentle, highly effective pill options.',
    calmNarrativeOverview:
      'Your cells rely on estrogen to grow. Blocking that estrogen with a daily pill plus a cell-cycle blocker stops growth gently and effectively.',
    anatomicalAndStageBreakdown: {
      primarySiteAndCellType: 'Left breast duct cells (Estrogen-Positive)',
      stageInPlainEnglish: 'Local breast and underarm node—very treatable and curable.',
      whatTheStageMeansForTreatment: 'Responds strongly to hormone-blocking tablets.',
    },
    lineByLineTranslations: [
      {
        originalMedicalPhrase: 'Estrogen Receptor (ER): Positive 92% (Allred 8/8)',
        plainEnglishMeaning: '92% of cells depend on estrogen fuel.',
        whyItMatters: 'Hormone-blocking tablets cut off their fuel supply.',
      },
      {
        originalMedicalPhrase: 'HER2 IHC 1+ (HER2-Low) & PIK3CA H1047R',
        plainEnglishMeaning: 'Two extra backup targets were found on your cells.',
        whyItMatters: 'Gives your care team extra precision medicine options.',
      },
    ],
    biomarkerAndGenomicInsights: [
      {
        markerOrGene: 'Estrogen Receptor (92%)',
        resultValue: 'Strongly Responsive',
        plainExplanation: 'Your cells can be starved of estrogen using daily tablets.',
        matchedTargetedOrImmunotherapyOptions: 'Ribociclib or Abemaciclib + Hormone Blocker pill.',
      },
    ],
    pharmacogenomicAndSafetyAlerts: [
      'Routine blood count check 2 weeks after starting your targeted pill.',
    ],
    questionsForOncologist: [
      {
        question: 'Should we start hormone and targeted pills before or after surgery?',
        contextWhyToAsk: 'Helps plan your easiest, smoothest treatment timeline.',
      },
      {
        question: 'Which daily CDK4/6 blocker pill fits my daily routine best?',
        contextWhyToAsk: 'Lets you pick the schedule that keeps your energy high.',
      },
    ],
  },
  'report-crc-ctdna': {
    headlineSummary:
      'Your surgery removed the tumor completely—and your gene test found an important 50% dose adjustment to keep you safe.',
    calmNarrativeOverview:
      'The surgeon got clean margins around the tumor. A short cleanup course of gentle, half-dose chemo will clear the last microscopic cells safely.',
    anatomicalAndStageBreakdown: {
      primarySiteAndCellType: 'Right colon (Clean surgical margins)',
      stageInPlainEnglish: 'Tumor is out; preventive cleanup treatment finishes the job.',
      whatTheStageMeansForTreatment: 'Half-dose 5-FU gives full protection without harsh side effects.',
    },
    lineByLineTranslations: [
      {
        originalMedicalPhrase: 'Surgical margins uninvolved (1.4 cm clear)',
        plainEnglishMeaning: 'The entire visible tumor was removed with healthy tissue around it.',
        whyItMatters: 'The main tumor is already gone.',
      },
      {
        originalMedicalPhrase: 'DPYD c.2846A>T Intermediate Metabolizer',
        plainEnglishMeaning: 'Your body processes 5-FU medicine at half speed.',
        whyItMatters: 'Using a 50% lower dose keeps you comfortable and safe.',
      },
    ],
    biomarkerAndGenomicInsights: [
      {
        markerOrGene: 'DPYD Safety Gene',
        resultValue: '50% Dose Adjustment',
        plainExplanation: 'Protects you from side effects while keeping full healing power.',
        matchedTargetedOrImmunotherapyOptions: 'DPYD-adjusted gentle FOLFOX or CAPOX cleanup course.',
      },
    ],
    pharmacogenomicAndSafetyAlerts: [
      'Remind your doctor to reduce your Cycle 1 5-FU/Capecitabine dose by 50% for your DPYD gene.',
    ],
    questionsForOncologist: [
      {
        question: 'Did the pharmacy apply the 50% dose reduction for my DPYD gene result?',
        contextWhyToAsk: 'Ensures a smooth, gentle treatment experience.',
      },
      {
        question: 'When will we re-check the blood test to celebrate reaching zero?',
        contextWhyToAsk: 'Tracks your progress toward complete clearance.',
      },
    ],
  },
};

export const PRESET_DIAGNOSIS_SYNTHESES: Record<string, DiagnosisSynthesisResult> = {
  'case-pancreatic-jaundice': {
    primaryDiagnosis: {
      diseaseEntity: 'BRCA2-Sensitive Pancreatic Head Mass (Highly Responsive to Platinum & PARP Therapy)',
      icd11AndHistologicalSubtype: 'Pancreatic Ductal Adenocarcinoma · BRCA2 Positive',
      estimatedStageOrRiskGroup: 'Localized & Borderline Resectable (No distant spread)',
      diagnosticConfidenceScore: 'High Match · Strong BRCA2 Target Found',
      pathophysiologicalSynthesis:
        'Because you carry the BRCA2 gene, these cells cannot repair themselves against platinum therapy—giving you a 65–72% response rate to shrink the mass before surgery.',
    },
    molecularAndBiomarkerDrivers: [
      {
        biomarkerOrGene: 'BRCA2 Target Gene',
        observedAlteration: 'Highly Sensitive to Platinum & PARP Blockers',
        signalingPathwayImpact: 'Cancer cells cannot repair DNA when treated',
        therapeuticActionability: 'mFOLFIRINOX or Cisplatin-Gemcitabine followed by daily Olaparib pill.',
      },
    ],
    differentialDiagnoses: [
      {
        conditionName: 'Autoimmune Pancreatitis',
        likelihoodAlignment: 'Low (<2%)',
        supportingAndDistinguishingCriteria: 'Normal IgG4 blood level rules out simple inflammation.',
        definitiveRuleOutAssay: 'Quick endoscopic biopsy during stent placement.',
      },
    ],
    precisionMedicationProtocols: [
      {
        lineOfTherapy: 'Step 1: Shrink Tumor Before Surgery',
        regimenNameAndTrialBenchmark: 'mFOLFIRINOX (Every 2 Weeks)',
        agentsAndDosingSchedule: 'Oxaliplatin + Irinotecan + Leucovorin + 5-FU every 14 days.',
        mechanismOfAction: 'Directly targets the BRCA2 weakness to shrink the mass.',
        expectedClinicalOutcomes: '65–72% shrink rate in BRCA2 patients, clearing the path for surgery.',
        pharmacogenomicAndToxicityMonitoring: 'Place a small bile duct stent first to relieve jaundice before Day 1.',
      },
    ],
    immediateDiagnosticAndStabilizationSteps: [
      {
        stepTitle: '1. Relieve Jaundice with a Gentle Bile Duct Stent',
        clinicalRationale: 'Clears yellowing and itching right away so you feel better.',
      },
      {
        stepTitle: '2. Start Digestive Enzyme Capsules (Creon) with Meals',
        clinicalRationale: 'Helps your body absorb food and regain strength.',
      },
    ],
  },
  'case-aml-flt3': {
    primaryDiagnosis: {
      diseaseEntity: 'Treatable Acute Myeloid Leukemia (NPM1 + FLT3 Target Positive)',
      icd11AndHistologicalSubtype: 'AML with Targetable FLT3 & NPM1 Markers',
      estimatedStageOrRiskGroup: 'Curative-Intent First-Line Protocol',
      diagnosticConfidenceScore: 'Definitive Match · Oral FLT3 Blocker Available',
      pathophysiologicalSynthesis:
        'Your cells carry two clear targets (NPM1 and FLT3) that respond directly to modern targeted FLT3 tablets combined with standard induction.',
    },
    molecularAndBiomarkerDrivers: [
      {
        biomarkerOrGene: 'FLT3 & NPM1 Targets',
        observedAlteration: 'Direct Targeted Pill Match',
        signalingPathwayImpact: 'Allows targeted tablets to shut down blast cells',
        therapeuticActionability: 'Quizartinib or Midostaurin oral tablet + standard induction.',
      },
    ],
    differentialDiagnoses: [
      {
        conditionName: 'APL Subtype',
        likelihoodAlignment: 'Ruled Out',
        supportingAndDistinguishingCriteria: 'PML-RARA test is negative.',
        definitiveRuleOutAssay: 'Confirmed by bone marrow flow cytometry.',
      },
    ],
    precisionMedicationProtocols: [
      {
        lineOfTherapy: 'Curative First-Line Protocol',
        regimenNameAndTrialBenchmark: '7+3 Induction + Targeted Quizartinib / Midostaurin Tablet',
        agentsAndDosingSchedule: 'Days 1–7 IV therapy followed by Days 8–21 oral FLT3 blocker tablet.',
        mechanismOfAction: 'Clears leukemia cells and locks the FLT3 switch off.',
        expectedClinicalOutcomes: 'Over 75% complete remission rate.',
        pharmacogenomicAndToxicityMonitoring: 'IV fluids and Rasburicase protect kidneys during week 1.',
      },
    ],
    immediateDiagnosticAndStabilizationSteps: [
      {
        stepTitle: '1. Gentle IV Hydration & Kidney Protection',
        clinicalRationale: 'Keeps your kidneys safe and comfortable as treatment begins.',
      },
      {
        stepTitle: '2. Platelet Support for Gum Bleeding',
        clinicalRationale: 'Stops gum oozing and boosts energy.',
      },
    ],
  },
  'case-nsclc-alk-brain': {
    primaryDiagnosis: {
      diseaseEntity: 'ALK-Positive Lung Adenocarcinoma (Treatable with 1 Daily Pill)',
      icd11AndHistologicalSubtype: 'EML4-ALK Fusion Positive (Never-Smoker Subtype)',
      estimatedStageOrRiskGroup: 'Directly Responsive to Oral Lorlatinib',
      diagnosticConfidenceScore: '99.5% Match · No Chemo or Brain Radiation Needed First',
      pathophysiologicalSynthesis:
        'ALK-positive lung cancer is one of the most responsive conditions in oncology: a single daily pill (Lorlatinib) clears both the lung and brain spots.',
    },
    molecularAndBiomarkerDrivers: [
      {
        biomarkerOrGene: 'EML4-ALK Fusion Switch',
        observedAlteration: 'Gold-Standard Targeted Pill Match',
        signalingPathwayImpact: '1 daily pill turns off the ALK switch everywhere in the body',
        therapeuticActionability: 'Lorlatinib 100 mg (1 tablet once a day at home).',
      },
    ],
    differentialDiagnoses: [
      {
        conditionName: 'Non-Targeted Lung Subtype',
        likelihoodAlignment: 'Ruled Out',
        supportingAndDistinguishingCriteria: 'ALK 3+ test confirms targeted pill eligibility.',
        definitiveRuleOutAssay: 'Avoid standard immunotherapy—use the ALK pill directly.',
      },
    ],
    precisionMedicationProtocols: [
      {
        lineOfTherapy: 'First-Line At-Home Daily Pill (CROWN Protocol)',
        regimenNameAndTrialBenchmark: 'Lorlatinib (Lorbrena) — 1 Tablet Once Daily',
        agentsAndDosingSchedule: '100 mg orally once a day with or without food.',
        mechanismOfAction: 'Turns off the ALK growth switch and easily reaches the brain.',
        expectedClinicalOutcomes: '81% overall response and 71% complete clearing of brain spots—lasting over 5+ years.',
        pharmacogenomicAndToxicityMonitoring: 'Routine cholesterol blood check after 4 weeks.',
      },
    ],
    immediateDiagnosticAndStabilizationSteps: [
      {
        stepTitle: '1. Start Daily Lorlatinib Tablet & Short Anti-Swelling Pill',
        clinicalRationale: 'Quickly relieves the headache and steadies your right hand.',
      },
      {
        stepTitle: '2. Hold Off on Brain Radiation',
        clinicalRationale: 'The daily pill usually clears the spots on its own within weeks.',
      },
    ],
  },
};
