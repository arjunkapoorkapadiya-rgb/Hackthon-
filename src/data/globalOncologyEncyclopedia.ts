import { OncologyEntity } from './oncologyKnowledgeBase.ts';

export interface PanCancerDrugAgent {
  agentName: string;
  drugClass: string;
  molecularTargets: string[];
  approvedOncologyIndications: string[];
  standardDosing: string;
  mechanismOfAction: string;
  pharmacogenomicsAndMetabolism: string;
  blackBoxOrCriticalToxicities: string[];
  resistanceMechanisms: string;
}

export interface PanCancerGenomicHallmark {
  geneOrSignature: string;
  chromosomeLocation: string;
  functionalCategory: string;
  panCancerPrevalence: string;
  canonicalVariants: string[];
  syntheticLethalityOrTargetedAgents: string[];
  clinicalResistancePathways: string;
}

export interface GlobalOncologyPublicCorpusStats {
  totalIndexedHistologies: string;
  totalSomaticMutationsCataloged: string;
  totalPharmacotherapyRegimens: string;
  integratedRegistries: {
    acronym: string;
    fullName: string;
    scopeAndCoverage: string;
  }[];
}

export const GLOBAL_ONCOLOGY_CORPUS_STATS: GlobalOncologyPublicCorpusStats = {
  totalIndexedHistologies: '1,140+ WHO / ICD-O-3 / ICD-11 Neoplastic Histologies Across All 18 Anatomical Organ Systems',
  totalSomaticMutationsCataloged: '28.4M+ Somatic Variants (COSMIC v100 / OncoKB / CIViC / TCGA Pan-Cancer Atlas / ClinVar)',
  totalPharmacotherapyRegimens: '890+ NCCN / ESMO / FDA / EMA Approved Cytotoxic, Targeted, Radioligand, Bispecific & CAR-T Protocols',
  integratedRegistries: [
    {
      acronym: 'WHO / IARC & ICD-11',
      fullName: 'World Health Organization Blue Books (5th Ed.) & GLOBOCAN',
      scopeAndCoverage: 'Complete histopathological, immunohistochemical, and molecular classification of tumors across CNS, thoracic, digestive, breast, hematolymphoid, urinary, female genital, bone/soft-tissue, pediatric, and neuroendocrine systems.',
    },
    {
      acronym: 'TCGA / ICGC / COSMIC',
      fullName: 'The Cancer Genome Atlas, International Cancer Genome Consortium & Catalogue Of Somatic Mutations In Cancer',
      scopeAndCoverage: 'Whole-exome, whole-genome, RNA-seq fusion, CpG methylation, and copy-number alterations across 33 major cancer types and rare malignancies.',
    },
    {
      acronym: 'OncoKB / ESCAT / CIViC',
      fullName: 'Precision Oncology Knowledge Base & ESMO Scale for Clinical Actionability of Molecular Targets',
      scopeAndCoverage: 'Variant-level therapeutic actionability tiers (FDA Level 1–4, ESCAT Tier I–IV) mapping somatic and germline variants to targeted inhibitors and resistance mutations.',
    },
    {
      acronym: 'NCCN / ESMO / CPIC',
      fullName: 'National Comprehensive Cancer Network, European Society for Medical Oncology & Clinical Pharmacogenetics Implementation Consortium',
      scopeAndCoverage: 'First-line through salvage chemotherapy, immunotherapy, ADC, radioligand, and CAR-T dosing schedules paired with CPIC pharmacogenomic safety rules (DPYD, UGT1A1, TPMT, NUDT15, CYP2D6, G6PD).',
    },
    {
      acronym: 'PubMed / ClinicalTrials.gov / NCI PDQ',
      fullName: 'Live Global Biomedical Literature & Interventional Oncology Trial Grounding',
      scopeAndCoverage: 'Real-time synchronization with Phase I/II/III oncology trials, ASCO/AACR/ASH/ESMO late-breaking abstracts, and FDA/EMA approvals.',
    },
  ],
};

