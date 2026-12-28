/**
 * Plain-English Terminology Flashcards (Caregiver Mode).
 * Concise, calm educational definitions for common pathology, imaging, and biomarker terms.
 */

export interface FlashcardItem {
  id: string;
  term: string;
  category: 'Pathology' | 'Biomarker' | 'Imaging' | 'Treatment';
  shortDefinition: string;
  whatToAskDoctor: string;
}

export const TERMINOLOGY_FLASHCARDS: FlashcardItem[] = [
  {
    id: 'her2-equivocal',
    term: 'HER2 2+ (Equivocal)',
    category: 'Biomarker',
    shortDefinition:
      'A borderline initial protein score. It is neither clearly negative nor clearly positive until a follow-up DNA test (FISH) finishes.',
    whatToAskDoctor: 'When will the reflex FISH test come back, and does it change our plan?',
  },
  {
    id: 'er-pr-positive',
    term: 'ER / PR Positive',
    category: 'Biomarker',
    shortDefinition:
      'Cancer cells carry receptors for estrogen (ER) or progesterone (PR), meaning hormone-blocking medicines may be part of the discussion.',
    whatToAskDoctor: 'What percentage of cells were positive, and how strong does that make hormone therapy options?',
  },
  {
    id: 'ki-67',
    term: 'Ki-67 Index',
    category: 'Biomarker',
    shortDefinition:
      'The percentage of cells actively dividing at the time of biopsy — a general snapshot of growth pace, interpreted alongside grade and stage.',
    whatToAskDoctor: 'How does this Ki-67 value fit with the tumor grade and overall plan?',
  },
  {
    id: 'lvi',
    term: 'Lymphovascular Invasion (LVI)',
    category: 'Pathology',
    shortDefinition:
      'Whether microscopic cancer cells were seen inside tiny lymph or blood vessels in the tissue sample. “Not identified” means none were seen there.',
    whatToAskDoctor: 'How does the LVI result affect next imaging or lymph node checks?',
  },
  {
    id: 'margin-status',
    term: 'Margins (Clear vs. Positive)',
    category: 'Pathology',
    shortDefinition:
      'The outer edge of removed tissue. “Clear / R0” means no cancer cells touched the edge; “positive / R1” means cells reached the edge.',
    whatToAskDoctor: 'Were all surgical margins clear, and how wide was the clearest edge?',
  },
  {
    id: 'suv-max',
    term: 'SUVmax (PET-CT)',
    category: 'Imaging',
    shortDefinition:
      'A number showing how brightly an area took up sugar tracer on a PET scan. Both inflammation and tumors can absorb tracer.',
    whatToAskDoctor: 'Is this SUVmax change compared to our prior scan, and could inflammation explain it?',
  },
  {
    id: 'recist',
    term: 'RECIST Measurements',
    category: 'Imaging',
    shortDefinition:
      'A standardized way radiologists measure target lesions in millimeters or centimeters to compare scans consistently over time.',
    whatToAskDoctor: 'Were the exact same lesions measured on both dates?',
  },
  {
    id: 'anc',
    term: 'ANC (Absolute Neutrophil Count)',
    category: 'Treatment',
    shortDefinition:
      'The count of key infection-fighting white blood cells. Lower counts during chemotherapy raise infection sensitivity.',
    whatToAskDoctor: 'At what ANC number do you adjust timing or add infection precautions?',
  },
  {
    id: 'cipn',
    term: 'Peripheral Neuropathy (CIPN)',
    category: 'Treatment',
    shortDefinition:
      'Tingling, numbness, or cold pain in fingers, toes, or feet caused by nerve irritation from certain cancer therapies.',
    whatToAskDoctor: 'What nerve symptoms should I report between cycles so we catch them early?',
  },
  {
    id: 'neoadjuvant-adjuvant',
    term: 'Neoadjuvant vs. Adjuvant',
    category: 'Treatment',
    shortDefinition:
      '“Neoadjuvant” means therapy given before surgery (often to shrink a tumor); “adjuvant” means therapy given afterward to lower recurrence risk.',
    whatToAskDoctor: 'What is the goal of doing this therapy before or after surgery?',
  },
];
