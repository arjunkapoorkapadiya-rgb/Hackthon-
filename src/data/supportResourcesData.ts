/**
 * Financial Toxicity & Winter Support Navigator.
 * Contains verified public assistance organizations with HTTPS URLs confirmed
 * against official domains. Availability, eligibility, and grant windows change
 * frequently—users should confirm directly on each organization's site.
 */

export type SupportResourceCategory =
  | 'copay_financial'
  | 'transportation'
  | 'winter_utility'
  | 'counseling_navigation'
  | 'education_second_opinion';

export interface SupportResourceItem {
  id: string;
  name: string;
  category: SupportResourceCategory;
  categoryLabel: string;
  region: string;
  summary: string;
  whatToAskFor: string;
  url: string;
  verifiedDomain: string;
}

export const SUPPORT_CATEGORY_LABELS: Record<SupportResourceCategory | 'all', string> = {
  all: 'All Support',
  copay_financial: 'Financial & Co-Pay Aid',
  transportation: 'Rides & Travel',
  winter_utility: 'Winter Heating & Utilities',
  counseling_navigation: 'Case Management & Counseling',
  education_second_opinion: 'Guidelines & Terms',
};

export const SUPPORT_RESOURCES: SupportResourceItem[] = [
  {
    id: 'paf-case-mgmt',
    name: 'Patient Advocate Foundation (PAF)',
    category: 'counseling_navigation',
    categoryLabel: 'Case Management & Counseling',
    region: 'United States',
    summary:
      'Provides free case management for insurance denials, medical debt negotiation, and care-access barriers during cancer treatment.',
    whatToAskFor: 'Case management intake or co-pay relief program eligibility.',
    url: 'https://www.patientadvocate.org',
    verifiedDomain: 'patientadvocate.org',
  },
  {
    id: 'pan-foundation',
    name: 'PAN Foundation',
    category: 'copay_financial',
    categoryLabel: 'Financial & Co-Pay Aid',
    region: 'United States',
    summary:
      'Offers disease-specific financial assistance grants to help cover out-of-pocket medication costs and treatment expenses when funds are open.',
    whatToAskFor: 'Open cancer disease funds and waitlist alerts.',
    url: 'https://panfoundation.org',
    verifiedDomain: 'panfoundation.org',
  },
  {
    id: 'totalassist',
    name: 'TotalAssist',
    category: 'copay_financial',
    categoryLabel: 'Financial & Co-Pay Aid',
    region: 'United States',
    summary:
      'Direct financial assistance hub connected to chronic and life-threatening illness support programs.',
    whatToAskFor: 'Current grant eligibility and application checklist.',
    url: 'https://totalassist.org',
    verifiedDomain: 'totalassist.org',
  },
  {
    id: 'cancercare',
    name: 'CancerCare',
    category: 'copay_financial',
    categoryLabel: 'Financial & Co-Pay Aid',
    region: 'United States',
    summary:
      'Free oncology social-worker counseling, support groups, educational workshops, and limited financial/co-pay grants for patients and caregivers.',
    whatToAskFor: 'Financial assistance for treatment-related costs and caregiver counseling.',
    url: 'https://www.cancercare.org',
    verifiedDomain: 'cancercare.org',
  },
  {
    id: 'acs-road-to-recovery',
    name: 'American Cancer Society — Road To Recovery',
    category: 'transportation',
    categoryLabel: 'Rides & Travel',
    region: 'United States',
    summary:
      'Free volunteer-driven rides to and from cancer-related medical appointments, helping reduce winter travel stress.',
    whatToAskFor: 'Volunteer ride availability in your ZIP code (book several days ahead).',
    url: 'https://www.cancer.org/support-programs-and-services/patient-transportation.html',
    verifiedDomain: 'cancer.org',
  },
  {
    id: 'liheap-energyhelp',
    name: 'LIHEAP / EnergyHelp.us (Winter Heating Aid)',
    category: 'winter_utility',
    categoryLabel: 'Winter Heating & Utilities',
    region: 'United States',
    summary:
      'Federally funded home energy assistance to help eligible households manage winter heating bills and prevent utility shutoffs.',
    whatToAskFor: 'Local state community action agency & crisis heating shutoff protection.',
    url: 'https://energyhelp.us',
    verifiedDomain: 'energyhelp.us',
  },
  {
    id: 'liheap-info',
    name: 'LIHEAP Program Hub',
    category: 'winter_utility',
    categoryLabel: 'Winter Heating & Utilities',
    region: 'United States',
    summary:
      'Plain-language overview of Low Income Home Energy Assistance Program income guidelines, weatherization, and winter bill support.',
    whatToAskFor: 'Required income/medical-need documentation for priority winter review.',
    url: 'https://liheap.org',
    verifiedDomain: 'liheap.org',
  },
  {
    id: 'nccn-patient-guidelines',
    name: 'NCCN Guidelines for Patients',
    category: 'education_second_opinion',
    categoryLabel: 'Guidelines & Terms',
    region: 'Global (online)',
    summary:
      'Free, plain-language booklets based on expert oncology panels — helpful when preparing for second-opinion visits.',
    whatToAskFor: 'The patient booklet matching your cancer type and current treatment stage.',
    url: 'https://www.nccn.org/patientresources/patient-resources/guidelines-for-patients',
    verifiedDomain: 'nccn.org',
  },
  {
    id: 'nci-dictionary',
    name: 'NCI Dictionary of Cancer Terms',
    category: 'education_second_opinion',
    categoryLabel: 'Guidelines & Terms',
    region: 'Global (online)',
    summary:
      'Multidisciplinarily reviewed definitions of cancer terminology, biomarkers, and pathology phrases.',
    whatToAskFor: 'Search any unfamiliar term from a pathology or imaging report.',
    url: 'https://www.cancer.gov/publications/dictionaries/cancer-terms',
    verifiedDomain: 'cancer.gov',
  },
];