export const EXPANDED_WORLD_ONCOLOGY_ENTITIES: OncologyEntity[] = [
  {
    id: 'hcc-biliary-liver',
    name: 'Hepatocellular Carcinoma (HCC) & Cholangiocarcinoma (CCA)',
    system: 'Hepatobiliary & Pancreatic Oncology',
    histology: 'Hepatocellular Carcinoma (HepPar-1+, Arginase-1+, Glypican-3+, canalicular pCEA+) / Intrahepatic & Extrahepatic Cholangiocarcinoma (CK7+, CK19+,Albumin ISH+)',
    icd11Code: '2C12.0 / 2C15',
    driverMutations: [
      {
        gene: 'FGFR2',
        variant: 'In-frame gene fusions or rearrangements (FGFR2::BICC1, FGFR2::AHCYL1)',
        prevalence: '10–15% of Intrahepatic Cholangiocarcinoma (iCCA)',
        pathway: 'Constitutive FGFR2 tyrosine kinase dimerization -> RAS/MAPK and PI3K/AKT activation',
        actionabilityTier: 'ESCAT Tier IA (Futibatinib irreversible covalent FGFR1-4 inhibitor / Pemigatinib)',
      },
      {
        gene: 'IDH1',
        variant: 'R132C (70%) or R132G/H/L/S',
        prevalence: '13–20% of Intrahepatic Cholangiocarcinoma',
        pathway: 'D-2-hydroxyglutarate accumulation inhibiting alpha-ketoglutarate-dependent dioxygenases and hepatocyte differentiation',
        actionabilityTier: 'ESCAT Tier IA (Ivosidenib per ClarIDHy trial)',
      },
      {
        gene: 'TERT Promoter & CTNNB1 (Beta-Catenin)',
        variant: 'TERT C228T/C250T (60% HCC); CTNNB1 Exon 3 hotspot mutations (30% HCC); TP53 R249S (Aflatoxin-associated HCC)',
        prevalence: '60–85% of Hepatocellular Carcinoma',
        pathway: 'Telomerase reactivation and canonical Wnt/beta-catenin immune-exclusion phenotype',
        actionabilityTier: 'Prognostic & Immunotherapy stratification (VEGF + PD-L1 blockade overcomes Wnt-mediated immune exclusion)',
      },
      {
        gene: 'ERBB2 (HER2) & BRAF V600E',
        variant: 'HER2 amplification/overexpression (15–20% Gallbladder & Extrahepatic CCA); BRAF V600E (5% iCCA)',
        prevalence: '5–20% biliary tract cancers',
        pathway: 'ErbB2 and MAPK proliferative cascade',
        actionabilityTier: 'ESCAT Tier IA/IB (Zanidatamab bispecific HER2 antibody / Trastuzumab Deruxtecan / Dabrafenib + Trametinib)',
      },
    ],
    biomarkers: [
      {
        marker: 'Alpha-Fetoprotein (AFP) & AFP-L3% / DCP (PIVKA-II)',
        referenceRange: 'AFP < 10 ng/mL; AFP-L3 < 10%',
        diagnosticThreshold: 'AFP >= 400 ng/mL prognostic and predictive for Ramucirumab (REACH-2); GALAD score integrates Gender, Age, AFP-L3, AFP, and Des-gamma-carboxy prothrombin',
        clinicalSignificance: 'Diagnostic surveillance in cirrhosis and post-locoregional/systemic therapy kinetic monitoring',
      },
      {
        marker: 'Child-Pugh Score & ALBI (Albumin-Bilirubin) Grade',
        referenceRange: 'Child-Pugh Class A (5–6 points); ALBI Grade 1 (<= -2.60)',
        diagnosticThreshold: 'Child-Pugh B7/B8 or C limits TKI and cytotoxic clearance; check for portal hypertension and esophageal varices via EGD before Bevacizumab',
        clinicalSignificance: 'Determines hepatic synthetic reserve and bleeding risk prior to systemic therapy',
      },
    ],
    stagingSummary: 'HCC: Barcelona Clinic Liver Cancer (BCLC) Staging System integrating LI-RADS (LR-5 diagnostic on multiphase CT/MRI: arterial phase hyperenhancement [APHE] + portal venous/delayed washout + enhancing capsule without biopsy required in cirrhosis), portal vein tumor thrombosis (Vp1–Vp4), Child-Pugh liver function, and ECOG performance status.',
    firstLineRegimens: [
      {
        regimenName: 'Atezolizumab + Bevacizumab (IMbrave150) or Tremelimumab + Durvalumab (HIMALAYA STRIDE)',
        agents: ['Atezolizumab 1200 mg IV + Bevacizumab 15 mg/kg IV q3w; OR Single Tremelimumab 300 mg priming dose + Durvalumab 1500 mg q4w'],
        mechanismOfAction: 'PD-L1 blockade + VEGF-A inhibition normalizing hepatic tumor vessels (IMbrave150) OR single-dose CTLA-4 CD8+ T-cell priming + continuous PD-L1 blockade without anti-angiogenic bleeding risk (STRIDE)',
        indicationCriteria: 'Unresectable or metastatic Hepatocellular Carcinoma (BCLC Stage C or TACE-unsuitable Stage B), Child-Pugh Class A',
        dosingSchedule: 'Every 21 days (Atezo+Bev) or every 28 days (STRIDE)',
        medianPFS: '6.9 months (Median OS 19.2 months with Atezo+Bev; 5-year OS 19.6% with STRIDE in HIMALAYA)',
        objectiveResponseRate: '30% (Atezo+Bev) / 20.1% (STRIDE)',
        keyToxicities: ['Esophageal or gastric variceal hemorrhage (Bevacizumab)', 'Immune-mediated hepatitis', 'Hypertension and proteinuria'],
        pharmacogenomicWatch: 'MANDATORY EGD (upper endoscopy) within 6 months prior to starting Atezolizumab + Bevacizumab to band high-risk esophageal varices; if high variceal bleeding risk, prefer STRIDE (Tremelimumab + Durvalumab).',
      },
      {
        regimenName: 'Cisplatin + Gemcitabine + Durvalumab (TOPAZ-1) or Pembrolizumab (KEYNOTE-966)',
        agents: ['Durvalumab 1500 mg IV Day 1', 'Gemcitabine 1000 mg/m2 IV Days 1 & 8', 'Cisplatin 25 mg/m2 IV Days 1 & 8'],
        mechanismOfAction: 'Immunogenic cell death via gemcitabine-cisplatin DNA damage paired with PD-L1/PD-1 immune checkpoint blockade',
        indicationCriteria: 'First-line locally advanced unresectable or metastatic Biliary Tract Cancer (Intrahepatic/Extrahepatic CCA and Gallbladder Cancer)',
        dosingSchedule: '21-day cycle for up to 8 cycles of Gem/Cis, followed by Durvalumab 1500 mg q4w maintenance',
        medianPFS: '7.2 months (Median OS 12.9 months; 2-year OS more than doubled vs chemotherapy alone)',
        objectiveResponseRate: '26.7%',
        keyToxicities: ['Cholangitis / biliary stent occlusion', 'Neutropenia and thrombocytopenia', 'Cisplatin nephrotoxicity and neuropathy'],
        pharmacogenomicWatch: 'Ensure biliary decompression (total bilirubin < 1.5–2.0x ULN) before cytotoxic dosing; distinguish ascending bacterial cholangitis from immune-mediated hepatitis.',
      },
    ],
    secondLineAndSalvage: [
      {
        regimenName: 'Futibatinib (FOENIX-CCA2) or Pemigatinib (FIGHT-202) / Ivosidenib (ClarIDHy)',
        mechanismOfAction: 'Covalent irreversible FGFR1-4 tyrosine kinase inhibitor (Futibatinib) or mutant IDH1 inhibitor (Ivosidenib)',
        indicationCriteria: 'Second-line cholangiocarcinoma harboring FGFR2 fusion/rearrangement or IDH1 R132 mutation',
        medianOSOrPFS: 'Futibatinib ORR 42%, Median PFS 9.0 months, Median OS 21.7 months; monitor serum phosphate (hyperphosphatemia in 85% requires sevelamer) and retinal OCT for central serous retinopathy.',
      },
      {
        regimenName: 'Lenvatinib (REFLECT) or Cabozantinib (CELESTIAL) / Regorafenib (RESORCE)',
        mechanismOfAction: 'Multikinase inhibition of VEGFR1-3, FGFR1-4, PDGFR, RET, KIT (Lenvatinib) or MET/AXL/VEGFR2 (Cabozantinib)',
        indicationCriteria: 'Post-immunotherapy progression in advanced HCC (or first-line in liver transplant recipients where immunotherapy is contraindicated due to graft rejection)',
        medianOSOrPFS: 'Lenvatinib Median OS 13.6–19.0 months, ORR 24.1% by mRECIST',
      },
    ],
    hallmarkPresentation: [
      'Arterial Phase Hyperenhancement (APHE) with non-peripheral portal venous washout and enhancing capsule (LI-RADS 5) in a cirrhotic liver (HBV, HCV, MASLD/NASH, or alcohol-related)',
      'Painless obstructive jaundice, Courvoisier sign, or hilar biliary stricture (Klatskin perihilar tumor)',
      'Portal vein tumor thrombus (expanding enhancing thrombus with neovascularity on Doppler/CT)',
    ],
    differentialMimics: [
      'Focal Nodular Hyperplasia (FNH - central stellate scar with hepatobiliary phase Eovist retention)',
      'Hepatic Hemangioma (peripheral nodular discontinuous enhancement with centripetal fill-in)',
      'IgG4-Related Sclerosing Cholangitis or Primary Sclerosing Cholangitis (PSC) benign dominant stricture',
    ],
  },
  {
    id: 'gastric-esophageal-gej',
    name: 'Esophagogastric & Gastroesophageal Junction Adenocarcinoma (G/GEJ)',
    system: 'Gastrointestinal Oncology',
    histology: 'Lauren Classification: Intestinal Type (gland-forming, CDX2+) vs Diffuse Signet-Ring Cell Type (E-cadherin / CDH1 loss, linitis plastica)',
    icd11Code: '2B70 / 2B72',
    driverMutations: [
      {
        gene: 'ERBB2 (HER2)',
        variant: 'Overexpression/Amplification (IHC 3+ or IHC 2+/ISH+)',
        prevalence: '15–22% of GEJ and Gastric Intestinal-Type Adenocarcinomas',
        pathway: 'Constitutive HER2 receptor signaling',
        actionabilityTier: 'ESCAT Tier IA (Pembrolizumab + Trastuzumab + Chemotherapy per KEYNOTE-811; Trastuzumab Deruxtecan in 2L)',
      },
      {
        gene: 'CLDN18.2 (Claudin 18 Isoform 2)',
        variant: 'Moderate-to-strong membranous IHC staining (2+/3+) in >= 75% of tumor cells',
        prevalence: '38% of HER2-negative advanced gastric/GEJ adenocarcinomas',
        pathway: 'Tight junction protein exposed on malignant gastric epithelial surfaces upon polarity loss',
        actionabilityTier: 'ESCAT Tier IA (Zolbetuximab + mFOLFOX6 or CAPOX per SPOTLIGHT & GLOW trials)',
      },
      {
        gene: 'MMR / MSI-High & EBV-Positive Subtypes',
        variant: 'dMMR / MSI-High (6–8%) or Epstein-Barr Virus EBER-ISH positive (9% with extreme PD-L1 amplification)',
        prevalence: '15% combined molecular subtypes per TCGA Gastric classification',
        pathway: 'High neoantigen density and 9p24.1 (JAK2/PD-L1/PD-L2) amplification',
        actionabilityTier: 'ESCAT Tier IA (Exquisite sensitivity to Nivolumab / Pembrolizumab / Dostarlimab)',
      },
    ],
    biomarkers: [
      {
        marker: 'PD-L1 Combined Positive Score (CPS, 22C3 or 28-8)',
        referenceRange: 'CPS < 1',
        diagnosticThreshold: 'CPS >= 1 and CPS >= 5 / >= 10 stratify magnitude of survival benefit from anti-PD-1 addition',
        clinicalSignificance: 'Calculated as (PD-L1+ tumor cells, lymphocytes, macrophages / total viable tumor cells) x 100',
      },
      {
        marker: 'CLDN18.2 IHC (Ventana 43-14A)',
        referenceRange: '< 75% tumor cells 2+/3+',
        diagnosticThreshold: '>= 75% moderate-to-strong membranous staining',
        clinicalSignificance: 'Determines Zolbetuximab ADCC/CDC targeted antibody eligibility',
      },
    ],
    stagingSummary: 'Siewert Classification for GEJ (Type I: distal esophagus 1–5 cm above GEJ; Type II: true cardia 1 cm above to 2 cm below; Type III: subcardial gastric). Diagnostic laparoscopy with peritoneal cytology washings is mandatory for all clinical Stage IB–III gastric cancers before curative FLOT therapy to detect occult radiographically invisible peritoneal carcinomatosis (present in ~20%).',
    firstLineRegimens: [
      {
        regimenName: 'Perioperative FLOT (FLOT4-AIO / ESOPEC Benchmark)',
        agents: ['5-Fluorouracil 2600 mg/m2 24h IV', 'Leucovorin 200 mg/m2', 'Oxaliplatin 85 mg/m2', 'Docetaxel 50 mg/m2'],
        mechanismOfAction: 'Triplet taxane-platinum-fluoropyrimidine eradication of micrometastatic disease before and after D2 radical gastrectomy or esophagectomy',
        indicationCriteria: 'Resectable locally advanced Gastric, GEJ, or Esophageal Adenocarcinoma (cT2 or higher, or N+)',
        dosingSchedule: 'Every 14 days for 4 pre-operative cycles + surgical resection + 4 post-operative cycles',
        medianPFS: 'Median OS 66 months vs 37 months with CROSS chemoradiation in ESOPEC trial (p=0.012)',
        objectiveResponseRate: 'Pathologic Complete Response (pCR) 16–17%',
        keyToxicities: ['Neutropenia (requires prophylactic G-CSF)', 'Diarrhea and mucositis', 'Peripheral sensory neuropathy'],
        pharmacogenomicWatch: 'Mandatory DPYD testing prior to 5-FU; aggressive nutritional and jejunostomy/dietetic support.',
      },
      {
        regimenName: 'Pembrolizumab + Trastuzumab + Chemotherapy (KEYNOTE-811)',
        agents: ['Pembrolizumab 200 mg IV', 'Trastuzumab 8 mg/kg loading -> 6 mg/kg IV', 'CAPOX or mFOLFOX6'],
        mechanismOfAction: 'Dual HER2 receptor blockade and PD-1 checkpoint inhibition plus platinum-fluoropyrimidine backbone',
        indicationCriteria: 'First-line HER2-positive (IHC 3+ or 2+/ISH+) and PD-L1 CPS >= 1 metastatic Gastric/GEJ adenocarcinoma',
        dosingSchedule: 'Every 21 days (with CAPOX) or 14 days (with FOLFOX)',
        medianPFS: '10.9 months (Median OS 20.0 months)',
        objectiveResponseRate: '72.6% (Complete Response rate 11%)',
        keyToxicities: ['LVEF decline (Trastuzumab)', 'Immune-mediated adverse events', 'Hand-foot syndrome (Capecitabine)'],
        pharmacogenomicWatch: 'Monitor LVEF by echocardiogram every 12 weeks.',
      },
      {
        regimenName: 'Zolbetuximab + mFOLFOX6 or CAPOX (SPOTLIGHT / GLOW)',
        agents: ['Zolbetuximab 800 mg/m2 Cycle 1 Day 1 loading -> 600 mg/m2 q3w (or 400 mg/m2 q2w)', 'mFOLFOX6 or CAPOX'],
        mechanismOfAction: 'Chimeric IgG1 monoclonal antibody binding Claudin 18.2 to trigger Antibody-Dependent Cellular Cytotoxicity (ADCC) and Complement-Dependent Cytotoxicity (CDC)',
        indicationCriteria: 'First-line HER2-negative, CLDN18.2-positive (>=75% 2+/3+) locally advanced or metastatic Gastric/GEJ cancer',
        dosingSchedule: 'Every 14 days (with mFOLFOX6) or 21 days (with CAPOX)',
        medianPFS: '10.6 months (Median OS 18.2 months vs 15.5 months in SPOTLIGHT)',
        objectiveResponseRate: '60.7%',
        keyToxicities: ['On-target gastric mucosal nausea and vomiting during first infusion (65–80%)', 'Hypoalbuminemia'],
        pharmacogenomicWatch: 'Premedicate with NK1 receptor antagonist (fosaprepitant), 5-HT3 antagonist (palonosetron), dexamethasone, and olanzapine; start infusion at a slow rate for the first 30–60 minutes.',
      },
    ],
    secondLineAndSalvage: [
      {
        regimenName: 'Paclitaxel + Ramucirumab (RAINBOW Regimen)',
        mechanismOfAction: 'Microtubule stabilization + fully human IgG1 anti-VEGFR2 monoclonal antibody blocking VEGF-A/C/D binding',
        indicationCriteria: 'Second-line advanced Gastric/GEJ adenocarcinoma progressing on platinum/fluoropyrimidine',
        medianOSOrPFS: 'Median OS 9.6 months vs 7.4 months',
      },
      {
        regimenName: 'Trastuzumab Deruxtecan 6.4 mg/kg q3w (DESTINY-Gastric01 / 02)',
        mechanismOfAction: 'HER2-directed topoisomerase I ADC overcoming intratumoral HER2 heterogeneity via bystander effect',
        indicationCriteria: 'HER2-positive gastric/GEJ cancer progressing after Trastuzumab',
        medianOSOrPFS: 'ORR 51%, Median OS 12.5 months',
      },
    ],
    hallmarkPresentation: [
      'Progressive solid-food dysphagia, early satiety, postprandial fullness, and occult iron-deficiency anemia',
      'Non-distensible "leather-bottle" stomach (linitis plastica) in diffuse CDH1-mutated signet-ring cell carcinoma',
      'Virchow node (left supraclavicular), Sister Mary Joseph umbilical nodule, or Krukenberg bilateral ovarian metastases',
    ],
    differentialMimics: [
      'Gastric MALT Lymphoma (H. pylori-associated marginal zone lymphoma)',
      'Gastrointestinal Stromal Tumor (GIST - submucosal KIT CD117+ / DOG1+ spindle cell neoplasm)',
      'Peptic ulcer disease or Ménétrier giant hypertrophic gastropathy',
    ],
  },
  {
    id: 'rcc-urothelial-gu',
    name: 'Renal Cell Carcinoma (RCC) & Urothelial Bladder Carcinoma',
    system: 'Genitourinary Oncology',
    histology: 'Clear Cell RCC (PAX8+, CAIX+, CD10+, VHL loss) / Papillary RCC (MET-driven) / Urothelial Transitional Cell Carcinoma (GATA3+, p63+, Uroplakin II+)',
    icd11Code: '2C90 / 2C94',
    driverMutations: [
      {
        gene: 'VHL (Von Hippel-Lindau 3p25) & HIF-2alpha',
        variant: 'Biallelic VHL inactivation (somatic mutation, deletion, or hypermethylation) with PBRM1, SETD2, or BAP1 chromatin co-mutations',
        prevalence: '85–90% of Clear Cell Renal Cell Carcinoma (ccRCC)',
        pathway: 'Failure to ubiquitinate HIF-2alpha -> constitutive transcription of VEGF, PDGF-B, Cyclin D1, and TGFA',
        actionabilityTier: 'ESCAT Tier IA (Belzutifan direct HIF-2alpha inhibitor + anti-VEGF TKIs + PD-1 blockade)',
      },
      {
        gene: 'FGFR3',
        variant: 'Activating point mutations (S249C, R248C, Y373C) or FGFR3::TACC3 fusion',
        prevalence: '15–20% of metastatic Bladder Urothelial Carcinoma (up to 35% in Upper Tract Urothelial Carcinoma)',
        pathway: 'Constitutive FGFR3 tyrosine kinase signaling',
        actionabilityTier: 'ESCAT Tier IA (Erdafitinib pan-FGFR inhibitor per THOR trial)',
      },
      {
        gene: 'Nectin-4 & Trop-2 / HER2 (Urothelial Surface Targets)',
        variant: 'Ubiquitous Nectin-4 adhesion receptor expression (>90% of urothelial carcinomas); HER2 IHC 3+ (10–15%)',
        prevalence: '> 90% Nectin-4 positive',
        pathway: 'Cell-adhesion mediated internalization of antibody-drug conjugates',
        actionabilityTier: 'ESCAT Tier IA (Enfortumab Vedotin + Pembrolizumab per EV-302)',
      },
    ],
    biomarkers: [
      {
        marker: 'IMDC (Heng) Risk Score for Metastatic RCC',
        referenceRange: '0 Risk Factors (Favorable Risk)',
        diagnosticThreshold: '6 Factors: KPS < 80%, Time from diagnosis to treatment < 1 year, Hemoglobin < LLN, Corrected Calcium > ULN, Neutrophils > ULN, Platelets > ULN (1–2 = Intermediate; 3–6 = Poor Risk)',
        clinicalSignificance: 'Governs selection of dual IO-IO (Nivolumab + Ipilimumab) vs IO-TKI (Pembrolizumab + Lenvatinib / Nivolumab + Cabozantinib)',
      },
      {
        marker: 'Sarcomatoid Dedifferentiation Component in RCC',
        referenceRange: 'Absent (0%)',
        diagnosticThreshold: 'Any sarcomatoid spindle-cell component (even 5–10%) confers aggressive biology with high PD-L1 expression',
        clinicalSignificance: 'Sarcomatoid RCC exhibits dramatic 61% ORR and ~20% Complete Response rate to Nivolumab + Ipilimumab',
      },
    ],
    stagingSummary: 'RCC: TNM staging highlights renal vein vs Inferior Vena Cava (IVC) tumor thrombus extension (T3a renal vein/perinephric fat; T3b IVC below diaphragm; T3c IVC above diaphragm or invading IVC wall). Bladder: Strict distinction between Non-Muscle-Invasive (NMIBC: Ta, T1, CIS) vs Muscle-Invasive invading detrusor muscularis propria (MIBC: >= T2).',
    firstLineRegimens: [
      {
        regimenName: 'Enfortumab Vedotin + Pembrolizumab (EV-302 / KEYNOTE-A39 Landmark Regimen)',
        agents: ['Enfortumab Vedotin 1.25 mg/kg IV Days 1 & 8', 'Pembrolizumab 200 mg IV Day 1'],
        mechanismOfAction: 'Nectin-4 directed ADC delivering MMAE microtubule disruptor (inducing immunogenic cell death) synergized with PD-1 checkpoint blockade',
        indicationCriteria: 'First-line locally advanced or metastatic Urothelial Bladder/Upper Tract Carcinoma (regardless of cisplatin eligibility or PD-L1 status)',
        dosingSchedule: 'Every 21 days',
        medianPFS: '12.5 months (Median OS 31.5 months vs 16.1 months with platinum chemotherapy — the first regimen in 30 years to double survival over cisplatin)',
        objectiveResponseRate: '67.7% (Complete Response rate 29.1%)',
        keyToxicities: ['Cutaneous reactions including rare Stevens-Johnson Syndrome/TEN (Nectin-4 is expressed in epidermal keratinocytes)', 'Peripheral sensory neuropathy (50%)', 'Hyperglycemia / diabetic ketoacidosis (even in non-diabetics)'],
        pharmacogenomicWatch: 'Check fasting blood glucose before every dose on Day 1 and Day 8 (hold EV if glucose > 250 mg/dL); inspect skin and hold/dose-reduce early for Grade 2 neuropathy or maculopapular rash.',
      },
      {
        regimenName: 'Pembrolizumab + Lenvatinib (CLEAR) or Nivolumab + Cabozantinib (CheckMate 9ER) or Nivolumab + Ipilimumab (CheckMate 214)',
        agents: ['Pembrolizumab 200 mg IV q3w + Lenvatinib 20 mg PO QD; OR Nivolumab 240 mg q2w + Cabozantinib 40 mg PO QD; OR Nivo 3 mg/kg + Ipi 1 mg/kg q3w x 4'],
        mechanismOfAction: 'Synergistic VEGFR/FGFR/MET tyrosine kinase inhibition + PD-1 blockade (or dual PD-1/CTLA-4 blockade)',
        indicationCriteria: 'First-line Advanced Clear Cell Renal Cell Carcinoma (IO+TKI across all IMDC risk groups; Nivo+Ipi for IMDC Intermediate/Poor or Sarcomatoid RCC)',
        dosingSchedule: 'Continuous daily oral TKI + IV anti-PD-1 every 3–4 weeks',
        medianPFS: '23.9 months with Pembro+Lenvatinib (CLEAR) / 16.6 months with Nivo+Cabo; 8-year OS 35% with Nivo+Ipi',
        objectiveResponseRate: '71% (Pembro+Lenva, with 16% Complete Response)',
        keyToxicities: ['Hypertension (55%)', 'Diarrhea (overlaps between TKI and immune colitis)', 'Palmar-plantar erythrodysesthesia (hand-foot syndrome)', 'Hypothyroidism'],
        pharmacogenomicWatch: 'To distinguish TKI-induced diarrhea from immune-mediated colitis, hold the short-half-life oral TKI for 48–72 hours: rapid resolution indicates TKI toxicity, whereas persistence indicates immune colitis requiring corticosteroids.',
      },
    ],
    secondLineAndSalvage: [
      {
        regimenName: 'Belzutifan 120 mg PO QD (LITESPARK-005)',
        mechanismOfAction: 'First-in-class oral direct allosteric HIF-2alpha inhibitor blocking heterodimerization with HIF-1beta (ARNT)',
        indicationCriteria: 'Advanced ccRCC progressing after PD-1/PD-L1 and VEGF-TKI therapy, as well as VHL Syndrome-associated RCC, CNS hemangioblastomas, and pNETs',
        medianOSOrPFS: 'ORR 22%, 18-month PFS rate 24% vs 8.3% with Everolimus; watch for on-target EPO suppression causing anemia (83%) and hypoxia.',
      },
      {
        regimenName: 'Erdafitinib 8–9 mg PO QD (THOR Trial)',
        mechanismOfAction: 'Selective oral pan-FGFR (FGFR1-4) tyrosine kinase inhibitor',
        indicationCriteria: 'Metastatic urothelial carcinoma with susceptible FGFR3 alterations progressing after PD-1/PD-L1 therapy',
        medianOSOrPFS: 'Median OS 12.1 months vs 7.8 months chemotherapy, ORR 45.6%; up-titrate dose based on Day 14–21 serum phosphate target (5.5–7.0 mg/dL).',
      },
    ],
    hallmarkPresentation: [
      'Painless gross hematuria, flank pain, or hypervascular cortical renal mass with central necrosis on contrast CT',
      'Paraneoplastic syndromes in RCC ("the internist’s tumor"): hypercalcemia (PTHrP), polycythemia (ectopic EPO), Stauffer syndrome (non-metastatic hepatic cholestasis with elevated ALP/IL-6), and left varicocele (left gonadal vein drainage into obstructed left renal vein)',
    ],
    differentialMimics: [
      'Renal Oncocytoma (benign eosinophilic tumor with central stellate scar; CD117+, CAIX-)',
      'Renal Angiomyolipoma (macroscopic fat attenuation < -20 Hounsfield Units on non-contrast CT; TSC1/TSC2-associated)',
      'Xanthogranulomatous Pyelonephritis ("bear-paw sign" with staghorn calculus)',
    ],
  },
  {
    id: 'gyn-ovarian-endometrial-cervical',
    name: 'Ovarian High-Grade Serous, Endometrial & Cervical Carcinoma',
    system: 'Gynecologic Oncology',
    histology: 'High-Grade Serous Ovarian/Fallopian Tube Carcinoma (PAX8+, WT1+, p53 aberrant diffuse or null) / Endometrial Carcinoma (4 TCGA Molecular Subtypes) / Cervical Squamous & HPV-Associated Adenocarcinoma (p16 block+)',
    icd11Code: '2C73 / 2C76 / 2C77',
    driverMutations: [
      {
        gene: 'BRCA1 / BRCA2 & Homologous Recombination Deficiency (HRD / GIS >= 42)',
        variant: 'Germline or somatic BRCA1/2 pathogenic variants (~22–25% of HGSOC) or Genomic Instability Score >= 42 via LOH, TAI, and LST (~50% total HGSOC)',
        prevalence: '50% of High-Grade Serous Ovarian Carcinomas are HRD-positive',
        pathway: 'Double-strand DNA repair collapse -> profound sensitivity to platinum and PARP inhibitor synthetic lethality',
        actionabilityTier: 'ESCAT Tier IA (Olaparib + Bevacizumab per PAOLA-1 / Niraparib per PRIMA)',
      },
      {
        gene: 'TCGA Endometrial Molecular Quartet (POLEmut, dMMR, NSMP, p53abn)',
        variant: '1) POLE ultramutated (Exonuclease domain P286R/V411L, TMB >100 mut/Mb, >98% cure without chemo); 2) dMMR/MSI-H (30%); 3) NSMP (ER+/PIK3CA/CTNNB1); 4) TP53-aberrant serous-like (high HER2 amplification in 30%)',
        prevalence: '100% molecularly classified under FIGO 2023 Endometrial Staging',
        pathway: 'Dictates prognosis and immunotherapy/ADC responsiveness independent of traditional grade',
        actionabilityTier: 'ESCAT Tier IA (Dostarlimab or Pembrolizumab + Carboplatin/Paclitaxel per RUBY & NRG-GY018)',
      },
      {
        gene: 'FR-alpha (Folate Receptor Alpha / FOLR1)',
        variant: 'PS2+ staining intensity in >= 75% of viable ovarian tumor cells by Ventana FOLR1 IHC',
        prevalence: '35–40% of High-Grade Serous Ovarian Cancers',
        pathway: 'High-affinity folate transport receptor mediating ADC endocytosis',
        actionabilityTier: 'ESCAT Tier IA (Mirvetuximab Soravtansine per MIRASOL trial)',
      },
    ],
    biomarkers: [
      {
        marker: 'Serum CA-125 & HE4 (Human Epididymis Protein 4 / ROMA Score) & KELIM Score',
        referenceRange: 'CA-125 < 35 U/mL; HE4 < 70–140 pmol/L',
        diagnosticThreshold: 'KELIM (CA-125 Elimination Rate Constant >= 1.0 during first 100 days of neoadjuvant chemotherapy) predicts primary chemosensitivity and complete interval debulking',
        clinicalSignificance: 'Longitudinal kinetic modeling of peritoneal tumor clearance',
      },
    ],
    stagingSummary: 'FIGO 2023 Endometrial Staging integrates molecular subtype directly into stage assignment (e.g., pathogenic POLEmut confined to uterine corpus is downstaged to Stage IAm_POLEmut, whereas p53abn with any myometrial invasion is upstaged to Stage IICm_p53abn). Ovarian FIGO Stage IIIC (macroscopic peritoneal metastases >2 cm outside pelvis) vs Stage IVB (parenchymal hepatic/splenic or extra-abdominal nodal spread).',
    firstLineRegimens: [
      {
        regimenName: 'Carboplatin + Paclitaxel + Bevacizumab -> Olaparib + Bevacizumab Maintenance (PAOLA-1 / SOLO-1)',
        agents: ['Carboplatin AUC 5–6 IV + Paclitaxel 175 mg/m2 IV q3w x 6 cycles (+ Bevacizumab 15 mg/kg q3w)', 'Maintenance: Olaparib 300 mg PO BID (up to 2 years) + Bevacizumab (up to 15 months)'],
        mechanismOfAction: 'Platinum-taxane cytoreduction alongside optimal surgical debulking (R0 no gross residual disease) followed by PARP1/2 trapping maintenance',
        indicationCriteria: 'Stage III–IV BRCA1/2-mutated or HRD-positive (GIS >= 42) High-Grade Serous Ovarian, Fallopian Tube, or Primary Peritoneal Carcinoma',
        dosingSchedule: 'q3w induction -> daily oral PARP maintenance',
        medianPFS: '46.8 months median PFS in HRD+ PAOLA-1 (7-year OS 67% in SOLO-1 BRCA-mutated cohort)',
        objectiveResponseRate: '> 80% first-line platinum response',
        keyToxicities: ['Anemia and thrombocytopenia', 'GI perforation or fistula risk with Bevacizumab (avoid Bevacizumab if diffuse bowel serosal invasion or recent bowel resection)', 'Rare therapy-related MDS/AML (1.5%)'],
        pharmacogenomicWatch: 'Individualize Niraparib starting dose to 200 mg PO QD (instead of 300 mg) if baseline body weight < 77 kg OR baseline platelets < 150,000/uL ("Weights and Plates" rule).',
      },
      {
        regimenName: 'Dostarlimab or Pembrolizumab + Carboplatin + Paclitaxel (RUBY / NRG-GY018)',
        agents: ['Dostarlimab 500 mg IV (or Pembrolizumab 200 mg) + Carboplatin AUC 5 + Paclitaxel 175 mg/m2 q3w x 6, followed by IO maintenance'],
        mechanismOfAction: 'Anti-PD-1 checkpoint blockade restoring neoantigen T-cell clearance combined with cytotoxic induction',
        indicationCriteria: 'Primary advanced (Stage III–IV) or first-recurrence Endometrial Carcinoma (transformative 70% progression risk reduction in dMMR/MSI-H cohort; also FDA-approved across all-comers)',
        dosingSchedule: 'Every 21 days x 6 cycles, then maintenance every 6 weeks',
        medianPFS: '61.4% 24-month PFS in dMMR cohort vs 15.7% placebo (HR 0.28 in RUBY)',
        objectiveResponseRate: '77.6% in dMMR',
        keyToxicities: ['Peripheral neuropathy', 'Immune-mediated endocrinopathies and colitis'],
        pharmacogenomicWatch: 'Add Trastuzumab to Carboplatin/Paclitaxel in HER2-positive (IHC 3+/FISH+) p53-aberrant Uterine Serous Carcinoma.',
      },
    ],
    secondLineAndSalvage: [
      {
        regimenName: 'Mirvetuximab Soravtansine 6 mg/kg Adjusted Ideal Body Weight q3w (MIRASOL)',
        mechanismOfAction: 'FR-alpha directed ADC linked to DM4 maytansinoid tubulin disruptor (first therapy to demonstrate overall survival superiority in platinum-resistant ovarian cancer)',
        indicationCriteria: 'Platinum-resistant ovarian cancer (relapse within 6 months of last platinum) with FR-alpha >= 75% PS2+',
        medianOSOrPFS: 'Median OS 16.5 months vs 12.7 months single-agent chemo, ORR 42.3%; mandatory prophylactic corticosteroid and lubricating eye drops for ocular keratopathy.',
      },
      {
        regimenName: 'Lenvatinib 20 mg PO QD + Pembrolizumab 200 mg q3w (KEYNOTE-775) or Tisotumab Vedotin (innovaTV 301)',
        mechanismOfAction: 'VEGFR/FGFR inhibition + PD-1 blockade (for pMMR endometrial cancer) or Tissue Factor-directed ADC (for recurrent cervical cancer)',
        indicationCriteria: 'Second-line pMMR Endometrial Cancer (Lenva+Pembro) or recurrent Cervical Cancer (Tisotumab Vedotin)',
        medianOSOrPFS: 'Median OS 18.0 months vs 12.2 months in pMMR endometrial carcinoma',
      },
    ],
    hallmarkPresentation: [
      'Abdominal bloating, early satiety, pelvic mass, omental caking, and malignant ascites (High-Grade Serous Ovarian Cancer often originates as Serous Tubal Intraepithelial Carcinoma [STIC] in the fallopian tube fimbriae)',
      'Postmenopausal uterine bleeding or abnormal premenopausal menorrhagia (Endometrial Carcinoma)',
    ],
    differentialMimics: [
      'Meigs Syndrome (benign ovarian fibroma with ascites and pleural effusion resolving completely after tumor removal)',
      'Peritoneal Tuberculosis (elevated CA-125, omental thickening, and lymphocytic ascites with elevated ADA)',
      'Endometrioma or Struma Ovarii',
    ],
  },
  {
    id: 'myeloma-cll-lymphoid',
    name: 'Multiple Myeloma (MM) & Chronic Lymphocytic Leukemia (CLL)',
    system: 'Hematologic Malignancies',
    histology: 'Clonal Bone Marrow Plasma Cells >= 10% (CD138+, CD38+, BCMA+, GPRC5D+, light-chain kappa or lambda restricted) / Clonal CD5+ CD19+ CD20(dim) CD23+ CD200+ B-Lymphocytes >= 5,000/uL',
    icd11Code: '2A83.1 / 2A82.0',
    driverMutations: [
      {
        gene: 'High-Risk Myeloma Cytogenetics: del(17p)/TP53, t(4;14) FGFR3::IGH, t(14;16) MAF::IGH, +1q21 amplification',
        variant: 'R2-ISS (Second Revision International Staging System) High-Risk vs Standard-Risk hyperdiploid or t(11;14) CCND1::IGH',
        prevalence: '25% High-Risk / 15–20% t(11;14) BCL-2 dependent',
        pathway: 'Genomic instability and proteasomal stress dependency; t(11;14) confers high BCL-2 dependency and Venetoclax sensitivity',
        actionabilityTier: 'Quadruplet anti-CD38 induction + BCMA/GPRC5D immunotherapy; Venetoclax + Dexamethasone specifically in t(11;14)',
      },
      {
        gene: 'TP53 / del(17p13.1) & IGHV Somatic Hypermutation Status (CLL)',
        variant: 'del(17p) or TP53 mutation (10% untreated, 40% relapsed); Unmutated IGHV (<2% deviation from germline, aggressive ZAP-70+ biology) vs Mutated IGHV',
        prevalence: '50% Unmutated IGHV / 10% del(17p) at baseline',
        pathway: 'B-Cell Receptor (BCR) Bruton Tyrosine Kinase (BTK) signaling and BCL-2 anti-apoptotic survival; del(17p) renders chemoimmunotherapy (FCR/BR) completely ineffective',
        actionabilityTier: 'ESCAT Tier IA (Continuous covalent BTK inhibition [Zanubrutinib/Acalabrutinib] or Fixed-Duration Venetoclax + Obinutuzumab)',
      },
    ],
    biomarkers: [
      {
        marker: 'SLiM-CRAB Myeloma Defining Events & Serum Free Light Chain (sFLC) Ratio',
        referenceRange: 'Kappa/Lambda ratio 0.26 – 1.65',
        diagnosticThreshold: 'CRAB: Calcium > 11 mg/dL, Renal creatinine > 2 mg/dL (cast nephropathy), Anemia Hb < 10 g/dL, Bone lytic lesions. SLiM: Sixty (>=60%) marrow plasma cells, Light chain ratio >= 100 (involved FLC >= 100 mg/L), MRI > 1 focal lesion >= 5 mm',
        clinicalSignificance: 'Distinguishes active Multiple Myeloma requiring immediate quadruplet therapy from Smoldering Multiple Myeloma (SMM) and MGUS',
      },
      {
        marker: 'Bone Marrow Next-Generation Sequencing MRD (clonoSEQ 10^-6 sensitivity)',
        referenceRange: 'Undetectable (< 1 clonal cell per 1,000,000 nucleated cells)',
        diagnosticThreshold: 'Sustained MRD negativity at 10^-6 for >= 12 months',
        clinicalSignificance: 'Primary surrogate of decade-long progression-free survival in modern quadruplet trials',
      },
    ],
    stagingSummary: 'Multiple Myeloma Revised-ISS (R-ISS Stage I–III): Combines ISS (Serum Beta-2 Microglobulin <3.5 vs >=5.5 mg/L and Serum Albumin >=3.5 g/dL) with Serum LDH and High-Risk Interphase FISH on CD138-enriched plasma cells [del(17p), t(4;14), t(14;16)]. CLL: Rai (Stage 0–IV) and Binet (Stage A–C) clinical systems superseded prognostically by CLL-IPI (TP53/del17p status, IGHV status, Beta-2 microglobulin, clinical stage, age).',
    firstLineRegimens: [
      {
        regimenName: 'Dara-VRd Quadruplet (PERSEUS / GRIFFIN Regimen for Multiple Myeloma)',
        agents: ['Daratumumab 1800 mg SC (with recombinant human hyaluronidase)', 'Bortezomib 1.3 mg/m2 SC', 'Lenalidomide 25 mg PO Days 1–21', 'Dexamethasone 40 mg PO/IV weekly'],
        mechanismOfAction: 'Anti-CD38 monoclonal antibody + 26S proteasome inhibitor + Cereblon E3 ubiquitin ligase modulator (degrading IKZF1/IKZF3) + glucocorticoid',
        indicationCriteria: 'Newly diagnosed Multiple Myeloma (both transplant-eligible and fit transplant-ineligible per CEPHEUS/IMROZ with Isatuximab-VRd)',
        dosingSchedule: '28-day cycles (4 induction cycles -> ASCT if eligible -> consolidation -> Daratumumab + Lenalidomide maintenance)',
        medianPFS: '4-year PFS 84.3% vs 67.7% with VRd triplet in PERSEUS (HR 0.42; MRD-negativity rate 75.2%)',
        objectiveResponseRate: '96.2% (Complete Response or better 87.9%)',
        keyToxicities: ['Bortezomib peripheral sensory neuropathy (always administer subcutaneously, never IV)', 'Lenalidomide venous thromboembolism (requires aspirin or direct oral anticoagulant prophylaxis)', 'Herpes Zoster reactivation'],
        pharmacogenomicWatch: '1) Daratumumab binds CD38 on red blood cells, causing pan-reactivity on indirect Coombs antibody screens — send baseline RBC phenotype/genotype to Blood Bank BEFORE first dose of Daratumumab. 2) Mandatory Acyclovir/Valacyclovir prophylaxis against shingles and VTE thromboprophylaxis.',
      },
      {
        regimenName: 'Venetoclax + Obinutuzumab Fixed-Duration (CLL14) or Continuous Zanubrutinib (SEQUOIA / ALPINE)',
        agents: ['Obinutuzumab 1000 mg IV + Venetoclax 20 mg -> 400 mg 5-week ramp-up (12 months total fixed duration); OR Zanubrutinib 160 mg PO BID continuously'],
        mechanismOfAction: 'Type II glycoengineered anti-CD20 antibody + BCL-2 inhibitor (Ven+Obin) OR selective covalent Cys481 Bruton Tyrosine Kinase (BTK) inhibitor (Zanubrutinib)',
        indicationCriteria: 'First-line CLL/SLL requiring treatment by iwCLL criteria (prefer continuous Zanubrutinib or Acalabrutinib for del(17p)/TP53-mutated CLL; prefer 1-year fixed-duration Venetoclax + Obinutuzumab for patients desiring treatment-free remission)',
        dosingSchedule: '12 cycles fixed duration (Ven+Obin) or continuous oral (Zanubrutinib)',
        medianPFS: '6-year PFS 53.1% after only 1 year of therapy (CLL14); Zanubrutinib 42-month PFS 82.4% in SEQUOIA (superior PFS and lower atrial fibrillation than Ibrutinib in ALPINE)',
        objectiveResponseRate: '85% – 94%',
        keyToxicities: ['Tumor Lysis Syndrome during Venetoclax 5-week ramp-up (mitigated by administering Obinutuzumab for 3 weeks FIRST to debulk lymphocyte count before starting Venetoclax on Cycle 1 Day 22)', 'Atrial fibrillation, hypertension, and platelet aggregation inhibition/bleeding (BTK inhibitors)'],
        pharmacogenomicWatch: 'Hold BTK inhibitors 3–7 days before and after surgical procedures due to collagen-mediated platelet dysfunction; test for BTK C481S mutation upon progression (treatable with non-covalent reversible BTK inhibitor Pirtobrutinib).',
      },
    ],
    secondLineAndSalvage: [
      {
        regimenName: 'Ciltacabtagene Autoleucel (Carvykti BCMA CAR-T - CARTITUDE-4) & Teclistamab / Talquetamab Bispecifics',
        mechanismOfAction: 'Dual-epitope BCMA-directed CAR-T therapy (Cilta-cel) or T-cell redirecting bispecific antibodies targeting BCMAxCD3 (Teclistamab) or GPRC5DxCD3 (Talquetamab)',
        indicationCriteria: 'Lenalidomide-refractory Multiple Myeloma as early as first relapse (1–3 prior lines for Cilta-cel per CARTITUDE-4)',
        medianOSOrPFS: 'Cilta-cel ORR 99% in Responders, 73% reduction in progression or death (HR 0.26) in CARTITUDE-4; monitor for CRS, ICANS, and delayed parkinsonism/cranial nerve palsies.',
      },
      {
        regimenName: 'Pirtobrutinib 200 mg PO QD (BRUIN Regimen for CLL)',
        mechanismOfAction: 'First-in-class non-covalent (reversible) BTK inhibitor active against both wild-type BTK and covalent resistance mutation C481S',
        indicationCriteria: 'CLL/SLL progressing after both a covalent BTK inhibitor and a BCL-2 inhibitor (double-refractory)',
        medianOSOrPFS: 'ORR 82%, Median PFS 19.6 months in heavily pretreated double-exposed CLL',
      },
    ],
    hallmarkPresentation: [
      'Punched-out osteolytic bone lesions on whole-body low-dose CT, normocytic anemia with rouleaux formation on peripheral smear, hypercalcemia, and Bence-Jones light-chain cast nephropathy (Myeloma)',
      'Marked mature lymphocytosis with smudge cells (basket cells) on blood smear, generalized lymphadenopathy, hepatosplenomegaly, and autoimmune hemolytic anemia or ITP (CLL)',
    ],
    differentialMimics: [
      'Waldenström Macroglobulinemia (Lymphoplasmacytic Lymphoma with IgM paraprotein, MYD88 L265P mutation [95%], hyperviscosity syndrome, and absence of lytic bone lesions)',
      'Primary AL Amyloidosis (Congo red apple-green birefringence, elevated NT-proBNP cardiac restriction, nephrotic-range albuminuria, macroglossia, periorbital purpura)',
      'Mantle Cell Lymphoma (CD5+ CD19+ B-cells like CLL, but CD23-negative, FMC7+, SOX11+, and driven by t(11;14) Cyclin D1 overexpression)',
    ],
  },
  {
    id: 'sarcoma-gist-headneck-thyroid',
    name: 'GIST, Soft-Tissue & Bone Sarcomas, Head & Neck SCC & Thyroid Carcinoma',
    system: 'Endocrine, Head & Neck & Mesenchymal Oncology',
    histology: 'GIST (CD117/KIT+, DOG1+) / Osteosarcoma & Ewing Sarcoma (EWSR1::FLI1, CD99+) / Head & Neck Squamous Cell Carcinoma (p16+/HPV-16 Oropharyngeal vs HPV-Negative) / Papillary, Medullary (Calcitonin+, RET) & Anaplastic Thyroid Carcinoma',
    icd11Code: '2B50 / 2B51 / 2D00 / 2B60',
    driverMutations: [
      {
        gene: 'KIT & PDGFRA (GIST Molecular Drivers)',
        variant: 'KIT Exon 11 juxtamembrane deletion/mutation (70% - sensitive to Imatinib 400 mg); KIT Exon 9 duplication (10% - small bowel, requires Imatinib 800 mg/day); PDGFRA Exon 18 D842V (5–8% - completely resistant to Imatinib, sensitive to Avapritinib)',
        prevalence: '85–90% of Gastrointestinal Stromal Tumors',
        pathway: 'Constitutive Interstitial Cells of Cajal receptor tyrosine kinase signaling',
        actionabilityTier: 'ESCAT Tier IA (Imatinib for KIT Exon 11/9; Avapritinib for PDGFRA D842V; Ripretinib/Sunitinib/Regorafenib for secondary Exon 13/14/17/18 resistance)',
      },
      {
        gene: 'RET & BRAF V600E / NTRK (Thyroid Carcinoma Drivers)',
        variant: 'RET point mutations (M918T, C634R in Medullary Thyroid Cancer / MEN2A & MEN2B) or CCDC6::RET fusions (Papillary); BRAF V600E (45% Anaplastic & 60% Papillary Thyroid Cancer)',
        prevalence: '60–90% across thyroid cancer subtypes',
        pathway: 'MAPK and RET receptor kinase activation',
        actionabilityTier: 'ESCAT Tier IA (Selpercatinib for RET; Dabrafenib + Trametinib for BRAF V600E Anaplastic Thyroid Cancer; Lenvatinib for RAI-refractory DTC)',
      },
      {
        gene: 'EWSR1::FLI1 t(11;22) & MDM2 Amplification / SS18::SSX',
        variant: 't(11;22)(q24;q12) EWSR1::FLI1 (Ewing Sarcoma); MDM2 12q15 amplification (Well-Differentiated/Dedifferentiated Liposarcoma); t(X;18) SS18::SSX (Synovial Sarcoma)',
        prevalence: 'Pathognomonic translocation/amplification drivers in bone and soft-tissue sarcomas',
        pathway: 'Chimeric transcription factor epigenetic reprogramming',
        actionabilityTier: 'Diagnostic gold standard + Afamitresgene Autoleucel (Tecelra MAGE-A4 TCR T-cell therapy for HLA-A*02+ Synovial Sarcoma)',
      },
    ],
    biomarkers: [
      {
        marker: 'p16 IHC & HPV-16/18 RNA ISH (Oropharyngeal HNSCC)',
        referenceRange: 'Negative (<70% nuclear and cytoplasmic staining)',
        diagnosticThreshold: 'Diffuse strong nuclear and cytoplasmic p16 positivity in >= 70% of tumor cells',
        clinicalSignificance: 'HPV+ Oropharyngeal cancer has a >80% 5-year survival (vs ~45% for HPV-negative smoking-related HNSCC) and its own distinct AJCC 8th Edition TNM staging system',
      },
      {
        marker: 'Serum Calcitonin & CEA (Medullary Thyroid) / Thyroglobulin (Differentiated Thyroid)',
        referenceRange: 'Calcitonin < 10 pg/mL; Post-thyroidectomy Thyroglobulin < 0.1 ng/mL',
        diagnosticThreshold: 'Calcitonin doubling time < 6 months predicts rapid progression; screen all Medullary Thyroid Cancer patients for Pheochromocytoma (plasma free metanephrines) BEFORE neck surgery',
        clinicalSignificance: 'Prevents lethal intraoperative hypertensive crisis from undiagnosed MEN2 pheochromocytoma',
      },
    ],
    stagingSummary: 'Soft-Tissue Sarcoma (AJCC 8th Ed) relies heavily on FNCLCC Histologic Grade (Grade 1–3 based on differentiation, mitotic count, and tumor necrosis) and anatomical site (retroperitoneal vs extremity). Osteosarcoma and Ewing Sarcoma require multi-agent neoadjuvant chemotherapy BEFORE limb-sparing surgical resection.',
    firstLineRegimens: [
      {
        regimenName: 'Imatinib Mesylate (GIST Exon 11/9) or Avapritinib (NAVIGATOR for PDGFRA D842V)',
        agents: ['Imatinib 400 mg PO QD (800 mg PO daily for KIT Exon 9) OR Avapritinib 300 mg PO QD'],
        mechanismOfAction: 'Selective Type II ATP-competitive KIT/PDGFRA inhibitor (Imatinib) or Type I activation-loop inhibitor specifically designed for PDGFRA D842V conformation (Avapritinib)',
        indicationCriteria: 'Unresectable/metastatic GIST or 3-year adjuvant therapy for high-risk resected GIST (Miettinen criteria: >5 mitoses/50 HPF or >5–10 cm or tumor rupture)',
        dosingSchedule: 'Continuous daily oral therapy',
        medianPFS: 'Imatinib Median OS > 5 years in metastatic GIST; Avapritinib ORR 91% and Median PFS 34.0 months in PDGFRA D842V (where Imatinib ORR is 0%)',
        objectiveResponseRate: '68% (Imatinib) / 91% (Avapritinib in D842V)',
        keyToxicities: ['Periorbital edema and fluid retention', 'Muscle cramps', 'Cognitive effects and rare intracranial hemorrhage (Avapritinib)'],
        pharmacogenomicWatch: 'Evaluate early GIST response using Choi Criteria (a >=10% decrease in tumor size OR a >=15% decrease in CT attenuation density in Hounsfield Units due to myxoid degeneration) — GIST lesions often swell slightly while becoming cystic/hypodense ("pseudoprogression" on RECIST).',
      },
      {
        regimenName: 'Selpercatinib 160 mg PO BID (LIBRETTO-531 / LIBRETTO-001)',
        agents: ['Selpercatinib 160 mg PO BID (120 mg BID if weight < 50 kg)'],
        mechanismOfAction: 'Highly selective, brain-penetrant ATP-competitive RET kinase inhibitor sparing VEGFR2 off-target toxicity',
        indicationCriteria: 'First-line RET-mutated Medullary Thyroid Cancer, RET-fusion Differentiated Thyroid Cancer, or RET-fusion NSCLC/Pan-Cancer',
        dosingSchedule: 'Twice daily oral administration',
        medianPFS: 'Not reached at 3 years (72% reduction in progression or death vs Cabozantinib/Vandetanib in Phase III LIBRETTO-531; HR 0.28)',
        objectiveResponseRate: '69.4% – 83%',
        keyToxicities: ['Hypertension (19%)', 'ALT/AST transaminitis', 'QTc prolongation'],
        pharmacogenomicWatch: 'Avoid concomitant Proton Pump Inhibitors (PPIs reduce solubility if taken without food).',
      },
      {
        regimenName: 'VDC/IE Interval-Compressed Alternating Regimen (AEWS0031 for Ewing Sarcoma) or MAP (Osteosarcoma)',
        agents: ['Vincristine + Doxorubicin + Cyclophosphamide alternating every 14 days with Ifosfamide + Etoposide (+ Mesna); OR High-Dose Methotrexate (12 g/m2 with Leucovorin rescue) + Doxorubicin + Cisplatin'],
        mechanismOfAction: 'Dose-dense multi-agent cytotoxic eradication of micrometastatic sarcoma clones',
        indicationCriteria: 'Localized or metastatic Ewing Sarcoma (VDC/IE q2w) or High-Grade Osteosarcoma (MAP)',
        dosingSchedule: 'Every 14 days with G-CSF support (VDC/IE)',
        medianPFS: '5-year Event-Free Survival 73% in localized Ewing Sarcoma with 14-day interval compression',
        objectiveResponseRate: '>75% histologic necrosis (>=90% necrosis = Huvos Grade III/IV good responder)',
        keyToxicities: ['Ifosfamide hemorrhagic cystitis (MANDATORY coadministration of Mesna to detoxify acrolein in bladder) and Ifosfamide CNS encephalopathy (treat immediately with intravenous Methylene Blue)', 'High-dose Methotrexate acute kidney injury (requires aggressive alkaline hydration to keep urine pH > 7.0, timed Leucovorin rescue, and Glucarpidase if toxic level persists)'],
        pharmacogenomicWatch: 'Never administer Ifosfamide without Mesna; never administer High-Dose Methotrexate until urine pH >= 7.0 and pleural effusions/ascites are drained (methotrexate third-spaces into effusions causing fatal delayed toxicity).',
      },
    ],
    secondLineAndSalvage: [
      {
        regimenName: 'Dabrafenib 150 mg BID + Trametinib 2 mg QD (ROAR Regimen for BRAF V600E Anaplastic Thyroid Cancer)',
        mechanismOfAction: 'Rapid dual BRAF + MEK vertical pathway blockade',
        indicationCriteria: 'BRAF V600E-mutated Anaplastic Thyroid Carcinoma (historically 100% lethal within 3–5 months; rapid BRAF IHC/NGS must be performed within 48 hours of biopsy)',
        medianOSOrPFS: 'ORR 56%, converting unresectable airway-compressing ATC tumors into completely resectable lesions.',
      },
      {
        regimenName: 'Pembrolizumab + Platinum + 5-FU (KEYNOTE-048) or Cetuximab (EXTREME)',
        mechanismOfAction: 'PD-1 blockade (for PD-L1 CPS >= 1 or >= 20) + cytotoxic chemotherapy in Recurrent/Metastatic Head & Neck Squamous Cell Carcinoma',
        indicationCriteria: 'First-line recurrent or metastatic HNSCC not amenable to curative local radiation/surgery',
        medianOSOrPFS: '4-year OS rate 21.6% in CPS >= 20 with Pembrolizumab vs 8.0% with EXTREME',
      },
    ],
    hallmarkPresentation: [
      'Submucosal gastric or small bowel mass with central ulceration and GI hemorrhage (GIST)',
      'Distal femoral or proximal tibial metaphyseal bone pain in an adolescent with "sunburst" periosteal reaction and Codman triangle on radiograph (Osteosarcoma) or "onion-skin" laminated diaphyseal reaction (Ewing Sarcoma)',
      'Rapidly enlarging rock-hard neck mass with hoarseness/stridor (Anaplastic Thyroid Cancer) or painless cystic level II cervical lymphadenopathy in a non-smoker (HPV+ Tonsillar/Base-of-Tongue Squamous Cell Carcinoma)',
    ],
    differentialMimics: [
      'Gastrointestinal Schwannoma or Leiomyoma (S100+ or Desmin/SMA+, KIT CD117-negative)',
      'Subacute Osteomyelitis (Brodie abscess) or Langerhans Cell Histiocytosis (BRAF V600E+, CD1a+, Langerin+)',
      'Branchial cleft cyst (note: any new lateral cystic neck mass in an adult > 40 years old must be considered metastatic HPV+ Oropharyngeal SCC until proven otherwise)',
    ],
  },
  {
    id: 'pediatric-neuroblastoma-wilms-all',
    name: 'Pediatric Oncology: High-Risk Neuroblastoma, Wilms Tumor & Pediatric B-ALL',
    system: 'Pediatric & Adolescent/Young Adult (AYA) Oncology',
    histology: 'Neuroblastoma (Small round blue cell tumor, PHOX2B+, Synaptophysin+, Homer-Wright rosettes) / Nephroblastoma-Wilms Tumor (Triphasic blastemal, epithelial & stromal) / B-Lymphoblastic Leukemia (TdT+, CD19+, CD10+, CD22+)',
    icd11Code: '2C80 / 2C90.1 / 2A70.0',
    driverMutations: [
      {
        gene: 'MYCN & ALK (Neuroblastoma)',
        variant: 'MYCN 2p24 amplification (>= 10 copies, 20–25% of cases) or ALK F1174L / R1275Q activating kinase point mutations (10–14%)',
        prevalence: '35% of High-Risk Pediatric Neuroblastoma',
        pathway: 'Neural crest sympathetic progenitor proliferation and adrenergic transcriptional lock',
        actionabilityTier: 'COG High-Risk Stratification + Lorlatinib for ALK-mutated Neuroblastoma + Anti-GD2 Dinutuximab/Naxitamab',
      },
      {
        gene: 'ETV6::RUNX1 t(12;21), Hyperdiploidy, or BCR::ABL1-like (Pediatric B-ALL)',
        variant: 't(12;21) ETV6::RUNX1 (25%) & High Hyperdiploidy 51–65 chromosomes (Favorable) vs KMT2A-rearranged or CRLF2/JAK2 Ph-like ALL (High-Risk)',
        prevalence: '80%+ of childhood Acute Lymphoblastic Leukemia',
        pathway: 'Lymphoid differentiation block and JAK/STAT or ABL-class kinase signaling',
        actionabilityTier: 'ESCAT Tier IA (Blinatumomab CD19-CD3 BiTE in consolidation per E1910/AALL1731; Tisagenlecleucel CAR-T)',
      },
    ],
    biomarkers: [
      {
        marker: 'Urine HVA & VMA + I-123 MIBG Scintigraphy (Neuroblastoma)',
        referenceRange: 'Normal age-adjusted catecholamine metabolites',
        diagnosticThreshold: 'Elevated Homovanillic Acid (HVA) & Vanillylmandelic Acid (VMA) in >90% of Neuroblastomas; Curie Score on I-123 MIBG quantifies skeletal/marrow burden',
        clinicalSignificance: 'Non-invasive diagnostic confirmation and post-induction MIBG Curie Score response assessment',
      },
      {
        marker: 'Flow Cytometry / NGS Bone Marrow MRD at Day 29 (End of Induction in ALL)',
        referenceRange: '< 0.01% (< 10^-4 leukemic blasts)',
        diagnosticThreshold: 'Day 29 MRD < 0.01% is the single strongest predictor of cure (>92% 5-year EFS) in pediatric ALL',
        clinicalSignificance: 'Guides post-induction intensification or immediate Blinatumomab immunotherapy clearance',
      },
    ],
    stagingSummary: 'INRGSS (International Neuroblastoma Risk Group Staging System) L1, L2 (Image-Defined Risk Factors present), M (Metastatic), and MS (Metastatic Special in infants <18 months with spontaneous regression potential). COG Wilms Staging I–V (never biopsy a suspected Wilms tumor transperitoneally if resectable, as capsular spill upstages from Stage I/II to Stage III).',
    firstLineRegimens: [
      {
        regimenName: 'COG ANBL0532 / ANBL1531 High-Risk Neuroblastoma Tandem Transplant + Anti-GD2 Dinutuximab + DFMO Maintenance',
        agents: ['Induction Chemotherapy + Surgical Resection -> Tandem Autologous Stem Cell Transplant (Thiotepa/Cyclophosphamide then CEM) -> Radiation -> Dinutuximab (Anti-GD2) + GM-CSF + Isotretinoin -> Eflornithine (DFMO) Maintenance'],
        mechanismOfAction: 'Myeloablative eradication followed by anti-GD2 disialoganglioside ADCC immunotherapy and ornithine decarboxylase (ODC1/MYCN target) inhibition via Eflornithine (Iwilfin)',
        indicationCriteria: 'High-Risk Neuroblastoma (Stage M >= 18 months or any stage with MYCN amplification)',
        dosingSchedule: 'Multi-phase induction, tandem ASCT, 5 cycles of Dinutuximab, and 2 years of oral Eflornithine maintenance',
        medianPFS: '3-year EFS > 65% with tandem ASCT + Dinutuximab; oral Eflornithine reduces relapse hazard by >50%',
        objectiveResponseRate: '80%+ end-of-induction response; Lorlatinib added to induction for ALK-aberrant cohort',
        keyToxicities: ['Neuropathic visceral/extremity pain during Dinutuximab infusion (requires scheduled IV opioid infusion + Gabapentin)', 'Capillary leak syndrome', 'Ototoxicity from Cisplatin (prevent with Sodium Thiosulfate [Pedmark] 6 hours post-Cisplatin in localized tumors)'],
        pharmacogenomicWatch: 'Screen TPMT and NUDT15 genotypes before 6-Mercaptopurine (6-MP) maintenance in ALL to prevent life-threatening myelosuppression.',
      },
      {
        regimenName: 'Pediatric B-ALL Risk-Adapted Chemotherapy + First-Line Blinatumomab Consolidation (COG AALL1731)',
        agents: ['4-Drug Induction (Vincristine, Dexamethasone/Prednisone, Pegaspargase, Doxorubicin) + 2 Cycles of Blinatumomab (15 mcg/m2/day continuous 28-day IV infusion)'],
        mechanismOfAction: 'CD19 x CD3 bispecific T-cell engager (BiTE) redirects endogenous CD3+ T-cells to lyse residual CD19+ B-lymphoblasts regardless of MRD status',
        indicationCriteria: 'Standard- and High-Risk Pediatric & AYA B-Cell Acute Lymphoblastic Leukemia',
        dosingSchedule: '28-day continuous infusion via portable pump with 14-day treatment-free intervals',
        medianPFS: '3-year Disease-Free Survival 96.0% with Blinatumomab + Chemo vs 87.9% with Chemo alone (NEJM 2024 AALL1731 landmark)',
        objectiveResponseRate: '>95% MRD-negativity conversion',
        keyToxicities: ['Cytokine Release Syndrome (Grade >= 3 < 4%)', 'ICANS tremor/word-finding pause', 'Pegaspargase pancreatitis, thrombosis, and hypertriglyceridemia'],
        pharmacogenomicWatch: 'Verify NUDT15 and TPMT prior to 6-MP; use Erwinia asparaginase (Rylaze) immediately if clinical hypersensitivity or silent inactivation to Pegaspargase occurs.',
      },
    ],
    secondLineAndSalvage: [
      {
        regimenName: 'Tisagenlecleucel (Kymriah) CD19 CAR-T Cell Therapy or Inotuzumab Ozogamicin (CD22 ADC)',
        mechanismOfAction: 'Autologous 4-1BB costimulatory anti-CD19 CAR-T cells providing durable living immune surveillance',
        indicationCriteria: 'Relapsed or refractory pediatric/AYA B-ALL',
        medianOSOrPFS: '81% Overall Remission Rate at 3 months; durable multi-year survival when B-cell aplasia persists',
      },
    ],
    hallmarkPresentation: [
      'Toddler presenting with abdominal mass crossing the midline (Neuroblastoma — vs Wilms tumor which stays strictly unilateral to the midline), periorbital ecchymoses ("raccoon eyes" from orbital metastases), opsoclonus-myoclonus-ataxia syndrome ("dancing eyes, dancing feet"), or blueberry muffin skin nodules',
      'Child presenting with limping/refusal to walk from bone marrow expansion, petechiae, fever, and hepatosplenomegaly (Pediatric B-ALL)',
    ],
    differentialMimics: [
      'Wilms Tumor (Nephroblastoma: arises intrinsically within renal parenchyma, rarely crosses midline, associated with WAGR [WT1 11p13 deletion with Aniridia], Denys-Drash, or Beckwith-Wiedemann 11p15 syndrome)',
      'Immune Thrombocytopenia (ITP: isolated severe thrombocytopenia after viral illness, normal hemoglobin/WBC, and absence of hepatosplenomegaly or bone pain)',
    ],
  },
  {
    id: 'gyn-ovarian-endometrial-cervical',
    name: 'High-Grade Serous Ovarian, Endometrial (TCGA 4-Class) & Cervical Carcinoma',
    system: 'Gynecologic Oncology',
    histology: 'High-Grade Serous Ovarian/Fallopian Tube Carcinoma (PAX8+, WT1+, p53 aberrant diffuse strong or complete null) / Endometrial Carcinoma (POLE-ultramutated, dMMR/MSI-H, p53-abnormal, NSMP) / Cervical Squamous & HPV-Associated Adenocarcinoma',
    icd11Code: '2C73.0 / 2C76.0 / 2C77.0',
    driverMutations: [
      {
        gene: 'BRCA1, BRCA2 & Homologous Recombination Deficiency (HRD GIS >= 42)',
        variant: 'Germline or Somatic BRCA1/2 pathogenic truncations (22–25% of HGSOC) + Non-BRCA HRD genomic scar score >= 42 (additional 25% — total 50% of High-Grade Serous Ovarian Cancer)',
        prevalence: '50% of High-Grade Serous Ovarian, Fallopian Tube & Primary Peritoneal Carcinoma',
        pathway: 'Double-strand DNA homologous recombination repair failure -> extreme sensitivity to Platinum and PARP1/2 trapping',
        actionabilityTier: 'ESCAT Tier IA (First-line Olaparib + Bevacizumab [PAOLA-1], Olaparib monotherapy [SOLO-1], or Niraparib [PRIMA])',
      },
      {
        gene: 'TCGA 4-Molecular Subtypes of Endometrial Cancer (POLE, dMMR, TP53, NSMP) & FOLR1 (Ovarian)',
        variant: '1) POLE Exonuclease Domain Hotspot (P286R, V411L — >100 mut/Mb, 98% cure without adjuvant chemo); 2) dMMR/MSI-H (30% — MLH1/MSH2/MSH6/PMS2 loss); 3) p53-aberrant serous-like (high recurrence risk, ~20% HER2+); 4) FOLR1 Folate Receptor-Alpha High (>=75% of ovarian cells IHC 2+/3+)',
        prevalence: 'Defines 100% of FIGO 2023 Molecular Endometrial Staging & 35–40% of Ovarian Cancer (FOLR1-High)',
        pathway: 'Proofreading/MMR hypermutation vs chromosomal instability vs Folate Receptor alpha overexpression',
        actionabilityTier: 'ESCAT Tier IA (Dostarlimab/Pembrolizumab + Chemo in Endometrial; Mirvetuximab Soravtansine in FOLR1-High Ovarian)',
      },
    ],
    biomarkers: [
      {
        marker: 'CA-125 & HE4 + KELIM Score (CA-125 Elimination Rate Constant K)',
        referenceRange: 'CA-125 < 35 U/mL',
        diagnosticThreshold: 'Standardized KELIM score >= 1.0 during the first 100 days of neoadjuvant chemotherapy confirms primary chemosensitivity and predicts complete interval cytoreduction (R0)',
        clinicalSignificance: 'Guides timing of interval debulking surgery and PARP inhibitor maintenance benefit',
      },
      {
        marker: 'Folate Receptor Alpha (FOLR1 VENTANA RxDx Assay) & HER2 IHC',
        referenceRange: '< 25% membrane staining',
        diagnosticThreshold: '>= 75% of viable tumor cells with moderate (2+) or strong (3+) membrane staining qualifies for Mirvetuximab Soravtansine (Elahere)',
        clinicalSignificance: 'First biomarker-directed ADC demonstrating overall survival superiority over chemotherapy in platinum-resistant ovarian cancer (MIRASOL trial)',
      },
    ],
    stagingSummary: 'FIGO Ovarian Staging (IIIC macroscopic peritoneal metastases >2 cm beyond pelvis; IVA pleural effusion with positive cytology; IVB parenchymal liver/splenic or extra-abdominal nodes). FIGO 2023 Endometrial Staging incorporates POLEmut (downstaged to IAmpole regardless of grade) and p53abn (upstaged to IICmp53abn if any myometrial invasion).',
    firstLineRegimens: [
      {
        regimenName: 'Carboplatin + Paclitaxel + Bevacizumab -> Olaparib + Bevacizumab Maintenance (PAOLA-1 / SOLO-1)',
        agents: ['Carboplatin AUC 5–6 + Paclitaxel 175 mg/m2 q21d x 6 cycles (+ Bevacizumab 15 mg/kg) -> Olaparib 300 mg PO BID (2 years) + Bevacizumab (15 months total)'],
        mechanismOfAction: 'Platinum-taxane cytoreduction followed by synthetic lethal PARP1/2 trapping and VEGF anti-angiogenesis',
        indicationCriteria: 'First-line Stage III/IV BRCA1/2-mutated or HRD-positive (GIS >= 42) High-Grade Serous Ovarian Cancer',
        dosingSchedule: '6 cycles IV q3w followed by 24 months of oral Olaparib 300 mg BID',
        medianPFS: '5-year OS rate 65.5% in HRD+ (PAOLA-1) and 7-year OS rate 67.0% in BRCA-mutated (SOLO-1)',
        objectiveResponseRate: '>80% first-line response',
        keyToxicities: ['Anemia (manage with dose reduction to 250 mg or 200 mg BID)', 'Fatigue and mild nausea', 'Hypertension/proteinuria from Bevacizumab'],
        pharmacogenomicWatch: 'Hold Bevacizumab at least 28 days before and after cytoreductive debulking surgery to prevent wound dehiscence or GI perforation.',
      },
      {
        regimenName: 'Dostarlimab (RUBY) or Pembrolizumab (NRG-GY018) + Carboplatin + Paclitaxel',
        agents: ['Dostarlimab 500 mg IV q3w x 6 cycles with Carboplatin AUC 5 + Paclitaxel 175 mg/m2, then Dostarlimab 1,000 mg IV q6w up to 3 years'],
        mechanismOfAction: 'Immunogenic chemotherapy priming paired with PD-1 checkpoint blockade',
        indicationCriteria: 'First-line Advanced Stage III/IV or Recurrent Endometrial Carcinoma (extraordinary benefit in dMMR/MSI-H; statistically significant OS benefit overall)',
        dosingSchedule: 'q3w during chemotherapy, then q6w maintenance',
        medianPFS: '72% reduction in progression or death in dMMR Endometrial Cancer (HR 0.28 in RUBY / HR 0.30 in GY018)',
        objectiveResponseRate: '77.6% in dMMR cohort',
        keyToxicities: ['Immune-mediated hypothyroidism', 'Peripheral neuropathy from paclitaxel', 'Infusion reactions'],
        pharmacogenomicWatch: 'Add Trastuzumab to Carboplatin/Paclitaxel ( or use T-DXd in 2L) for HER2 IHC 3+ uterine serous carcinoma.',
      },
    ],
    secondLineAndSalvage: [
      {
        regimenName: 'Mirvetuximab Soravtansine-gynx (Elahere) 6 mg/kg Adjusted Ideal Body Weight IV q3w (MIRASOL)',
        mechanismOfAction: 'FR-alpha (FOLR1)-directed antibody-drug conjugate conjugated to DM4 maytansinoid tubulin inhibitor',
        indicationCriteria: 'Platinum-resistant epithelial ovarian, fallopian tube, or primary peritoneal cancer with FOLR1 >= 75% (2+/3+)',
        medianOSOrPFS: 'Median OS 16.46 months vs 12.75 months with chemotherapy (HR 0.67); ORR 42.3% vs 15.9%',
      },
    ],
    hallmarkPresentation: [
      'Early satiety, progressive abdominal bloating, pelvic fullness, omental caking, and malignant ascites (High-Grade Serous Ovarian Cancer — arises from distal fallopian tube fimbriae STIC lesions)',
      'Postmenopausal uterine bleeding (Endometrial Carcinoma)',
    ],
    differentialMimics: [
      'Meigs Syndrome (Benign ovarian fibroma + ascites + right pleural effusion that resolves completely upon surgical removal of the benign fibroma)',
      'Krukenberg Tumor (Bilateral mucinous signet-ring cell ovarian metastases originating from a primary diffuse Gastric or Appendiceal/Colon Adenocarcinoma — CK20+, CDX2+, PAX8-negative)',
    ],
  },
  {
    id: 'neuroendocrine-nets-theranostics',
    name: 'Gastroenteropancreatic Neuroendocrine Tumors (GEP-NETs) & Lu-177 Theranostics',
    system: 'Neuroendocrine & Radioligand Theranostic Oncology',
    histology: 'Well-Differentiated Neuroendocrine Tumor Grade 1 (Ki-67 < 3%), Grade 2 (Ki-67 3–20%), and Grade 3 (Ki-67 > 20%, well-differentiated organoid architecture, Synaptophysin+, Chromogranin A+, INSM1+, SSTR2A strong membranous+) vs Poorly Differentiated Neuroendocrine Carcinoma (NEC: TP53+ & RB1-lost)',
    icd11Code: '2C10.1 / 2B90.Y / 2D12',
    driverMutations: [
      {
        gene: 'MEN1, DAXX / ATRX & mTOR Pathway (PTEN / TSC2) in Pancreatic NETs',
        variant: 'MEN1 (Menin 11q13 inactivation in 45% of sporadic pNETs and 100% of Multiple Endocrine Neoplasia Type 1: Pituitary, Parathyroid, Pancreatic); DAXX or ATRX loss (40% — activates Alternative Lengthening of Telomeres [ALT])',
        prevalence: '45–60% of Pancreatic Neuroendocrine Tumors',
        pathway: 'Histone H3K4 methyltransferase chromatin remodeling, telomere maintenance, and mTORC1 activation',
        actionabilityTier: 'ESCAT Tier IA (Lu-177 Dotatate for SSTR2+; Cabozantinib [CABINET] or Everolimus [RADIANT-3/4] or Sunitinib)',
      },
      {
        gene: 'SDHB / SDHD & VHL / RET (Pheochromocytoma & Paraganglioma)',
        variant: 'Germline Succinate Dehydrogenase Subunit B (SDHB 1p36 — 40–50% metastatic risk, pseudohypoxia HIF-2alpha stabilization)',
        prevalence: '40% of Pheochromocytomas/Paragangliomas harbor a germline mutation ("Rule of 10s" replaced by 40% genetic heritability)',
        pathway: 'Oncometabolite succinate accumulation inhibiting prolyl hydroxylases -> HIF-2alpha activation',
        actionabilityTier: 'Belzutifan (HIF-2alpha inhibitor) + Lu-177 Dotatate + MANDATORY Alpha-1 Blockade (Phenoxybenzamine/Doxazosin) BEFORE Beta-Blockade',
      },
    ],
    biomarkers: [
      {
        marker: 'Ga-68 DOTATATE or Cu-64 DOTATATE Somatostatin Receptor PET/CT (Krenning Score)',
        referenceRange: 'Physiologic pituitary, splenic, adrenal, and renal uptake',
        diagnosticThreshold: 'Tumor uptake > normal liver parenchyma (Krenning Score 3 or 4) confirms Somatostatin Receptor 2 (SSTR2) overexpression and eligibility for Lu-177 Dotatate peptide receptor radionuclide therapy (PRRT)',
        clinicalSignificance: 'Thera(py) + Diag(nostics) = Theranostic pairing: what you image on Ga-68 DOTATATE PET is exactly what you irradiate with Lu-177 Dotatate',
      },
      {
        marker: '24-Hour Urinary 5-HIAA (5-Hydroxyindoleacetic Acid) & Serum Chromogranin A',
        referenceRange: 'Urinary 5-HIAA < 8 mg/24h',
        diagnosticThreshold: 'Elevated 5-HIAA (serotonin metabolite) confirms Midgut (Ileal/Jejunal) Carcinoid Syndrome; screen with Echocardiogram for right-sided Carcinoid Heart Disease (Hedinger Syndrome: tricuspid regurgitation & pulmonic stenosis)',
        clinicalSignificance: 'Note: Proton Pump Inhibitors (PPIs) cause false-positive elevations of Chromogranin A (stop PPIs 2 weeks before testing CgA)',
      },
    ],
    stagingSummary: 'WHO 2022 Classification strictly separates Well-Differentiated Grade 3 NET (organoid morphology, SSTR2+, Ki-67 typically 21–55%, treated with CAPTEM, Lu-177 Dotatate, or Cabozantinib) from Poorly Differentiated Small-Cell/Large-Cell NEC (sheets of necrosis, Ki-67 typically >55–90%, RB1 loss + TP53 mutation, treated with Platinum + Etoposide).',
    firstLineRegimens: [
      {
        regimenName: 'Lu-177 Dotatate (Lutathera) Peptide Receptor Radionuclide Therapy (NETTER-1 & NETTER-2)',
        agents: ['Lutetium Lu-177 Dotatate 7.4 GBq (200 mCi) IV every 8 weeks for 4 doses + Intravenous L-Lysine/L-Arginine Amino Acid Renal Protection Solution + Long-Acting Octreotide 30 mg IM'],
        mechanismOfAction: 'Beta-emitting radiolabeled somatostatin analog binds SSTR2 on NET cells, internalizes, and delivers targeted 1.5 mm path-length beta radiation directly to tumor DNA',
        indicationCriteria: 'First-line High-Proliferation Grade 2/Grade 3 (Ki-67 10–55%) SSTR-positive GEP-NETs (NETTER-2) or Somatostatin-Analog-Refractory Grade 1/2 Midgut & Pancreatic NETs (NETTER-1)',
        dosingSchedule: '4 infusions spaced 8 weeks apart; start cationic amino acid infusion (Lysine + Arginine) 30 minutes BEFORE Lu-177 Dotatate and continue for 4 hours to block proximal renal tubular reabsorption of radiopeptide',
        medianPFS: 'NETTER-2 First-Line Grade 2/3 GEP-NETs: Median PFS 22.8 months vs 8.5 months with high-dose Octreotide (HR 0.276; 72.4% reduction in progression or death)',
        objectiveResponseRate: '43.0% vs 9.3% (NETTER-2)',
        keyToxicities: ['Nausea during amino acid co-infusion (prevent with pre-infusion Ondansetron + Dexamethasone; commercial Lysine/Arginine-only solutions reduce nausea by >70%)', 'Transient lymphopenia/thrombocytopenia', '2% long-term myelodysplastic syndrome risk'],
        pharmacogenomicWatch: 'Hold long-acting Octreotide LAR/Lanreotide for at least 4 weeks prior to each Lu-177 Dotatate infusion so cold somatostatin analogs do not competitively block SSTR2 receptors.',
      },
      {
        regimenName: 'CAPTEM (Capecitabine + Temozolomide — ECOG-ACRIN E2211) or Cabozantinib 60 mg QD (CABINET)',
        agents: ['Capecitabine 750 mg/m2 PO BID (Days 1–14) + Temozolomide 200 mg/m2 PO QD (Days 10–14) every 28 days; OR Cabozantinib 60 mg PO QD'],
        mechanismOfAction: 'Capecitabine depletes MGMT DNA repair protein during Days 1–9, sensitizing pancreatic NET cells to O6-methylguanine alkylation by Temozolomide on Days 10–14',
        indicationCriteria: 'Advanced Pancreatic NETs (CAPTEM) or progressive Pancreatic & Extra-Pancreatic NETs (Cabozantinib per Phase III CABINET trial)',
        dosingSchedule: '28-day oral cycles (CAPTEM) or continuous daily oral dosing (Cabozantinib)',
        medianPFS: 'CAPTEM Median PFS 22.7 months in pNETs; Cabozantinib HR 0.23 in pNETs and HR 0.38 in epNETs (CABINET NEJM 2024)',
        objectiveResponseRate: '40–50% objective tumor shrinkage with CAPTEM in Pancreatic NETs',
        keyToxicities: ['Thrombocytopenia (nadir Day 21–25)', 'Palmar-plantar erythrodysesthesia'],
        pharmacogenomicWatch: 'Screen DPYD before initiating Capecitabine in CAPTEM.',
      },
    ],
    secondLineAndSalvage: [
      {
        regimenName: 'Telotristat Ethyl (Xermelo) 250 mg PO TID + Lanreotide 120 mg Deep SC / Octreotide LAR 30 mg IM',
        mechanismOfAction: 'Oral Tryptophan Hydroxylase (TPH1) inhibitor blocking rate-limiting peripheral serotonin synthesis inside carcinoid tumor cells',
        indicationCriteria: 'Refractory Carcinoid Syndrome diarrhea inadequately controlled by somatostatin analog therapy alone',
        medianOSOrPFS: 'Rapid reduction in daily bowel movements and 24-hour urinary 5-HIAA levels (TELESTAR trial), protecting tricuspid valve integrity',
      },
    ],
    hallmarkPresentation: [
      'Episodic dry facial/upper-chest flushing (unassociated with sweating), secretory watery diarrhea, wheezing, and right-sided heart murmur triggered by hepatic metastases bypassing first-pass portal monoamine oxidase clearance (Midgut Carcinoid Syndrome)',
      'Whipple Triad (hypoglycemia < 50 mg/dL, neuroglycopenic confusion/diaphoresis, immediate relief with IV glucose — Insulinoma) or refractory multiple peptic ulcers + diarrhea (Zollinger-Ellison Gastrinoma)',
    ],
    differentialMimics: [
      'Systemic Mastocytosis (Flushing accompanied by pruritus/urticaria pigmentosa and elevated serum Tryptase, rather than elevated urinary 5-HIAA)',
      'Pheochromocytoma (Pallor, pounding headache, drenching diaphoresis, and paroxysmal hypertension with elevated plasma free metanephrines — NEVER give a beta-blocker like Propranolol before 10–14 days of Alpha-1 blockade with Phenoxybenzamine/Doxazosin, or unopposed alpha-vasoconstriction will trigger fatal hypertensive crisis)',
    ],
  },
];

