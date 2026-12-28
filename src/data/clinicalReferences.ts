/**
 * Structured Clinical Reference & Provenance Registry for Verdant Oncology (cura.).
 * Every external URL listed here corresponds to a verified public medical authority
 * page. Publication/review dates are recorded conservatively—when an exact page
 * update date is not scraped automatically, `publicationDate` explicitly notes
 * that the reader should confirm the latest revision on the linked page.
 */

export type ClinicalSourceType =
  | 'primary_research'
  | 'clinical_guideline'
  | 'educational_resource';

export type ReferenceVerificationStatus =
  | 'url_verified_public_authority'
  | 'citation_recorded_review_recommended';

export interface ClinicalReferenceEntry {
  sourceId: string;
  organization: string;
  title: string;
  url: string;
  publicationDate: string;
  lastReviewedDate: string;
  clinicalTopic: string;
  guidanceSummary: string;
  verificationStatus: ReferenceVerificationStatus;
  sourceType: ClinicalSourceType;
}

export const CLINICAL_REFERENCES: ClinicalReferenceEntry[] = [
  {
    sourceId: 'nci-nerve-problems',
    organization: 'National Cancer Institute (NCI)',
    title: 'Nerve Problems (Peripheral Neuropathy) and Cancer Treatment',
    url: 'https://www.cancer.gov/about-cancer/treatment/side-effects/nerve-problems',
    publicationDate: 'Maintained online — verify latest edition on NCI',
    lastReviewedDate: '2026-12-25',
    clinicalTopic: 'Chemotherapy-induced peripheral neuropathy (CIPN) & cold sensitivity',
    guidanceSummary:
      'Explains numbness, tingling, burning, temperature sensitivity, balance safety, and why reporting nerve symptoms early helps oncology teams review treatment plans.',
    verificationStatus: 'url_verified_public_authority',
    sourceType: 'educational_resource',
  },
  {
    sourceId: 'cruk-oxaliplatin',
    organization: 'Cancer Research UK (CRUK)',
    title: 'Oxaliplatin — Cancer Drugs & Cold Sensitivity Side Effects',
    url: 'https://www.cancerresearchuk.org/about-cancer/treatment/drugs/oxaliplatin',
    publicationDate: 'Maintained online — verify latest edition on CRUK',
    lastReviewedDate: '2026-12-25',
    clinicalTopic: 'Oxaliplatin acute cold dysesthesia & cumulative neuropathy',
    guidanceSummary:
      'Details oxaliplatin-related acute cold sensitivity (hands, feet, face, throat/jaw tightness with cold air or chilled drinks) and cumulative tingling/numbness over cycles.',
    verificationStatus: 'url_verified_public_authority',
    sourceType: 'educational_resource',
  },
  {
    sourceId: 'nhs-peripheral-neuropathy',
    organization: 'National Health Service (NHS)',
    title: 'Peripheral Neuropathy — Symptoms, Safety & When to Seek Help',
    url: 'https://www.nhs.uk/conditions/peripheral-neuropathy/',
    publicationDate: 'Maintained online — verify latest edition on NHS',
    lastReviewedDate: '2026-12-25',
    clinicalTopic: 'General peripheral neuropathy awareness and injury prevention',
    guidanceSummary:
      'Covers reduced temperature/pain sensation, foot and hand protection, checking water temperatures carefully, and contacting clinicians for progressive nerve symptoms.',
    verificationStatus: 'url_verified_public_authority',
    sourceType: 'educational_resource',
  },
  {
    sourceId: 'nci-oxaliplatin-summary',
    organization: 'National Cancer Institute (NCI)',
    title: 'Oxaliplatin — NCI Drug Information Summary',
    url: 'https://www.cancer.gov/about-cancer/treatment/drugs/oxaliplatin',
    publicationDate: 'Maintained online — verify latest edition on NCI',
    lastReviewedDate: '2026-12-25',
    clinicalTopic: 'Oxaliplatin indications and drug safety profile',
    guidanceSummary:
      'Official NCI summary of oxaliplatin uses in colorectal and gastrointestinal oncology and key clinician-monitored adverse effects.',
    verificationStatus: 'url_verified_public_authority',
    sourceType: 'clinical_guideline',
  },
  {
    sourceId: 'clinicaltrials-gov-v2',
    organization: 'U.S. National Library of Medicine',
    title: 'ClinicalTrials.gov REST API v2 Documentation',
    url: 'https://clinicaltrials.gov/data-api/api',
    publicationDate: 'Live public API v2',
    lastReviewedDate: '2026-12-25',
    clinicalTopic: 'Live clinical trial registry lookup',
    guidanceSummary:
      'Primary registry queried dynamically by /api/match-live-trials for recruiting oncology studies. Keyword matches are potentially relevant only and never confirm eligibility.',
    verificationStatus: 'url_verified_public_authority',
    sourceType: 'educational_resource',
  },
  {
    sourceId: 'alper-howard-flanders-1956',
    organization: 'Nature (Primary Radiobiology Literature)',
    title: 'Role of Oxygen in Modifying the Radiosensitivity of E. coli B (Alper & Howard-Flanders)',
    url: 'https://pubmed.ncbi.nlm.nih.gov/13378470/',
    publicationDate: '1956',
    lastReviewedDate: '2026-12-25',
    clinicalTopic: 'Tumor Lab Oxygen Enhancement Ratio (OER) educational model',
    guidanceSummary:
      'Foundational parametric equation relating partial pressure of oxygen (pO2) to radiosensitivity in the educational Tumor Lab simulator.',
    verificationStatus: 'citation_recorded_review_recommended',
    sourceType: 'primary_research',
  },
  {
    sourceId: 'lyman-1985-lkb',
    organization: 'Radiation Research (Primary Radiobiology Literature)',
    title: 'Complication Probability as Assessed from Dose-Volume Histograms (Lyman)',
    url: 'https://pubmed.ncbi.nlm.nih.gov/3867085/',
    publicationDate: '1985',
    lastReviewedDate: '2026-12-25',
    clinicalTopic: 'Tumor Lab LKB Normal Tissue Complication Probability (NTCP) model',
    guidanceSummary:
      'Foundational cumulative normal probability model illustrating conceptual dose-toxicity tradeoffs strictly for educational simulation—never for patient dosing.',
    verificationStatus: 'citation_recorded_review_recommended',
    sourceType: 'primary_research',
  },
];

export function getClinicalReferenceById(sourceId: string): ClinicalReferenceEntry | undefined {
  return CLINICAL_REFERENCES.find((r) => r.sourceId === sourceId);
}
