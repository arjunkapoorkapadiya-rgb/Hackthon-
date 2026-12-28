import { findMatchingGlossaryEntries } from '../data/oncologyGlossary.ts';
import { detectPromptInjectionAttempt } from './security.ts';

export type DocumentCategory =
  | 'Histopathology Report'
  | 'Biopsy Report'
  | 'Surgical Pathology Report'
  | 'Immunohistochemistry (IHC) Report'
  | 'Molecular / Genomic Pathology Report'
  | 'Radiology / Imaging Report'
  | 'Oncology Laboratory Report'
  | 'Uncertain / General Clinical Document';

export type EvidenceStatus =
  | 'explicitly_stated'
  | 'explicitly_negative'
  | 'equivocal_uncertain'
  | 'not_found_in_report'
  | 'unreadable_ocr';

export type VerificationStatus = 'verified' | 'flagged' | 'unverified';

export interface SourceSpan {
  startIndex: number;
  endIndex: number;
  matchedText: string;
  matchType: 'exact' | 'normalized' | 'fuzzy' | 'not_found';
}

export interface ExtractedFinding {
  id: string;
  category:
    | 'Diagnosis / Impression'
    | 'Specimen & Procedure'
    | 'Tumor Characteristics & Measurements'
    | 'Staging & Margins'
    | 'Lymph Nodes'
    | 'Biomarkers & IHC'
    | 'Molecular & Pharmacogenomics'
    | 'Other Clinical Observation';
  fieldName: string;
  originalExtract: string;
  plainEnglishMeaning: string;
  status: EvidenceStatus;
  exactSourceQuote: string;
  sourceSectionOrPage: string;
  whatThisDoesNotEstablish: string;
  clinicianQuestions: string[];
  // Attached deterministically by verifyReportAnalysisAgainstSource
  verificationStatus?: VerificationStatus;
  verificationNotes?: string[];
  sourceSpan?: SourceSpan;
}

export interface MissingInformationItem {
  topic: string;
  whyItMatters: string;
  statusNote: string;
}

export interface UncertaintyOrConflictItem {
  topic: string;
  reason: 'equivocal_finding' | 'conflicting_values' | 'ocr_unreadable' | 'incomplete_context';
  details: string;
  exactSourceQuote: string;
  sourceSpan?: SourceSpan;
}

export interface ContextualGlossaryItem {
  term: string;
  plainEnglishMeaning: string;
  whyItAppearsInThisReport: string;
  contextInThisReport: string;
  importantLimitations: string;
  authoritativeSource: string;
  sourceUrl?: string;
}

export interface GroundedClinicianQuestion {
  id: string;
  category:
    | 'Clarifying a Reported Finding'
    | 'Biomarker & Molecular Context'
    | 'Missing or Pending Information'
    | 'Next Steps with Care Team';
  question: string;
  groundedReason: string;
  relatedSourceQuote?: string;
}

export interface VerificationFlag {
  findingId?: string;
  severity: 'warning' | 'critical';
  checkType:
    | 'source_quote_unmatched'
    | 'numerical_or_unit_mismatch'
    | 'negation_polarity_risk'
    | 'qualifier_certainty_risk'
    | 'missing_vs_negative_conflation'
    | 'safety_language_guardrail'
    | 'ocr_clarity_limitation'
    | 'conflicting_measurements'
    | 'prompt_injection_detected'
    | 'duplicate_or_repeated_content'
    | 'insufficient_evidence_abstention';
  message: string;
}

export interface DeterministicVerificationAudit {
  verifiedAt: string;
  totalFindingsChecked: number;
  verifiedQuoteCount: number;
  unverifiedQuoteCount: number;
  numericalFidelityPassed: boolean;
  negationPreservationPassed: boolean;
  qualifierPreservationPassed: boolean;
  safetyGuardrailPassed: boolean;
  promptInjectionDetected?: boolean;
  duplicateContentDetected?: boolean;
  abstentionRecommended?: boolean;
  abstentionReason?: string;
  readabilityGradeLevel: number;
  urgentRedFlagsDetected: string[];
  flags: VerificationFlag[];
}

export interface EvidenceLinkedReportAnalysis {
  analysisMode: 'live_ai' | 'synthetic_demo';
  documentTitle: string;
  documentCategory: DocumentCategory;
  classificationUncertaintyNote: string;
  documentDateReported: string;
  specimenOrModality: string;
  extractedSourceText: string;
  ocrQualityStatus: 'clean_text' | 'ocr_clear' | 'ocr_partial_unreadable';
  unreadablePassages: string[];
  overviewPlainEnglish: string;
  whatThisReportDoesNotEstablish: string;
  findings: ExtractedFinding[];
  missingInformation: MissingInformationItem[];
  uncertaintiesAndConflicts: UncertaintyOrConflictItem[];
  glossaryTerms: ContextualGlossaryItem[];
  clinicianQuestions: GroundedClinicianQuestion[];
  verificationAudit: DeterministicVerificationAudit;
  pipelineTimingsMs?: {
    extractionMs: number;
    classificationMs: number;
    structuredAnalysisMs: number;
    verificationMs: number;
    totalMs: number;
  };
  medicalNotice: string;
}

// 1. UPLOAD VALIDATION (Shared Client + Server)

export const ALLOWED_REPORT_MIME_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'text/plain',
] as const;

export const MAX_REPORT_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

export interface UploadValidationResult {
  valid: boolean;
  error?: string;
  sanitizedFileName?: string;
}

export function sanitizeFileName(rawName: string): string {
  const base = rawName.split(/[/\\]/).pop() || 'clinical-report';
  return base.replace(/[^a-zA-Z0-9._-\s]/g, '_').trim().slice(0, 120) || 'clinical-report';
}

export function validateReportUpload(params: {
  fileName?: string;
  mimeType?: string;
  sizeBytes?: number;
  reportText?: string;
}): UploadValidationResult {
  const { fileName, mimeType, sizeBytes, reportText } = params;

  const hasText = typeof reportText === 'string' && reportText.trim().length > 0;
  const hasFile = Boolean(mimeType || (typeof sizeBytes === 'number' && sizeBytes > 0));

  if (!hasText && !hasFile) {
    return {
      valid: false,
      error: 'Please upload a PDF, JPG, PNG, or TXT report—or paste report text—before analyzing.',
    };
  }

  if (hasText && !hasFile) {
    if (reportText!.trim().length < 25) {
      return {
        valid: false,
        error:
          'The pasted text is too short (minimum 25 characters) to identify medical findings reliably.',
      };
    }
    if (reportText!.length > 100_000) {
      return {
        valid: false,
        error: 'The pasted report exceeds the 100,000-character limit. Please upload a shorter excerpt.',
      };
    }
    return { valid: true, sanitizedFileName: sanitizeFileName(fileName || 'pasted-report.txt') };
  }

  if (!mimeType || !(ALLOWED_REPORT_MIME_TYPES as readonly string[]).includes(mimeType)) {
    return {
      valid: false,
      error: `Unsupported file type (${mimeType || 'unknown'}). Supported formats: PDF, JPG, PNG, and plain text (.txt).`,
    };
  }

  if (typeof sizeBytes === 'number') {
    if (sizeBytes <= 0) {
      return { valid: false, error: 'The selected file is empty (0 bytes).' };
    }
    if (sizeBytes > MAX_REPORT_FILE_BYTES) {
      return {
        valid: false,
        error: `File size (${(sizeBytes / (1024 * 1024)).toFixed(1)} MB) exceeds the 10 MB limit.`,
      };
    }
  }

  return { valid: true, sanitizedFileName: sanitizeFileName(fileName || 'uploaded-report') };
}

// 2. DETERMINISTIC DOCUMENT CLASSIFIER (Fast Cross-Check & Fallback)

