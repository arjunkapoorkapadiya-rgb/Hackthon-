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
      diseaseEntity: 'Synthetic Example: BRCA2-Associated Pancreatic Head Context (Educational Overview)',
      icd11AndHistologicalSubtype: 'Pancreatic Ductal Adenocarcinoma · BRCA2 Variant Documented',
      estimatedStageOrRiskGroup: 'Requires multidisciplinary surgical and imaging staging review',
      diagnosticConfidenceScore: 'Synthetic Case · Documented Biomarker Context (Not a Clinical Diagnosis)',
      pathophysiologicalSynthesis:
        'In published oncology studies, BRCA2-associated tumors show impaired DNA repair, which is why oncologists commonly discuss platinum-based regimens and PARP inhibitor trials.',
    },
    molecularAndBiomarkerDrivers: [
      {
        biomarkerOrGene: 'BRCA2 Variant',
        observedAlteration: 'Homologous recombination repair deficiency marker',
        signalingPathwayImpact: 'Alters cellular DNA double-strand break repair pathways',
        therapeuticActionability: 'Discuss platinum-containing chemotherapy and PARP inhibitor maintenance studies with your oncologist.',
      },
    ],
    differentialDiagnoses: [
      {
        conditionName: 'Autoimmune Pancreatitis',
        likelihoodAlignment: 'Requires clinician & pathology distinction',
        supportingAndDistinguishingCriteria: 'IgG4 levels and imaging features are weighed alongside biopsy results.',
        definitiveRuleOutAssay: 'Endoscopic ultrasound-guided tissue biopsy reviewed by a pathologist.',
      },
    ],
    precisionMedicationProtocols: [
      {
        lineOfTherapy: 'Guideline-Referenced Topic for Oncology Discussion',
        regimenNameAndTrialBenchmark: 'Platinum-Based Systemic Regimens (e.g., mFOLFIRINOX or Cisplatin-Gemcitabine)',
        agentsAndDosingSchedule: 'Regimen selection and dosing are determined solely by your treating oncologist.',
        mechanismOfAction: 'Induces DNA cross-links that BRCA2-deficient cells repair less efficiently.',
        expectedClinicalOutcomes: 'Response varies individually; your oncologist can explain published trial context.',
        pharmacogenomicAndToxicityMonitoring: 'Biliary drainage assessment and baseline liver/blood labs are typically reviewed first.',
      },
    ],
    immediateDiagnosticAndStabilizationSteps: [
      {
        stepTitle: '1. Discuss Biliary Obstruction / Jaundice Evaluation Promptly',
        clinicalRationale: 'Clinicians assess whether a bile duct stent is appropriate to relieve jaundice symptoms.',
      },
      {
        stepTitle: '2. Ask About Pancreatic Enzyme Support & Nutrition',
        clinicalRationale: 'Digestive enzyme replacement and dietitian support are commonly discussed for weight loss.',
      },
    ],
  },
  'case-aml-flt3': {
    primaryDiagnosis: {
      diseaseEntity: 'Synthetic Example: Acute Myeloid Leukemia Biomarker Context (NPM1 + FLT3)',
      icd11AndHistologicalSubtype: 'AML with Documented FLT3 & NPM1 Markers',
      estimatedStageOrRiskGroup: 'Hematologic oncology specialist risk stratification required',
      diagnosticConfidenceScore: 'Synthetic Case · Documented Molecular Markers (Not a Clinical Diagnosis)',
      pathophysiologicalSynthesis:
        'NPM1 and FLT3 are key molecular markers checked in AML workups that hematologists use alongside cytogenetics and patient fitness to guide care discussions.',
    },
    molecularAndBiomarkerDrivers: [
      {
        biomarkerOrGene: 'FLT3 & NPM1 Markers',
        observedAlteration: 'Explicitly documented molecular panel markers',
        signalingPathwayImpact: 'FLT3 signaling influences myeloid cell proliferation pathways',
        therapeuticActionability: 'Ask your hematologist how FLT3-targeted agents are evaluated alongside standard induction.',
      },
    ],
    differentialDiagnoses: [
      {
        conditionName: 'Acute Promyelocytic Leukemia (APL)',
        likelihoodAlignment: 'Explicitly negative PML-RARA in this synthetic case',
        supportingAndDistinguishingCriteria: 'PML-RARA fusion assay is reported negative.',
        definitiveRuleOutAssay: 'Bone marrow flow cytometry and rapid FISH/PCR confirmation.',
      },
    ],
    precisionMedicationProtocols: [
      {
        lineOfTherapy: 'Guideline-Referenced Topic for Hematology Discussion',
        regimenNameAndTrialBenchmark: 'Induction Therapy with FLT3-Targeted Agent Studies (e.g., Midostaurin / Quizartinib)',
        agentsAndDosingSchedule: 'Dosing and schedule are managed strictly by a hematology-oncology team.',
        mechanismOfAction: 'Combines systemic cytoreduction with targeted FLT3 kinase inhibition.',
        expectedClinicalOutcomes: 'Outcomes depend on cytogenetics, age, and overall health; discuss with your hematologist.',
        pharmacogenomicAndToxicityMonitoring: 'Close inpatient monitoring for hydration, electrolytes, and blood counts is standard.',
      },
    ],
    immediateDiagnosticAndStabilizationSteps: [
      {
        stepTitle: '1. Prompt Hematology Evaluation for Bleeding or High White Blood Cell Counts',
        clinicalRationale: 'Active gum bleeding or bruising requires urgent in-person clinical assessment and blood count review.',
      },
      {
        stepTitle: '2. Confirm Complete Bone Marrow Cytogenetics & Molecular Panel',
        clinicalRationale: 'Full risk stratification relies on complete pathology and cytogenetic results.',
      },
    ],
  },
  'case-nsclc-alk-brain': {
    primaryDiagnosis: {
      diseaseEntity: 'Synthetic Example: ALK-Rearranged Lung Adenocarcinoma Context',
      icd11AndHistologicalSubtype: 'EML4-ALK Fusion Documented (Educational Overview)',
      estimatedStageOrRiskGroup: 'Requires full staging imaging & multidisciplinary oncology review',
      diagnosticConfidenceScore: 'Synthetic Case · Documented ALK Fusion (Not a Clinical Diagnosis)',
      pathophysiologicalSynthesis:
        'ALK rearrangements are an actionable molecular driver in non-small cell lung cancer studied with CNS-penetrant oral ALK inhibitors; any neurological symptoms require prompt physician evaluation.',
    },
    molecularAndBiomarkerDrivers: [
      {
        biomarkerOrGene: 'EML4-ALK Fusion',
        observedAlteration: 'Documented ALK rearrangement marker',
        signalingPathwayImpact: 'Drives constitutive ALK tyrosine kinase signaling in tumor cells',
        therapeuticActionability: 'Discuss next-generation oral ALK inhibitors (such as lorlatinib or alectinib) with your thoracic oncologist.',
      },
    ],
    differentialDiagnoses: [
      {
        conditionName: 'Non-Driver Lung Adenocarcinoma',
        likelihoodAlignment: 'Distinguished by ALK positivity in this synthetic case',
        supportingAndDistinguishingCriteria: 'Documented ALK 3+ / fusion testing separates it from driver-negative subtypes.',
        definitiveRuleOutAssay: 'Comprehensive NGS / FISH molecular confirmation.',
      },
    ],
    precisionMedicationProtocols: [
      {
        lineOfTherapy: 'Guideline-Referenced Topic for Thoracic Oncology Discussion',
        regimenNameAndTrialBenchmark: 'Oral ALK Tyrosine Kinase Inhibitors (e.g., CROWN / ALEX Trial Context)',
        agentsAndDosingSchedule: 'Specific agent and dose are prescribed exclusively by your oncologist.',
        mechanismOfAction: 'Selectively inhibits ALK signaling pathways with documented blood-brain barrier penetration.',
        expectedClinicalOutcomes: 'Published trials report high systemic and intracranial response rates; individual results vary.',
        pharmacogenomicAndToxicityMonitoring: 'Clinicians routinely monitor lipid panels, liver enzymes, and neurological symptoms.',
      },
    ],
    immediateDiagnosticAndStabilizationSteps: [
      {
        stepTitle: '1. Seek Prompt Clinical Assessment for Headache or Hand Weakness',
        clinicalRationale: 'New neurological symptoms require urgent medical evaluation by your care team.',
      },
      {
        stepTitle: '2. Discuss Multidisciplinary Review (Medical & Radiation Oncology)',
        clinicalRationale: 'Your care team decides together how systemic therapy and any local brain care should be sequenced.',
      },
    ],
  },
};
