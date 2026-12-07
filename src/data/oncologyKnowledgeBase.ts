import {
  EXPANDED_WORLD_ONCOLOGY_ENTITIES,
  PAN_CANCER_PHARMACOTHERAPY_INDEX,
  PAN_CANCER_GENOMIC_HALLMARKS,
  GLOBAL_ONCOLOGY_CORPUS_STATS,
} from './globalOncologyEncyclopedia.ts';

export {
  PAN_CANCER_PHARMACOTHERAPY_INDEX,
  PAN_CANCER_GENOMIC_HALLMARKS,
  GLOBAL_ONCOLOGY_CORPUS_STATS,
};

export interface OncologyEntity {
  id: string;
  name: string;
  system: string;
  histology: string;
  icd11Code: string;
  driverMutations: {
    gene: string;
    variant: string;
    prevalence: string;
    pathway: string;
    actionabilityTier: string;
  }[];
  biomarkers: {
    marker: string;
    referenceRange: string;
    diagnosticThreshold: string;
    clinicalSignificance: string;
  }[];
  stagingSummary: string;
  firstLineRegimens: {
    regimenName: string;
    agents: string[];
    mechanismOfAction: string;
    indicationCriteria: string;
    dosingSchedule: string;
    medianPFS: string;
    objectiveResponseRate: string;
    keyToxicities: string[];
    pharmacogenomicWatch: string;
  }[];
  secondLineAndSalvage: {
    regimenName: string;
    mechanismOfAction: string;
    indicationCriteria: string;
    medianOSOrPFS: string;
  }[];
  hallmarkPresentation: string[];
  differentialMimics: string[];
}

export interface SampleClinicalReport {
  id: string;
  title: string;
  documentType: string;
  patientContext: string;
  dateCollected: string;
  rawReportText: string;
}

export interface SampleDiagnosticCase {
  id: string;
  title: string;
  demographics: string;
  presentingSymptoms: string;
  biomarkersAndLabs: string;
  imagingAndHistology: string;
  genomicProfile: string;
}

