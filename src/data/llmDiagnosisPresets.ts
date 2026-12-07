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
    shortLabel: 'Diagnose 44F Never-Smoker Lung Mass + EML4-ALK Fusion',
    fullPrompt:
      '44-year-old female never-smoker presenting with dry cough, right upper lobe spiculated mass (3.6 cm), pleural effusion, and 2 sub-centimeter cerebellar lesions. Biopsy is TTF-1+, Napsin A+, RNA-seq confirms EML4-ALK Variant 3a/b fusion (E6;A20). Synthesize definitive diagnosis and first-line CNS-active protocol.',
    datasetBadges: [
      'WHO 5th Ed. Thoracic (ICD-11: 2C25.0)',
      'ESCAT Tier IA: EML4-ALK Fusion',
      'CROWN Phase III Benchmark',
    ],
    structuredMetrics: [
      { label: 'Primary Diagnosis', value: 'Stage IVB ALK-Positive Non-Small Cell Lung Adenocarcinoma' },
      { label: '1st-Line Agent', value: 'Lorlatinib 100 mg PO QD (3rd-Gen Macrocyclic ALK TKI)' },
      { label: '5-Year PFS & CNS Control', value: '60% 5-Yr PFS · 82% Intracranial Complete Response' },
      { label: 'Resistance Guard', value: 'Covers ALK G1202R solvent-front mutation' },
    ],
    instantResponse: `### Definitive Oncology Diagnosis
**Stage IVB (cT2a N2 M1c) ALK-Rearranged Pulmonary Adenocarcinoma (ICD-11: 2C25.0)**
- **Histopathological & Molecular Convergence:** TTF-1 and Napsin A positivity confirm primary pulmonary adenocarcinoma lineage. The in-frame **EML4-ALK Variant 3a/b (E6;A20)** fusion drives constitutive ALK tyrosine kinase dimerization via the STAT3, PI3K/AKT, and RAS/ERK pathways. Variant 3 carries higher propensity for central nervous system tropism, explaining the synchronous cerebellar metastases.

### Precision First-Line Pharmacotherapy Protocol
1. **Lorlatinib (Lorbrena) — 100 mg PO Once Daily (Continuous)**
   - **Clinical Benchmark (CROWN Trial 5-Year Follow-Up):** Median progression-free survival (PFS) exceeds 60 months (Hazard Ratio 0.19 vs. crizotinib), with an **82% intracranial complete response rate** and 92% 5-year freedom from intracranial progression.
   - **Why Defer Whole-Brain Radiation:** Lorlatinib crosses the blood-brain barrier with a CSF-to-free-plasma ratio of ~0.75, rapidly clearing sub-centimeter cerebellar lesions without neurocognitive radiation toxicity.
2. **Alternative First-Line Option:** **Alectinib 600 mg PO BID with food** (ALEX Trial: 34.8-month median PFS).
3. **Metabolic & Pharmacogenomic Monitoring:** Check fasting lipid panel at Baseline and Day 28 (manage hypercholesterolemia/hypertriglyceridemia with Rosuvastatin rather than CYP3A4-interacting statins like Simvastatin).`,
  },
  {
    id: 'llm-pdac-brca2',
    shortLabel: 'Diagnose Jaundice + CA 19-9 1,480 + Germline BRCA2 Pancreatic Mass',
    fullPrompt:
      '59-year-old male with painless obstructive jaundice, total bilirubin 5.8 mg/dL, CA 19-9 1,480 U/mL, 3.1 cm pancreatic head mass abutting SMV (<180°), and 4 hepatic lesions. NGS shows KRAS G12D, TP53 R175H, and Germline BRCA2 c.5946delT (6174delT) with LOH. Provide diagnosis and synthetic-lethality regimen.',
    datasetBadges: [
      'WHO Digestive System (ICD-11: 2C10.0)',
      'Germline BRCA2 HRD Synthetic Lethality',
      'PRODIGE-4 / POLO Trial Protocol',
    ],
    structuredMetrics: [
      { label: 'Primary Diagnosis', value: 'Stage IV HRD-Positive Pancreatic Ductal Adenocarcinoma (PDAC)' },
      { label: 'Induction Regimen', value: 'mFOLFIRINOX (q14d) or NALIRIFOX (NAPOLI-3)' },
      { label: 'Maintenance Switch', value: 'Olaparib 300 mg PO BID (PARP1/2 Trapping)' },
      { label: 'Mandatory PGx Gate', value: 'Screen UGT1A1*28 & DPYD prior to Cycle 1' },
    ],
    instantResponse: `### Definitive Oncology Diagnosis
**Stage IV (cT2 N1 M1) Homologous Recombination-Deficient (HRD) Pancreatic Ductal Adenocarcinoma (ICD-11: 2C10.0)**
- **Molecular Pathogenesis:** Biallelic inactivation of **BRCA2 (c.5946delT with loss of heterozygosity)** disables homologous recombination double-strand DNA repair. Tumor cells become uniquely vulnerable to **platinum-induced interstrand DNA crosslinks** and **PARP1/2 enzyme trapping**.

### Two-Phase Precision Pharmacotherapy Protocol
1. **Immediate Biliary Decompression:** Endoscopic retrograde cholangiopancreatography (ERCP) with covered self-expanding metal stent to normalize bilirubin (< 1.5 mg/dL) prior to irinotecan administration.
2. **Phase 1 — Platinum Induction (16 Weeks / 8 Cycles): mFOLFIRINOX (Every 14 Days)**
   - **Dosing:** Oxaliplatin 85 mg/m² IV + Leucovorin 400 mg/m² IV + Irinotecan 150 mg/m² IV + 5-Fluorouracil 2,400 mg/m² continuous 46-hour infusion.
   - **Response Advantage:** BRCA2-deficient PDAC achieves >65% objective response rate to platinum doublets/triplets.
3. **Phase 2 — Chemotherapy-Free Maintenance (POLO Trial):**
   - Upon achieving stable or responding disease after 16 weeks of platinum therapy, switch to oral **Olaparib 300 mg PO BID**, doubling progression-free survival while allowing recovery from oxaliplatin neuropathy.
4. **CPIC Pharmacogenomic Safety Gate:** Verify **DPYD** (for 5-FU) and **UGT1A1*28** (reduce Irinotecan starting dose by 30% if homozygous *28/*28 to prevent severe neutropenia).`,
  },
  {
    id: 'llm-aml-flt3',
    shortLabel: 'Diagnose WBC 48.2k + Auer Rods + FLT3-ITD & NPM1 Leukemia',
    fullPrompt:
      '52-year-old female with gingival bleeding, WBC 48,200/µL, platelets 22,000/µL, LDH 940 U/L. Bone marrow shows 68% myeloblasts with Auer rods (MPO+, CD33+, CD34-, CD117+). Genomics: NPM1 Exon 12 type A insertion and FLT3-ITD (allelic ratio 0.64). Provide diagnosis and targeted induction + maintenance.',
    datasetBadges: [
      'WHO Hematolymphoid 5th Ed. (ICD-11: 2A60.3)',
      'FLT3-ITD High Allelic Ratio (0.64)',
      'RATIFY & QuANTUM-First Benchmarks',
    ],
    structuredMetrics: [
      { label: 'Primary Diagnosis', value: 'Acute Myeloid Leukemia with NPM1 & FLT3-ITD Co-Mutation' },
      { label: 'Induction Backbone', value: '7+3 (Cytarabine + Daunorubicin) + Quizartinib or Midostaurin' },
      { label: 'Relapse / Maintenance', value: 'Gilteritinib 120 mg PO QD (ADMIRAL Trial)' },
      { label: 'MRD Target', value: 'NPM1 RT-qPCR & FLT3-ITD NGS < 0.01% post-Cycle 2' },
    ],
    instantResponse: `### Definitive Oncology Diagnosis
**Acute Myeloid Leukemia (AML) with Mutated NPM1 and High-Allelic-Ratio FLT3-ITD (ICD-11: 2A60.3 · ELN Intermediate-Risk)**
- **Pathophysiological Synthesis:** Cytoplasmic dislocation of **NPM1 ( NPM1c+ )** blocks myeloid differentiation (explaining CD34 negativity and Auer-rod blasts), while the internal tandem duplication of **FLT3-ITD (AR 0.64)** drives hyperleukocytosis via constitutive STAT5 phosphorylation.

### Precision Induction, Consolidation & Targeted Protocol
1. **Immediate Cytoreduction & TLS Prophylaxis (Day 0):**
   - Initiate **Hydroxyurea 2,000 mg PO BID**, aggressive IV hydration, and **Rasburicase 3 mg IV** to prevent tumor lysis syndrome while WBC > 40,000/µL.
2. **Targeted Remission Induction (QuANTUM-First / RATIFY Protocol):**
   - **Days 1–7:** Continuous IV Cytarabine 100–200 mg/m²/day.
   - **Days 1–3:** Daunorubicin 60 mg/m² IV daily.
   - **Days 8–21:** Oral **Quizartinib 40 mg PO QD** (selective Type II FLT3 inhibitor) or **Midostaurin 50 mg PO BID**.
3. **Post-Remission Strategy:**
   - Monitor **NPM1 transcript levels by RT-qPCR** and **FLT3-ITD by ultra-deep NGS** after Consolidation Cycle 2. If MRD persists or relapse occurs, transition to **Gilteritinib 120 mg PO QD** and evaluate for allogeneic stem cell transplantation.`,
  },
  {
    id: 'llm-dpyd-cpic',
    shortLabel: 'CPIC Pharmacogenomic Protocol for DPYD Carrier on FOLFOX/Capecitabine',
    fullPrompt:
      'Patient with Stage IIIB colon adenocarcinoma is scheduled for adjuvant CAPOX or FOLFOX, and pre-treatment genotyping detects heterozygous DPYD c.2846A>T (p.D949V, Activity Score 1.0–1.5). What is the exact CPIC dosing and monitoring protocol?',
    datasetBadges: [
      'CPIC Level A Guideline',
      'DPYD Intermediate Metabolizer',
      'IDEA Collaboration Adjuvant Colon',
    ],
    structuredMetrics: [
      { label: 'Metabolizer Phenotype', value: 'DPYD Intermediate Metabolizer (50% DPD Enzyme Activity)' },
      { label: 'Mandatory Dose Rule', value: 'Reduce 5-FU / Capecitabine Starting Dose by 50%' },
      { label: 'Oxaliplatin Dose', value: 'Maintain Full Dose (130 mg/m² CAPOX or 85 mg/m² FOLFOX)' },
      { label: 'Duration Optimization', value: '3 Months CAPOX (4 Cycles) Non-Inferior & 3x Less Neuropathy' },
    ],
    instantResponse: `### CPIC Pharmacogenomic Diagnosis & Dosing Protocol
**Heterozygous DPYD c.2846A>T (p.Asp949Val) — Fluoropyrimidine Intermediate Metabolizer (CPIC Activity Score 1.5)**
- **Enzymatic Mechanism:** Dihydropyrimidine dehydrogenase (DPD) catabolizes >80% of administered 5-Fluorouracil (5-FU) and Capecitabine into inactive dihydrofluorouracil. A heterozygous **c.2846A>T** allele reduces hepatic DPD clearance by ~50%. Administering a 100% standard fluoropyrimidine dose results in supratherapeutic 5-FU accumulation and life-threatening Grade 4 neutropenia, mucositis, and enterocolitis.

### Exact Clinical Action Plan
1. **Mandatory 50% Fluoropyrimidine Starting Dose Reduction:**
   - **If using CAPOX:** Reduce Capecitabine from 1,000 mg/m² BID to **500 mg/m² PO BID (Days 1–14 q21d)**.
   - **If using mFOLFOX6:** Reduce 5-FU bolus to **200 mg/m²** and 46-hour infusion to **1,200 mg/m²**.
2. **Preserve Full Oxaliplatin Dose:** Oxaliplatin is cleared renally without DPD involvement; administer full **130 mg/m² IV Day 1 (CAPOX)** or **85 mg/m² IV Day 1 (FOLFOX)**.
3. **Cycle 2 Pharmacokinetic / Clinical Titration:** If Cycle 1 is tolerated with Grade 0–1 mucositis and ANC > 1,500/µL on Day 21, cautiously escalate fluoropyrimidine to 65–75% in Cycle 2.
4. **Emergency Antidote:** In the event of accidental fluoropyrimidine overexposure, administer **Uridine Triacetate (Vistogard) 10 g PO every 6 hours for 20 doses** within 96 hours.`,
  },
];
