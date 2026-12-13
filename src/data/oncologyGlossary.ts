export interface OncologyGlossaryEntry {
  id: string;
  term: string;
  aliases: string[];
  category:
    | 'Histopathology & Cellular Features'
    | 'Staging & Margins'
    | 'Biomarkers & Immunohistochemistry'
    | 'Molecular & Genomic Testing'
    | 'Radiology & Imaging'
    | 'Laboratory & Clinical Qualifiers';
  plainEnglishMeaning: string;
  whyItAppearsInReports: string;
  contextByReportType: {
    pathology?: string;
    radiology?: string;
    molecular?: string;
    ihc?: string;
    general: string;
  };
  importantLimitations: string;
  authoritativeSource: string;
  sourceUrl: string;
}

export const ONCOLOGY_GLOSSARY: OncologyGlossaryEntry[] = [
  {
    id: 'adenocarcinoma',
    term: 'Adenocarcinoma',
    aliases: ['invasive adenocarcinoma', 'ductal adenocarcinoma', 'acinar adenocarcinoma'],
    category: 'Histopathology & Cellular Features',
    plainEnglishMeaning:
      'A type of cancer that begins in glandular cells—the cells that line organs and produce fluids such as mucus or digestive juices.',
    whyItAppearsInReports:
      'Pathologists name the specific cell type seen under the microscope because different cell types behave differently and respond to different treatments.',
    contextByReportType: {
      pathology:
        'In a biopsy or surgical pathology report, adenocarcinoma describes the microscopic cell appearance of the sampled tissue. Additional staining (such as TTF-1 or GATA3) is often used to confirm the organ of origin.',
      general:
        'Commonly seen in lung, breast, colon, pancreas, prostate, and stomach reports. By itself, the word describes cell origin—not the stage or outlook.',
    },
    importantLimitations:
      'Knowing a tumor is an adenocarcinoma does not establish its stage, growth rate, or whether targeted medicines apply. Grade, stage, and biomarker tests provide that context.',
    authoritativeSource: 'NCI Dictionary of Cancer Terms (National Cancer Institute)',
    sourceUrl: 'https://www.cancer.gov/publications/dictionaries/cancer-terms/def/adenocarcinoma',
  },
  {
    id: 'surgical-margins',
    term: 'Surgical Margins (R0 / R1 / Uninvolved)',
    aliases: ['margins', 'resection margins', 'margin uninvolved', 'r0 resection', 'r1 resection', 'clear margins', 'negative margins'],
    category: 'Staging & Margins',
    plainEnglishMeaning:
      'The outer rim of tissue removed around a tumor during surgery. "Uninvolved", "negative", or "R0" means no cancer cells were seen at the cut edge under the microscope.',
    whyItAppearsInReports:
      'Pathologists ink and examine the outer edges of a surgical specimen to measure how much healthy tissue separates the tumor from the surgical cut.',
    contextByReportType: {
      pathology:
        'In surgical pathology, the distance to the closest margin is measured in millimeters or centimeters (for example, "closest margin 1.4 cm"). "Positive" or "involved" (R1) means tumor cells reached the inked edge.',
      general:
        'Margin status only describes the local surgical boundary of the removed specimen.',
    },
    importantLimitations:
      'Clear (negative) surgical margins mean the local edge was clean under microscopy, but margins alone do not rule out microscopic cells elsewhere in lymph nodes or the bloodstream.',
    authoritativeSource: 'College of American Pathologists (CAP) Cancer Reporting Protocols',
    sourceUrl: 'https://www.cap.org/protocols-and-guidelines/cancer-reporting-tools/cancer-protocol-templates',
  },
  {
    id: 'ptnm-staging',
    term: 'Pathologic TNM Staging (pT / pN / M)',
    aliases: ['ptnm', 'tnm', 'pt1', 'pt2', 'pt3', 'pt4', 'pn0', 'pn1', 'pn2', 'm0', 'm1', 'stage'],
    category: 'Staging & Margins',
    plainEnglishMeaning:
      'A standardized shorthand describing the size and depth of the main tumor (T), whether nearby lymph nodes contain cancer cells (N), and whether distant spread was identified (M). A lowercase "p" means it was measured from surgical tissue rather than scans alone ("c").',
    whyItAppearsInReports:
      'Care teams use TNM staging worldwide so surgeons, pathologists, and oncologists speak the exact same anatomical language.',
    contextByReportType: {
      pathology:
        'Pathology reports often record pT and pN from the removed specimen, while leaving distant spread as "pMx" or omitting M because the pathologist only examines the removed tissue—not whole-body scans.',
      radiology:
        'Imaging reports contribute to clinical staging (cTNM) by evaluating organ size, lymph nodes, and distant sites.',
      general:
        'Final overall stage integrates pathology, physical exam, and imaging together.',
    },
    importantLimitations:
      'A pathology report alone may not list the complete overall clinical stage if distant imaging (M status) is reviewed separately by the oncology team.',
    authoritativeSource: 'AJCC Cancer Staging Manual, 8th Edition',
    sourceUrl: 'https://www.facs.org/quality-programs/cancer-programs/american-joint-committee-on-cancer/',
  },
  {
    id: 'lymph-nodes',
    term: 'Lymph Nodes (Involved vs. Uninvolved)',
    aliases: ['lymph node', 'regional lymph nodes', 'sentinel lymph node', '0/18', 'nodal metastasis'],
    category: 'Staging & Margins',
    plainEnglishMeaning:
      'Small immune-system filters located near organs. A fraction such as "2/18" means 2 out of 18 examined lymph nodes contained cancer cells; "0/18" means none of the 18 examined nodes showed cancer.',
    whyItAppearsInReports:
      'Checking nearby lymph nodes helps clinicians see whether tumor cells have begun traveling along local drainage pathways.',
    contextByReportType: {
      pathology:
        'Microscopic examination of removed lymph nodes is the standard way to assess regional spread (pN status).',
      radiology:
        'On CT or PET scans, enlarged or metabolically active ("FDG-avid") lymph nodes can raise suspicion, though infection or inflammation can also enlarge nodes.',
      general:
        'Always verify both the numerator (positive nodes) and denominator (total nodes examined).',
    },
    importantLimitations:
      'An enlarged lymph node on an imaging scan is not proof of cancer without tissue confirmation, and pathology results only reflect the specific nodes sampled.',
    authoritativeSource: 'NCI Dictionary of Cancer Terms (National Cancer Institute)',
    sourceUrl: 'https://www.cancer.gov/publications/dictionaries/cancer-terms/def/lymph-node',
  },
  {
    id: 'histologic-grade',
    term: 'Histologic Grade (Grade 1–3 / Differentiation)',
    aliases: ['grade 1', 'grade 2', 'grade 3', 'well differentiated', 'moderately differentiated', 'poorly differentiated', 'nottingham grade'],
    category: 'Histopathology & Cellular Features',
    plainEnglishMeaning:
      'Describes how closely the tumor cells resemble normal cells under the microscope. Grade 1 (well differentiated) looks closer to normal tissue and typically grows more slowly; Grade 3 (poorly differentiated) looks more abnormal and tends to divide faster.',
    whyItAppearsInReports:
      'Grade reflects cellular behavior and growth speed, which is separate from physical size or spread.',
    contextByReportType: {
      pathology:
        'In breast cancer, pathologists often use the Nottingham score (tubule formation, nuclear grade, and mitotic count) to assign Grade 1, 2, or 3.',
      general:
        'Grade is distinct from Stage: a small, early-stage tumor can be Grade 3, and a larger tumor can be Grade 1.',
    },
    importantLimitations:
      'Grade is not the same as cancer stage and does not by itself determine prognosis or treatment choice.',
    authoritativeSource: 'WHO Classification of Tumours, 5th Edition',
    sourceUrl: 'https://tumourclassification.iarc.who.int/',
  },
  {
    id: 'lymphovascular-invasion',
    term: 'Lymphovascular Invasion (LVI)',
    aliases: ['lvi', 'vascular invasion', 'lymphatic invasion', 'angioinvasion'],
    category: 'Histopathology & Cellular Features',
    plainEnglishMeaning:
      'Indicates whether tumor cells were seen inside tiny microscopic blood vessels or lymph channels within the sampled tissue.',
    whyItAppearsInReports:
      'Pathologists report LVI as "present" or "not identified" as part of standard microscopic staging checklists.',
    contextByReportType: {
      pathology:
        '"LVI not identified" or "absent" is an explicit negative finding in the examined tissue slides. "Present" notes microscopic entry into tiny local vessels.',
      general:
        'One of several microscopic features clinicians weigh alongside stage and biomarkers.',
    },
    importantLimitations:
      'The presence of LVI does not mean distant spread (metastasis) has occurred; it simply indicates microscopic vessel involvement inside the local specimen.',
    authoritativeSource: 'College of American Pathologists (CAP) Cancer Reporting Protocols',
    sourceUrl: 'https://www.cap.org/protocols-and-guidelines/cancer-reporting-tools/cancer-protocol-templates',
  },
  {
    id: 'ihc',
    term: 'Immunohistochemistry (IHC)',
    aliases: ['immunohistochemistry', 'ihc stain', 'immunostain', 'ttf-1', 'ck7', 'gata3'],
    category: 'Biomarkers & Immunohistochemistry',
    plainEnglishMeaning:
      'A specialized laboratory staining technique that uses tagged antibodies on tissue slices to highlight specific proteins—helping identify where cells originated and whether certain receptor proteins are present.',
    whyItAppearsInReports:
      'Under a regular microscope, different cancers can look alike. IHC stains act like color-coded protein markers to confirm tissue type and hormone/protein targets.',
    contextByReportType: {
      ihc:
        'Results are commonly reported as positive/negative, a percentage of stained cells (e.g., 92%), or an intensity score (0, 1+, 2+, 3+).',
      pathology:
        'Often performed as an addendum or companion panel after the initial biopsy diagnosis.',
      general:
        'IHC measures protein expression rather than DNA sequence mutations.',
    },
    importantLimitations:
      'An IHC score of 2+ (such as for HER2) is frequently "equivocal" (borderline) and requires a confirmatory DNA test such as FISH/ISH before finalizing classification.',
    authoritativeSource: 'NCI Dictionary of Cancer Terms (National Cancer Institute)',
    sourceUrl: 'https://www.cancer.gov/publications/dictionaries/cancer-terms/def/immunohistochemistry',
  },
  {
    id: 'er-pr',
    term: 'Estrogen & Progesterone Receptors (ER / PR)',
    aliases: ['estrogen receptor', 'progesterone receptor', 'er positive', 'pr positive', 'allred score', 'hr+'],
    category: 'Biomarkers & Immunohistochemistry',
    plainEnglishMeaning:
      'Proteins found inside some breast cells that bind to the hormones estrogen or progesterone. When reported as positive (with a percentage such as 92%), it means those hormones can signal the cells to grow.',
    whyItAppearsInReports:
      'Knowing hormone receptor status helps clinicians understand whether hormone-blocking (endocrine) therapies are relevant to discuss.',
    contextByReportType: {
      ihc:
        'Reported as percentage of positive tumor nuclei (0%–100%), staining intensity, and sometimes an Allred score (0–8). ASCO/CAP guidelines consider >=1% positive, with 1%–10% labeled "ER-low positive".',
      general:
        'Standard biomarker evaluated on nearly all invasive breast cancer biopsies.',
    },
    importantLimitations:
      'ER/PR status is evaluated alongside HER2 status, tumor stage, and overall health; percentage alone does not determine a specific prescription.',
    authoritativeSource: 'ASCO / CAP Guideline for Estrogen and Progesterone Receptor Testing',
    sourceUrl: 'https://www.cap.org/protocols-and-guidelines/cap-guidelines/current-cap-guidelines',
  },
  {
    id: 'her2-equivocal',
    term: 'HER2 Status (0, 1+ HER2-Low, 2+ Equivocal, 3+ Positive)',
    aliases: ['her2', 'erbb2', 'her2-low', 'her2 2+', 'her2 equivocal', 'fish', 'ish'],
    category: 'Biomarkers & Immunohistochemistry',
    plainEnglishMeaning:
      'HER2 is a growth-factor protein on the surface of cells. IHC scores range from 0 to 3+: 0 and 1+ are negative for classical overexpression (with 1+ increasingly noted as HER2-low), 2+ is equivocal (uncertain), and 3+ is positive.',
    whyItAppearsInReports:
      'HER2 testing guides whether HER2-directed therapies are relevant—and a 2+ equivocal result specifically signals that a second test (FISH/ISH) is needed to resolve uncertainty.',
    contextByReportType: {
      ihc:
        'An IHC score of 2+ MUST be treated as uncertain ("equivocal") until reflex in situ hybridization (FISH/ISH) checks whether the ERBB2 gene is amplified.',
      molecular:
        'Molecular sequencing reports may also report ERBB2 gene amplification or activating mutations.',
      general:
        'Crucial distinction: "2+ equivocal" is neither confirmed positive nor confirmed negative without confirmatory ISH/FISH.',
    },
    importantLimitations:
      'Do not interpret a HER2 2+ IHC result as positive or negative until the reflex ISH/FISH result is finalized and reviewed by your oncologist.',
    authoritativeSource: 'ASCO / CAP HER2 Testing in Breast Cancer Guidelines',
    sourceUrl: 'https://www.cap.org/protocols-and-guidelines/cap-guidelines/current-cap-guidelines',
  },
  {
    id: 'ki67',
    term: 'Ki-67 Proliferation Index',
    aliases: ['ki-67', 'ki67', 'mib-1'],
    category: 'Biomarkers & Immunohistochemistry',
    plainEnglishMeaning:
      'A percentage showing how many tumor cells in the sample were actively preparing to divide at the moment the tissue was biopsied.',
    whyItAppearsInReports:
      'Helps pathologists and clinicians estimate how rapidly cells are dividing in the sampled area.',
    contextByReportType: {
      ihc:
        'Reported as a percentage (for example, 18% or 45%). Cutoffs for "low" versus "high" vary across laboratories and cancer types.',
      general:
        'Interpreted alongside tumor grade, receptors, and genomic assays rather than in isolation.',
    },
    importantLimitations:
      'Ki-67 scoring can vary between laboratories and tissue sections; there is no single universal cutoff across all cancers.',
    authoritativeSource: 'International Ki67 in Breast Cancer Working Group / NCI',
    sourceUrl: 'https://www.cancer.gov/publications/dictionaries/cancer-terms',
  },
  {
    id: 'egfr',
    term: 'EGFR Mutation (e.g., Exon 19 Deletion, L858R)',
    aliases: ['egfr', 'exon 19', 'l858r', 't790m', 'epidermal growth factor receptor'],
    category: 'Molecular & Genomic Testing',
    plainEnglishMeaning:
      'A specific genetic change inside the tumor’s DNA (usually somatic—meaning acquired in the tumor, not inherited) that keeps a cellular growth switch turned on.',
    whyItAppearsInReports:
      'Molecular panels look for EGFR alterations because specialized targeted therapies have been studied specifically for certain EGFR variants.',
    contextByReportType: {
      molecular:
        'Specify the exact variant (e.g., Exon 19 deletion vs. Exon 20 insertion vs. wild-type). "Wild-type" or "not detected" means no EGFR mutation was found in the tested region.',
      general:
        'Different EGFR variants have very different clinical implications; the exact exon and variant name matters.',
    },
    importantLimitations:
      'Detecting an EGFR variant in a molecular report does not by itself select a prescription—stage, tissue confirmation, co-mutations, and patient health are all weighed by the oncology team.',
    authoritativeSource: 'NCI Dictionary of Cancer Terms & OncoKB Precision Oncology Knowledge Base',
    sourceUrl: 'https://www.cancer.gov/publications/dictionaries/cancer-terms/def/egfr',
  },
  {
    id: 'alk-kras-brca',
    term: 'Genomic Biomarkers (ALK, KRAS, PIK3CA, BRCA1/2)',
    aliases: ['alk', 'kras', 'pik3ca', 'brca1', 'brca2', 'eml4-alk', 'wild-type'],
    category: 'Molecular & Genomic Testing',
    plainEnglishMeaning:
      'Specific genes examined by DNA or RNA sequencing to see whether the tumor carries known genetic changes ("variants", "fusions", or "mutations") or appears normal ("wild-type").',
    whyItAppearsInReports:
      'Modern oncology reports test panels of genes to characterize tumor biology and identify whether biomarker-matched clinical options or genetic counseling should be discussed.',
    contextByReportType: {
      molecular:
        'Check whether the test analyzed tumor tissue ("somatic") or blood/saliva ("germline"). Somatic changes exist in the tumor only; germline changes can be inherited.',
      general:
        '"Wild-type" means no mutation was detected in that gene by the test.',
    },
    importantLimitations:
      'A tumor-only (somatic) NGS report cannot definitively confirm or rule out an inherited (germline) mutation without dedicated germline genetic testing.',
    authoritativeSource: 'NCI Genetic Testing Fact Sheet & AMP/ASCO/CAP Somatic Variant Guidelines',
    sourceUrl: 'https://www.cancer.gov/about-cancer/causes-prevention/genetics/genetic-testing-fact-sheet',
  },
  {
    id: 'msi-mmr',
    term: 'Microsatellite Instability (MSI-H / MSS) & MMR',
    aliases: ['msi', 'msi-h', 'mss', 'mmr', 'pmmr', 'dmmr', 'mismatch repair'],
    category: 'Molecular & Genomic Testing',
    plainEnglishMeaning:
      'Tests whether the tumor cells’ DNA spelling-check system ("mismatch repair") is working normally (MSS / pMMR) or deficient (MSI-H / dMMR).',
    whyItAppearsInReports:
      'Frequently checked in colorectal, endometrial, and other solid tumors to inform biological classification and whether Lynch syndrome genetic counseling or immunotherapy discussions may be relevant.',
    contextByReportType: {
      ihc:
        'MMR IHC examines four proteins (MLH1, MSH2, MSH6, PMS2). "Intact nuclear expression" means proficient (pMMR); loss of a protein indicates deficiency (dMMR).',
      molecular:
        'PCR or NGS reports classify tumors as Microsatellite Stable (MSS) or Microsatellite Instability-High (MSI-H).',
      general:
        'MSS / pMMR is an explicit finding showing intact mismatch repair, not a missing test.',
    },
    importantLimitations:
      'Loss of MLH1/PMS2 in a tumor is often non-inherited (caused by MLH1 promoter hypermethylation) rather than hereditary Lynch syndrome; clinicians use follow-up tests to distinguish the two.',
    authoritativeSource: 'CAP DNA Mismatch Repair & Microsatellite Instability Guideline',
    sourceUrl: 'https://www.cap.org/protocols-and-guidelines/cap-guidelines/current-cap-guidelines',
  },
  {
    id: 'dpyd-pgx',
    term: 'DPYD Pharmacogenomic Variant (Intermediate / Poor Metabolizer)',
    aliases: ['dpyd', 'c.2846a>t', 'pharmacogenomics', 'intermediate metabolizer', 'ugt1a1'],
    category: 'Molecular & Genomic Testing',
    plainEnglishMeaning:
      'A blood/genetic safety test checking how quickly your body’s enzymes break down specific chemotherapy medicines (for example, DPYD breaks down fluorouracil / capecitabine).',
    whyItAppearsInReports:
      'If an enzyme works more slowly than average ("intermediate" or "poor metabolizer"), standard doses can build up higher than intended, so clinicians review published dosing guidelines before starting therapy.',
    contextByReportType: {
      molecular:
        'CPIC guidelines define activity scores (e.g., 1.5, 1.0, 0.5, 0) linked to specific DPYD alleles such as c.2846A>T or *2A.',
      general:
        'Always verify this finding directly with the prescribing oncologist and oncology pharmacist.',
    },
    importantLimitations:
      'Patients must never adjust medication doses on their own based on a pharmacogenomic report; any dosing decision must be made by the prescribing oncologist and pharmacist.',
    authoritativeSource: 'CPIC (Clinical Pharmacogenetics Implementation Consortium) DPYD Guideline',
    sourceUrl: 'https://cpicpgx.org/guidelines/guideline-for-fluoropyrimidines-and-dpyd/',
  },
  {
    id: 'pdl1-tps',
    term: 'PD-L1 Expression (TPS / CPS)',
    aliases: ['pd-l1', 'pdl1', 'tps', 'cps', '22c3'],
    category: 'Biomarkers & Immunohistochemistry',
    plainEnglishMeaning:
      'Measures how much PD-L1 protein appears on tumor cells (TPS: Tumor Proportion Score) or on tumor plus nearby immune cells (CPS: Combined Positive Score).',
    whyItAppearsInReports:
      'PD-L1 is a protein that can help tumor cells hide from immune cells; measuring it provides biological context that oncologists review when evaluating immunotherapy discussions.',
    contextByReportType: {
      ihc:
        'Reported as a percentage (e.g., TPS 15%, TPS <1%) along with the specific antibody clone used (e.g., 22C3, SP263).',
      general:
        'TPS and CPS are scored differently and are not interchangeable.',
    },
    importantLimitations:
      'PD-L1 expression alone does not determine treatment—for example, in some mutation-driven cancers (like EGFR or ALK lung cancer), targeted drivers take priority in clinical discussions regardless of PD-L1 level.',
    authoritativeSource: 'NCI Dictionary of Cancer Terms & ASCO Biomarker Guidelines',
    sourceUrl: 'https://www.cancer.gov/publications/dictionaries/cancer-terms/def/pd-l1',
  },
  {
    id: 'suvmax-fdg',
    term: 'FDG-Avid & SUVmax (PET-CT)',
    aliases: ['suvmax', 'suv', 'fdg', 'fdg-avid', 'hypermetabolic', 'pet-ct', 'pet/ct'],
    category: 'Radiology & Imaging',
    plainEnglishMeaning:
      'On a PET scan, a small amount of sugar tracer (FDG) highlights areas using more energy than surrounding tissue. SUVmax is a number measuring the peak brightness of tracer uptake in that spot.',
    whyItAppearsInReports:
      'Radiologists measure SUVmax to characterize metabolic activity and compare whether a spot becomes brighter or dimmer across serial scans.',
    contextByReportType: {
      radiology:
        'High FDG uptake ("hypermetabolic") can be seen in tumor tissue, but also in benign infection, recent surgery, inflammation, or healing tissue.',
      general:
        'Numbers should be compared carefully across scans because scanner calibration and blood glucose levels affect SUVmax.',
    },
    importantLimitations:
      'Elevated SUVmax on a PET scan cannot by itself diagnose cancer—infection and inflammation can also appear FDG-avid. Tissue biopsy or clinical correlation is required.',
    authoritativeSource: 'RadiologyInfo.org (RSNA & American College of Radiology)',
    sourceUrl: 'https://www.radiologyinfo.org/en/info/pet',
  },
  {
    id: 'recist-measurement',
    term: 'Lesion Dimensions & RECIST Comparison (mm / cm)',
    aliases: ['recist', 'lesion', 'nodule', 'mass', 'long axis', 'short axis', 'measuring'],
    category: 'Radiology & Imaging',
    plainEnglishMeaning:
      'Exact measurements of a spot, nodule, or lymph node seen on a CT or MRI scan (in millimeters or centimeters), often compared to a prior scan date to note whether size is stable, smaller, or larger.',
    whyItAppearsInReports:
      'Precise units (mm vs. cm) and comparison dates let clinicians objectively track physical changes over time.',
    contextByReportType: {
      radiology:
        '10 mm equals 1.0 cm. Radiologists often measure lymph nodes by their "short axis" and solid lesions by their "longest diameter".',
      general:
        'Always verify whether a report uses millimeters (mm) or centimeters (cm)—confusing them changes the size by a factor of 10.',
    },
    importantLimitations:
      'Small millimeter differences between scans can reflect slice angle or measurement variability rather than true biological change.',
    authoritativeSource: 'RadiologyInfo.org (RSNA / ACR) & RECIST 1.1',
    sourceUrl: 'https://www.radiologyinfo.org/',
  },
  {
    id: 'equivocal-indeterminate',
    term: 'Equivocal / Indeterminate / Cannot Be Excluded',
    aliases: ['equivocal', 'indeterminate', 'borderline', 'cannot be excluded', 'cannot exclude', 'non-diagnostic', 'insufficient'],
    category: 'Laboratory & Clinical Qualifiers',
    plainEnglishMeaning:
      'Medical wording indicating that the current sample, image, or stain does not give a definite "yes" or "no" answer—meaning more information, a follow-up test, or specialist review is needed.',
    whyItAppearsInReports:
      'Pathologists and radiologists use careful qualifying language to avoid overstating what the visual or laboratory evidence actually supports.',
    contextByReportType: {
      pathology:
        'Often triggers an additional stain, molecular test (such as reflex FISH), or repeat sampling if tissue was limited.',
      radiology:
        'Common for tiny lung or liver spots too small to characterize definitively on a single scan; frequently paired with a recommendation for follow-up imaging.',
      general:
        'Uncertain wording is important to preserve—it is NOT a confirmed positive finding and NOT a confirmed negative finding.',
    },
    importantLimitations:
      'Qualifiers like "equivocal" or "indeterminate" must never be simplified into a definite conclusion.',
    authoritativeSource: 'NCI Dictionary of Cancer Terms & ACR Reporting Lexicons',
    sourceUrl: 'https://www.cancer.gov/publications/dictionaries/cancer-terms',
  },
  {
    id: 'ctdna',
    term: 'Circulating Tumor DNA (ctDNA / Liquid Biopsy)',
    aliases: ['ctdna', 'liquid biopsy', 'mrd', 'molecular residual disease', 'vaf', 'variant allele frequency'],
    category: 'Molecular & Genomic Testing',
    plainEnglishMeaning:
      'Tiny fragments of DNA shed into the bloodstream that can be analyzed from a standard blood draw to look for tumor-associated genetic markers.',
    whyItAppearsInReports:
      'Used in some settings to detect genetic markers when tissue is scarce or to check for microscopic molecular traces ("MRD") after surgery.',
    contextByReportType: {
      molecular:
        'Variant Allele Frequency (VAF %) shows what fraction of DNA molecules at that position carried the variant. "Not detected" means levels were below the assay’s detection limit.',
      general:
        'A blood-based test that complements, rather than always replacing, tissue pathology.',
    },
    importantLimitations:
      'A "not detected" liquid biopsy result does not guarantee absence of disease because some tumors shed very little DNA into the blood ("false negatives" can occur).',
    authoritativeSource: 'NCI Liquid Biopsy Fact Sheet',
    sourceUrl: 'https://www.cancer.gov/publications/dictionaries/cancer-terms/def/liquid-biopsy',
  },
  {
    id: 'necrosis',
    term: 'Tumor Necrosis',
    aliases: ['necrosis', 'necrotic', 'focal necrosis'],
    category: 'Histopathology & Cellular Features',
    plainEnglishMeaning:
      'Areas of dead cells seen under the microscope or on imaging. In untreated tumors it can occur when cells outgrow their local blood supply; after treatment it can reflect treatment effect.',
    whyItAppearsInReports:
      'Pathologists note necrosis as part of standard tumor grading and assessment of response to prior therapy.',
    contextByReportType: {
      pathology:
        'Context matters greatly: necrosis after pre-surgery chemotherapy/radiation can indicate dying tumor cells responding to therapy, whereas spontaneous necrosis in an untreated mass is a microscopic grading feature.',
      general:
        'Must be interpreted in light of whether the patient has already received treatment.',
    },
    importantLimitations:
      'The word "necrosis" alone does not tell you whether cells died from treatment or rapid growth—your clinical team interprets it with your treatment timeline.',
    authoritativeSource: 'NCI Dictionary of Cancer Terms (National Cancer Institute)',
    sourceUrl: 'https://www.cancer.gov/publications/dictionaries/cancer-terms/def/necrosis',
  },
];