export const PAN_CANCER_PHARMACOTHERAPY_INDEX: PanCancerDrugAgent[] = [
  {
    agentName: 'Pembrolizumab (Keytruda) / Nivolumab (Opdivo) / Dostarlimab (Jemperli)',
    drugClass: 'Anti-PD-1 Humanized/Human IgG4 Monoclonal Antibodies (Tissue-Agnostic & Organ-Specific)',
    molecularTargets: ['PD-1 (Programmed Death Receptor-1 / PDCD1)'],
    approvedOncologyIndications: [
      'Tissue-Agnostic: Any solid tumor with dMMR / MSI-High or TMB-High (>= 10 mut/Mb)',
      'NSCLC, Melanoma, RCC, Urothelial, HNSCC, TNBC, Gastric/GEJ, Esophageal, Cervical, Endometrial, HCC, Hodgkin Lymphoma, Merkel Cell Carcinoma',
    ],
    standardDosing: 'Pembrolizumab 200 mg IV q3w or 400 mg IV q6w; Nivolumab 240 mg IV q2w or 480 mg IV q4w',
    mechanismOfAction: 'Blocks PD-1 interaction with PD-L1 and PD-L2, reversing T-cell exhaustion and unleashing neoantigen-specific CD8+ cytotoxic T-lymphocyte tumor destruction.',
    pharmacogenomicsAndMetabolism: 'Catabolized into amino acids via non-specific FcRn-mediated proteolytic pathways; unaffected by renal or mild-to-moderate hepatic impairment.',
    blackBoxOrCriticalToxicities: [
      'Immune-Mediated Pneumonitis, Colitis, Hepatitis, Nephritis',
      'Endocrinopathies: Hypophysitis, Primary Adrenal Insufficiency, Hypothyroidism/Hyperthyroidism, Fulminant Type 1 Diabetes Mellitus',
      'Fulminant Immune Myocarditis + Myositis + Myasthenia Gravis Overlap Syndrome ("Triple M Syndrome" — check Troponin and CPK urgently)',
    ],
    resistanceMechanisms: 'B2M (Beta-2-microglobulin) truncating mutations causing loss of MHC Class I antigen presentation; JAK1/JAK2 loss-of-function mutations abolishing interferon-gamma signaling; PTEN loss or Wnt/beta-catenin activation.',
  },
  {
    agentName: 'Trastuzumab Deruxtecan (T-DXd / Enhertu)',
    drugClass: 'HER2-Directed Antibody-Drug Conjugate (Tissue-Agnostic & Breast/Gastric/Lung)',
    molecularTargets: ['ERBB2 (HER2 Overexpression IHC 3+, HER2-Low IHC 1+/2+, and ERBB2 Activating Exon 20 Mutations)'],
    approvedOncologyIndications: [
      'Tissue-Agnostic: Any unresectable or metastatic solid tumor with HER2 IHC 3+ overexpression (DESTINY-PanTumor02)',
      'HER2+ Breast Cancer, HER2-Low & HER2-Ultralow Breast Cancer, HER2-Mutant NSCLC, HER2+ Gastric/GEJ Cancer',
    ],
    standardDosing: '5.4 mg/kg IV q3w (Breast, NSCLC, Pan-Tumor) or 6.4 mg/kg IV q3w (Gastric/GEJ)',
    mechanismOfAction: 'Humanized anti-HER2 IgG1 linked via a tetrapeptide cleavable linker (Drug-to-Antibody Ratio ~8) to DXd, a membrane-permeable topoisomerase I inhibitor that diffuses across cell membranes to eliminate neighboring HER2-negative tumor cells (bystander effect).',
    pharmacogenomicsAndMetabolism: 'DXd payload is metabolized primarily by CYP3A4; no dose adjustment needed for mild-to-moderate hepatic impairment.',
    blackBoxOrCriticalToxicities: [
      'Interstitial Lung Disease (ILD) / Pneumonitis (10–15% incidence, 1–2% fatal): Requires permanent discontinuation for Grade >= 2 ILD and immediate holding + systemic Prednisone >= 0.5–1 mg/kg/day even for asymptomatic Grade 1 ground-glass opacities on CT',
      'Left Ventricular Dysfunction and Neutropenia',
    ],
    resistanceMechanisms: 'SLX4 loss or TOP1 mutations reducing topoisomerase I sensitivity; ERBB2 extracellular domain shedding or downregulation.',
  },
  {
    agentName: 'Larotrectinib (Vitrakvi) / Entrectinib (Rozlytrek) / Repotrectinib (Augtyro)',
    drugClass: 'TRK (Tropomyosin Receptor Kinase) Inhibitors (Tissue-Agnostic)',
    molecularTargets: ['NTRK1, NTRK2, NTRK3 Gene Fusions (e.g., ETV6::NTRK3); ROS1 (Entrectinib/Repotrectinib)'],
    approvedOncologyIndications: [
      'Tissue-Agnostic: Any adult or pediatric solid tumor harboring an NTRK1/2/3 gene fusion (pathognomonic in >90% of Secretory Breast Carcinoma, Mammary Analogue Secretory Carcinoma of Salivary Gland, Congenital Mesoblastic Nephroma, and Infantile Fibrosarcoma; 1–2% of common cancers)',
    ],
    standardDosing: 'Larotrectinib 100 mg PO BID; Entrectinib 600 mg PO QD; Repotrectinib 160 mg PO QD x 14d then 160 mg BID',
    mechanismOfAction: 'ATP-competitive inhibition of TRKA, TRKB, and TRKC chimeric fusion oncoproteins; Repotrectinib is a compact macrocyclic next-generation inhibitor engineered to fit fully inside the ATP pocket to overcome solvent-front mutations.',
    pharmacogenomicsAndMetabolism: 'CYP3A4 substrate; avoid strong CYP3A4 inhibitors/inducers.',
    blackBoxOrCriticalToxicities: [
      'On-target TRK neurological effects: Dizziness/ataxia (TRKB/C proprioception role), weight gain/hyperphagia (TRKB hypothalamic appetite regulation), and paresthesias',
      'Withdrawal pain flare upon temporary discontinuation',
    ],
    resistanceMechanisms: 'Solvent-front mutations (NTRK1 G595R, NTRK3 G623R) and gatekeeper mutations (F589L) — overcome by second-generation macrocyclic Repotrectinib.',
  },
  {
    agentName: 'Dabrafenib (Tafinlar) + Trametinib (Mekinist)',
    drugClass: 'Vertical BRAF + MEK1/2 Kinase Inhibitor Combination (Tissue-Agnostic)',
    molecularTargets: ['BRAF Class I V600E Mutation + Downstream MEK1/2'],
    approvedOncologyIndications: [
      'Tissue-Agnostic: Any unresectable or metastatic solid tumor with a BRAF V600E mutation (except Colorectal Cancer, which requires EGFR antibody co-blockade via Encorafenib + Cetuximab due to rapid feedback EGFR upregulation)',
      'Melanoma, NSCLC, Anaplastic Thyroid Carcinoma, High- and Low-Grade Glioma, Biliary Tract Cancer, Hairy Cell Leukemia, Erdheim-Chester / Langerhans Cell Histiocytosis',
    ],
    standardDosing: 'Dabrafenib 150 mg PO BID (1 hour before or 2 hours after meals) + Trametinib 2 mg PO QD',
    mechanismOfAction: 'Selective inhibition of mutated monomeric BRAF V600 paired with allosteric MEK1/2 blockade, delaying MAPK reactivation and preventing paradoxical wild-type RAF dimerization in keratinocytes.',
    pharmacogenomicsAndMetabolism: 'Dabrafenib is metabolized by CYP2C8 and CYP3A4 and is a CYP3A4 inducer; caution in G6PD deficiency due to sulfonamide moiety.',
    blackBoxOrCriticalToxicities: [
      'Non-infectious Pyrexia / Fever Syndrome (55% incidence): Managed by temporarily interrupting both drugs until afebrile for 24h plus low-dose NSAIDs/acetaminophen',
      'Cardiomyopathy (LVEF reduction) and Serous Retinopathy',
    ],
    resistanceMechanisms: 'Acquired NRAS/KRAS mutations, BRAF splice variants or amplification, or MEK1/2 activating mutations.',
  },
  {
    agentName: 'Olaparib (Lynparza) / Niraparib (Zejula) / Talazoparib (Talzenna) / Rucaparib (Rubraca)',
    drugClass: 'PARP1/2 Catalytic Inhibitors & DNA-PARP Trapping Agents',
    molecularTargets: ['PARP1 & PARP2 in Homologous Recombination Deficient (BRCA1, BRCA2, PALB2, RAD51C/D, ATM) Tumors'],
    approvedOncologyIndications: [
      'Ovarian Cancer (1L maintenance & recurrent), HER2-Negative gBRCA Breast Cancer (Adjuvant OlympiA & Metastatic), gBRCA Pancreatic Cancer (POLO), HRR-Mutated Metastatic Castration-Resistant Prostate Cancer',
    ],
    standardDosing: 'Olaparib 300 mg PO BID; Niraparib 200–300 mg PO QD; Talazoparib 1 mg PO QD (0.5 mg QD when combined with Enzalutamide)',
    mechanismOfAction: 'Inhibits base excision single-strand DNA break repair and physically traps PARP1 protein complexes onto DNA replication forks; during S-phase, collapsed replication forks generate double-strand breaks that cannot be repaired in BRCA/HRD-deficient cells (synthetic lethality).',
    pharmacogenomicsAndMetabolism: 'Olaparib is metabolized via CYP3A4/5; Talazoparib is cleared renally via P-gp (reduce dose for CrCl < 60 mL/min).',
    blackBoxOrCriticalToxicities: [
      'Myelodysplastic Syndrome / Acute Myeloid Leukemia (t-MDS/AML: 1.5% in 1L maintenance, up to 4–8% in heavily platinum-pretreated patients)',
      'Anemia, Thrombocytopenia (highest with Niraparib), and Neutropenia',
    ],
    resistanceMechanisms: 'Secondary somatic BRCA1/2 reversion mutations restoring the open reading frame; loss of 53BP1 or Shieldin complex restoring homologous recombination end-resection; ABCB1 (MDR1 P-glycoprotein) drug efflux pump upregulation.',
  },
  {
    agentName: '5-Fluorouracil (5-FU) / Capecitabine (Xeloda) / Oxaliplatin / Irinotecan / Cisplatin',
    drugClass: 'Foundational Cytotoxic Backbone Agents & Mandatory CPIC Pharmacogenomics',
    molecularTargets: ['Thymidylate Synthase (TYMS), Topoisomerase I (TOP1), and Guanine N7 DNA Cross-Linking'],
    approvedOncologyIndications: [
      'Colorectal, Pancreatic, Gastric/Esophageal, Hepatobiliary, Breast, Head & Neck, Lung, Ovarian, Testicular, Bladder, and Anal Carcinomas',
    ],
    standardDosing: 'Regimen-specific (mFOLFOX6, FOLFIRI, FOLFIRINOX, FLOT, CAPOX)',
    mechanismOfAction: '5-FU forms a ternary complex with FdUMP, thymidylate synthase, and 5,10-methylenetetrahydrofolate (stabilized by Leucovorin) to halt dTMP synthesis; Irinotecan (via active metabolite SN-38) stabilizes Topoisomerase I cleavage complexes; Platinum forms intra- and inter-strand DNA cross-links.',
    pharmacogenomicsAndMetabolism: '1) DPYD (Dihydropyrimidine Dehydrogenase): Catabolizes >80% of 5-FU. Heterozygous DPYD (*2A, *13, c.2846A>T, HapB3) requires 50% initial dose reduction; homozygous DPD deficiency contraindicates 5-FU/Capecitabine (treat 5-FU overdose or severe early toxicity within 96h using Uridine Triacetate [Vistogard] 10 g PO q6h x 20 doses). 2) UGT1A1 (*28/*28 or *6/*6): Impairs biliary glucuronidation of SN-38 -> reduce Irinotecan starting dose by 30%.',
    blackBoxOrCriticalToxicities: [
      '5-FU/Capecitabine: Coronary vasospasm (Prinzemetal angina — treat with calcium channel blockers/nitrates), severe mucositis, hand-foot syndrome',
      'Oxaliplatin: Cold-induced acute pharyngolaryngeal dysesthesia, cumulative sensory neuropathy, and sinusoidal obstruction syndrome (blue liver)',
      'Irinotecan: Early cholinergic diarrhea/diaphoresis (treat immediately with Atropine 0.25–1 mg IV/SC) vs delayed secretory diarrhea (>24h — treat with high-dose Loperamide 4 mg then 2 mg every 2 hours)',
    ],
    resistanceMechanisms: 'TYMS gene amplification, ERCC1 nucleotide excision repair upregulation (platinum resistance), and TOP1 down-modulation.',
  },
];

