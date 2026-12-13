import {
  ReportAnalysisResult,
  DiagnosisSynthesisResult,
  PRESET_REPORT_ANALYSES,
  PRESET_DIAGNOSIS_SYNTHESES,
} from './presetInstantAnalyses.ts';
import {
  SAMPLE_CLINICAL_REPORTS,
  SAMPLE_DIAGNOSTIC_CASES,
} from './oncologyKnowledgeBase.ts';

export interface StoredReportLookupItem {
  id: string;
  title: string;
  sourceLabel: string;
  timestamp: string;
  rawReportText: string;
  result: ReportAnalysisResult;
}

export interface StoredDiagnosisHistoryItem {
  id: string;
  title: string;
  markersSummary: string;
  timestamp: string;
  presentingSymptoms: string;
  biomarkersAndLabs: string;
  genomicProfile: string;
  result: DiagnosisSynthesisResult;
}

export interface LLMChatMessage {
  id: string;
  role: 'user' | 'assistant';
  timestamp: string;
  content: string;
  datasetBadges?: string[];
  structuredMetrics?: {
    label: string;
    value: string;
  }[];
  sources?: { title: string; uri: string }[];
}

export const INITIAL_SAVED_REPORT_HISTORY: StoredReportLookupItem[] = [
  {
    id: 'hist-report-colon-1',
    title: 'Colon Post-Surgery & DPYD Gene Panel',
    sourceLabel: 'Pathology & CPIC Pharmacogenomics',
    timestamp: 'Saved in Browser',
    rawReportText: SAMPLE_CLINICAL_REPORTS[2].rawReportText,
    result: PRESET_REPORT_ANALYSES[SAMPLE_CLINICAL_REPORTS[2].id],
  },
  {
    id: 'hist-report-lung-1',
    title: 'Lung Biopsy & EGFR Exon 19 Deletion NGS',
    sourceLabel: 'Thoracic Molecular Biopsy',
    timestamp: 'Saved in Browser',
    rawReportText: SAMPLE_CLINICAL_REPORTS[0].rawReportText,
    result: PRESET_REPORT_ANALYSES[SAMPLE_CLINICAL_REPORTS[0].id],
  },
  {
    id: 'hist-report-breast-1',
    title: 'Breast Core Biopsy (ER+/PR+, HER2-Low)',
    sourceLabel: 'Breast Pathology & Oncotype DX',
    timestamp: 'Saved in Browser',
    rawReportText: SAMPLE_CLINICAL_REPORTS[1].rawReportText,
    result: PRESET_REPORT_ANALYSES[SAMPLE_CLINICAL_REPORTS[1].id],
  },
];

export const INITIAL_SAVED_DIAGNOSIS_HISTORY: StoredDiagnosisHistoryItem[] = [
  {
    id: 'hist-diag-alk-1',
    title: 'Never-Smoker Lung Adenocarcinoma (EML4-ALK+)',
    markersSummary: 'EML4-ALK v3a/b · TTF-1+ · PD-L1 15%',
    timestamp: 'Saved in Browser',
    presentingSymptoms: SAMPLE_DIAGNOSTIC_CASES[2].presentingSymptoms,
    biomarkersAndLabs: SAMPLE_DIAGNOSTIC_CASES[2].biomarkersAndLabs,
    genomicProfile: SAMPLE_DIAGNOSTIC_CASES[2].genomicProfile,
    result: PRESET_DIAGNOSIS_SYNTHESES[SAMPLE_DIAGNOSTIC_CASES[2].id],
  },
  {
    id: 'hist-diag-pdac-1',
    title: 'BRCA2-Mutated Pancreatic Ductal Adenocarcinoma',
    markersSummary: 'Germline BRCA2 · KRAS G12D · CA 19-9 1,480 U/mL',
    timestamp: 'Saved in Browser',
    presentingSymptoms: SAMPLE_DIAGNOSTIC_CASES[0].presentingSymptoms,
    biomarkersAndLabs: SAMPLE_DIAGNOSTIC_CASES[0].biomarkersAndLabs,
    genomicProfile: SAMPLE_DIAGNOSTIC_CASES[0].genomicProfile,
    result: PRESET_DIAGNOSIS_SYNTHESES[SAMPLE_DIAGNOSTIC_CASES[0].id],
  },
  {
    id: 'hist-diag-aml-1',
    title: 'Acute Myeloid Leukemia (NPM1+ / FLT3-ITD+)',
    markersSummary: '68% Myeloblasts · FLT3-ITD AR 0.64 · Normal Karyotype',
    timestamp: 'Saved in Browser',
    presentingSymptoms: SAMPLE_DIAGNOSTIC_CASES[1].presentingSymptoms,
    biomarkersAndLabs: SAMPLE_DIAGNOSTIC_CASES[1].biomarkersAndLabs,
    genomicProfile: SAMPLE_DIAGNOSTIC_CASES[1].genomicProfile,
    result: PRESET_DIAGNOSIS_SYNTHESES[SAMPLE_DIAGNOSTIC_CASES[1].id],
  },
];