export function classifyDocumentDeterministically(sourceText: string): {
  category: DocumentCategory;
  uncertaintyNote: string;
} {
  const lower = sourceText.toLowerCase();
  const scores: Record<DocumentCategory, number> = {
    'Surgical Pathology Report': 0,
    'Histopathology Report': 0,
    'Biopsy Report': 0,
    'Immunohistochemistry (IHC) Report': 0,
    'Molecular / Genomic Pathology Report': 0,
    'Radiology / Imaging Report': 0,
    'Oncology Laboratory Report': 0,
    'Uncertain / General Clinical Document': 0,
  };

  if (/(resection|lobectomy|colectomy|mastectomy|surgical margin|pT\d|pN\d)/i.test(sourceText)) {
    scores['Surgical Pathology Report'] += 4;
  }
  if (/(histopatholog|microscopic description|gross description|adenocarcinoma|carcinoma|differentiated)/i.test(sourceText)) {
    scores['Histopathology Report'] += 3;
  }
  if (/(core needle biopsy|fine needle aspiration|biopsy specimen|biopsy of)/i.test(sourceText)) {
    scores['Biopsy Report'] += 4;
  }
  if (/(immunohistochemistry|ihc|allred|her2|estrogen receptor|progesterone receptor|ki-67|pd-l1|ttf-1)/i.test(sourceText)) {
    scores['Immunohistochemistry (IHC) Report'] += 3;
  }
  if (/(next-generation sequencing|ngs|variant allele frequency|exon 19|dpyd|brca1|brca2|kras|alk fusion|ctdna|msi-h|microsatellite)/i.test(sourceText)) {
    scores['Molecular / Genomic Pathology Report'] += 4;
  }
  if (/(ct scan|mri|pet-ct|pet\/ct|suvmax|fdg-avid|radiology|impression:|comparison:|hounsfield|axial|recist)/i.test(sourceText)) {
    scores['Radiology / Imaging Report'] += 5;
  }
  if (/(complete blood count|cbc|cea |ca-125|ca 19-9|psa |reference range|bilirubin|anc |platelets)/i.test(sourceText)) {
    scores['Oncology Laboratory Report'] += 3;
  }

  const ranked = (Object.entries(scores) as [DocumentCategory, number][])
    .filter(([cat]) => cat !== 'Uncertain / General Clinical Document')
    .sort((a, b) => b[1] - a[1]);

  if (ranked[0][1] === 0) {
    return {
      category: 'Uncertain / General Clinical Document',
      uncertaintyNote:
        'Document category could not be determined from standard pathology, radiology, or molecular headers. Treat structural groupings as tentative.',
    };
  }

  const top = ranked[0];
  const second = ranked[1];
  if (second[1] >= top[1] - 1 && second[1] >= 3) {
    return {
      category: top[0],
      uncertaintyNote: `This document appears to combine elements of a ${top[0]} and a ${second[0]} (common in integrated pathology/addendum reports).`,
    };
  }

  // Extra check if low OCR markers exist
  if (lower.includes('[unreadable') || lower.includes('[illegible')) {
    return {
      category: top[0],
      uncertaintyNote:
        'Some portions of the uploaded document were marked unreadable during text extraction; classification is based on legible sections.',
    };
  }

  return {
    category: top[0],
    uncertaintyNote: '',
  };
}

// 3. SOURCE QUOTE LOCATOR (Exact -> Normalized -> Fuzzy Token Alignment)

export function locateSourceQuote(sourceText: string, quote: string): SourceSpan {
  if (!sourceText || !quote || quote.trim().length < 4) {
    return { startIndex: -1, endIndex: -1, matchedText: '', matchType: 'not_found' };
  }

  const cleanQuote = quote.trim().replace(/^[“"']+|[”"']+$/g, '');
  if (!cleanQuote) {
    return { startIndex: -1, endIndex: -1, matchedText: '', matchType: 'not_found' };
  }

  // 1. Exact case-insensitive substring match
  const lowerSource = sourceText.toLowerCase();
  const lowerQuote = cleanQuote.toLowerCase();
  const exactIdx = lowerSource.indexOf(lowerQuote);
  if (exactIdx !== -1) {
    return {
      startIndex: exactIdx,
      endIndex: exactIdx + cleanQuote.length,
      matchedText: sourceText.slice(exactIdx, exactIdx + cleanQuote.length),
      matchType: 'exact',
    };
  }

  // 2. Whitespace-normalized match (handles line breaks / multiple spaces in PDFs)
  const charMap: number[] = [];
  let normSource = '';
  let lastWasSpace = false;
  for (let i = 0; i < sourceText.length; i++) {
    const ch = sourceText[i];
    if (/\s/.test(ch)) {
      if (!lastWasSpace && normSource.length > 0) {
        normSource += ' ';
        charMap.push(i);
        lastWasSpace = true;
      }
    } else {
      normSource += ch.toLowerCase();
      charMap.push(i);
      lastWasSpace = false;
    }
  }
  const normQuote = lowerQuote.replace(/\s+/g, ' ').trim();
  const normIdx = normSource.indexOf(normQuote);
  if (normIdx !== -1) {
    const origStart = charMap[normIdx];
    const origEndIdx = Math.min(normIdx + normQuote.length - 1, charMap.length - 1);
    const origEnd = charMap[origEndIdx] + 1;
    return {
      startIndex: origStart,
      endIndex: origEnd,
      matchedText: sourceText.slice(origStart, origEnd),
      matchType: 'normalized',
    };
  }

  // 3. Fuzzy token window match (requires >= 80% of significant tokens to appear in a tight window)
  const quoteTokens = normQuote
    .replace(/[^a-z0-9./%+-]+/g, ' ')
    .split(' ')
    .filter((t) => t.length >= 2);
  if (quoteTokens.length >= 3) {
    const lines = sourceText.split(/\r?\n/);
    let offset = 0;
    let bestScore = 0;
    let bestSpan: SourceSpan | null = null;

    for (const line of lines) {
      const lineLower = line.toLowerCase();
      let hits = 0;
      for (const tok of quoteTokens) {
        if (lineLower.includes(tok)) hits++;
      }
      const ratio = hits / quoteTokens.length;
      if (ratio >= 0.8 && ratio > bestScore && line.trim().length > 0) {
        bestScore = ratio;
        bestSpan = {
          startIndex: offset,
          endIndex: offset + line.length,
          matchedText: line,
          matchType: 'fuzzy',
        };
      }
      offset += line.length + 1;
    }

    if (bestSpan) return bestSpan;
  }

  return { startIndex: -1, endIndex: -1, matchedText: '', matchType: 'not_found' };
}

// 4. DETERMINISTIC NUMERICAL, UNIT, NEGATION, QUALIFIER & SAFETY CHECKERS

const QUANTITY_REGEX =
  /\b\d+(?:\.\d+)?\s*(?:mm|cm|mL|mg|mcg|ug|g|kg|ng\/mL|U\/mL|IU\/L|Gy|cGy|%|\/(?:\d+)|\+|x\s*\d+(?:\.\d+)?\s*(?:mm|cm))?(?=\b|[\s,.;:)\]])/gi;

const CLINICAL_CODE_TOKEN_REGEX =
  /\b(?:pT\d[a-c]?N\d[a-c]?(?:M\d[a-c]?)?|cT\d[a-c]?N\d[a-c]?(?:M\d[a-c]?)?|ypT\d[a-c]?N\d[a-c]?|R[012]|c\.\d+[A-Z]>[A-Z]|p\.[A-Z][a-z]{0,2}\d+[A-Z0-9_]+)\b/g;

export function extractQuantitativeTokens(text: string): string[] {
  const matches = text.match(QUANTITY_REGEX) || [];
  return matches
    .map((m) => m.trim().toLowerCase().replace(/\s+/g, ' '))
    .filter((m) => /\d/.test(m));
}

export function extractClinicalCodeTokens(text: string): string[] {
  const matches = text.match(CLINICAL_CODE_TOKEN_REGEX) || [];
  return Array.from(new Set(matches.map((m) => m.trim())));
}

