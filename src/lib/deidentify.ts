/**
 * On-Device De-Identification Scrubber.
 * Runs 100% locally in the browser BEFORE any report text is sent to the server.
 *
 * IMPORTANT: Automated pattern detection is a helpful privacy safeguard, NOT a
 * HIPAA Safe Harbor certification or guarantee. Users should always visually
 * review redacted text before submitting.
 */

export type PiiCategory =
  | 'patient_name'
  | 'dob'
  | 'mrn_id'
  | 'ssn'
  | 'phone'
  | 'email'
  | 'address';

export interface PiiMatchItem {
  id: string;
  category: PiiCategory;
  label: string;
  matchedText: string;
  replacement: string;
  start: number;
  end: number;
}

export interface DeidentificationSummary {
  totalMatches: number;
  countsByCategory: Record<PiiCategory, number>;
  matches: PiiMatchItem[];
  redactedText: string;
}

export const PII_CATEGORY_LABELS: Record<PiiCategory, string> = {
  patient_name: 'Patient / Person Name',
  dob: 'Date of Birth',
  mrn_id: 'MRN / Account / Accession ID',
  ssn: 'Social Security Number',
  phone: 'Phone / Fax Number',
  email: 'Email Address',
  address: 'Street Address / ZIP',
};

const PII_REPLACEMENTS: Record<PiiCategory, string> = {
  patient_name: '[REDACTED_NAME]',
  dob: '[REDACTED_DOB]',
  mrn_id: '[REDACTED_ID]',
  ssn: '[REDACTED_SSN]',
  phone: '[REDACTED_PHONE]',
  email: '[REDACTED_EMAIL]',
  address: '[REDACTED_ADDRESS]',
};

interface DetectionRule {
  category: PiiCategory;
  regex: RegExp;
  /** Optional group index containing only the sensitive value to replace. */
  valueGroup?: number;
}

const DETECTION_RULES: DetectionRule[] = [
  // Labeled Patient Name (preserves label, redacts name)
  {
    category: 'patient_name',
    regex:
      /\b(?:Patient\s+Name|Patient|Pt\.?\s+Name|Full\s+Name|Recipient)\s*:\s*([A-Z][a-zA-Z'’-]+(?:\s+[A-Z]\.?)?(?:\s+[A-Z][a-zA-Z'’-]+){1,3})(?=\s*(?:[,;\n|]|$))/g,
    valueGroup: 1,
  },
  // Labeled Date of Birth (does NOT strip exam/collection/report dates)
  {
    category: 'dob',
    regex:
      /\b(?:DOB|D\.O\.B\.?|Date\s+of\s+Birth|Birth\s+Date|Birthdate)\s*[:#]?\s*(\d{1,4}[\/\-.]\d{1,2}[\/\-.]\d{2,4}|[A-Za-z]{3,9}\s+\d{1,2},?\s+\d{4})/gi,
    valueGroup: 1,
  },
  // Medical Record Number / Account / Accession ID
  {
    category: 'mrn_id',
    regex:
      /\b(?:MRN|Medical\s+Record(?:\s+Number|\s+#)?|Patient\s+ID|Account\s*(?:No\.?|Number|#)|Fin\s*#)\s*[:#]?\s*([A-Z0-9][A-Z0-9\-]{4,20})/gi,
    valueGroup: 1,
  },
  // SSN
  {
    category: 'ssn',
    regex: /\b\d{3}-\d{2}-\d{4}\b/g,
  },
  // Email address
  {
    category: 'email',
    regex: /\b[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}\b/g,
  },
  // US/Intl phone numbers (avoids short clinical numbers/dates)
  {
    category: 'phone',
    regex: /(?<!\d)(?:\+?1[\s.\-]?)?\(?\d{3}\)?[\s.\-]\d{3}[\s.\-]\d{4}(?!\d)/g,
  },
  // Labeled street address
  {
    category: 'address',
    regex:
      /\b(?:Address|Home\s+Address|Street)\s*:\s*([^\n;]{6,90})/gi,
    valueGroup: 1,
  },
  // Explicit street lines like "123 Maple Ave"
  {
    category: 'address',
    regex:
      /\b\d{1,5}\s+[A-Z][a-zA-Z0-9.]*(?:\s+[A-Z][a-zA-Z0-9.]*){0,3}\s+(?:St|Street|Ave|Avenue|Rd|Road|Blvd|Boulevard|Ln|Lane|Dr|Drive|Ct|Court|Way|Pkwy|Parkway)\.?(?:\s*,?\s*(?:Apt|Suite|Ste|Unit|#)\s*[A-Za-z0-9\-]+)?\b/g,
  },
];

function emptyCounts(): Record<PiiCategory, number> {
  return {
    patient_name: 0,
    dob: 0,
    mrn_id: 0,
    ssn: 0,
    phone: 0,
    email: 0,
    address: 0,
  };
}

/**
 * Detects potential identifying information in raw report text and returns
 * a non-overlapping redacted version with category counts.
 */
export function scanAndRedactPII(
  inputText: string,
  enabledCategories: PiiCategory[] = [
    'patient_name',
    'dob',
    'mrn_id',
    'ssn',
    'phone',
    'email',
    'address',
  ]
): DeidentificationSummary {
  const source = typeof inputText === 'string' ? inputText : '';
  const enabledSet = new Set<PiiCategory>(enabledCategories);
  const rawMatches: Omit<PiiMatchItem, 'id'>[] = [];

  for (const rule of DETECTION_RULES) {
    if (!enabledSet.has(rule.category)) continue;
    const regex = new RegExp(rule.regex.source, rule.regex.flags);
    let m: RegExpExecArray | null;
    while ((m = regex.exec(source)) !== null) {
      let start = m.index;
      let matchedText = m[0];

      if (rule.valueGroup && m[rule.valueGroup]) {
        const val = m[rule.valueGroup];
        const relativeIdx = m[0].lastIndexOf(val);
        if (relativeIdx >= 0) {
          start = m.index + relativeIdx;
          matchedText = val;
        }
      }

      const end = start + matchedText.length;
      if (!matchedText.trim() || end <= start) continue;

      // Avoid redacting clearly synthetic demo placeholders like "[REDACTED_NAME]"
      if (/^\[REDACTED_[A-Z]+\]$/.test(matchedText.trim())) continue;

      rawMatches.push({
        category: rule.category,
        label: PII_CATEGORY_LABELS[rule.category],
        matchedText,
        replacement: PII_REPLACEMENTS[rule.category],
        start,
        end,
      });

      // Prevent zero-length loops
      if (m.index === regex.lastIndex) regex.lastIndex++;
    }
  }

  // Sort by start ascending, then longest match first
  rawMatches.sort((a, b) => a.start - b.start || b.end - a.end);

  // Deduplicate / remove overlaps
  const nonOverlapping: PiiMatchItem[] = [];
  let cursor = 0;
  for (const candidate of rawMatches) {
    if (candidate.start < cursor) continue;
    nonOverlapping.push({
      ...candidate,
      id: `pii-${nonOverlapping.length + 1}`,
    });
    cursor = candidate.end;
  }

  const counts = emptyCounts();
  let redacted = '';
  let lastIdx = 0;
  for (const match of nonOverlapping) {
    redacted += source.slice(lastIdx, match.start) + match.replacement;
    lastIdx = match.end;
    counts[match.category] += 1;
  }
  redacted += source.slice(lastIdx);

  return {
    totalMatches: nonOverlapping.length,
    countsByCategory: counts,
    matches: nonOverlapping,
    redactedText: redacted,
  };
}