export interface StarterLLMPrompt {
  id: string;
  shortLabel: string;
  fullPrompt: string;
  datasetBadges: string[];
  structuredMetrics: { label: string; value: string }[];
  instantResponse: string;
}

export const STARTER_LLM_DIAGNOSIS_PROMPTS: StarterLLMPrompt[] = [
  {
    id: 'llm-alk-nsclc',
    shortLabel: 'Educational Case Context: Never-Smoker Lung Mass + EML4-ALK Fusion',
    fullPrompt:
      'Synthetic educational case: 44-year-old female never-smoker with a 3.6 cm right upper lobe lung mass, pleural effusion, and 2 sub-centimeter cerebellar lesions. Biopsy reports TTF-1+, Napsin A+, and RNA-seq reports an EML4-ALK Variant 3a/b fusion (E6;A20). Summarize the published WHO/ESMO guideline context and first-line CNS-active therapy concepts to discuss with a thoracic oncologist.',
    datasetBadges: [
      'WHO 5th Ed. Thoracic (ICD-11: 2C25.0)',
      'ESCAT Tier IA: EML4-ALK Fusion',
      'CROWN Phase III Benchmark',
    ],
    structuredMetrics: [
      { label: 'Published Classification', value: 'Stage IVB ALK-Rearranged Non-Small Cell Lung Adenocarcinoma' },
      { label: 'Guideline Reference Agent', value: 'Lorlatinib (3rd-Gen Macrocyclic ALK TKI) — discuss with oncologist' },
      { label: 'Published Trial Context', value: 'CROWN 5-Yr PFS ~60% · High CNS Activity in Trial Cohort' },
      { label: 'Molecular Context', value: 'Active against ALK G1202R solvent-front mutation in literature' },
    ],
    instantResponse: `### Educational Oncology Case Context (Synthetic Reference)
**Published Classification Reference: Stage IVB (cT2a N2 M1c) ALK-Rearranged Pulmonary Adenocarcinoma (ICD-11: 2C25.0)**
*Educational note: This summary reflects published oncology guidelines for study and appointment preparation—not an individual clinical diagnosis.*

- **Pathology & Molecular Context:** In thoracic pathology, TTF-1 and Napsin A positivity typically support primary lung adenocarcinoma lineage. An in-frame **EML4-ALK Variant 3a/b (E6;A20)** fusion drives constitutive ALK tyrosine kinase signaling via STAT3, PI3K/AKT, and RAS/ERK pathways and is associated in literature with higher central nervous system involvement.

### Guideline-Referenced Therapy Concepts to Discuss with an Oncologist
1. **Lorlatinib (3rd-Generation ALK TKI — CROWN Trial Reference):**
   - **Published Benchmark:** In the CROWN Phase III 5-year follow-up, median progression-free survival (PFS) exceeded 60 months (HR 0.19 vs. crizotinib), with high intracranial response rates reported in trial participants.
   - **CNS Discussion Point:** Because lorlatinib crosses the blood-brain barrier effectively, multidisciplinary tumor boards often discuss whether systemic TKI therapy can be considered prior to or alongside local CNS radiation depending on symptoms.
2. **Other Guideline-Listed First-Line ALK TKIs:** **Alectinib** (ALEX trial reference) and **Brigatinib** are also established NCCN/ESMO first-line options.
3. **Monitoring Topics to Confirm with the Care Team:** Clinicians commonly monitor fasting lipid panels (favoring non-CYP3A4-interacting statins such as rosuvastatin if needed), blood pressure, and neurologic side effects.`,
  },
  {
    id: 'llm-pdac-brca2',
    shortLabel: 'Educational Case Context: CA 19-9 1,480 + Germline BRCA2 Pancreatic Mass',
    fullPrompt:
      'Synthetic educational case: 59-year-old male with painless obstructive jaundice, total bilirubin 5.8 mg/dL, CA 19-9 1,480 U/mL, 3.1 cm pancreatic head mass, and 4 hepatic lesions. NGS reports KRAS G12D, TP53 R175H, and Germline BRCA2 c.5946delT with LOH. Summarize published HRD/platinum and PARP maintenance guideline concepts for oncologist discussion.',
    datasetBadges: [
      'WHO Digestive System (ICD-11: 2C10.0)',
      'Germline BRCA2 HRD Context',
      'PRODIGE-4 / POLO Trial Reference',
    ],
    structuredMetrics: [
      { label: 'Published Classification', value: 'Stage IV HRD-Associated Pancreatic Ductal Adenocarcinoma (PDAC)' },
      { label: 'Guideline Induction Context', value: 'Platinum-based regimens (e.g., mFOLFIRINOX / NALIRIFOX)' },
      { label: 'Maintenance Trial Concept', value: 'Olaparib Maintenance (POLO Trial Reference)' },
      { label: 'Pharmacogenomic Topic', value: 'Ask care team about UGT1A1*28 & DPYD testing' },
    ],
    instantResponse: `### Educational Oncology Case Context (Synthetic Reference)
**Published Classification Reference: Stage IV (cT2 N1 M1) Homologous Recombination-Deficient (HRD) Pancreatic Ductal Adenocarcinoma (ICD-11: 2C10.0)**
*Educational note: General literature context for discussion with a GI oncology team—not a prescription or individualized clinical plan.*

- **Molecular Context:** Biallelic **BRCA2 (c.5946delT with loss of heterozygosity)** impairs homologous recombination DNA double-strand break repair. In clinical oncology studies, HRD tumors show heightened sensitivity to **platinum DNA-crosslinking chemotherapy** and **PARP1/2 inhibition**.

### Guideline-Referenced Care Concepts to Discuss with an Oncologist
1. **Biliary Obstruction Evaluation:** When obstructive jaundice raises bilirubin (e.g., 5.8 mg/dL), GI oncology teams routinely evaluate endoscopic biliary drainage (ERCP stenting) to normalize bilirubin before agents like irinotecan are considered.
2. **Platinum-Based Induction Context (PRODIGE-4 / NAPOLI-3 Reference):**
   - Published guidelines commonly discuss platinum-containing regimens (such as mFOLFIRINOX or gemcitabine/cisplatin) for germline BRCA1/2-mutated PDAC when performance status and organ function allow.
3. **Maintenance Concept (POLO Trial Reference):**
   - In the POLO trial, patients with germline BRCA-mutated metastatic PDAC whose disease did not progress after >=16 weeks of platinum chemotherapy were studied on oral **olaparib** maintenance, demonstrating prolonged progression-free survival compared with placebo.
4. **Pharmacogenomic Safety Questions:** Patients often ask their oncology pharmacist whether **DPYD** (for 5-FU) and **UGT1A1*28** (for irinotecan) genotyping is appropriate prior to starting therapy.`,
  },
  {
    id: 'llm-aml-flt3',
    shortLabel: 'Educational Case Context: WBC 48.2k + Auer Rods + FLT3-ITD & NPM1 AML',
    fullPrompt:
      'Synthetic educational case: 52-year-old female with gingival bleeding, WBC 48,200/µL, platelets 22,000/µL, LDH 940 U/L. Bone marrow shows 68% myeloblasts with Auer rods (MPO+, CD33+, CD34-, CD117+). Genomics reports NPM1 Exon 12 insertion and FLT3-ITD (AR 0.64). Summarize published ELN/WHO classification and targeted FLT3 therapy concepts.',
    datasetBadges: [
      'WHO Hematolymphoid 5th Ed. (ICD-11: 2A60.3)',
      'ELN Risk Classification: FLT3-ITD + NPM1',
      'RATIFY & QuANTUM-First References',
    ],
    structuredMetrics: [
      { label: 'Published Classification', value: 'Acute Myeloid Leukemia with NPM1 & FLT3-ITD Co-Mutation' },
      { label: 'Guideline Induction Context', value: 'Intensive 7+3 + FLT3 Inhibitor (Midostaurin / Quizartinib)' },
      { label: 'Relapsed Trial Reference', value: 'Gilteritinib (ADMIRAL Phase III Reference)' },
      { label: 'Monitoring Concept', value: 'NPM1 RT-qPCR & FLT3-ITD MRD Assessment' },
    ],
    instantResponse: `### Educational Oncology Case Context (Synthetic Reference)
**Published Classification Reference: Acute Myeloid Leukemia (AML) with Mutated NPM1 and FLT3-ITD (ICD-11: 2A60.3 · ELN Intermediate-Risk)**
*Educational note: Hyperleukocytosis and thrombocytopenia with gingival bleeding represent urgent hematologic findings requiring immediate inpatient hematology evaluation.*

- **Molecular Context:** Cytoplasmic **NPM1** mutation disrupts myeloid maturation (often correlating with CD34-negative, Auer-rod-positive blasts), while **FLT3-ITD** drives constitutive tyrosine kinase signaling associated with elevated white blood cell counts.

### Guideline-Referenced Hematology Concepts to Discuss with a Specialist
1. **Urgent Inpatient Stabilization & Tumor Lysis Monitoring:**
   - Hematology teams evaluate cytoreduction, IV hydration, and tumor lysis syndrome prophylaxis urgently when blast counts and LDH are elevated.
2. **Targeted Induction Context (RATIFY / QuANTUM-First References):**
   - For intensive-chemotherapy-eligible patients with FLT3-ITD AML, published guidelines reference combining standard cytarabine/anthracycline induction with a **FLT3 inhibitor** (such as **midostaurin** or **quizartinib**), individualized to cardiac QTc and comorbidities.
3. **Measurable Residual Disease (MRD) & Post-Remission Discussion:**
   - Hematologists routinely track **NPM1 RT-qPCR** and **FLT3-ITD NGS MRD** to inform consolidation and stem cell transplant discussions, and reference **gilteritinib** (ADMIRAL trial) in relapsed/refractory settings.`,
  },
  {
    id: 'llm-dpyd-cpic',
    shortLabel: 'CPIC Pharmacogenomic Reference: DPYD Carrier & Fluoropyrimidines',
    fullPrompt:
      'Educational pharmacogenomic reference: A patient with Stage IIIB colon adenocarcinoma is being evaluated for adjuvant CAPOX or FOLFOX, and germline genotyping detects heterozygous DPYD c.2846A>T (p.D949V, Activity Score 1.5). Summarize the published CPIC dosing and safety monitoring guidance for discussion with an oncology pharmacist.',
    datasetBadges: [
      'CPIC Level A Guideline',
      'DPYD Intermediate Metabolizer',
      'IDEA Collaboration Reference',
    ],
    structuredMetrics: [
      { label: 'CPIC Phenotype', value: 'DPYD Intermediate Metabolizer (Activity Score 1.5)' },
      { label: 'Published CPIC Guidance', value: 'Discuss ~50% starting dose reduction of 5-FU / Capecitabine' },
      { label: 'Oxaliplatin Context', value: 'Not metabolized by DPD enzyme (confirm full plan with MD)' },
      { label: 'Duration Trial Context', value: 'IDEA Collaboration: 3 vs. 6 months adjuvant duration review' },
    ],
    instantResponse: `### Published CPIC Pharmacogenomic Reference (Educational Summary)
**Germline Variant: Heterozygous DPYD c.2846A>T (p.Asp949Val) — Fluoropyrimidine Intermediate Metabolizer (CPIC Activity Score 1.5)**
*Educational note: Confirm all chemotherapy dosing directly with your treating oncologist and oncology pharmacist—never adjust doses on your own.*

- **Enzymatic Mechanism:** Dihydropyrimidine dehydrogenase (DPD) breaks down >80% of 5-Fluorouracil (5-FU) and Capecitabine. A heterozygous **c.2846A>T** allele reduces DPD activity by roughly half, meaning standard full starting doses carry a substantially higher risk of severe neutropenia, mucositis, and diarrhea.

### Published CPIC Concepts to Review with Your Oncology Team
1. **Starting Dose Adjustment Context (CPIC Guideline):**
   - Published CPIC guidelines recommend discussing a **~50% reduction in the starting fluoropyrimidine dose** (5-FU or Capecitabine) for intermediate metabolizers, followed by careful clinical/laboratory tolerance assessment in subsequent cycles.
2. **Non-DPD Partner Agents:** Oxaliplatin is not cleared via DPD, so oncologists evaluate its dosing independently based on renal function and neuropathy risk.
3. **Adjuvant Duration Context (IDEA Collaboration):** Depending on T/N risk group (e.g., T1–3 N1 vs. T4/N2), oncologists often discuss 3 months versus 6 months of CAPOX/FOLFOX to balance recurrence reduction against cumulative nerve tingling.
4. **Severe Toxicity Awareness:** Oncology teams also maintain emergency protocols (including uridine triacetate within 96 hours in cases of acute severe overexposure) and monitor closely for early mucositis, diarrhea, or fever.`,
  },
];