export const GLOBAL_ONCOLOGY_KNOWLEDGE_BASE: OncologyEntity[] = [
  {
    id: 'nsclc-egfr-alk',
    name: 'Non-Small Cell Lung Adenocarcinoma (NSCLC)',
    system: 'Thoracic Oncology',
    histology: 'Acinar / Lepidic / Solid Pulmonary Adenocarcinoma (TTF-1+, Napsin A+)',
    icd11Code: '2C25.0',
    driverMutations: [
      {
        gene: 'EGFR',
        variant: 'Exon 19 Deletion (delE746-A750) or Exon 21 L858R',
        prevalence: '15–20% Western / 45–55% East Asian cohorts',
        pathway: 'ErbB Receptor Tyrosine Kinase -> PI3K/AKT/mTOR & RAS/RAF/MEK',
        actionabilityTier: 'ESCAT Tier IA / FDA & EMA Approved First-Line'
      },
      {
        gene: 'EGFR',
        variant: 'Exon 20 Insertion (insASV / insSVD)',
        prevalence: '4–10% of EGFR-mutant NSCLC',
        pathway: 'Steric hindrance of C-helix conformation in ATP-binding pocket',
        actionabilityTier: 'ESCAT Tier IA (Amivantamab + Chemotherapy)'
      },
      {
        gene: 'ALK',
        variant: 'EML4-ALK Fusion (Variant 1 E13;A20 / Variant 3a/b E6;A20)',
        prevalence: '4–7% of lung adenocarcinomas (enriched in never-smokers)',
        pathway: 'Constitutive ALK kinase dimerization -> STAT3 / MAPK signaling',
        actionabilityTier: 'ESCAT Tier IA (Lorlatinib / Alectinib)'
      },
      {
        gene: 'KRAS',
        variant: 'G12C (c.34G>T)',
        prevalence: '12–14% of lung adenocarcinomas',
        pathway: 'GTPase switch-II pocket constitutive activation',
        actionabilityTier: 'ESCAT Tier IA (Sotorasib / Adagrasib)'
      },
      {
        gene: 'MET',
        variant: 'Exon 14 Skipping (METex14) or High-Level Amplification (GCN >= 10)',
        prevalence: '3–4% of NSCLC (enriched in sarcomatoid histology)',
        pathway: 'Impaired Cbl-mediated ubiquitin degradation of HGF receptor',
        actionabilityTier: 'ESCAT Tier IA (Capmatinib / Tepotinib)'
      }
    ],
    biomarkers: [
      {
        marker: 'PD-L1 Tumor Proportion Score (TPS, 22C3 pharmDx)',
        referenceRange: '< 1% (Negative)',
        diagnosticThreshold: '>= 50% High Expression / 1–49% Low Expression',
        clinicalSignificance: 'Determines monotherapy immune checkpoint blockade eligibility in driver-negative disease'
      },
      {
        marker: 'CEA (Carcinoembryonic Antigen)',
        referenceRange: '0.0 – 3.0 ng/mL (non-smokers)',
        diagnosticThreshold: '> 10.0 ng/mL often correlates with metastatic adenocarcinoma burden',
        clinicalSignificance: 'Serial kinetic monitoring of systemic tumor burden and CNS relapse'
      },
      {
        marker: 'ctDNA Variant Allele Fraction (VAF)',
        referenceRange: 'Undetectable (< 0.05%)',
        diagnosticThreshold: ' Clearance by Week 6 predicts durable PFS; emergent C797S or MET amp signals resistance',
        clinicalSignificance: 'Real-time molecular response and clonal resistance detection'
      }
    ],
    stagingSummary: 'AJCC 8th/9th Edition TNM: Stage IVA (M1a pleural/contralateral nodules or M1b single extrathoracic lesion) vs Stage IVB (M1c multiple extrathoracic lesions in brain, bone, liver, or adrenal).',
    firstLineRegimens: [
      {
        regimenName: 'Osimertinib (FLAURA / FLAURA2 Regimen)',
        agents: ['Osimertinib 80 mg PO QD', 'Optional: Pemetrexed 500 mg/m2 + Carboplatin AUC 5 q3w (FLAURA2 for CNS/L858R high burden)'],
        mechanismOfAction: 'Irreversible 3rd-generation EGFR TKI covalently binding C797 residue with high blood-brain barrier penetration',
        indicationCriteria: 'Stage IV or recurrent EGFR Exon 19 del or L858R mutated NSCLC',
        dosingSchedule: '80 mg orally once daily continuously; or combined with 4 cycles platinum-pemetrexed followed by maintenance',
        medianPFS: '18.9 months (monotherapy) / 25.5 months (combination with platinum-pemetrexed)',
        objectiveResponseRate: '80% – 83% (CNS ORR 91%)',
        keyToxicities: ['Paronychia and dry skin (42%)', 'Diarrhea (48%)', 'QTc interval prolongation (4%)', 'Interstitial Lung Disease / Pneumonitis (3.8%)'],
        pharmacogenomicWatch: 'CYP3A4 strong inducers decrease osimertinib exposure; monitor baseline ECG for QTcF > 470 ms.'
      },
      {
        regimenName: 'Lorlatinib (CROWN Regimen)',
        agents: ['Lorlatinib 100 mg PO QD'],
        mechanismOfAction: 'Macrocyclic 3rd-generation ALK/ROS1 TKI engineered to cross blood-brain barrier and overcome G1202R resistance',
        indicationCriteria: 'ALK-rearranged advanced NSCLC',
        dosingSchedule: '100 mg orally once daily',
        medianPFS: '> 60 months (5-year PFS 60% in CROWN trial)',
        objectiveResponseRate: '81% (Intracranial complete response rate 71%)',
        keyToxicities: ['Hypercholesterolemia (72%) and Hypertriglyceridemia (66%)', 'Peripheral edema (56%)', 'Cognitive/mood alterations (21%)'],
        pharmacogenomicWatch: 'Contraindicated with strong CYP3A inducers (risk of severe hepatotoxicity); initiate rosuvastatin or pravastatin early.'
      },
      {
        regimenName: 'Pembrolizumab + Pemetrexed + Carboplatin (KEYNOTE-189)',
        agents: ['Pembrolizumab 200 mg IV', 'Pemetrexed 500 mg/m2 IV', 'Carboplatin AUC 5 IV'],
        mechanismOfAction: 'Humanized IgG4 anti-PD-1 monoclonal antibody + antifolate antimetabolite + DNA cross-linking platinum',
        indicationCriteria: 'Non-squamous NSCLC without actionable EGFR/ALK/ROS1 genomic drivers',
        dosingSchedule: 'Every 21 days for 4 cycles, followed by Pembrolizumab + Pemetrexed maintenance',
        medianPFS: '9.0 months (5-year OS 19.4%)',
        objectiveResponseRate: '48.3%',
        keyToxicities: ['Immune-mediated pneumonitis, colitis, or thyroiditis', 'Myelosuppression (neutropenia/anemia)', 'Renal tubular toxicity'],
        pharmacogenomicWatch: 'Requires Folic Acid 400–1000 mcg PO daily and Vitamin B12 1000 mcg IM q9w supplementation to prevent severe antifolate toxicity.'
      }
    ],
    secondLineAndSalvage: [
      {
        regimenName: 'Amivantamab + Lazertinib + Carboplatin/Pemetrexed (MARIPOSA-2)',
        mechanismOfAction: 'Bispecific EGFR-MET antibody directing immune effector cell trogocytosis + 3rd-gen CNS-active EGFR TKI',
        indicationCriteria: 'Post-osimertinib progression driven by MET amplification or C797S',
        medianOSOrPFS: 'Median PFS 8.3 months vs 4.2 months with chemotherapy alone'
      },
      {
        regimenName: 'Trastuzumab Deruxtecan (Enhertu 5.4 mg/kg q3w)',
        mechanismOfAction: 'HER2-directed antibody-drug conjugate (ADC) with topoisomerase I inhibitor payload (DXd, DAR ~8)',
        indicationCriteria: 'ERBB2 (HER2) activating mutation (e.g., Y772_A775dupYVMA)',
        medianOSOrPFS: 'ORR 49%, Median PFS 9.9 months'
      }
    ],
    hallmarkPresentation: [
      'Persistent non-productive cough or hemoptysis',
      'Spiculated subsolid or solid peripheral pulmonary mass with pleural retraction on CT',
      'Osteolytic bone lesions or ring-enhancing cerebral metastases at grey-white junction',
      'Exudative pleural effusion with positive cytology for TTF-1+ adenocarcinoma'
    ],
    differentialMimics: [
      'Pulmonary tuberculosis or non-tuberculous mycobacterial cavitation',
      'Organizing pneumonia or IgG4-related pulmonary pseudotumor',
      'Metastatic breast, colorectal, or thyroid adenocarcinoma to lung parenchyma'
    ]
  },
  {
    id: 'breast-her2-tnbc-hr',
    name: 'Invasive Ductal & Lobular Breast Carcinoma',
    system: 'Breast Oncology',
    histology: 'Invasive Mammary Carcinoma of No Special Type (NST) or Pleomorphic Lobular (E-cadherin loss)',
    icd11Code: '2C60',
    driverMutations: [
      {
        gene: 'ERBB2 (HER2)',
        variant: ' Amplification (IHC 3+ or ISH HER2/CEP17 ratio >= 2.0) or HER2-Low (IHC 1+ or 2+/ISH-)',
        prevalence: '15–20% HER2-Positive / 55–60% HER2-Low',
        pathway: 'Heterodimerization with HER3 -> hyperactivation of PI3K/AKT survival cascade',
        actionabilityTier: 'ESCAT Tier IA (Trastuzumab/Pertuzumab / Trastuzumab Deruxtecan)'
      },
      {
        gene: 'PIK3CA',
        variant: 'Hotspot mutations H1047R (Kinase domain), E545K, E542K (Helical domain)',
        prevalence: '35–40% of HR+/HER2- breast cancers',
        pathway: 'p110alpha catalytic subunit hyperactivation driving endocrine resistance',
        actionabilityTier: 'ESCAT Tier IA (Inavolisib / Alpelisib / Capivasertib)'
      },
      {
        gene: 'BRCA1 / BRCA2 / PALB2',
        variant: 'Germline or somatic pathogenic truncating variants (HRD-positive)',
        prevalence: '5–10% across breast carcinoma (up to 15–20% in Triple-Negative)',
        pathway: 'Homologous Recombination Deficiency -> synthetic lethality with PARP1/2 trapping',
        actionabilityTier: 'ESCAT Tier IA (Olaparib / Talazoparib)'
      },
      {
        gene: 'ESR1',
        variant: 'Ligand-binding domain mutations (Y537S, D538G)',
        prevalence: '30–40% acquired after prior Aromatase Inhibitor exposure',
        pathway: 'Estrogen-independent constitutive transcriptional activation of ER-alpha',
        actionabilityTier: 'ESCAT Tier IA (Elacestrant oral SERD)'
      }
    ],
    biomarkers: [
      {
        marker: 'Estrogen Receptor (ER) & Progesterone Receptor (PR) by IHC',
        referenceRange: '0% Nuclear Staining',
        diagnosticThreshold: '1–10% ER-Low Positive / >10% ER-Positive',
        clinicalSignificance: 'Dictates sensitivity to CDK4/6 inhibition and endocrine degradation'
      },
      {
        marker: 'Ki-67 Proliferation Index',
        referenceRange: '< 10% Low proliferation',
        diagnosticThreshold: '>= 20% indicates high proliferative Luminal B phenotype',
        clinicalSignificance: 'Guides adjuvant abemaciclib eligibility and neoadjuvant chemotherapy response prediction'
      },
      {
        marker: 'CA 15-3 / CA 27.29',
        referenceRange: '< 30 U/mL',
        diagnosticThreshold: '> 50 U/mL or >25% serial rise',
        clinicalSignificance: 'Surveillance of visceral and osseous disease dynamics alongside CT/Bone Scan'
      }
    ],
    stagingSummary: 'AJCC 8th Edition combines Anatomical TNM (Tumor size, Nodal burden, Metastasis) with Prognostic Biological Factors (Grade 1-3, ER, PR, HER2, and Oncotype DX 21-gene Recurrence Score).',
    firstLineRegimens: [
      {
        regimenName: 'Ribociclib + Letrozole or Fulvestrant (MONALEESA-2 / NATALEE)',
        agents: ['Ribociclib 600 mg PO QD (Days 1–21 of 28-day cycle)', 'Letrozole 2.5 mg PO QD (+ GnRH agonist if premenopausal)'],
        mechanismOfAction: 'Selective CDK4/6 kinase inhibitor preventing Retinoblastoma (Rb) phosphorylation and G1-to-S phase cell cycle arrest',
        indicationCriteria: 'HR-positive, HER2-negative advanced or high-risk early breast cancer',
        dosingSchedule: '21 days on, 7 days off alongside continuous daily aromatase inhibition',
        medianPFS: '25.3 months (Median OS 63.9 months in first-line metastatic setting)',
        objectiveResponseRate: '54.5%',
        keyToxicities: ['Grade 3/4 Neutropenia (60%, non-febrile)', 'Hepatobiliary transaminitis (10%)', 'QTcF prolongation (>480 ms in 3.3%)'],
        pharmacogenomicWatch: 'Perform ECG at baseline, Day 14 of Cycle 1, and Day 1 of Cycle 2; avoid concomitant strong CYP3A4 inhibitors.'
      },
      {
        regimenName: 'Trastuzumab Deruxtecan (DESTINY-Breast03 / 04 / 06)',
        agents: ['Trastuzumab Deruxtecan (T-DXd) 5.4 mg/kg IV q3w'],
        mechanismOfAction: 'Cleavable tetrapeptide-based HER2 ADC with membrane-permeable topoisomerase I payload exerting potent bystander killing effect',
        indicationCriteria: 'HER2-positive (IHC 3+/ISH+) as well as HER2-Low (IHC 1+, 2+/ISH-) and HER2-Ultralow metastatic breast cancer',
        dosingSchedule: '5.4 mg/kg IV infusion every 21 days',
        medianPFS: '28.8 months in HER2+ (DESTINY-Breast03) / 13.2 months in HR+ HER2-Low/Ultralow (DB-06)',
        objectiveResponseRate: '78.5% (HER2+) / 57.3% (HER2-Low)',
        keyToxicities: ['Interstitial Lung Disease / Pneumonitis (10–15%, requires immediate high-dose corticosteroids at Grade 1)', 'Nausea/Vomiting', 'Neutropenia', 'Left Ventricular Ejection Fraction decline'],
        pharmacogenomicWatch: 'High-resolution chest CT every 6–9 weeks to detect asymptomatic Grade 1 ILD (ground-glass opacities).'
      },
      {
        regimenName: 'Pembrolizumab + Nab-Paclitaxel / Carboplatin-Gemcitabine (KEYNOTE-355 / KEYNOTE-522)',
        agents: ['Pembrolizumab 200 mg IV q3w', 'Nab-Paclitaxel 100 mg/m2 Days 1, 8, 15'],
        mechanismOfAction: 'PD-1 immune checkpoint blockade combined with albumin-bound microtubule stabilization',
        indicationCriteria: 'Triple-Negative Breast Cancer (TNBC) with PD-L1 CPS >= 10 (metastatic) or Stage II-III neoadjuvant',
        dosingSchedule: '21-day cycles (or 28-day taxane schedule)',
        medianPFS: '9.7 months in PD-L1 CPS >= 10 metastatic TNBC; 64.8% pCR in early TNBC',
        objectiveResponseRate: '53.2%',
        keyToxicities: ['Peripheral sensory neuropathy', 'Immune-mediated endocrinopathies (hypothyroidism, adrenal insufficiency)', 'Myelosuppression'],
        pharmacogenomicWatch: 'Screen morning serum cortisol and TSH prior to every cycle.'
      }
    ],
    secondLineAndSalvage: [
      {
        regimenName: 'Sacituzumab Govitecan (Trodelvy 10 mg/kg Days 1 & 8 q21d)',
        mechanismOfAction: 'Trop-2 directed antibody-drug conjugate linked to SN-38 (active metabolite of irinotecan)',
        indicationCriteria: 'Pre-treated metastatic TNBC or HR+/HER2- metastatic breast cancer',
        medianOSOrPFS: 'Median OS 12.1 months vs 6.7 months with single-agent chemotherapy in ASCENT trial'
      },
      {
        regimenName: 'Capivasertib + Fulvestrant (CAPItello-291)',
        mechanismOfAction: 'Pan-AKT (AKT1/2/3) serine/threonine kinase inhibitor + Selective Estrogen Receptor Degrader',
        indicationCriteria: 'PIK3CA, AKT1, or PTEN-altered HR+/HER2- progression post-CDK4/6 inhibitor',
        medianOSOrPFS: 'Median PFS 7.3 months vs 3.1 months'
      }
    ],
    hallmarkPresentation: [
      'Irregular spiculated mass with pleomorphic linear branching microcalcifications on diagnostic mammography (BI-RADS 5)',
      'Axillary lymphadenopathy with cortical thickening (>3 mm) and loss of fatty hilum on ultrasound',
      'Peau d’orange dermal edema or nipple inversion',
      'Sclerotic/lytic axial skeletal metastases or hepatic nodules in advanced stages'
    ],
    differentialMimics: [
      'Radial scar / Complex sclerosing lesion',
      'Idiopathic granulomatous mastitis (can mimic inflammatory breast carcinoma)',
      'Fat necrosis post-trauma or biopsy',
      'Fibroadenoma or phyllodes tumor'
    ]
  },
  {
    id: 'crc-msi-kras-braf',
    name: 'Colorectal Adenocarcinoma (CRC)',
    system: 'Gastrointestinal Oncology',
    histology: 'Gland-Forming / Mucinous / Signet-Ring Colorectal Adenocarcinoma (CDX2+, CK20+, CK7-)',
    icd11Code: '2B90',
    driverMutations: [
      {
        gene: 'MMR / MSI Status (MLH1, MSH2, MSH6, PMS2)',
        variant: 'dMMR / MSI-High (Microsatellite Instability-High / TMB >= 10 mut/Mb)',
        prevalence: '15% of localized CRC / 4–5% of Stage IV mCRC',
        pathway: 'Hypermutated neoantigen load from defective DNA mismatch repair (Lynch Syndrome or MLH1 promoter hypermethylation)',
        actionabilityTier: 'ESCAT Tier IA (Pembrolizumab / Nivolumab + Ipilimumab)'
      },
      {
        gene: 'KRAS / NRAS',
        variant: 'Codons 12, 13, 59, 61, 117, 146 mutations (including KRAS G12D, G12V, G12C)',
        prevalence: '45–50% of colorectal carcinomas',
        pathway: 'Constitutive MAPK activation rendering upstream anti-EGFR antibodies (Cetuximab/Panitumumab) ineffective',
        actionabilityTier: 'ESCAT Tier IA negative predictor for EGFR mAb; KRAS G12C positive for Adagrasib/Sotorasib + Cetuximab'
      },
      {
        gene: 'BRAF',
        variant: 'V600E (c.1799T>A)',
        prevalence: '8–12% of mCRC (strongly associated with right-sided primary and serrated pathway)',
        pathway: 'Monomeric BRAF kinase hyperactivation with rapid EGFR feedback reactivation if inhibited alone',
        actionabilityTier: 'ESCAT Tier IA (Encorafenib + Cetuximab + mFOLFOX6 per BREAKWATER)'
      },
      {
        gene: 'ERBB2 (HER2)',
        variant: 'Amplification (IHC 3+ or FISH+) in RAS/BRAF wild-type tumors',
        prevalence: '3–5% of RAS-wild-type left-sided mCRC',
        pathway: 'HER2 overexpression driving resistance to anti-EGFR monotherapy',
        actionabilityTier: 'ESCAT Tier IA (Tucatinib + Trastuzumab per MOUNTAINEER)'
      }
    ],
    biomarkers: [
      {
        marker: 'CEA (Carcinoembryonic Antigen)',
        referenceRange: '< 3.0 ng/mL (non-smoker) / < 5.0 ng/mL (smoker)',
        diagnosticThreshold: '> 5.0 ng/mL baseline prognostic; postoperative failure to normalize indicates occult micrometastatic disease',
        clinicalSignificance: 'Primary longitudinal tumor marker for hepatic/pulmonary recurrence'
      },
      {
        marker: 'Tumor-Informed Circulating Tumor DNA (ctDNA / MRD)',
        referenceRange: '0.00 Mean Tumor Molecules per mL (MTM/mL)',
        diagnosticThreshold: 'Positive post-resection ctDNA confers >85% recurrence risk without adjuvant therapy',
        clinicalSignificance: 'Guides Stage II/III minimal residual disease risk stratification (DYNAMIC / GALAXY benchmarks)'
      },
      {
        marker: 'DPYD & UGT1A1 Pharmacogenomic Genotype',
        referenceRange: 'DPYD *1/*1 (Normal DPD enzyme) & UGT1A1 *1/*1',
        diagnosticThreshold: 'DPYD *2A, c.2846A>T, or *13 variants; UGT1A1 *28/*28 homozygosity',
        clinicalSignificance: 'Mandatory pre-treatment safety check: DPD deficiency causes life-threatening 5-FU toxicity; UGT1A1 *28/*28 requires 30% Irinotecan dose reduction'
      }
    ],
    stagingSummary: 'AJCC 8th Edition + Primary Tumor Sidedness: Left-sided (splenic flexure to rectum; hindgut origin, enriched for chromosomal instability and EGFR dependency) vs Right-sided (cecum to transverse colon; midgut origin, enriched for BRAF V600E, MSI-H, and CpG island methylator phenotype).',
    firstLineRegimens: [
      {
        regimenName: 'Pembrolizumab or Nivolumab + Ipilimumab (KEYNOTE-177 / CheckMate 8HW)',
        agents: ['Nivolumab 240 mg IV + Ipilimumab 1 mg/kg IV q3w (4 doses) then Nivolumab 480 mg q4w; or Pembrolizumab 200 mg q3w'],
        mechanismOfAction: 'Dual PD-1 and CTLA-4 checkpoint blockade unleashing neoantigen-specific CD8+ T-cell cytotoxicity',
        indicationCriteria: 'dMMR / MSI-High metastatic or locally advanced unresectable colorectal cancer',
        dosingSchedule: 'Every 3 to 4 weeks without cytotoxic chemotherapy',
        medianPFS: 'Not reached at 36 months with Nivo+Ipi (79% reduction in progression risk vs chemo in CheckMate 8HW)',
        objectiveResponseRate: '71%',
        keyToxicities: ['Immune-mediated colitis/diarrhea', 'Hepatitis', 'Hypophysitis or thyroiditis'],
        pharmacogenomicWatch: 'Confirm dMMR by both IHC (4 proteins) and PCR/NGS before treatment to rule out false-positive IHC.'
      },
      {
        regimenName: 'mFOLFOX6 + Panitumumab or Cetuximab (PARADIGM Regimen)',
        agents: ['Oxaliplatin 85 mg/m2', 'Leucovorin 400 mg/m2', '5-Fluorouracil 400 mg/m2 bolus + 2400 mg/m2 46h infusion', 'Panitumumab 6 mg/kg IV q2w'],
        mechanismOfAction: 'Platinum-fluoropyrimidine DNA synthesis inhibition + fully human IgG2 anti-EGFR monoclonal antibody',
        indicationCriteria: 'Left-sided, pMMR/MSS, KRAS/NRAS/BRAF wild-type, HER2-negative metastatic CRC',
        dosingSchedule: 'Every 14 days',
        medianPFS: '13.1 months (Median OS 37.9 months in left-sided PARADIGM cohort)',
        objectiveResponseRate: '80.2% (enables high secondary hepatic metastasectomy conversion)',
        keyToxicities: ['Acneiform papulopustular rash (85%, correlates with therapeutic efficacy)', 'Oxaliplatin cold-induced peripheral neuropathy', 'Hypomagnesemia'],
        pharmacogenomicWatch: 'Mandatory DPYD screening prior to 5-FU infusion; prophylactic oral doxycycline 100 mg BID and topical hydrocortisone 1% reduces Grade 3 EGFR rash by >50%.'
      },
      {
        regimenName: 'FOLFIRINOX + Bevacizumab (TRIBE2 Regimen)',
        agents: ['Irinotecan 165 mg/m2', 'Oxaliplatin 85 mg/m2', 'Leucovorin 400 mg/m2', '5-FU 2400 mg/m2 46h', 'Bevacizumab 5 mg/kg IV q2w'],
        mechanismOfAction: 'Triplet cytotoxic chemotherapy + humanized anti-VEGF-A monoclonal antibody normalizing tumor vasculature',
        indicationCriteria: 'Right-sided or RAS-mutated mCRC in fit patients (ECOG 0-1) requiring maximal cytoreduction',
        dosingSchedule: 'Every 14 days for 8 cycles followed by 5-FU/Bevacizumab maintenance',
        medianPFS: '12.0 months (Median OS 27.4 months)',
        objectiveResponseRate: '62%',
        keyToxicities: ['Febrile neutropenia', 'Cholinergic and delayed secretory diarrhea (Irinotecan)', 'Hypertension, proteinuria, and GI perforation risk (Bevacizumab)'],
        pharmacogenomicWatch: 'Genotype UGT1A1 *28 and DPYD prior to Cycle 1; withhold Bevacizumab at least 28 days before or after major hepatic surgery.'
      }
    ],
    secondLineAndSalvage: [
      {
        regimenName: 'Encorafenib + Cetuximab (BEACON / BREAKWATER Regimen)',
        mechanismOfAction: 'ATP-competitive BRAF kinase inhibitor paired with EGFR blockade to prevent feedback MAPK reactivation',
        indicationCriteria: 'BRAF V600E-mutated metastatic CRC',
        medianOSOrPFS: 'Median OS 9.3 months in 2L; ORR 61% when combined with mFOLFOX6 in 1L'
      },
      {
        regimenName: 'Trifluridine/Tipiracil (TAS-102) + Bevacizumab (SUNLIGHT Regimen)',
        mechanismOfAction: 'Thymidine-based nucleoside metabolic inhibitor + thymidine phosphorylase inhibitor + VEGF inhibition',
        indicationCriteria: 'Refractory metastatic CRC post-fluoropyrimidine, oxaliplatin, and irinotecan',
        medianOSOrPFS: 'Median OS 10.8 months vs 7.5 months'
      }
    ],
    hallmarkPresentation: [
      'Unexplained iron-deficiency microcytic anemia (ferritin < 15 ng/mL) and occult GI bleeding (characteristic of right-sided cecal lesions)',
      'Progressive change in bowel caliber, tenesmus, or hematochezia (characteristic of left-sided/rectosigmoid lesions)',
      'Circumferential "apple-core" mural thickening on CT colonography or ulcerated friable mass on colonoscopy',
      'Hypoattenuating peripheral rim-enhancing hepatic lesions on portal-venous phase CT'
    ],
    differentialMimics: [
      'Crohn’s ileocolitis or ulcerative colitis with inflammatory pseudopolyps',
      'Acute complicated diverticulitis with pericolic phlegmon',
      'Ischemic colitis or solitary rectal ulcer syndrome',
      'Neuroendocrine tumor (NET) or Gastrointestinal Stromal Tumor (GIST)'
    ]
  },
  {
    id: 'pdac-pancreatic',
    name: 'Pancreatic Ductal Adenocarcinoma (PDAC)',
    system: 'Hepatobiliary & Pancreatic Oncology',
    histology: 'Infiltrating Ductal Adenocarcinoma with dense desmoplastic stroma (CK7+, CK19+, SMAD4 loss)',
    icd11Code: '2C10.0',
    driverMutations: [
      {
        gene: 'KRAS',
        variant: 'G12D (42%), G12V (32%), G12R (15%), G12C (1.5%)',
        prevalence: '> 92% of Pancreatic Ductal Adenocarcinomas',
        pathway: 'Constitutive RAF-MEK-ERK and PI3K-AKT signaling plus macropinocytosis and stromal reprogramming',
        actionabilityTier: 'KRAS G12C: ESCAT Tier IA (Sotorasib/Adagrasib); KRAS G12D/Pan-RAS: Investigational (Daraxonrasib / RMC-6236 & MRTX1133)'
      },
      {
        gene: 'BRCA1 / BRCA2 / PALB2',
        variant: 'Germline or somatic homologous recombination deficiency mutations',
        prevalence: '6–8% unselected PDAC (up to 15% in Ashkenazi Jewish heritage)',
        pathway: 'Defective double-strand DNA break repair -> extreme sensitivity to platinum cross-linking and PARP inhibition',
        actionabilityTier: 'ESCAT Tier IA (Platinum-based induction + Olaparib maintenance per POLO)'
      },
      {
        gene: 'NRG1 / NTRK1-3 / RET',
        variant: 'Gene fusions enriched in KRAS-Wild-Type (~8% of PDAC)',
        prevalence: '30–40% within the KRAS-wild-type subset',
        pathway: 'ErbB3/HER2 heterodimerization (NRG1) or TRK kinase activation',
        actionabilityTier: 'ESCAT Tier IA (Zenocutuzumab for NRG1; Larotrectinib/Entrectinib for NTRK)'
      }
    ],
    biomarkers: [
      {
        marker: 'CA 19-9 (Sialyl-Lewis A Antigen)',
        referenceRange: '0 – 37 U/mL',
        diagnosticThreshold: '> 500 U/mL in absence of biliary obstruction strongly suggests occult metastatic disease',
        clinicalSignificance: 'Note: 7–10% of population is Lewis antigen negative (Le a-b-) and cannot synthesize CA 19-9 (use CEA and CA 125 instead); falsely elevated by hyperbilirubinemia'
      },
      {
        marker: 'Total & Direct Bilirubin',
        referenceRange: '0.2 – 1.2 mg/dL',
        diagnosticThreshold: '> 1.5x ULN requires ERCP with metallic biliary stenting before irinotecan or nab-paclitaxel dosing',
        clinicalSignificance: 'Determines hepatic biliary clearance capacity for cytotoxic metabolism'
      }
    ],
    stagingSummary: 'NCCN Resectability Criteria (Pancreatic Protocol Triphasic CT): Resectable (no arterial contact; <=180° SMV/PV contact without vein contour irregularity) vs Borderline Resectable (<=180° SMA or celiac contact; reconstructible SMV/PV occlusion) vs Locally Advanced (>180° SMA/celiac encasement).',
    firstLineRegimens: [
      {
        regimenName: 'NALIRIFOX (NAPOLI-3) or mFOLFIRINOX (PRODIGE 4)',
        agents: ['Liposomal Irinotecan 50 mg/m2 (or standard Irinotecan 150 mg/m2)', 'Oxaliplatin 60–85 mg/m2', 'Leucovorin 400 mg/m2', '5-FU 2400 mg/m2 over 46h'],
        mechanismOfAction: 'Topoisomerase I inhibition + platinum DNA interstrand adducts + thymidylate synthase inhibition',
        indicationCriteria: 'Metastatic, Locally Advanced, or Neoadjuvant Borderline Resectable PDAC in ECOG 0–1 patients ( strongly preferred for BRCA1/2 or PALB2 carriers)',
        dosingSchedule: 'Days 1 and 15 of a 28-day cycle (q2w)',
        medianPFS: '7.4 months (Median OS 11.1 months in NAPOLI-3; 54.4 months OS in adjuvant mFOLFIRINOX)',
        objectiveResponseRate: '41.8%',
        keyToxicities: ['Grade 3/4 Diarrhea (20%)', 'Neutropenia (requires prophylactic pegfilgrastim)', 'Cumulative sensory neuropathy'],
        pharmacogenomicWatch: 'Screen UGT1A1 and DPYD; ensure serum bilirubin < 1.5x ULN prior to irinotecan infusion.'
      },
      {
        regimenName: 'Gemcitabine + Nab-Paclitaxel (MPACT Regimen)',
        agents: ['Nab-Paclitaxel 125 mg/m2 IV', 'Gemcitabine 1000 mg/m2 IV'],
        mechanismOfAction: 'SPARC-mediated stromal depletion via albumin-bound paclitaxel increasing intratumoral gemcitabine triphosphate accumulation',
        indicationCriteria: 'First-line metastatic PDAC (including ECOG 2 or patients ineligible for triplet fluoropyrimidine regimens)',
        dosingSchedule: 'Days 1, 8, and 15 of a 28-day cycle (or modified Days 1 & 15 biweekly schedule)',
        medianPFS: '5.5 months (Median OS 8.5 months)',
        objectiveResponseRate: '23%',
        keyToxicities: ['Thrombocytopenia and neutropenia', 'Peripheral neuropathy', 'Gemcitabine-associated peripheral edema or thrombotic microangiopathy'],
        pharmacogenomicWatch: 'Monitor platelet counts on Day 8 and Day 15 before dosing.'
      }
    ],
    secondLineAndSalvage: [
      {
        regimenName: 'Olaparib Maintenance (POLO Regimen)',
        mechanismOfAction: 'PARP1/2 enzymatic inhibition and DNA-PARP complex trapping causing replication fork collapse in HRD cells',
        indicationCriteria: 'Germline BRCA1/2-mutated metastatic PDAC without progression after >=16 weeks of first-line platinum therapy',
        medianOSOrPFS: 'Median PFS 7.4 months vs 3.8 months placebo; 3-year OS 33.9% in responders'
      },
      {
        regimenName: '5-FU / Leucovorin + Liposomal Irinotecan (Onivyde)',
        mechanismOfAction: 'Pegylated liposomal encapsulation extends irinotecan circulation half-life and intratumoral SN-38 conversion',
        indicationCriteria: 'Progression following first-line Gemcitabine + Nab-Paclitaxel',
        medianOSOrPFS: 'Median OS 6.1 months vs 4.2 months with 5-FU/LV alone'
      }
    ],
    hallmarkPresentation: [
      'Painless obstructive jaundice with dark urine, acholic stools, and palpable Courvoisier gallbladder (pancreatic head tumor)',
      'Deep epigastric pain radiating to the mid-back relieved by leaning forward (celiac plexus infiltration in body/tail tumors)',
      'New-onset atypical Type 2 diabetes mellitus or sudden glycemic destabilization in older adults with unintended weight loss',
      'Hypoattenuating pancreatic mass with "double-duct sign" (simultaneous dilation of common bile duct and main pancreatic duct of Wirsung)'
    ],
    differentialMimics: [
      'Type 1 (IgG4-related) or Type 2 Autoimmune Pancreatitis (sausage-shaped pancreas with capsule-like rim)',
      'Chronic calcific pancreatitis with inflammatory pseudomass',
      'Pancreatic Neuroendocrine Tumor (pNET - hypervascular on arterial phase CT)',
      'Intraductal Papillary Mucinous Neoplasm (IPMN) or Serous Cystadenoma'
    ]
  },
  {
    id: 'melanoma-braf-io',
    name: 'Cutaneous & Mucosal Malignant Melanoma',
    system: 'Cutaneous & Immuno-Oncology',
    histology: 'Malignant Melanocytic Neoplasm (SOX10+, S100+, Melan-A/MART-1+, HMB-45+, PRAME+)',
    icd11Code: '2C30',
    driverMutations: [
      {
        gene: 'BRAF',
        variant: 'Class I V600E (75%) or V600K (15–20%)',
        prevalence: '45–50% of cutaneous melanomas (associated with intermittent UV exposure)',
        pathway: 'Constitutive monomeric BRAF serine/threonine kinase signaling via MEK1/2 and ERK1/2',
        actionabilityTier: 'ESCAT Tier IA (Dabrafenib + Trametinib / Encorafenib + Binimetinib)'
      },
      {
        gene: 'NRAS',
        variant: 'Q61R, Q61K, Q61L',
        prevalence: '15–20% of cutaneous melanomas (mutually exclusive with BRAF V600)',
        pathway: 'Constitutive CRAF-MEK-ERK and PI3K activation',
        actionabilityTier: 'ESCAT Tier IIA (Immune Checkpoint Blockade primary; MEK inhibition in salvage)'
      },
      {
        gene: 'KIT',
        variant: 'Exon 11 (L576P) or Exon 13 (K642E) activating mutations',
        prevalence: '15–25% of Acral Lentiginous and Mucosal Melanomas',
        pathway: 'Stem cell factor receptor tyrosine kinase signaling',
        actionabilityTier: 'ESCAT Tier IIA (Imatinib / Nilotinib post-immunotherapy)'
      }
    ],
    biomarkers: [
      {
        marker: 'Serum Lactate Dehydrogenase (LDH)',
        referenceRange: '140 – 280 U/L',
        diagnosticThreshold: '> ULN designates M1a(1)/M1b(1)/M1c(1)/M1d(1) suffix in AJCC staging',
        clinicalSignificance: 'Independent prognostic marker of high anaerobic tumor glycolysis and visceral burden'
      },
      {
        marker: 'Breslow Depth & Ulceration Status',
        referenceRange: '< 0.8 mm non-ulcerated (pT1a)',
        diagnosticThreshold: '> 0.8 mm or any thickness with ulceration triggers Sentinel Lymph Node Biopsy (SLNB) consideration; > 2.0 mm ulcerated (Stage IIB/IIC) eligible for adjuvant PD-1',
        clinicalSignificance: 'Primary histological determinant of localized recurrence and nodal micrometastasis'
      }
    ],
    stagingSummary: 'AJCC 8th Edition: Incorporates Breslow thickness (mm), mitotic rate, presence of microscopic ulceration, sentinel lymph node microscopic vs clinically occult burden, anatomical distant site (M1a skin/nodal, M1b lung, M1c non-CNS viscera, M1d CNS), and serum LDH elevation.',
    firstLineRegimens: [
      {
        regimenName: 'Nivolumab + Ipilimumab (CheckMate 067 / DREAMseq Regimen)',
        agents: ['Nivolumab 1 mg/kg IV + Ipilimumab 3 mg/kg IV q3w (or flipped Nivo 3 mg/kg + Ipi 1 mg/kg) for 4 doses, followed by Nivolumab 480 mg q4w'],
        mechanismOfAction: 'Dual CTLA-4 (priming phase in lymph nodes) and PD-1 (effector phase in tumor microenvironment) blockade',
        indicationCriteria: 'First-line unresectable Stage III or Stage IV melanoma (preferred first-line even in BRAF V600-mutant disease per DREAMseq trial showing +20% 2-year OS advantage over starting with BRAF/MEK inhibitors; also standard for asymptomatic brain metastases per CheckMate 204)',
        dosingSchedule: 'Induction q3w x 4 cycles, maintenance q4w',
        medianPFS: '11.5 months (10-year Melanoma-Specific Survival 52% in CheckMate 067)',
        objectiveResponseRate: '58% (Intracranial ORR 55%)',
        keyToxicities: ['Grade 3/4 immune-related adverse events (55%): Colitis, Hepatitis, Hypophysitis, Myocarditis, Type 1 Diabetes'],
        pharmacogenomicWatch: 'Monitor troponin, cortisol, ACTH, TSH, free T4, and hepatic panel before every cycle.'
      },
      {
        regimenName: 'Nivolumab + Relatlimab (Opdualag / RELATIVITY-047)',
        agents: ['Nivolumab 480 mg + Relatlimab 160 mg IV fixed-dose combination'],
        mechanismOfAction: 'Simultaneous blockade of PD-1 and LAG-3 (Lymphocyte-Activation Gene 3) restoring exhausted T-cell function',
        indicationCriteria: 'Unresectable or metastatic melanoma without active CNS metastases requiring lower toxicity profile than Ipilimumab',
        dosingSchedule: 'Every 28 days IV over 30 minutes',
        medianPFS: '10.2 months vs 4.6 months with Nivolumab monotherapy',
        objectiveResponseRate: '43.1%',
        keyToxicities: ['Grade 3/4 irAEs (21% - less than half the toxicity of Nivo+Ipi)', 'Adrenal insufficiency (5%)', 'Myocarditis (1.7%)'],
        pharmacogenomicWatch: 'Baseline and Cycle 1-3 troponin I/T surveillance for early subclinical myocarditis.'
      }
    ],
    secondLineAndSalvage: [
      {
        regimenName: 'Encorafenib + Binimetinib (COLUMBUS) or Dabrafenib + Trametinib (COMBI-d)',
        mechanismOfAction: 'Vertical MAPK pathway blockade via selective BRAF V600 inhibitor + allosteric MEK1/2 inhibitor (prevents paradoxical wild-type RAF activation and cutaneous squamous cell carcinomas)',
        indicationCriteria: 'BRAF V600E/K-mutated melanoma progressing on immunotherapy (DREAMseq sequence) or rapid visceral crisis requiring immediate 48-hour cytoreduction',
        medianOSOrPFS: 'Median PFS 14.9 months, ORR 64–68%'
      },
      {
        regimenName: 'Lifileucel (Amtagvi Autologous Tumor-Infiltrating Lymphocytes)',
        mechanismOfAction: 'Ex vivo expanded polyclonal patient-derived TILs infused after non-myeloablative lymphodepletion (cyclophosphamide/fludarabine) followed by high-dose IL-2',
        indicationCriteria: 'Advanced melanoma refractory to anti-PD-1 and BRAF/MEK inhibitors',
        medianOSOrPFS: 'ORR 31.5%, with >40% of responses durable beyond 24 months'
      }
    ],
    hallmarkPresentation: [
      'Asymmetric pigmented lesion with irregular borders, color variegation (tan, black, blue-white veil), diameter >6 mm, and evolution (ABCDE criteria)',
      'Atypical pigment network, pseudopods, radial streaming, and crystalline structures on dermoscopy',
      'Amelanotic erythematous nodule or subungual Hutchinson sign (acral melanoma)',
      'Hemorrhagic cerebral metastases or subcutaneous in-transit nodules'
    ],
    differentialMimics: [
      'Dysplastic Clark nevus or Pigmented Spitz nevus',
      'Seborrheic keratosis with horn pseudocysts',
      'Pigmented basal cell carcinoma',
      'Subungual hematoma or pyogenic granuloma'
    ]
  },
  {
    id: 'hematology-aml-dlbcl',
    name: 'Acute Myeloid Leukemia (AML) & Diffuse Large B-Cell Lymphoma (DLBCL)',
    system: 'Hematologic Malignancies',
    histology: 'Myeloblasts >= 20% (or AML-defining genetics regardless of blast count: PML::RARA, RUNX1::RUNX1T1, CBFB::MYH11, NPM1) / Diffuse proliferation of CD20+ CD19+ large B-lymphocytes',
    icd11Code: '2A60 / 2A81',
    driverMutations: [
      {
        gene: 'FLT3',
        variant: 'Internal Tandem Duplication (FLT3-ITD) or Tyrosine Kinase Domain (FLT3-TKD D835)',
        prevalence: '25–30% of adult AML',
        pathway: 'Constitutive STAT5 and MAPK proliferation in hematopoietic progenitors',
        actionabilityTier: 'ESCAT Tier IA (Quizartinib / Midostaurin in 1L; Gilteritinib in R/R)'
      },
      {
        gene: 'IDH1 / IDH2',
        variant: 'IDH1 R132H/C or IDH2 R140Q / R172K',
        prevalence: '15–20% of AML',
        pathway: 'Neomorphic synthesis of 2-hydroxyglutarate (2-HG) oncometabolite blocking TET2-mediated DNA demethylation and myeloid differentiation',
        actionabilityTier: 'ESCAT Tier IA (Ivosidenib + Azacitidine for IDH1; Enasidenib for IDH2)'
      },
      {
        gene: 'NPM1 & KMT2A (MLL)',
        variant: 'NPM1 Exon 12 frameshift or KMT2A rearrangements',
        prevalence: '30% NPM1 / 5–10% KMT2A-r',
        pathway: 'Aberrant HOXA9/MEIS1 transcriptional activation via Menin-KMT2A chromatin complex',
        actionabilityTier: 'ESCAT Tier IA (Revumenib menin inhibitor; Venetoclax hyper-sensitivity in NPM1+)'
      },
      {
        gene: 'MYC, BCL2, BCL6 (DLBCL Double-Hit / Cell-of-Origin)',
        variant: 'High-Grade B-Cell Lymphoma with MYC and BCL2 rearrangements; Germinal Center B-cell (GCB) vs Activated B-Cell (ABC/non-GCB by Hans Algorithm)',
        prevalence: '8–10% Double-Hit / 50% GCB vs 50% ABC',
        pathway: 'Simultaneous c-Myc proliferation drive and BCL-2 anti-apoptotic survival blockade',
        actionabilityTier: 'ESCAT Tier IA (Pola-R-CHP for IPI >=2 / DA-EPOCH-R for Double-Hit)'
      }
    ],
    biomarkers: [
      {
        marker: 'Measurable Residual Disease (MRD by Multiparameter Flow Cytometry or RT-qPCR)',
        referenceRange: '< 0.01% (< 10^-4 leukemic cells)',
        diagnosticThreshold: 'Persistence >= 0.1% post-induction predicts relapse and indicates Allogeneic HSCT in intermediate-risk AML',
        clinicalSignificance: 'Most powerful independent predictor of leukemia-free survival'
      },
      {
        marker: 'Serum Uric Acid, Potassium, Phosphorus, LDH (Tumor Lysis Panel)',
        referenceRange: 'Uric acid 3.5–7.2 mg/dL; Phosphorus 2.5–4.5 mg/dL',
        diagnosticThreshold: 'Cairo-Bishop Laboratory TLS: >=25% change in 2 or more parameters within 3 days before to 7 days after therapy initiation',
        clinicalSignificance: 'Guides prophylactic Rasburicase (if G6PD normal) vs Allopurinol and aggressive IV hydration'
      }
    ],
    stagingSummary: 'AML: European LeukemiaNet (ELN) 2022 Genetic Risk Classification (Favorable: t(8;21), inv(16), mutated NPM1 without FLT3-ITD, bZIP CEBPA; Intermediate: FLT3-ITD; Adverse: TP53 mutated, complex karyotype, -5/del(5q), -7, KMT2A-r). DLBCL: Lugano Modification of Ann Arbor Staging (Stage I–IV) + International Prognostic Index (IPI 0–5: Age >60, ECOG >=2, LDH > ULN, Extranodal sites >1, Stage III/IV).',
    firstLineRegimens: [
      {
        regimenName: 'Azacitidine + Venetoclax (VIALE-A Regimen)',
        agents: ['Azacitidine 75 mg/m2 SC/IV Days 1–7', 'Venetoclax PO daily (ramp-up 100 mg -> 200 mg -> 400 mg over 3 days)'],
        mechanismOfAction: 'Hypomethylating epigenetic priming + selective BH3-mimetic BCL-2 inhibition triggering rapid mitochondrial apoptosis in leukemia stem cells',
        indicationCriteria: 'Newly diagnosed AML in adults >=75 years or ineligible for intensive anthracycline induction (especially high efficacy in NPM1, IDH1/2, or SRSF2 mutations)',
        dosingSchedule: '28-day cycles; bone marrow biopsy on Cycle 1 Day 21 to hold Venetoclax if morphologic blast clearance (<5%) achieved to allow neutrophil recovery',
        medianPFS: 'Median OS 14.7 months vs 9.6 months with Azacitidine alone (CR/CRi rate 66.4%)',
        objectiveResponseRate: '66.4% CR + CRi',
        keyToxicities: ['Tumor Lysis Syndrome during ramp-up', 'Prolonged Grade 4 Neutropenia and Febrile Neutropenia (42%)', 'Thrombocytopenia'],
        pharmacogenomicWatch: 'CRITICAL: Reduce Venetoclax dose by 75% (to 70–100 mg daily) when co-administered with strong CYP3A4 antifungal prophylaxis (Posaconazole or Voriconazole); cytoreduce WBC < 25,000/uL with Hydroxyurea prior to Day 1.'
      },
      {
        regimenName: 'Pola-R-CHP (POLARIX Regimen for DLBCL)',
        agents: ['Polatuzumab Vedotin 1.8 mg/kg IV', 'Rituximab 375 mg/m2 IV', 'Cyclophosphamide 750 mg/m2 IV', 'Doxorubicin 50 mg/m2 IV', 'Prednisone 100 mg PO Days 1–5'],
        mechanismOfAction: 'CD79b-directed antibody-drug conjugate delivering MMAE microtubule disruptor (replacing vincristine) + anti-CD20 immunotherapy + alkylator/anthracycline',
        indicationCriteria: 'Previously untreated Diffuse Large B-Cell Lymphoma with IPI score 2–5 (particularly pronounced benefit in ABC/non-GCB subtype)',
        dosingSchedule: 'Every 21 days for 6 cycles',
        medianPFS: '2-year PFS 76.7% (27% relative reduction in progression, relapse, or death vs R-CHOP)',
        objectiveResponseRate: '85% (Complete Metabolic Response onLugano PET-CT 78%)',
        keyToxicities: ['Febrile neutropenia (requires primary G-CSF prophylaxis)', 'Peripheral neuropathy (Grade 1-2)', 'Anthracycline cardiotoxicity (cumulative doxorubicin limit 450 mg/m2)'],
        pharmacogenomicWatch: 'Screen Hepatitis B Surface Antigen (HBsAg) and Anti-HBc Total before Rituximab to prevent fulminant HBV reactivation (administer entecavir prophylaxis if positive); baseline echocardiogram required.'
      }
    ],
    secondLineAndSalvage: [
      {
        regimenName: 'Axicabtagene Ciloleucel (Yescarta) or Lisocabtagene Maraleucel (Breyanzi) CAR-T Therapy',
        mechanismOfAction: 'Autologous anti-CD19 Chimeric Antigen Receptor T-cells with CD28 (Axi-cel) or 4-1BB (Liso-cel) co-stimulatory domains',
        indicationCriteria: 'Primary refractory DLBCL or relapse within 12 months of first-line chemoimmunotherapy (ZUMA-7 / TRANSFORM trials)',
        medianOSOrPFS: '4-year OS 54.6% with Axi-cel (statistically superior to salvage chemo + Autologous Stem Cell Transplant)'
      },
      {
        regimenName: 'Gilteritinib (ADMIRAL) or Ivosidenib / Revumenib (AML Salvage)',
        mechanismOfAction: 'Selective oral Type I FLT3 inhibitor (Gilteritinib) or IDH1/Menin differentiation therapy',
        indicationCriteria: 'Relapsed/refractory AML with FLT3 mutation, IDH1 R132, or KMT2A/NPM1 alteration',
        medianOSOrPFS: 'Median OS 9.3 months vs 5.6 months salvage chemo; warning: monitor for Differentiation Syndrome (fever, weight gain, pleural/pericardial effusions, leukocytosis -> treat immediately with Dexamethasone 10 mg IV BID)'
      }
    ],
    hallmarkPresentation: [
      'Pancytopenia triad: severe fatigue/pallor (normocytic anemia), petechiae/gingival bleeding (thrombocytopenia), and recurrent opportunistic infections (neutropenia)',
      'Circulating myeloblasts with Auer rods (azurophilic fused lysosomal needles) on peripheral blood smear',
      'Rapidly enlarging painless lymphadenopathy with drenching night sweats, fever >38°C, and >10% weight loss (B-symptoms in DLBCL)',
      'Leukostasis emergency (dyspnea, visual blurring, priapism, CNS hemorrhage) when AML blast count exceeds 50,000–100,000/uL or DIC in Acute Promyelocytic Leukemia t(15;17)'
    ],
    differentialMimics: [
      'Myelodysplastic Neoplasm with Increased Blasts (MDS-IB2)',
      'Severe Megaloblastic Anemia (Vitamin B12/Folate deficiency can cause pancytopenia, high LDH, and marrow megaloblasts)',
      'Infectious Mononucleosis (EBV), Kikuchi-Fujimoto histiocytic necrotizing lymphadenitis, or Castleman disease'
    ]
  },
  {
    id: 'prostate-mcrpc-psma',
    name: 'Prostate Acinar & Ductal Adenocarcinoma',
    system: 'Genitourinary Oncology',
    histology: 'Prostatic Acinar Adenocarcinoma graded by ISUP Grade Group 1–5 (AMACR+, NKX3.1+, PSA+, Basal cell p63/HMWCK loss)',
    icd11Code: '2C82.0',
    driverMutations: [
      {
        gene: 'AR (Androgen Receptor)',
        variant: 'AR-V7 splice variant, AR gene amplification, or LBD point mutations (L702H, T878A)',
        prevalence: '60–70% of Metastatic Castration-Resistant Prostate Cancer (mCRPC)',
        pathway: 'Constitutive androgen signaling despite castrate serum testosterone (< 50 ng/dL)',
        actionabilityTier: 'Guides transition from AR Pathway Inhibitors (Abiraterone/Enzalutamide) to Taxanes or Lu-177-PSMA-617'
      },
      {
        gene: 'BRCA2 / BRCA1 / ATM / CDK12',
        variant: 'Germline or somatic Homologous Recombination Repair (HRR) deficiency',
        prevalence: '20–25% of metastatic prostate cancer (BRCA2 ~10–12%)',
        pathway: 'Impaired double-strand DNA repair conferring synthetic lethality to PARP inhibition',
        actionabilityTier: 'ESCAT Tier IA (Olaparib + Abiraterone / Talazoparib + Enzalutamide / Niraparib)'
      },
      {
        gene: 'PTEN & TP53 / RB1',
        variant: 'Biallelic loss of PTEN, TP53, and RB1',
        prevalence: '40% PTEN loss in mCRPC; TP53+RB1 co-loss drives treatment-emergent Neuroendocrine Prostate Cancer (t-NEPC)',
        pathway: 'Lineage plasticity to AR-negative small-cell neuroendocrine phenotype (Synaptophysin+, Chromogranin+)',
        actionabilityTier: 'Indicates Platinum + Etoposide chemotherapy when t-NEPC transformation occurs'
      }
    ],
    biomarkers: [
      {
        marker: 'Serum Prostate-Specific Antigen (PSA) & PSA Doubling Time (PSADT)',
        referenceRange: '< 4.0 ng/mL (or < 0.1 ng/mL post-radical prostatectomy)',
        diagnosticThreshold: 'Biochemical recurrence: PSA >= 0.2 ng/mL post-RP or nadir + 2.0 ng/mL post-RT (Phoenix criteria); PSADT < 9 months indicates high metastatic velocity',
        clinicalSignificance: 'Primary kinetic marker of androgen receptor transcriptional activity'
      },
      {
        marker: '68Ga-PSMA-11 or 18F-DCFPyL PET-CT (SUVmax)',
        referenceRange: 'Physiological lacrimal/salivary/renal uptake only',
        diagnosticThreshold: 'Lesion SUVmax > parotid gland uptake confirms PSMA-avid disease eligible for radioligand therapy',
        clinicalSignificance: 'Detects sub-centimeter nodal/osseous metastases at PSA as low as 0.2–0.5 ng/mL'
      }
    ],
    stagingSummary: 'ISUP Grade Groups: GG1 (Gleason 3+3=6), GG2 (Gleason 3+4=7, favorable intermediate), GG3 (Gleason 4+3=7, unfavorable intermediate), GG4 (Gleason 8), GG5 (Gleason 9–10). Metastatic Disease Volume (CHAARTED criteria): High-Volume (visceral metastases and/or >=4 bone lesions with >=1 beyond vertebral bodies and pelvis) vs Low-Volume.',
    firstLineRegimens: [
      {
        regimenName: 'ADT + Darolutamide + Docetaxel (ARASENS) or ADT + Abiraterone + Docetaxel (PEACE-1)',
        agents: ['GnRH Agonist/Antagonist (Leuprolide or Relugolix)', 'Darolutamide 600 mg PO BID', 'Docetaxel 75 mg/m2 IV q3w x 6 cycles'],
        mechanismOfAction: 'Triplet androgen deprivation + structurally distinct AR antagonist with minimal blood-brain barrier penetration + taxane microtubule stabilization',
        indicationCriteria: 'De novo High-Volume Metastatic Hormone-Sensitive Prostate Cancer (mHSPC) in fit patients',
        dosingSchedule: 'Continuous ADT + Darolutamide with 6 initial cycles of Docetaxel every 21 days',
        medianPFS: '4-year OS 62.7% vs 50.4% (32.5% reduction in risk of death in ARASENS)',
        objectiveResponseRate: 'PSA undetectable (<0.2 ng/mL) rate 67%',
        keyToxicities: ['Febrile neutropenia during Docetaxel phase', 'Fatigue', 'Bone mineral density loss (requires Denosumab or Zoledronic acid + Calcium/Vitamin D)'],
        pharmacogenomicWatch: 'Darolutamide exhibits significantly fewer CYP3A4/P-gp drug-drug interactions and lower seizure/fall risk than Enzalutamide or Apalutamide.'
      },
      {
        regimenName: 'ADT + Enzalutamide (ARCHES / EMBARK) or Apalutamide (TITAN)',
        agents: ['Relugolix 120 mg PO QD (or Leuprolide)', 'Enzalutamide 160 mg PO QD'],
        mechanismOfAction: 'Competitive inhibition of androgen binding, nuclear translocation, and DNA binding of the Androgen Receptor',
        indicationCriteria: 'Low-volume mHSPC, chemotherapy-ineligible mHSPC, or high-risk biochemical recurrence (PSADT <= 9 months)',
        dosingSchedule: 'Continuous daily oral administration',
        medianPFS: '5-year metastasis-free survival 87.3% in EMBARK; 34% OS improvement in mHSPC',
        objectiveResponseRate: '78% PSA90 response',
        keyToxicities: ['Fatigue and asthenia', 'Hypertension', 'Cognitive impairment and falls in elderly', 'Hypothyroidism and rash (Apalutamide)'],
        pharmacogenomicWatch: 'Enzalutamide is a strong CYP3A4, CYP2C9, and CYP2C19 inducer (reduces efficacy of warfarin, direct oral anticoagulants, and statins).'
      }
    ],
    secondLineAndSalvage: [
      {
        regimenName: 'Talazoparib + Enzalutamide (TALAPRO-2) or Olaparib + Abiraterone (PROpel)',
        mechanismOfAction: 'PARP trapping combined with AR blockade (AR inhibition downregulates HRR gene transcription, creating synergy with PARP inhibition)',
        indicationCriteria: 'First-line mCRPC with BRCA1/2 or HRR gene alterations',
        medianOSOrPFS: '77% reduction in radiographic progression or death in BRCA1/2-mutated mCRPC (HR 0.23)'
      },
      {
        regimenName: 'Lutetium-177 Vipivotide Tetraxetan (177Lu-PSMA-617 / Pluvicto - VISION & PSMAfore)',
        mechanismOfAction: 'Targeted beta-particle emitting radioligand binding Prostate-Specific Membrane Antigen (PSMA) delivering localized DNA double-strand breaks',
        indicationCriteria: 'PSMA-PET positive mCRPC progressing after AR Pathway Inhibitor (and/or taxane)',
        medianOSOrPFS: 'Median OS 15.3 months vs 11.3 months; Median rPFS 12.0 months in taxane-naive PSMAfore'
      }
    ],
    hallmarkPresentation: [
      'Elevated serum PSA or asymmetric indurated nodule on Digital Rectal Examination',
      'PI-RADS 4 or 5 focal lesion in the peripheral zone with marked diffusion restriction (low ADC, high DWI) on multiparametric Prostate MRI',
      'Osteoblastic (sclerotic) metastases in the lumbar spine and pelvis presenting with nocturnal axial bone pain or cord compression',
      'Lower urinary tract obstructive symptoms (hesitancy, nocturia, post-void residual elevation)'
    ],
    differentialMimics: [
      'Benign Prostatic Hyperplasia (BPH - transition zone predominance)',
      'Acute or Chronic Granulomatous Prostatitis (can cause PI-RADS 4/5 MRI mimic and PSA > 20 ng/mL)',
      'Paget disease of bone (elevated alkaline phosphatase with normal PSA and cortical thickening)'
    ]
  },
  {
    id: 'glioblastoma-cns',
    name: 'Glioblastoma, IDH-Wildtype & Adult Diffuse Gliomas',
    system: 'Neuro-Oncology',
    histology: 'WHO Grade 4 Diffuse Astrocytic Glioma with microvascular proliferation, pseudopalisading necrosis, or TERT promoter mutation / EGFR amplification / +7/-10 chromosome copy number change',
    icd11Code: '2A00.00',
    driverMutations: [
      {
        gene: 'MGMT Promoter Methylation',
        variant: 'CpG Island Hypermethylation silencing O6-methylguanine-DNA methyltransferase transcription',
        prevalence: '40–45% of IDH-wildtype Glioblastoma',
        pathway: 'Prevents enzymatic removal of O6-methylguanine DNA adducts induced by alkylating chemotherapy',
        actionabilityTier: 'ESCAT Tier IA predictive biomarker for Temozolomide survival benefit'
      },
      {
        gene: 'IDH1 / IDH2',
        variant: 'IDH1 R132H (90%) or IDH2 R172K (defines Astrocytoma IDH-mutant with ATRX loss & TP53 mutation, or Oligodendroglioma IDH-mutant with 1p/19q codeletion)',
        prevalence: '70–80% of WHO Grade 2–3 adult diffuse gliomas (absent by definition in WHO 2021 GBM)',
        pathway: 'D-2-hydroxyglutarate accumulation inducing Glioma-CpG Island Methylator Phenotype (G-CIMP)',
        actionabilityTier: 'ESCAT Tier IA (Vorasidenib dual IDH1/2 brain-penetrant inhibitor per INDIGO trial)'
      },
      {
        gene: 'BRAF V600E',
        variant: 'c.1799T>A in Epithelioid GBM, Pleomorphic Xanthoastrocytoma, or Ganglioglioma',
        prevalence: '3–7% of high-grade gliomas (higher in young adults)',
        pathway: 'Constitutive MAPK signaling',
        actionabilityTier: 'ESCAT Tier IA (Dabrafenib + Trametinib)'
      }
    ],
    biomarkers: [
      {
        marker: 'MGMT Promoter Methylation Pyrosequencing / MSP',
        referenceRange: 'Unmethylated',
        diagnosticThreshold: 'Methylated (>9% CpG methylation ratio depending on assay)',
        clinicalSignificance: 'Methylated GBM achieves median OS ~21–23 months with Stupp protocol vs ~12.7 months in unmethylated'
      },
      {
        marker: '1p/19q Whole-Arm Chromosomal Codeletion + ATRX IHC',
        referenceRange: 'Intact 1p/19q, Retained nuclear ATRX',
        diagnosticThreshold: '1p/19q codeletion + IDH1/2 mutation defines Oligodendroglioma; ATRX nuclear loss + IDH1/2 mutation defines Astrocytoma',
        clinicalSignificance: 'Mandatory WHO 2021 integrated molecular diagnosis'
      }
    ],
    stagingSummary: 'WHO CNS5 (2021) Integrated Histomolecular Classification replaces traditional purely histological grading: even histologically lower-grade IDH-wildtype astrocytomas with TERT promoter mutation, EGFR amplification, or +7/-10 are classified directly as Glioblastoma, IDH-wildtype, CNS WHO Grade 4.',
    firstLineRegimens: [
      {
        regimenName: 'Stupp Protocol + Tumor Treating Fields (EF-14 Regimen)',
        agents: ['Focal Radiotherapy 60 Gy in 30 fractions', 'Concurrent Temozolomide 75 mg/m2 PO daily x 42 days', 'Adjuvant Temozolomide 150–200 mg/m2 Days 1–5 q28d x 6 cycles', 'Optune Tumor Treating Fields (200 kHz alternating electric fields >= 18h/day)'],
        mechanismOfAction: 'Ionizing DNA double-strand breaks + oral imidazotetrazine DNA methylation at O6-guanine + antimitotic alternating electric field disruption of tubulin dipoles during metaphase',
        indicationCriteria: 'Newly diagnosed Glioblastoma, IDH-wildtype (Age <=70, KPS >= 70) post-maximal safe neurosurgical resection',
        dosingSchedule: '6 weeks chemoradiation -> 4-week break -> 6 cycles maintenance TMZ + continuous TTFields',
        medianPFS: '6.7 months (Median OS 20.9 months with TTFields+TMZ vs 16.0 months TMZ alone; 31.6 months in MGMT-methylated)',
        objectiveResponseRate: 'Evaluated via RANO 2.0 criteria (distinguishing true progression from pseudoprogression within 12 weeks post-RT)',
        keyToxicities: ['Grade 3/4 Thrombocytopenia and Lymphopenia', 'Opportunistic Pneumocystis jirovecii pneumonia (PJP)', 'Scalp contact dermatitis (TTFields)'],
        pharmacogenomicWatch: 'Mandatory PJP prophylaxis (Trimethoprim-Sulfamethoxazole DS 3x/week) during concurrent chemoradiation due to profound CD4+ lymphopenia; minimize Dexamethasone dose as steroids dampen immune response and survival.'
      },
      {
        regimenName: 'Vorasidenib (INDIGO Regimen for IDH-Mutant Glioma)',
        agents: ['Vorasidenib 40 mg PO QD'],
        mechanismOfAction: 'First-in-class dual oral CNS-penetrant inhibitor of mutant IDH1 and IDH2 enzymes reducing intratumoral 2-HG by >90%',
        indicationCriteria: 'Grade 2 Astrocytoma or Oligodendroglioma with susceptible IDH1 or IDH2 mutation post-surgery',
        dosingSchedule: '40 mg orally once daily continuously',
        medianPFS: '27.7 months vs 11.1 months placebo (HR 0.39; delays need for neurotoxic radiation and chemotherapy)',
        objectiveResponseRate: 'Significant reduction in tumor volume growth rate (-2.5% vs +13.9% every 6 months)',
        keyToxicities: ['Grade 3 ALT/AST elevation (9.6%)', 'Fatigue', 'Diarrhea'],
        pharmacogenomicWatch: 'Monitor hepatic transaminases every 2 weeks for the first 2 months, then monthly.'
      }
    ],
    secondLineAndSalvage: [
      {
        regimenName: 'Lomustine (CCNU) + Bevacizumab',
        mechanismOfAction: 'Lipophilic nitrosourea alkylating agent crossing BBB + anti-VEGF-A antibody reducing vasogenic cerebral edema and radiation necrosis',
        indicationCriteria: 'Recurrent Glioblastoma with symptomatic mass effect or steroid dependence',
        medianOSOrPFS: 'Median PFS 4.2 months; provides rapid steroid-sparing neurologic symptom relief'
      }
    ],
    hallmarkPresentation: [
      'Subacute progressive focal neurologic deficit (hemiparesis, expressive dysphasia, homonymous hemianopsia) or new-onset focal-to-bilateral tonic-clonic seizure',
      'Morning headache with nausea/papilledema due to elevated intracranial pressure',
      'Irregular thick ring-enhancing intra-axial mass with central necrosis, surrounding FLAIR vasogenic edema, and corpus callosum crossing ("butterfly glioma") on Brain MRI',
      'Elevated relative Cerebral Blood Volume (rCBV) on MR perfusion and elevated Choline/NAA ratio (>2.5) with lactate-lipid peak on MR spectroscopy'
    ],
    differentialMimics: [
      'Solitary cerebral metastasis (typically well-circumscribed at grey-white junction)',
      'Primary CNS Lymphoma (homogeneous intense enhancement with marked DWI restriction and periventricular location)',
      'Pyogenic brain abscess (central restricted diffusion on DWI/ADC with smooth thin T2 hypointense capsule)',
      'Tumefactive demyelinating lesion (open-ring enhancement incomplete toward grey matter cortex)'
    ]
  },
  ...EXPANDED_WORLD_ONCOLOGY_ENTITIES
];