export function findMatchingGlossaryEntries(
  text: string,
  reportCategory?: string
): { entry: OncologyGlossaryEntry; matchedAlias: string; contextualNote: string }[] {
  const lower = text.toLowerCase();
  const matched: { entry: OncologyGlossaryEntry; matchedAlias: string; contextualNote: string }[] = [];
  const seenIds = new Set<string>();

  const catLower = (reportCategory || '').toLowerCase();
  const pickContext = (entry: OncologyGlossaryEntry): string => {
    if (catLower.includes('radiology') || catLower.includes('imaging')) {
      return entry.contextByReportType.radiology || entry.contextByReportType.general;
    }
    if (catLower.includes('molecular') || catLower.includes('genomic')) {
      return entry.contextByReportType.molecular || entry.contextByReportType.general;
    }
    if (catLower.includes('immunohistochemistry') || catLower.includes('ihc')) {
      return entry.contextByReportType.ihc || entry.contextByReportType.general;
    }
    if (
      catLower.includes('pathology') ||
      catLower.includes('biopsy') ||
      catLower.includes('histopathology')
    ) {
      return entry.contextByReportType.pathology || entry.contextByReportType.general;
    }
    return entry.contextByReportType.general;
  };

  for (const entry of ONCOLOGY_GLOSSARY) {
    if (seenIds.has(entry.id)) continue;
    const candidates = [entry.term.toLowerCase(), ...entry.aliases.map((a) => a.toLowerCase())];
    for (const alias of candidates) {
      if (alias.length < 2) continue;
      // Word-boundary-aware check to avoid accidental partial word hits like "er" in "other"
      const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(^|[^a-z0-9])${escaped}($|[^a-z0-9])`, 'i');
      if (regex.test(lower)) {
        seenIds.add(entry.id);
        matched.push({
          entry,
          matchedAlias: alias,
          contextualNote: pickContext(entry),
        });
        break;
      }
    }
  }

  return matched;
}