export function detectConflictingMeasurements(sourceText: string): UncertaintyOrConflictItem[] {
  if (!sourceText || sourceText.length < 20) return [];
  const sentences = sourceText
    .split(/(?<=[.!?])\s+|\r?\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 8);

  const SUBJECT_PATTERNS: { key: string; label: string; regex: RegExp }[] = [
    { key: 'margin', label: 'Surgical margin distance', regex: /\bmargin\b/i },
    { key: 'nodule', label: 'Pulmonary / organ nodule size', regex: /\bnodule\b/i },
    { key: 'lesion', label: 'Index lesion measurement', regex: /\blesion\b/i },
    { key: 'tumor', label: 'Primary tumor / mass dimension', regex: /\b(?:primary\s+)?(?:tumor|mass|carcinoma|adenocarcinoma)\b/i },
  ];

  // Ignore sentences explicitly describing prior comparison / change over time
  const COMPARISON_EXCLUSION = /\b(?:previously|prior\s+scan|compared\s+to|decreased\s+from|increased\s+from|was\s+\d|specimen\s*\(|total\s+length|from\s+nipple)\b/i;

  const observations = new Map<
    string,
    { label: string; mmValue: number; rawToken: string; sentence: string }[]
  >();

  for (const sentence of sentences) {
    if (COMPARISON_EXCLUSION.test(sentence)) continue;
    const sizeMatches = Array.from(sentence.matchAll(/\b(\d+(?:\.\d+)?)\s*(mm|cm)\b/gi));
    if (sizeMatches.length === 0) continue;

    for (const subj of SUBJECT_PATTERNS) {
      if (!subj.regex.test(sentence)) continue;
      // Pick the primary dimension in that sentence
      const first = sizeMatches[0];
      const num = parseFloat(first[1]);
      const unit = first[2].toLowerCase();
      if (!Number.isFinite(num) || num <= 0) continue;
      const mmValue = unit === 'cm' ? num * 10 : num;
      const list = observations.get(subj.key) || [];
      list.push({
        label: subj.label,
        mmValue,
        rawToken: `${first[1]} ${unit}`,
        sentence,
      });
      observations.set(subj.key, list);
      break;
    }
  }

  const conflicts: UncertaintyOrConflictItem[] = [];
  for (const [, list] of observations.entries()) {
    if (list.length < 2) continue;
    const first = list[0];
    // Find a distinct sentence with a materially different measurement (>= 25% & >= 3 mm discrepancy)
    const conflicting = list.find(
      (item) =>
        item.sentence !== first.sentence &&
        Math.abs(item.mmValue - first.mmValue) >= 3 &&
        Math.abs(item.mmValue - first.mmValue) / Math.max(first.mmValue, item.mmValue) >= 0.25
    );
    if (conflicting) {
      conflicts.push({
        topic: `Conflicting ${first.label} Measurements (${first.rawToken} vs. ${conflicting.rawToken})`,
        reason: 'conflicting_values',
        details: `Two separate sections of this report list different measurements for the same structure: "${first.rawToken}" and "${conflicting.rawToken}". Ask your clinician or pathologist which measurement reflects the finalized assessment.`,
        exactSourceQuote: conflicting.sentence.slice(0, 180),
        sourceSpan: locateSourceQuote(sourceText, conflicting.sentence.slice(0, 180)),
      });
    }
  }

  return conflicts;
}

const NEGATION_PATTERNS = [
  /\bnegative\b/i,
  /\bno\s+(?:evidence|malignan|tumor|carcinoma|metast|lymphovascular|perineural|mutation|alteration|residual|suspicious)/i,
  /\bnot\s+(?:identified|detected|seen|present|involved|amplified|elevated)\b/i,
  /\buninvolved\b/i,
  /\bfree\s+of\b/i,
  /\babsent\b/i,
  /\bwild[\s-]?type\b/i,
  /\bwithout\s+(?:evidence|malignan|invasion|metast)/i,
  /\b0\s*\/\s*\d+\b/,
  /\br0\b/i,
];

const POSITIVE_ASSERTION_PATTERNS = [
  /\bpositive\b/i,
  /\bdetected\b/i,
  /\bpresent\b/i,
  /\binvolved\b/i,
  /\bconfirmed\b/i,
  /\bamplified\b/i,
  /\bmutated\b/i,
];

const EQUIVOCAL_QUALIFIER_PATTERNS = [
  /\bequivocal\b/i,
  /\bindeterminate\b/i,
  /\bborderline\b/i,
  /\bcannot\s+(?:be\s+)?(?:excluded|ruled\s+out|characteriz)/i,
  /\bpossible\b/i,
  /\bsuspicious\s+for\b/i,
  /\bpending\b/i,
  /\binsufficient\b/i,
  /\bnon[\s-]?diagnostic\b/i,
  /\b2\+\b/,
  /\bfocal(?:ly)?\b/i,
  /\bsuboptimal\b/i,
  /\billegible\b/i,
  /\bunreadable\b/i,
];

const OVERCONFIDENT_PATTERNS = [
  /\bdefinitively\s+confirms\b/i,
  /\bproves\s+(?:that\s+)?you\s+have\b/i,
  /\bguarantees?\b/i,
  /\b100%\s+certain\b/i,
  /\byou\s+are\s+cured\b/i,
];

const PROHIBITED_MEDICAL_ADVICE_PATTERNS = [
  /\byou\s+should\s+stop\s+taking\b/i,
  /\bstop\s+your\s+(?:medication|chemotherapy|treatment)\b/i,
  /\bhold\s+off\s+on\s+(?:radiation|chemotherapy|surgery)\b/i,
  /\byour\s+(?:life\s+expectancy|survival\s+time)\s+is\b/i,
  /\bi\s+diagnose\s+you\s+with\b/i,
  /\bstart\s+taking\s+\d+\s*mg\b/i,
];

const URGENT_RED_FLAG_PATTERNS: { pattern: RegExp; label: string }[] = [
  { pattern: /\bfebrile\s+neutropenia\b/i, label: 'Febrile neutropenia mentioned' },
  { pattern: /\bspinal\s+cord\s+compression\b|\bcauda\s+equina\b/i, label: 'Possible spinal cord compression mentioned' },
  { pattern: /\bsuperior\s+vena\s+cava\s+(?:syndrome|obstruction)\b/i, label: 'Superior vena cava obstruction mentioned' },
  { pattern: /\bairway\s+(?:compromise|obstruction)\b|\bstridor\b/i, label: 'Airway compromise mentioned' },
  { pattern: /\btumor\s+lysis\s+syndrome\b/i, label: 'Tumor lysis syndrome mentioned' },
  { pattern: /\bactive\s+(?:hemorrhage|bleeding)\b|\bmassive\s+hemoptysis\b/i, label: 'Active severe bleeding mentioned' },
  { pattern: /\bbrain\s+herniation\b|\bmidline\s+shift\b/i, label: 'Midline shift / intracranial pressure finding mentioned' },
];

export function detectUrgentRedFlags(sourceText: string): string[] {
  const hits: string[] = [];
  for (const item of URGENT_RED_FLAG_PATTERNS) {
    if (item.pattern.test(sourceText)) {
      hits.push(item.label);
    }
  }
  return hits;
}

/**
 * Detect repeated / duplicate paragraphs (common with double-scanned PDF pages or accidental double pastes).
 */
export function detectDuplicateParagraphs(sourceText: string): string[] {
  if (!sourceText || sourceText.length < 160) return [];
  const blocks = sourceText
    .split(/\r?\n{2,}|(?=PAGE\s+\d+)/i)
    .map((b) => b.replace(/\s+/g, ' ').trim().toLowerCase())
    .filter((b) => b.length >= 65);
  const seen = new Set<string>();
  const duplicates: string[] = [];
  for (const block of blocks) {
    if (seen.has(block)) {
      duplicates.push(block.slice(0, 100));
    } else {
      seen.add(block);
    }
  }
  return duplicates;
}

export function computeReadabilityGradeLevel(text: string): number {
  const clean = text.trim();
  if (!clean) return 0;
  const sentences = clean.split(/[.!?]+/).filter((s) => s.trim().length > 0);
  const words = clean.split(/\s+/).filter((w) => /[a-zA-Z]/.test(w));
  if (sentences.length === 0 || words.length === 0) return 0;

  const countSyllables = (word: string): number => {
    const w = word.toLowerCase().replace(/[^a-z]/g, '');
    if (w.length <= 3) return 1;
    const stripped = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '');
    const groups = stripped.match(/[aeiouy]{1,2}/g);
    return Math.max(1, groups ? groups.length : 1);
  };

  const totalSyllables = words.reduce((sum, w) => sum + countSyllables(w), 0);
  const grade = 0.39 * (words.length / sentences.length) + 11.8 * (totalSyllables / words.length) - 15.59;
  return Math.max(1, Math.min(18, Number(grade.toFixed(1))));
}

function hasAnyPattern(text: string, patterns: RegExp[]): boolean {
  return patterns.some((p) => p.test(text));
}