export const SAMPLE_CLINICAL_REPORTS: SampleClinicalReport[] = [
  {
    id: 'report-nsclc-pathology',
    title: 'Thoracic Surgical Pathology & NGS Molecular Profile',
    documentType: 'Pathology & Comprehensive Genomic Profiling',
    patientContext: '58-year-old female, life-long never-smoker, right upper lobe spiculated nodule biopsy',
    dateCollected: 'November 14, 2026',
    rawReportText: `FINAL SURGICAL PATHOLOGY & COMPREHENSIVE GENOMIC REPORT
SPECIMEN: CT-Guided Core Needle Biopsy, Right Upper Lobe (RUL) Pulmonary Mass (2.8 x 2.4 cm).

MICROSCOPIC DESCRIPTION & IMMUNOHISTOCHEMISTRY:
Sections demonstrate cores of lung parenchyma infiltrated by a moderately differentiated adenocarcinoma exhibiting predominant acinar (65%) and micropapillary (35%) architectural patterns. Lymphovascular space invasion (LVSI) is present. Spread through air spaces (STAS) is identified at the periphery.
Immunohistochemical stains show the neoplastic cells are strongly diffusely positive for TTF-1 (clone 8G7G3/1) and Napsin A, and negative for p40, CK20, and PAX8, supporting primary pulmonary adenocarcinoma origin.

PD-L1 (22C3 pharmDx): Tumor Proportion Score (TPS) = 15% (Low Expression).

NEXT-GENERATION SEQUENCING (500-GENE DNA/RNA PANEL):
- EGFR: Exon 19 in-frame deletion c.2235_2249del15 (p.Glu746_Ala750del), Variant Allele Frequency (VAF) 34.2% [PATHOGENIC / TIER IA].
- TP53: c.818G>A (p.Arg273His), VAF 31.8% [PATHOGENIC CO-MUTATION].
- ALK / ROS1 / RET / NTRK1-3 RNA Fusions: Not Detected.
- KRAS / BRAF / MET / ERBB2: Wild-Type.
- Tumor Mutational Burden (TMB): 3.2 mutations/Mb (Low).
- Microsatellite Status: MSS (Microsatellite Stable).

STAGING CORRELATION (PET-CT & BRAIN MRI):
Hypermetabolic RUL primary mass (SUVmax 11.4), ipsilateral right hilar (Station 10R) and subcarinal (Station 7) lymphadenopathy (SUVmax 7.8), and two sub-centimeter ring-enhancing foci in the right parietal cortex (6 mm and 4 mm) without significant midline shift.
IMPRESSION: Stage IVA (cT1c cN2 cM1b) EGFR Exon 19 Del Pulmonary Adenocarcinoma with asymptomatic oligometastatic CNS involvement.`
  },
  {
    id: 'report-breast-biopsy',
    title: 'Breast Core Biopsy, Receptor IHC & PET-CT Staging',
    documentType: 'Histopathology & Diagnostic Imaging Summary',
    patientContext: '49-year-old premenopausal female, left breast 10 o’clock palpable mass',
    dateCollected: 'November 19, 2026',
    rawReportText: `DIAGNOSTIC BREAST PATHOLOGY & STAGING SYNOPSIS
SPECIMEN: Ultrasound-Guided 14G Core Biopsy, Left Breast 10:00 axis, 5 cm from nipple; Left Axillary Level I Lymph Node FNA.

HISTOPATHOLOGY:
Invasive Mammary Carcinoma of No Special Type (Invasive Ductal Carcinoma), Nottingham Combined Histologic Grade 3 of 3 (Tubule formation: 3, Nuclear pleomorphism: 3, Mitotic count: 2 -> 8/9). High-grade solid and cribriform Ductal Carcinoma In Situ (DCIS) with central comedonecrosis comprises 15% of specimen.
Left Axillary Node FNA: Positive for metastatic adenocarcinoma.

BIOMARKER RECEPTOR PROFILE (CAP/ASCO GUIDELINES):
- Estrogen Receptor (ER): Positive, 92% of tumor nuclei with strong intensity (Allred Score 8/8).
- Progesterone Receptor (PR): Positive, 45% of tumor nuclei with moderate intensity.
- HER2 (by IHC, Ventana 4B5): Score 1+ (Faint, incomplete membrane staining in >10% of tumor cells).
- HER2 Dual-Probe ISH: Non-amplified (HER2/CEP17 ratio 1.15; average HER2 copy number 2.3 signals/cell). -> Interpreted as HER2-Low.
- Ki-67 Proliferation Index: 38% (High).

LIQUID & TISSUE GENOMICS:
- Germline BRCA1 / BRCA2 / PALB2: Negative for pathogenic variants.
- Somatic PIK3CA: Hotspot mutation c.3140A>G (p.His1047Arg / H1047R) detected at 28.4% VAF.
- ESR1: Wild-type.`
  },
  {
    id: 'report-crc-ctdna',
    title: 'Colorectal Resection Pathology, DPYD Safety & MRD ctDNA',
    documentType: 'Surgical Oncology & Molecular Residual Disease Report',
    patientContext: '64-year-old male post-laparoscopic right hemicolectomy for ascending colon lesion',
    dateCollected: 'November 22, 2026',
    rawReportText: `POST-OPERATIVE SURGICAL PATHOLOGY & MOLECULAR RESIDUAL DISEASE REPORT
PROCEDURE: Laparoscopic Right Hemicolectomy.
TUMOR SITE: Ascending Colon, 3.8 cm ulcerated mass invading through the muscularis propria into the subserosal adipose tissue without visceral peritoneal perforation.

PATHOLOGIC STAGE & MARGINS:
- Proximal, distal, and radial mesenteric margins: Uninvolved (closest radial margin 1.4 cm).
- Lymph Nodes Examined: 4 of 26 regional pericolic lymph nodes positive for metastatic adenocarcinoma (pT3 pN2a cM0 — AJCC Stage IIIB).
- Tumor Budding: High score (Bd3). Perineural and extramural venous invasion (EMVI) present.

MOLECULAR & PHARMACOGENOMIC PROFILE:
- Mismatch Repair (MMR) IHC: Intact nuclear expression of MLH1, MSH2, MSH6, and PMS2 (pMMR / Microsatellite Stable).
- KRAS: c.35G>A (p.Gly12Asp / G12D) detected.
- NRAS / BRAF V600E: Wild-type.
- DPYD Genotype: Heterozygous c.2846A>T (p.Asp949Val) intermediate metabolizer [CRITICAL PHARMACOGENOMIC ALERT: Reduced dihydropyrimidine dehydrogenase activity — recommend 50% initial dose reduction of 5-Fluorouracil or Capecitabine to prevent severe mucositis/neutropenia].
- 4-Week Post-Op Tumor-Informed ctDNA (MRD Assay): POSITIVE at 2.84 Mean Tumor Molecules per mL (MTM/mL).`
  }
];