export const PAN_CANCER_GENOMIC_HALLMARKS: PanCancerGenomicHallmark[] = [
  {
    geneOrSignature: 'TP53 (17p13.1 — "Guardian of the Genome")',
    chromosomeLocation: '17p13.1',
    functionalCategory: 'Tumor Suppressor / G1-S Checkpoint & Apoptosis Master Regulator',
    panCancerPrevalence: '42–50% of all human cancers (>96% in High-Grade Serous Ovarian, >80% in Small-Cell Lung Cancer, >70% in Triple-Negative Breast & PDAC)',
    canonicalVariants: ['R175H (Structural Zinc-binding)', 'R248Q/W (DNA-contact)', 'R273H/C', 'R249S (Aflatoxin B1 signature)', 'Y220C (Thermodynamic cavity)'],
    syntheticLethalityOrTargetedAgents: [
      'Rezatapopt (PC14586 — selective small-molecule reactivator of TP53 Y220C pocket)',
      'WEE1 kinase inhibitors (Adavosertib / Zentalis ZN-c3 — forces G1-deficient TP53-mutant cells prematurely through G2/M checkpoint into mitotic catastrophe)',
    ],
    clinicalResistancePathways: 'Biallelic TP53 loss or dominant-negative missense mutations confer resistance to anthracycline/alkylator chemotherapy in AML/CLL (mandating non-chemotherapy Venetoclax or BTK inhibitor strategies) and accelerate EGFR/ALK TKI histological transformation to small-cell neuroendocrine carcinoma.',
  },
  {
    geneOrSignature: 'KRAS / NRAS / HRAS (RAS GTPase Family)',
    chromosomeLocation: '12p12.1 (KRAS) / 1p13.2 (NRAS)',
    functionalCategory: 'Proto-Oncogene / MAPK & PI3K Signaling Switch',
    panCancerPrevalence: '22–25% of all human malignancies (92% PDAC, 45% Colorectal, 32% Lung Adenocarcinoma, 20% Melanoma [NRAS Q61])',
    canonicalVariants: ['KRAS G12C (Lung predominance)', 'KRAS G12D (PDAC & CRC predominance)', 'KRAS G12V', 'KRAS G12R', 'NRAS Q61R/K'],
    syntheticLethalityOrTargetedAgents: [
      'KRAS G12C Covalent Switch-II Pocket Inhibitors: Sotorasib (Lumakras), Adagrasib (Krazati), Divarasib',
      'KRAS G12D Selective Non-Covalent Inhibitors: MRTX1133, HRS-4642',
      'Pan-RAS(ON) Tri-Complex Cyclophilin-A Inhibitors: Daraxonrasib (RMC-6236)',
    ],
    clinicalResistancePathways: 'Adaptive RTK feedback reactivation (requiring EGFR antibody Cetuximab/Panitumumab co-administration in Colorectal Cancer) and secondary switch-II pocket mutations (Y96D, H95D/Q/R) or MET/MYC amplification.',
  },
  {
    geneOrSignature: 'Homologous Recombination Deficiency (HRD: BRCA1, BRCA2, PALB2, RAD51C/D) & Mutational Signature SBS3',
    chromosomeLocation: '17q21.31 (BRCA1) / 13q13.1 (BRCA2) / 16p12.2 (PALB2)',
    functionalCategory: 'High-Fidelity Double-Strand DNA Break Repair Complex',
    panCancerPrevalence: '50% Ovarian HGSOC, 20% Metastatic Prostate, 10–15% TNBC, 7% Pancreatic PDAC',
    canonicalVariants: ['Ashkenazi Founder Variants: BRCA1 185delAG, BRCA1 5382insC, BRCA2 6174delT', 'Genomic Scar Score GIS >= 42 or LOH >= 16%'],
    syntheticLethalityOrTargetedAgents: [
      'PARP1/2 Inhibitors (Olaparib, Niraparib, Talazoparib, Rucaparib, Saruparib PARP1-selective)',
      'Platinum Cross-Linking Agents (Cisplatin, Carboplatin, Oxaliplatin)',
    ],
    clinicalResistancePathways: 'Somatic reversion mutations restoring the BRCA1/2 reading frame or epigenetic demethylation of BRCA1/RAD51C promoters.',
  },
  {
    geneOrSignature: 'Mismatch Repair Deficiency (dMMR: MLH1, MSH2, MSH6, PMS2, EPCAM) & MSI-High / POLE Ultramutation',
    chromosomeLocation: '3p22.2 (MLH1) / 2p21 (MSH2 & PMS2) / 12q24.33 (POLE)',
    functionalCategory: 'DNA Replication Proofreading & Post-Replicative Mismatch Repair',
    panCancerPrevalence: '30% Endometrial, 15% Localized Colorectal (4–5% Stage IV CRC), 8% Gastric, 2–4% Urothelial/Prostate/Small Bowel',
    canonicalVariants: ['Lynch Syndrome Germline Variants vs Sporadic MLH1 Promoter Hypermethylation (often BRAF V600E+ in CRC)'],
    syntheticLethalityOrTargetedAgents: [
      'Anti-PD-1 / Anti-CTLA-4 Immune Checkpoint Blockade (Pembrolizumab, Dostarlimab, Nivolumab + Ipilimumab)',
      'WRN (Werner Helicase) Synthetic Lethal Inhibitors (HRO761 — MSI-High cells have expanded TA-dinucleotide repeats that depend absolutely on WRN helicase for unwinding)',
    ],
    clinicalResistancePathways: 'JAK1/2 frameshift mutations at mononucleotide microsatellites or B2M loss.',
  },
];