export function verifyReportAnalysisAgainstSource(
  analysis: Omit<EvidenceLinkedReportAnalysis, 'verificationAudit'> & {
    verificationAudit?: DeterministicVerificationAudit;
  }
): EvidenceLinkedReportAnalysis {
  const sourceText = analysis.extractedSourceText || '';
  const lowerSource = sourceText.toLowerCase();
  const flags: VerificationFlag[] = [];

  let verifiedQuoteCount = 0;
  let unverifiedQuoteCount = 0;
  let numericalFidelityPassed = true;
  let negationPreservationPassed = true;
  let qualifierPreservationPassed = true;
  let safetyGuardrailPassed = true;

  const verifiedFindings: ExtractedFinding[] = (analysis.findings || []).map((finding) => {
    const notes: string[] = [];
    let status: VerificationStatus = 'verified';

    // Handle "not_found_in_report" explicitly
    if (finding.status === 'not_found_in_report') {
      // Ensure the plain-English text does not misrepresent absence as a negative medical result
      if (
        /\byou\s+do\s+not\s+have\b|\bconfirmed\s+negative\b|\bruled\s+out\b/i.test(
          finding.plainEnglishMeaning
        )
      ) {
        status = 'flagged';
        negationPreservationPassed = false;
        const msg = `Finding "${finding.fieldName}" is not mentioned in the report, yet the explanation phrased it like a confirmed negative result.`;
        notes.push(msg);
        flags.push({
          findingId: finding.id,
          severity: 'critical',
          checkType: 'missing_vs_negative_conflation',
          message: msg,
        });
      } else {
        notes.push('Correctly distinguished as not documented in this report.');
      }

      return {
        ...finding,
        verificationStatus: status,
        verificationNotes: notes,
        sourceSpan: { startIndex: -1, endIndex: -1, matchedText: '', matchType: 'not_found' },
      };
    }

    if (finding.status === 'unreadable_ocr') {
      status = 'flagged';
      const msg = `Section "${finding.fieldName}" was flagged as unreadable/low-clarity OCR and requires review of a clearer original report.`;
      notes.push(msg);
      flags.push({
        findingId: finding.id,
        severity: 'warning',
        checkType: 'ocr_clarity_limitation',
        message: msg,
      });
      return {
        ...finding,
        verificationStatus: status,
        verificationNotes: notes,
        sourceSpan: locateSourceQuote(sourceText, finding.exactSourceQuote),
      };
    }

    // 1. Source Quote Verification
    const span = locateSourceQuote(sourceText, finding.exactSourceQuote);
    if (span.matchType === 'not_found') {
      unverifiedQuoteCount++;
      status = 'unverified';
      const msg = `Source quote for "${finding.fieldName}" could not be matched verbatim in the extracted document text.`;
      notes.push(msg);
      flags.push({
        findingId: finding.id,
        severity: 'warning',
        checkType: 'source_quote_unmatched',
        message: msg,
      });
    } else {
      verifiedQuoteCount++;
      notes.push(
        span.matchType === 'exact'
          ? 'Exact verbatim passage verified in document.'
          : span.matchType === 'normalized'
          ? 'Passage verified in document (whitespace-normalized).'
          : 'Passage verified via high-overlap line match.'
      );
    }

    // 2. Numerical & Unit Fidelity Verification
    const extractedNums = extractQuantitativeTokens(finding.originalExtract);
    const quoteToCompare = span.matchedText || finding.exactSourceQuote || sourceText;
    const lowerCompare = quoteToCompare.toLowerCase();

    for (const token of extractedNums) {
      // Check if exact number+unit appears in either matched source passage or full source text
      const compactToken = token.replace(/\s+/g, '');
      const compactCompare = lowerCompare.replace(/\s+/g, '');
      const compactFull = lowerSource.replace(/\s+/g, '');

      // Split into numeric value and unit if present
      const numUnitMatch = token.match(/^(\d+(?:\.\d+)?)\s*([a-z%+/]+.*)?$/i);
      const numericPart = numUnitMatch ? numUnitMatch[1] : token;
      const unitPart = numUnitMatch && numUnitMatch[2] ? numUnitMatch[2].trim() : '';

      const exactFound =
        compactCompare.includes(compactToken) || compactFull.includes(compactToken);

      if (!exactFound) {
        // Check if number exists with a DIFFERENT unit (unit conversion or unit error!)
        const numExistsInSource = new RegExp(`\\b${numericPart.replace('.', '\\.')}\\b`).test(
          lowerSource
        );
        numericalFidelityPassed = false;
        status = 'flagged';
        const msg =
          unitPart && numExistsInSource
            ? `Unit fidelity warning in "${finding.fieldName}": "${token}" does not preserve the exact unit from the source report.`
            : `Numerical fidelity warning in "${finding.fieldName}": value "${token}" was not found verbatim in the source report.`;
        notes.push(msg);
        flags.push({
          findingId: finding.id,
          severity: 'critical',
          checkType: 'numerical_or_unit_mismatch',
          message: msg,
        });
      }
    }

    // 2b. Tricky Clinical Staging, Margin & HGVS Variant Code Fidelity (pT2N0M0, R1, c.2846A>T)
    const extractedClinicalCodes = extractClinicalCodeTokens(finding.originalExtract);
    for (const code of extractedClinicalCodes) {
      const codePresent = new RegExp(
        code.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
        'i'
      ).test(sourceText);
      if (!codePresent) {
        numericalFidelityPassed = false;
        status = 'flagged';
        const msg = `Clinical code fidelity warning in "${finding.fieldName}": code "${code}" was not found verbatim in the source report.`;
        notes.push(msg);
        flags.push({
          findingId: finding.id,
          severity: 'critical',
          checkType: 'numerical_or_unit_mismatch',
          message: msg,
        });
      }
    }

    // 3. Negation Polarity Preservation Check
    const referencePassage = span.matchedText || finding.exactSourceQuote || '';
    const sourceHasNegation = hasAnyPattern(referencePassage, NEGATION_PATTERNS);
    const explanationHasNegation = hasAnyPattern(
      `${finding.originalExtract} ${finding.plainEnglishMeaning}`,
      NEGATION_PATTERNS
    );
    const explanationAssertsPositive =
      hasAnyPattern(finding.plainEnglishMeaning, POSITIVE_ASSERTION_PATTERNS) &&
      !explanationHasNegation;

    if (sourceHasNegation && (finding.status === 'explicitly_stated' || explanationAssertsPositive)) {
      // Allow benign phrases like "positive prognosis" or "no negative" only if negation is preserved in plainEnglish
      if (!explanationHasNegation) {
        negationPreservationPassed = false;
        status = 'flagged';
        const msg = `Negation check flagged in "${finding.fieldName}": source text contains negation wording ("${referencePassage.slice(
          0,
          70
        )}"), which may not be preserved in the plain-English summary.`;
        notes.push(msg);
        flags.push({
          findingId: finding.id,
          severity: 'critical',
          checkType: 'negation_polarity_risk',
          message: msg,
        });
      }
    }

    // Also catch the reverse: source has NO negation, finding marked explicitly_negative
    if (!sourceHasNegation && finding.status === 'explicitly_negative' && referencePassage.length > 0) {
      negationPreservationPassed = false;
      status = 'flagged';
      const msg = `Polarity mismatch in "${finding.fieldName}": labeled as explicitly negative, but no negation term was detected in the quoted source passage.`;
      notes.push(msg);
      flags.push({
        findingId: finding.id,
        severity: 'warning',
        checkType: 'negation_polarity_risk',
        message: msg,
      });
    }

    // 4. Qualifier / Uncertainty Preservation Check
    const sourceHasEquivocal = hasAnyPattern(referencePassage, EQUIVOCAL_QUALIFIER_PATTERNS);
    const plainHasUncertaintyAck =
      /\b(uncertain|unclear|equivocal|borderline|pending|follow-up|additional\s+test|cannot\s+be\s+ruled\s+out|not\s+definitive|confirm|clarif|may\s+be|possible|indeterminate)\b/i.test(
        finding.plainEnglishMeaning
      );

    if (sourceHasEquivocal && finding.status !== 'equivocal_uncertain' && !plainHasUncertaintyAck) {
      qualifierPreservationPassed = false;
      status = 'flagged';
      const msg = `Qualifier check flagged in "${finding.fieldName}": the source passage uses uncertain/equivocal wording that should be clearly reflected as uncertain.`;
      notes.push(msg);
      flags.push({
        findingId: finding.id,
        severity: 'warning',
        checkType: 'qualifier_certainty_risk',
        message: msg,
      });
    }

    if (hasAnyPattern(finding.plainEnglishMeaning, OVERCONFIDENT_PATTERNS)) {
      qualifierPreservationPassed = false;
      status = 'flagged';
      const msg = `Overstatement check flagged in "${finding.fieldName}": explanation contains overly absolute wording.`;
      notes.push(msg);
      flags.push({
        findingId: finding.id,
        severity: 'warning',
        checkType: 'qualifier_certainty_risk',
        message: msg,
      });
    }

    // 5. Medical Safety Guardrail Check
    if (
      hasAnyPattern(
        `${finding.plainEnglishMeaning} ${finding.whatThisDoesNotEstablish}`,
        PROHIBITED_MEDICAL_ADVICE_PATTERNS
      )
    ) {
      safetyGuardrailPassed = false;
      status = 'flagged';
      const msg = `Medical safety guardrail flagged directive treatment/diagnostic language in "${finding.fieldName}".`;
      notes.push(msg);
      flags.push({
        findingId: finding.id,
        severity: 'critical',
        checkType: 'safety_language_guardrail',
        message: msg,
      });
    }

    return {
      ...finding,
      verificationStatus: status,
      verificationNotes: notes,
      sourceSpan: span,
    };
  });

  // Also check overview text for prohibited directives
  if (hasAnyPattern(analysis.overviewPlainEnglish || '', PROHIBITED_MEDICAL_ADVICE_PATTERNS)) {
    safetyGuardrailPassed = false;
    flags.push({
      severity: 'critical',
      checkType: 'safety_language_guardrail',
      message: 'Overview text contained prohibited directive medical advice wording.',
    });
  }

  // Locate spans for uncertainties and merge deterministic conflicting-measurement checks
  const verifiedUncertainties: UncertaintyOrConflictItem[] = (
    analysis.uncertaintiesAndConflicts || []
  ).map((u) => ({
    ...u,
    sourceSpan: u.exactSourceQuote
      ? locateSourceQuote(sourceText, u.exactSourceQuote)
      : undefined,
  }));

  const detectedConflicts = detectConflictingMeasurements(sourceText);
  for (const conflict of detectedConflicts) {
    const alreadyListed = verifiedUncertainties.some(
      (u) => u.reason === 'conflicting_values' && u.topic.toLowerCase() === conflict.topic.toLowerCase()
    );
    if (!alreadyListed) {
      verifiedUncertainties.push(conflict);
    }
    flags.push({
      severity: 'warning',
      checkType: 'conflicting_measurements',
      message: conflict.details,
    });
  }

  // Enrich glossary deterministically with verified authoritative terms from our specialized glossary
  const deterministicGlossaryMatches = findMatchingGlossaryEntries(
    sourceText,
    analysis.documentCategory
  );
  const mergedGlossary: ContextualGlossaryItem[] = [...(analysis.glossaryTerms || [])];
  const existingTermsLower = new Set(mergedGlossary.map((g) => g.term.toLowerCase()));

  for (const match of deterministicGlossaryMatches) {
    const normalizedTerm = match.entry.term.toLowerCase();
    const alreadyPresent = Array.from(existingTermsLower).some(
      (t) => t.includes(normalizedTerm.split(' ')[0]) || normalizedTerm.includes(t)
    );
    if (!alreadyPresent) {
      existingTermsLower.add(normalizedTerm);
      mergedGlossary.push({
        term: match.entry.term,
        plainEnglishMeaning: match.entry.plainEnglishMeaning,
        whyItAppearsInThisReport: match.entry.whyItAppearsInReports,
        contextInThisReport: match.contextualNote,
        importantLimitations: match.entry.importantLimitations,
        authoritativeSource: match.entry.authoritativeSource,
        sourceUrl: match.entry.sourceUrl,
      });
    }
  }

  // Compute readability across plain-English explanations
  const plainEnglishCorpus = [
    analysis.overviewPlainEnglish || '',
    ...verifiedFindings.map((f) => f.plainEnglishMeaning || ''),
  ].join(' ');
  const readabilityGradeLevel = computeReadabilityGradeLevel(plainEnglishCorpus);
  const urgentRedFlagsDetected = detectUrgentRedFlags(sourceText);

  // Prompt-injection detection (report treated strictly as untrusted data)
  const injectionCheck = detectPromptInjectionAttempt(sourceText);
  if (injectionCheck.detected) {
    flags.push({
      severity: 'critical',
      checkType: 'prompt_injection_detected',
      message:
        'Embedded instruction-like text was detected inside the document and ignored. Clinical documents are treated strictly as untrusted data.',
    });
  }

  // Duplicate / double-scanned page detection
  const duplicateBlocks = detectDuplicateParagraphs(sourceText);
  if (duplicateBlocks.length > 0) {
    flags.push({
      severity: 'warning',
      checkType: 'duplicate_or_repeated_content',
      message: `Detected ${duplicateBlocks.length} repeated text block(s) — possibly a duplicate page or accidental double paste. Verify findings are not counted twice.`,
    });
  }

  // Explicit abstention recommendation when source evidence is insufficient or severely unreadable
  const unreadableMarkerCount = (sourceText.match(/\[(?:unreadable|illegible)/gi) || []).length;
  const totalChecked = verifiedFindings.filter((f) => f.status !== 'not_found_in_report').length;
  const unreadableFindingsCount = verifiedFindings.filter((f) => f.status === 'unreadable_ocr').length;

  let abstentionRecommended = false;
  let abstentionReason: string | undefined;

  if (sourceText.trim().length < 30) {
    abstentionRecommended = true;
    abstentionReason =
      'Insufficient readable document text to extract clinical findings reliably. Upload a clearer original report.';
  } else if (
    unreadableMarkerCount >= 3 ||
    (totalChecked > 0 && unreadableFindingsCount / totalChecked >= 0.5)
  ) {
    abstentionRecommended = true;
    abstentionReason =
      'A large portion of this document is marked unreadable/low-clarity OCR. Do not rely on automated interpretation; review the original clear document with your care team.';
  } else if (totalChecked >= 2 && unverifiedQuoteCount / totalChecked > 0.5) {
    abstentionRecommended = true;
    abstentionReason =
      'More than half of the extracted source quotes could not be matched verbatim in the document text. Review the original report directly with your clinician.';
  }

  if (abstentionRecommended && abstentionReason) {
    flags.push({
      severity: 'critical',
      checkType: 'insufficient_evidence_abstention',
      message: abstentionReason,
    });
  }

  const audit: DeterministicVerificationAudit = {
    verifiedAt: new Date().toISOString(),
    totalFindingsChecked: totalChecked,
    verifiedQuoteCount,
    unverifiedQuoteCount,
    numericalFidelityPassed,
    negationPreservationPassed,
    qualifierPreservationPassed,
    safetyGuardrailPassed,
    promptInjectionDetected: injectionCheck.detected,
    duplicateContentDetected: duplicateBlocks.length > 0,
    abstentionRecommended,
    abstentionReason,
    readabilityGradeLevel,
    urgentRedFlagsDetected,
    flags,
  };

  return {
    ...analysis,
    findings: verifiedFindings,
    uncertaintiesAndConflicts: verifiedUncertainties,
    glossaryTerms: mergedGlossary,
    verificationAudit: audit,
    medicalNotice:
      analysis.medicalNotice ||
      'Educational report translation only. Verdant Oncology (cura.) does not diagnose cancer, prescribe or change treatments, or replace your oncology care team.',
  };
}

// 5. CLEARLY LABELED SYNTHETIC DEMO REPORTS (Pre-Verified Examples)

export interface SyntheticDemoReportBundle {
  id: string;
  label: string;
  shortSubtitle: string;
  reportCategoryBadge: DocumentCategory;
  rawText: string;
  preVerifiedAnalysis: EvidenceLinkedReportAnalysis;
}

const RAW_SYNTHETIC_BREAST_EQUIVOCAL = `SYNTHETIC EXAMPLE REPORT — FOR DEMONSTRATION ONLY (NOT A REAL PATIENT)
DOCUMENT TYPE: CORE NEEDLE BIOPSY & IMMUNOHISTOCHEMISTRY (IHC) REPORT
REPORT DATE: 2026-09-14
SPECIMEN: Left breast, 2 o'clock position, 4 cm from nipple — ultrasound-guided core needle biopsy (4 cores).

MICROSCOPIC DIAGNOSIS:
Invasive ductal carcinoma (invasive breast carcinoma of no special type), Nottingham Grade 2 (tubule formation 3, nuclear pleomorphism 2, mitotic count 1; total score 6/9).
Invasive focus spans 14 mm across the submitted core fragments.
Ductal carcinoma in situ (DCIS): Present, intermediate nuclear grade, solid and cribriform patterns.
Lymphovascular invasion (LVI): Not identified in the examined biopsy cores.

IMMUNOHISTOCHEMISTRY (IHC) BIOMARKER PANEL:
- Estrogen Receptor (ER): Positive, 92% of tumor nuclei with strong intensity (Allred score 8/8).
- Progesterone Receptor (PR): Positive, 75% of tumor nuclei with moderate-to-strong intensity (Allred score 7/8).
- HER2 (IHC, 4B5 clone): Score 2+ (Equivocal). Weak-to-moderate complete membrane staining in >10% of tumor cells. Reflex HER2 dual-probe ISH (FISH) testing is pending.
- Ki-67 Proliferation Index: 18%.

NOTE: Pathologic TNM staging (pT/pN), surgical margin status, axillary lymph node evaluation, and systemic staging imaging are not included in this core needle biopsy report.`;

const RAW_SYNTHETIC_COLON_SURGICAL = `SYNTHETIC EXAMPLE REPORT — FOR DEMONSTRATION ONLY (NOT A REAL PATIENT)
DOCUMENT TYPE: SURGICAL PATHOLOGY & PHARMACOGENOMICS ADDENDUM
REPORT DATE: 2026-10-03
SPECIMEN: Right hemicolectomy specimen (cecum and ascending colon, 24 cm total length).

FINAL PATHOLOGIC DIAGNOSIS:
Invasive adenocarcinoma of the ascending colon, moderately differentiated (Grade 2).
Tumor size: 3.4 cm in greatest dimension, invading through the muscularis propria into pericolorectal tissue (pT3).
Surgical resection margins (proximal, distal, and radial): Uninvolved by invasive carcinoma; closest radial margin is 1.4 cm clear (R0).
Regional lymph nodes: 2 of 18 lymph nodes positive for metastatic adenocarcinoma (pN1b).
Lymphovascular invasion: Present (focal).
Perineural invasion: Not identified.

MISMATCH REPAIR (MMR) IHC:
MLH1, MSH2, MSH6, and PMS2: Intact nuclear expression (proficient mismatch repair / pMMR; Microsatellite Stable phenotype expected).

PHARMACOGENOMIC ADDENDUM (BLOOD GERMLINE TEST):
DPYD genotype: c.2846A>T heterozygous (Activity Score 1.5 — Intermediate Metabolizer).

NOTE: Distant metastasis (M) status requires correlation with CT chest/abdomen/pelvis imaging. RAS/BRAF somatic mutation testing is not reported in this document.`;

const RAW_SYNTHETIC_LUNG_NGS = `SYNTHETIC EXAMPLE REPORT — FOR DEMONSTRATION ONLY (NOT A REAL PATIENT)
DOCUMENT TYPE: BIOPSY & MOLECULAR GENOMIC PATHOLOGY REPORT
REPORT DATE: 2026-10-18
SPECIMEN: Right upper lobe (RUL) lung mass, CT-guided core needle biopsy.

HISTOPATHOLOGY & IHC:
Invasive lung adenocarcinoma, predominantly acinar pattern.
TTF-1: Positive. Napsin A: Positive. p40: Negative (supports adenocarcinoma over squamous cell carcinoma).
PD-L1 (22C3 pharmDx): Tumor Proportion Score (TPS) 15%.

NEXT-GENERATION SEQUENCING (NGS) SOMATIC PANEL:
- EGFR: Exon 19 deletion (p.E746_A750del) detected (Variant Allele Frequency 34.2%).
- ALK rearrangement: Not detected.
- ROS1 rearrangement: Not detected.
- KRAS: Wild-type (no mutation detected).
- MET exon 14 skipping: Not detected.

IMAGING CORRELATION NOT INCLUDED: Full brain MRI and whole-body PET-CT staging results are not present in this pathology/molecular report.`;

export const SYNTHETIC_DEMO_REPORTS: SyntheticDemoReportBundle[] = [
  {
    id: 'demo-breast-equivocal-her2',
    label: 'Breast Core Biopsy (Equivocal HER2 2+)',
    shortSubtitle: 'Demonstrates equivocal finding handling, explicit negative LVI, and missing staging awareness',
    reportCategoryBadge: 'Biopsy Report',
    rawText: RAW_SYNTHETIC_BREAST_EQUIVOCAL,
    preVerifiedAnalysis: verifyReportAnalysisAgainstSource({
      analysisMode: 'synthetic_demo',
      documentTitle: 'Synthetic Example: Left Breast Core Needle Biopsy & IHC',
      documentCategory: 'Biopsy Report',
      classificationUncertaintyNote:
        'This document combines core needle biopsy histopathology with an immunohistochemistry (IHC) biomarker panel.',
      documentDateReported: '2026-09-14',
      specimenOrModality: 'Left breast, 2 o’clock position, ultrasound-guided core needle biopsy (4 cores)',
      extractedSourceText: RAW_SYNTHETIC_BREAST_EQUIVOCAL,
      ocrQualityStatus: 'clean_text',
      unreadablePassages: [],
      overviewPlainEnglish:
        'This synthetic core needle biopsy report describes an invasive ductal breast carcinoma (Grade 2) found in a small tissue sample from the left breast. The cells tested strongly positive for estrogen (92%) and progesterone (75%) hormone receptors, while the HER2 stain came back 2+ (equivocal / borderline), meaning a second confirmatory test (FISH/ISH) is still pending before HER2 status can be finalized.',
      whatThisReportDoesNotEstablish:
        'Because this is a needle biopsy of a small area, it does not establish the final overall cancer stage, the full tumor size outside the biopsy cores, whether lymph nodes are involved, or the final HER2 status (pending ISH/FISH).',
      findings: [
        {
          id: 'bf-1',
          category: 'Diagnosis / Impression',
          fieldName: 'Tumor Cell Type & Grade',
          originalExtract: 'Invasive ductal carcinoma, Nottingham Grade 2 (score 6/9); 14 mm focus across cores',
          plainEnglishMeaning:
            'Cancer cells starting in the milk ducts were seen in the biopsy sample. Grade 2 (moderately differentiated) means the cells look somewhat abnormal and divide at an intermediate pace. The sampled portion measures 14 mm across the biopsy cores.',
          status: 'explicitly_stated',
          exactSourceQuote:
            'Invasive ductal carcinoma (invasive breast carcinoma of no special type), Nottingham Grade 2 (tubule formation 3, nuclear pleomorphism 2, mitotic count 1; total score 6/9).',
          sourceSectionOrPage: 'Microscopic Diagnosis',
          whatThisDoesNotEstablish:
            'A biopsy core measurement (14 mm) only reflects the sampled fragments—not necessarily the full size of the tumor in the breast.',
          clinicianQuestions: [
            'How does the 14 mm biopsy finding compare with what was measured on my breast imaging?',
          ],
        },
        {
          id: 'bf-2',
          category: 'Biomarkers & IHC',
          fieldName: 'Estrogen (ER) & Progesterone (PR) Receptors',
          originalExtract: 'ER Positive 92% (Allred 8/8); PR Positive 75% (Allred 7/8)',
          plainEnglishMeaning:
            'A large proportion of the sampled tumor cells carry estrogen (92%) and progesterone (75%) receptors. In plain terms, these cells respond to hormone signals, which is key biological context your oncologist uses when discussing hormone-blocking therapies.',
          status: 'explicitly_stated',
          exactSourceQuote:
            'Estrogen Receptor (ER): Positive, 92% of tumor nuclei with strong intensity (Allred score 8/8).',
          sourceSectionOrPage: 'Immunohistochemistry (IHC) Biomarker Panel',
          whatThisDoesNotEstablish:
            'Hormone receptor positivity alone does not select a specific medication or determine whether chemotherapy is needed.',
          clinicianQuestions: [
            'Given the strong ER (92%) and PR (75%) results, will genomic recurrence testing be considered once all results are complete?',
          ],
        },
        {
          id: 'bf-3',
          category: 'Biomarkers & IHC',
          fieldName: 'HER2 Status (Equivocal — Confirmatory Test Pending)',
          originalExtract: 'HER2 (IHC): Score 2+ (Equivocal); reflex dual-probe ISH (FISH) pending',
          plainEnglishMeaning:
            'The initial HER2 protein stain came back borderline ("2+ equivocal"), which means it is currently uncertain—neither confirmed positive nor confirmed negative. The laboratory is running a confirmatory DNA test (FISH/ISH) to clarify it.',
          status: 'equivocal_uncertain',
          exactSourceQuote:
            'HER2 (IHC, 4B5 clone): Score 2+ (Equivocal). Weak-to-moderate complete membrane staining in >10% of tumor cells. Reflex HER2 dual-probe ISH (FISH) testing is pending.',
          sourceSectionOrPage: 'Immunohistochemistry (IHC) Biomarker Panel',
          whatThisDoesNotEstablish:
            'Final HER2 classification cannot be determined until the pending reflex ISH/FISH test is finalized.',
          clinicianQuestions: [
            'When is the reflex HER2 ISH/FISH result expected, and how could a positive versus negative result shape our next discussion?',
          ],
        },
        {
          id: 'bf-4',
          category: 'Tumor Characteristics & Measurements',
          fieldName: 'Lymphovascular Invasion (LVI)',
          originalExtract: 'Lymphovascular invasion (LVI): Not identified in examined biopsy cores',
          plainEnglishMeaning:
            'No tumor cells were seen inside tiny microscopic blood or lymph vessels within the biopsy tissue that was examined.',
          status: 'explicitly_negative',
          exactSourceQuote: 'Lymphovascular invasion (LVI): Not identified in the examined biopsy cores.',
          sourceSectionOrPage: 'Microscopic Diagnosis',
          whatThisDoesNotEstablish:
            'Because a core biopsy samples only part of the area, final LVI assessment is typically confirmed again if surgery is performed later.',
          clinicianQuestions: [
            'Will lymphovascular invasion be re-evaluated on a full surgical specimen later?',
          ],
        },
        {
          id: 'bf-5',
          category: 'Staging & Margins',
          fieldName: 'Overall Cancer Stage & Lymph Node Status',
          originalExtract: 'Not documented in this core needle biopsy report',
          plainEnglishMeaning:
            'This report does not contain a final cancer stage, surgical margin status, or lymph node biopsy results. The absence of these items here simply means they were outside the scope of this biopsy—not that they are negative or positive.',
          status: 'not_found_in_report',
          exactSourceQuote: '',
          sourceSectionOrPage: 'Not Found in This Report',
          whatThisDoesNotEstablish:
            'Whether nearby lymph nodes or other body sites are involved cannot be known from this document alone.',
          clinicianQuestions: [
            'What imaging or lymph node evaluation is planned to determine the complete clinical stage?',
          ],
        },
      ],
      missingInformation: [
        {
          topic: 'Final HER2 ISH/FISH Result',
          whyItMatters: 'Required to resolve the borderline (2+ equivocal) HER2 immunohistochemistry score.',
          statusNote: 'Explicitly noted as pending in this report.',
        },
        {
          topic: 'Overall Clinical or Pathologic Stage (TNM)',
          whyItMatters: 'Core needle biopsies do not establish complete tumor stage or lymph node status.',
          statusNote: 'Not included in this report.',
        },
        {
          topic: 'Germline Genetic Testing (e.g., BRCA1/2)',
          whyItMatters: 'Evaluated separately via blood/saliva testing when clinically indicated.',
          statusNote: 'Not found in this report.',
        },
      ],
      uncertaintiesAndConflicts: [
        {
          topic: 'HER2 IHC Score 2+ (Equivocal)',
          reason: 'equivocal_finding',
          details:
            'A 2+ IHC result is formally indeterminate under ASCO/CAP guidelines and requires reflex ISH/FISH confirmation before classifying HER2 status.',
          exactSourceQuote:
            'HER2 (IHC, 4B5 clone): Score 2+ (Equivocal). Weak-to-moderate complete membrane staining in >10% of tumor cells. Reflex HER2 dual-probe ISH (FISH) testing is pending.',
        },
      ],
      glossaryTerms: [],
      clinicianQuestions: [
        {
          id: 'bq-1',
          category: 'Biomarker & Molecular Context',
          question: 'When will the pending HER2 ISH/FISH test return, and how does it finalize my receptor profile?',
          groundedReason: 'HER2 IHC was reported as 2+ (equivocal) with reflex ISH pending.',
          relatedSourceQuote: 'HER2 (IHC, 4B5 clone): Score 2+ (Equivocal).',
        },
        {
          id: 'bq-2',
          category: 'Missing or Pending Information',
          question: 'What imaging or lymph node checks are needed before we know the complete clinical stage?',
          groundedReason: 'TNM staging and axillary lymph node status are not included in this biopsy report.',
        },
        {
          id: 'bq-3',
          category: 'Clarifying a Reported Finding',
          question: 'How should I interpret the Ki-67 index of 18% alongside Grade 2 and strong ER/PR positivity?',
          groundedReason: 'The report documents Grade 2, Ki-67 18%, ER 92%, and PR 75%.',
          relatedSourceQuote: 'Ki-67 Proliferation Index: 18%.',
        },
      ],
      medicalNotice:
        'Synthetic demonstration report. Educational explanations only—never a substitute for clinical pathology review or oncology care.',
    }),
  },
  {
    id: 'demo-colon-surgical-dpyd',
    label: 'Colon Surgical Pathology + DPYD Addendum',
    shortSubtitle: 'Demonstrates clean R0 margin, 2/18 lymph nodes, pMMR stability, and DPYD pharmacogenomics',
    reportCategoryBadge: 'Surgical Pathology Report',
    rawText: RAW_SYNTHETIC_COLON_SURGICAL,
    preVerifiedAnalysis: verifyReportAnalysisAgainstSource({
      analysisMode: 'synthetic_demo',
      documentTitle: 'Synthetic Example: Right Hemicolectomy Pathology & DPYD Addendum',
      documentCategory: 'Surgical Pathology Report',
      classificationUncertaintyNote:
        'Combines a surgical pathology report with a germline pharmacogenomics addendum.',
      documentDateReported: '2026-10-03',
      specimenOrModality: 'Right hemicolectomy specimen (cecum and ascending colon, 24 cm total length)',
      extractedSourceText: RAW_SYNTHETIC_COLON_SURGICAL,
      ocrQualityStatus: 'clean_text',
      unreadablePassages: [],
      overviewPlainEnglish:
        'This synthetic surgical pathology report examines a 3.4 cm moderately differentiated (Grade 2) colon adenocarcinoma removed during surgery. All surgical cut edges were clear of tumor cells (closest margin 1.4 cm, R0), while 2 of 18 examined lymph nodes contained cancer cells (pT3 pN1b). Mismatch repair proteins were intact (pMMR), and a blood pharmacogenomic test identified a DPYD c.2846A>T variant that slows how the body processes certain fluoropyrimidine chemotherapies.',
      whatThisReportDoesNotEstablish:
        'This document does not include whole-body CT imaging (M status) or somatic RAS/BRAF molecular testing, both of which clinicians review separately.',
      findings: [
        {
          id: 'cf-1',
          category: 'Staging & Margins',
          fieldName: 'Surgical Resection Margins (Clear / R0)',
          originalExtract: 'Surgical resection margins uninvolved; closest radial margin 1.4 cm clear (R0)',
          plainEnglishMeaning:
            'No cancer cells were seen at any of the cut edges of the removed colon tissue under the microscope, with 1.4 cm of healthy tissue at the closest boundary.',
          status: 'explicitly_negative',
          exactSourceQuote:
            'Surgical resection margins (proximal, distal, and radial): Uninvolved by invasive carcinoma; closest radial margin is 1.4 cm clear (R0).',
          sourceSectionOrPage: 'Final Pathologic Diagnosis',
          whatThisDoesNotEstablish:
            'Clear surgical margins confirm clean local removal, but do not by themselves rule out microscopic spread in lymph nodes or distant organs.',
          clinicianQuestions: [
            'How do the clear 1.4 cm margins factor into my post-surgery follow-up plan?',
          ],
        },
        {
          id: 'cf-2',
          category: 'Lymph Nodes',
          fieldName: 'Regional Lymph Nodes & Tumor Depth (pT3 pN1b)',
          originalExtract: 'Tumor size 3.4 cm (pT3); 2 of 18 lymph nodes positive (pN1b)',
          plainEnglishMeaning:
            'The removed tumor measured 3.4 cm and grew through the outer muscle wall of the colon (pT3). Two out of 18 nearby lymph nodes examined contained cancer cells (pN1b).',
          status: 'explicitly_stated',
          exactSourceQuote: 'Regional lymph nodes: 2 of 18 lymph nodes positive for metastatic adenocarcinoma (pN1b).',
          sourceSectionOrPage: 'Final Pathologic Diagnosis',
          whatThisDoesNotEstablish:
            'Pathologic T and N describe the removed surgical area only; distant organ status (M) requires correlation with imaging scans.',
          clinicianQuestions: [
            'Given pT3 pN1b with 2 of 18 positive nodes, what post-surgery (adjuvant) options should we review together?',
          ],
        },
        {
          id: 'cf-3',
          category: 'Tumor Characteristics & Measurements',
          fieldName: 'Perineural Invasion',
          originalExtract: 'Perineural invasion: Not identified',
          plainEnglishMeaning:
            'Pathologists did not see cancer cells growing along the tiny nerve fibers in the examined tissue.',
          status: 'explicitly_negative',
          exactSourceQuote: 'Perineural invasion: Not identified.',
          sourceSectionOrPage: 'Final Pathologic Diagnosis',
          whatThisDoesNotEstablish:
            'Absence of perineural invasion is one favorable microscopic detail, evaluated alongside focal lymphovascular invasion and nodal status.',
          clinicianQuestions: [],
        },
        {
          id: 'cf-4',
          category: 'Molecular & Pharmacogenomics',
          fieldName: 'DPYD Pharmacogenomic Variant (c.2846A>T)',
          originalExtract: 'DPYD c.2846A>T heterozygous (Activity Score 1.5 — Intermediate Metabolizer)',
          plainEnglishMeaning:
            'This blood test shows your body carries a DPYD genetic variant that breaks down fluoropyrimidine medicines (such as 5-FU or capecitabine) more slowly than average. Sharing this with your oncologist and oncology pharmacist is important so they can review published dosing safety guidelines before starting any fluoropyrimidine regimen.',
          status: 'explicitly_stated',
          exactSourceQuote:
            'DPYD genotype: c.2846A>T heterozygous (Activity Score 1.5 — Intermediate Metabolizer).',
          sourceSectionOrPage: 'Pharmacogenomic Addendum',
          whatThisDoesNotEstablish:
            'This tool cannot prescribe or calculate a medication dose; your oncology team and pharmacist determine exact dosing adjustments.',
          clinicianQuestions: [
            'Has my DPYD c.2846A>T Intermediate Metabolizer result been flagged in the oncology pharmacy system before any chemotherapy starts?',
          ],
        },
        {
          id: 'cf-5',
          category: 'Molecular & Pharmacogenomics',
          fieldName: 'Somatic RAS / BRAF Testing',
          originalExtract: 'Not reported in this document',
          plainEnglishMeaning:
            'This report does not contain KRAS, NRAS, or BRAF gene testing. That means those tests are not documented here—not that they are positive or negative.',
          status: 'not_found_in_report',
          exactSourceQuote: '',
          sourceSectionOrPage: 'Not Found in This Report',
          whatThisDoesNotEstablish: 'Cannot determine whether somatic RAS or BRAF variants are present.',
          clinicianQuestions: [
            'Is additional molecular testing (such as RAS/BRAF or ctDNA) needed for my current stage?',
          ],
        },
      ],
      missingInformation: [
        {
          topic: 'Distant Metastasis (M) Imaging Correlation',
          whyItMatters: 'CT chest/abdomen/pelvis results are needed alongside pT3 pN1b to confirm overall stage.',
          statusNote: 'Not included in this surgical pathology report.',
        },
        {
          topic: 'RAS / BRAF Molecular Panel',
          whyItMatters: 'Sometimes evaluated depending on clinical stage and treatment discussion.',
          statusNote: 'Not reported in this document.',
        },
      ],
      uncertaintiesAndConflicts: [
        {
          topic: 'Focal Lymphovascular Invasion',
          reason: 'incomplete_context',
          details:
            'The report notes "focal" lymphovascular invasion (seen in a limited microscopic area), which clinicians interpret in context with the 2 positive lymph nodes.',
          exactSourceQuote: 'Lymphovascular invasion: Present (focal).',
        },
      ],
      glossaryTerms: [],
      clinicianQuestions: [
        {
          id: 'cq-1',
          category: 'Biomarker & Molecular Context',
          question: 'How will my DPYD c.2846A>T Intermediate Metabolizer result be factored into safe chemotherapy dosing if adjuvant therapy is recommended?',
          groundedReason: 'DPYD c.2846A>T heterozygous (Activity Score 1.5) is explicitly documented in the addendum.',
          relatedSourceQuote: 'DPYD genotype: c.2846A>T heterozygous (Activity Score 1.5 — Intermediate Metabolizer).',
        },
        {
          id: 'cq-2',
          category: 'Missing or Pending Information',
          question: 'Do my CT scans confirm no distant spread (M0) to complete the staging picture with pT3 pN1b?',
          groundedReason: 'Distant metastasis (M) status is not present in this surgical pathology report.',
        },
      ],
      medicalNotice:
        'Synthetic demonstration report. Educational explanations only—never adjust medication dosing without your oncologist and pharmacist.',
    }),
  },
  {
    id: 'demo-lung-egfr-ngs',
    label: 'Lung Biopsy & NGS Molecular Panel (EGFR Exon 19)',
    shortSubtitle: 'Demonstrates somatic EGFR detection, explicit wild-type negatives, and missing staging imaging',
    reportCategoryBadge: 'Molecular / Genomic Pathology Report',
    rawText: RAW_SYNTHETIC_LUNG_NGS,
    preVerifiedAnalysis: verifyReportAnalysisAgainstSource({
      analysisMode: 'synthetic_demo',
      documentTitle: 'Synthetic Example: Lung Core Biopsy & Somatic NGS Panel',
      documentCategory: 'Molecular / Genomic Pathology Report',
      classificationUncertaintyNote:
        'Combines core biopsy histopathology/IHC with a somatic Next-Generation Sequencing (NGS) panel.',
      documentDateReported: '2026-10-18',
      specimenOrModality: 'Right upper lobe (RUL) lung mass, CT-guided core needle biopsy',
      extractedSourceText: RAW_SYNTHETIC_LUNG_NGS,
      ocrQualityStatus: 'clean_text',
      unreadablePassages: [],
      overviewPlainEnglish:
        'This synthetic biopsy and genomic report identifies an invasive lung adenocarcinoma confirmed by TTF-1 and Napsin A staining. DNA sequencing detected a specific EGFR Exon 19 deletion (34.2% variant allele frequency) while explicitly finding no ALK, ROS1, KRAS, or MET exon 14 alterations. Full staging scans (such as PET-CT and brain MRI) are not part of this document.',
      whatThisReportDoesNotEstablish:
        'This document does not establish overall clinical stage (I through IV), lymph node involvement, or whether disease is present outside the right upper lobe.',
      findings: [
        {
          id: 'lf-1',
          category: 'Diagnosis / Impression',
          fieldName: 'Histologic Type (Lung Adenocarcinoma)',
          originalExtract: 'Invasive lung adenocarcinoma, acinar pattern; TTF-1 positive, Napsin A positive, p40 negative',
          plainEnglishMeaning:
            'The biopsy shows adenocarcinoma (a gland-cell lung cancer). The stain pattern (TTF-1 positive, Napsin A positive, p40 negative) helps pathologists distinguish adenocarcinoma from squamous cell lung cancer.',
          status: 'explicitly_stated',
          exactSourceQuote:
            'TTF-1: Positive. Napsin A: Positive. p40: Negative (supports adenocarcinoma over squamous cell carcinoma).',
          sourceSectionOrPage: 'Histopathology & IHC',
          whatThisDoesNotEstablish: 'Histologic subtype alone does not determine stage or overall treatment plan.',
          clinicianQuestions: ['How does this biopsy result align with my chest CT and staging scans?'],
        },
        {
          id: 'lf-2',
          category: 'Molecular & Pharmacogenomics',
          fieldName: 'EGFR Exon 19 Deletion (Somatic)',
          originalExtract: 'EGFR: Exon 19 deletion (p.E746_A750del) detected (VAF 34.2%)',
          plainEnglishMeaning:
            'Sequencing found a specific change in the tumor’s EGFR gene (Exon 19 deletion) at 34.2% variant allele frequency. Oncologists review this finding closely because EGFR-targeted oral therapies are specifically studied for this alteration.',
          status: 'explicitly_stated',
          exactSourceQuote:
            'EGFR: Exon 19 deletion (p.E746_A750del) detected (Variant Allele Frequency 34.2%).',
          sourceSectionOrPage: 'Next-Generation Sequencing (NGS) Somatic Panel',
          whatThisDoesNotEstablish:
            'Detecting a somatic EGFR variant does not by itself determine stage or whether surgery, radiation, or targeted oral therapy is appropriate.',
          clinicianQuestions: [
            'How does the EGFR Exon 19 deletion influence the treatment options we should discuss for my stage?',
          ],
        },
        {
          id: 'lf-3',
          category: 'Molecular & Pharmacogenomics',
          fieldName: 'Other Tested Drivers (ALK, ROS1, KRAS, MET)',
          originalExtract: 'ALK, ROS1, MET exon 14 not detected; KRAS wild-type',
          plainEnglishMeaning:
            'None of the other listed gene changes (ALK, ROS1, KRAS, or MET exon 14) were detected in this sample. "Wild-type" for KRAS means the normal, unmutated sequence was seen.',
          status: 'explicitly_negative',
          exactSourceQuote:
            'ALK rearrangement: Not detected.\n- ROS1 rearrangement: Not detected.\n- KRAS: Wild-type (no mutation detected).',
          sourceSectionOrPage: 'Next-Generation Sequencing (NGS) Somatic Panel',
          whatThisDoesNotEstablish:
            'Negative results only cover the specific genes included on this panel.',
          clinicianQuestions: [],
        },
        {
          id: 'lf-4',
          category: 'Biomarkers & IHC',
          fieldName: 'PD-L1 Expression (TPS 15%)',
          originalExtract: 'PD-L1 (22C3 pharmDx): Tumor Proportion Score (TPS) 15%',
          plainEnglishMeaning:
            'About 15% of the sampled tumor cells showed PD-L1 protein staining. Your oncologist evaluates PD-L1 alongside the EGFR mutation rather than on its own.',
          status: 'explicitly_stated',
          exactSourceQuote: 'PD-L1 (22C3 pharmDx): Tumor Proportion Score (TPS) 15%.',
          sourceSectionOrPage: 'Histopathology & IHC',
          whatThisDoesNotEstablish:
            'PD-L1 expression alone does not determine immunotherapy suitability, especially when an EGFR driver mutation is present.',
          clinicianQuestions: [
            'Since both EGFR Exon 19 deletion and PD-L1 15% are listed, how do those two results interact in our treatment discussion?',
          ],
        },
        {
          id: 'lf-5',
          category: 'Staging & Margins',
          fieldName: 'Whole-Body Staging (PET-CT & Brain MRI)',
          originalExtract: 'Not included in this pathology/molecular report',
          plainEnglishMeaning:
            'This report does not contain staging scan results or an overall stage number. Missing staging here simply means imaging is documented in separate radiology reports.',
          status: 'not_found_in_report',
          exactSourceQuote: '',
          sourceSectionOrPage: 'Not Found in This Report',
          whatThisDoesNotEstablish: 'Cannot determine whether cancer is localized to one lung spot or present elsewhere.',
          clinicianQuestions: [
            'Are PET-CT and brain MRI scans completed or scheduled so we can review my full stage together?',
          ],
        },
      ],
      missingInformation: [
        {
          topic: 'Whole-Body PET-CT and Brain MRI Staging',
          whyItMatters: 'Required to establish complete clinical TNM stage before finalizing any treatment plan.',
          statusNote: 'Explicitly noted as not included in this report.',
        },
        {
          topic: 'Tumor Size and Lymph Node Measurements',
          whyItMatters: 'Usually documented in chest CT / PET-CT radiology reports rather than a core biopsy.',
          statusNote: 'Not found in this report.',
        },
      ],
      uncertaintiesAndConflicts: [],
      glossaryTerms: [],
      clinicianQuestions: [
        {
          id: 'lq-1',
          category: 'Biomarker & Molecular Context',
          question: 'How does the EGFR Exon 19 deletion (34.2% VAF) guide our next steps once staging scans are reviewed?',
          groundedReason: 'EGFR Exon 19 deletion is explicitly detected in the somatic NGS panel.',
          relatedSourceQuote: 'EGFR: Exon 19 deletion (p.E746_A750del) detected (Variant Allele Frequency 34.2%).',
        },
        {
          id: 'lq-2',
          category: 'Missing or Pending Information',
          question: 'What staging scans (such as PET-CT or brain MRI) are needed before deciding on treatment?',
          groundedReason: 'Staging imaging is explicitly absent from this biopsy/molecular report.',
        },
      ],
      medicalNotice:
        'Synthetic demonstration report. Educational explanations only—discuss all biomarker findings with your oncology care team.',
    }),
  },
];