export const SAMPLE_DIAGNOSTIC_CASES: SampleDiagnosticCase[] = [
  {
    id: 'case-pancreatic-jaundice',
    title: 'Obstructive Jaundice, New-Onset Diabetes & Double-Duct Sign',
    demographics: '66-year-old male, former smoker (25 pack-years), Ashkenazi Jewish heritage, family history of maternal ovarian carcinoma at age 54',
    presentingSymptoms: '3-week history of progressive scleral icterus, dark tea-colored urine, generalized pruritus, dull epigastric pain radiating to the T11-T12 paraspinal region (worse supine, improved leaning forward), and 8.5 kg unintentional weight loss over 3 months. Diagnosed with new-onset Type 2 diabetes 5 months ago despite BMI of 22.4 kg/m2.',
    biomarkersAndLabs: 'Total Bilirubin 7.8 mg/dL (Direct 6.4 mg/dL), Alkaline Phosphatase 495 U/L, ALT 168 U/L, AST 142 U/L, Fasting Glucose 218 mg/dL, HbA1c 8.4%, Serum CA 19-9: 1,840 U/mL, CEA 9.2 ng/mL, Serum IgG4: 42 mg/dL (Normal < 135 mg/dL).',
    imagingAndHistology: 'Triphasic Pancreatic Protocol CT: 3.1 x 2.7 cm hypoattenuating mass in the uncinate process and head of the pancreas causing abrupt cutoff and simultaneous dilation of the common bile duct (14 mm) and main pancreatic duct of Wirsung (7 mm — classic double-duct sign). Tumor contacts the Superior Mesenteric Vein (SMV) over 140 degrees with focal vessel wall contour narrowing and abuts the Superior Mesenteric Artery (SMA) at 90 degrees. No hepatic or peritoneal metastases seen.',
    genomicProfile: 'EUS-FNB core biopsy pending NGS; rapid germline panel confirms pathogenic BRCA2 c.5946delT (6174delT) frameshift mutation.'
  },
  {
    id: 'case-aml-flt3',
    title: 'Acute Cytopenias, Gingival Bleeding & Circulating Auer Rods',
    demographics: '52-year-old female, ECOG performance status 1, no prior cytotoxic chemotherapy or radiation exposure',
    presentingSymptoms: '2-week history of rapidly worsening exertional dyspnea, spontaneous ecchymoses on lower extremities, gingival oozing after brushing teeth, and low-grade evening fevers (38.1°C). No splenomegaly or bulky lymphadenopathy on physical exam.',
    biomarkersAndLabs: 'WBC 64,200/uL with 74% circulating blasts, Hemoglobin 7.4 g/dL, Platelets 22,000/uL, Absolute Neutrophil Count 410/uL. Serum LDH 890 U/L, Uric Acid 8.9 mg/dL, Potassium 4.9 mmol/L, Phosphorus 4.8 mg/dL, Fibrinogen 310 mg/dL (D-dimer mildly elevated, ruling out overt DIC).',
    imagingAndHistology: 'Peripheral blood smear & Bone Marrow Aspirate: 78% large myeloblasts with fine chromatin, prominent nucleoli, and distinct azurophilic needle-like Auer rods in the cytoplasm. Flow cytometry: CD34+, CD117+, CD13+, CD33+, MPO+, HLA-DR+, negative for CD3, CD19, and TdT.',
    genomicProfile: 'Cytogenetics: Normal female karyotype 46,XX [20]. Rapid Molecular Panel: PML::RARA negative by FISH. NPM1 Exon 12 frameshift mutation POSITIVE; FLT3-ITD POSITIVE (allelic ratio 0.62); IDH1/IDH2 and TP53 wild-type.'
  },
  {
    id: 'case-nsclc-alk-brain',
    title: 'Young Never-Smoker with Pleural Effusion & Parietal Headache',
    demographics: '39-year-old male marathon runner, life-long never-smoker, no occupational asbestos or radon exposure',
    presentingSymptoms: '6-week dry cough initially treated as atypical bronchitis, followed by progressive dyspnea on incline running and 5 days of left-sided morning frontal headache with mild right hand clumsy fine-motor coordination.',
    biomarkersAndLabs: 'Serum CEA 28.6 ng/mL, CYFRA 21-1 4.2 ng/mL, LDH 245 U/L. Thoracentesis pleural fluid: exudative by Light criteria (fluid protein/serum ratio 0.68), cytology positive for malignant glandular cells in 3D morules.',
    imagingAndHistology: 'Chest CT: 3.6 cm left lower lobe central peribronchial mass with moderate left pleural effusion and ipsilateral mediastinal (Station 4L, 7) adenopathy. Contrast Brain MRI: Three well-demarcated enhancing nodules in the left precentral gyrus (1.1 cm) and right cerebellum (0.7 cm, 0.5 cm) with surrounding perilesional T2/FLAIR edema.',
    genomicProfile: 'Cell block IHC: TTF-1 strongly positive, ALK (D5F3 clone) diffusely strongly positive (3+). RNA Anchored Multiplex PCR confirms EML4::ALK Fusion Variant 3a/b (E6;A20). PD-L1 TPS 60%.'
  }
];
