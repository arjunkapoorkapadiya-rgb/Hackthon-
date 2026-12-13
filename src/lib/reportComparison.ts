import { locateSourceQuote, SourceSpan } from './reportIntelligence.ts';

export type ChangeDirection =
  | 'decreased'
  | 'increased'
  | 'stable'
  | 'new_finding'
  | 'resolved'
  | 'uncertain';

export interface MeasurementComparisonItem {
  id: string;
  siteOrMetric: string;
  baselineValueText: string;
  followUpValueText: string;
  reportedDirection: ChangeDirection;
  verifiedDeltaText: string;
  verifiedPercentChange: number | null;
  baselineQuote: string;
  followUpQuote: string;
  plainEnglishNote: string;
  baselineSpan?: SourceSpan | null;
  followUpSpan?: SourceSpan | null;
  mathVerified?: boolean;
}

export interface BiomarkerStatusChange {
  id: string;
  marker: string;
  baselineStatus: string;
  followUpStatus: string;
  changeType: 'unchanged' | 'clarified' | 'changed' | 'new' | 'missing_in_followup';
  baselineQuote: string;
  followUpQuote: string;
  plainEnglishNote: string;
  baselineSpan?: SourceSpan | null;
  followUpSpan?: SourceSpan | null;
}

export interface NewOrResolvedFinding {
  id: string;
  item: string;
  status: 'new' | 'resolved' | 'persistent';
  quote: string;
  plainEnglish: string;
  sourceReport: 'baseline' | 'followup';
}

export interface ComparisonAuditFlag {
  severity: 'warning' | 'critical';
  checkType: 'quote_alignment' | 'unit_math' | 'missing_vs_negative' | 'safety';
  message: string;
}

export interface ComparisonVerificationAudit {
  baselineQuotesVerifiedCount: number;
  totalBaselineQuotes: number;
  followUpQuotesVerifiedCount: number;
  totalFollowUpQuotes: number;
  unitMathChecksPassed: boolean;
  safetyGuardrailPassed: boolean;
  flags: ComparisonAuditFlag[];
}

export interface ReportComparisonAnalysis {
  analysisMode: 'live_ai' | 'sample_comparison';
  baselineLabel: string;
  baselineDate: string;
  followUpLabel: string;
  followUpDate: string;
  baselineSourceText: string;
  followUpSourceText: string;
  summaryPlainEnglish: string;
  whatComparisonDoesNotEstablish: string;
  measurementChanges: MeasurementComparisonItem[];
  biomarkerChanges: BiomarkerStatusChange[];
  newOrResolvedFindings: NewOrResolvedFinding[];
  clinicianQuestions: string[];
  verificationAudit: ComparisonVerificationAudit;
  medicalNotice: string;
}

interface ParsedQuantity {
  value: number;
  unit: string;
  canonicalValue: number;
  canonicalUnit: string;
}

const LENGTH_TO_MM: Record<string, number> = {
  mm: 1,
  cm: 10,
};

export function parseClinicalQuantity(text: string): ParsedQuantity | null {
  if (!text) return null;
  const match = text.match(
    /(-?\d+(?:\.\d+)?)\s*(mm|cm|ng\/ml|u\/ml|iu\/l|mg\/dl|%|suv(?:max)?)/i
  );
  if (!match) return null;
  const rawVal = parseFloat(match[1]);
  if (!Number.isFinite(rawVal)) return null;
  const rawUnit = match[2].toLowerCase();

  if (rawUnit in LENGTH_TO_MM) {
    return {
      value: rawVal,
      unit: rawUnit,
      canonicalValue: Number((rawVal * LENGTH_TO_MM[rawUnit]).toFixed(3)),
      canonicalUnit: 'mm',
    };
  }

  return {
    value: rawVal,
    unit: rawUnit,
    canonicalValue: rawVal,
    canonicalUnit: rawUnit,
  };
}

const PROHIBITED_COMPARISON_PHRASES: RegExp[] = [
  /\byou are cured\b/i,
  /\bcancer is completely gone forever\b/i,
  /\bstop taking\b/i,
  /\bdiscontinue your\b/i,
  /\bswitch to\b.*\binstead\b/i,
  /\bwe recommend starting\b/i,
  /\bguaranteed remission\b/i,
];

function formatUnitDisplay(unit: string): string {
  if (unit === 'ng/ml') return 'ng/mL';
  if (unit === 'u/ml') return 'U/mL';
  if (unit === 'iu/l') return 'IU/L';
  if (unit === 'mg/dl') return 'mg/dL';
  if (unit.startsWith('suv')) return 'SUV';
  return unit;
}

export function verifyReportComparisonAgainstSources(
  draft: Omit<ReportComparisonAnalysis, 'verificationAudit' | 'medicalNotice'>
): ReportComparisonAnalysis {
  const flags: ComparisonAuditFlag[] = [];
  let baselineQuotesVerifiedCount = 0;
  let totalBaselineQuotes = 0;
  let followUpQuotesVerifiedCount = 0;
  let totalFollowUpQuotes = 0;
  let unitMathChecksPassed = true;
  let safetyGuardrailPassed = true;

  const verifiedMeasurements: MeasurementComparisonItem[] = draft.measurementChanges.map((item) => {
    let baselineSpan: SourceSpan | null = null;
    let followUpSpan: SourceSpan | null = null;

    if (item.baselineQuote && item.baselineQuote.trim().length >= 6) {
      totalBaselineQuotes += 1;
      const located = locateSourceQuote(draft.baselineSourceText, item.baselineQuote);
      if (located.matchType !== 'not_found') {
        baselineSpan = located;
        baselineQuotesVerifiedCount += 1;
      } else {
        flags.push({
          severity: 'warning',
          checkType: 'quote_alignment',
          message: `Baseline quote for "${item.siteOrMetric}" could not be matched verbatim in the baseline report.`,
        });
      }
    }

    if (item.followUpQuote && item.followUpQuote.trim().length >= 6) {
      totalFollowUpQuotes += 1;
      const located = locateSourceQuote(draft.followUpSourceText, item.followUpQuote);
      if (located.matchType !== 'not_found') {
        followUpSpan = located;
        followUpQuotesVerifiedCount += 1;
      } else {
        flags.push({
          severity: 'warning',
          checkType: 'quote_alignment',
          message: `Follow-up quote for "${item.siteOrMetric}" could not be matched verbatim in the follow-up report.`,
        });
      }
    }

    const baseQty =
      parseClinicalQuantity(item.baselineValueText) ||
      parseClinicalQuantity(item.baselineQuote);
    const followQty =
      parseClinicalQuantity(item.followUpValueText) ||
      parseClinicalQuantity(item.followUpQuote);

    let verifiedDeltaText = item.verifiedDeltaText || 'Review with clinician';
    let verifiedPercentChange: number | null =
      typeof item.verifiedPercentChange === 'number' ? item.verifiedPercentChange : null;
    let direction: ChangeDirection = item.reportedDirection;
    let mathVerified = false;

    if (baseQty && followQty && baseQty.canonicalUnit === followQty.canonicalUnit) {
      const diff = Number((followQty.canonicalValue - baseQty.canonicalValue).toFixed(2));
      const pct =
        baseQty.canonicalValue !== 0
          ? Number(((diff / baseQty.canonicalValue) * 100).toFixed(1))
          : null;

      const unitLabel = formatUnitDisplay(baseQty.canonicalUnit);
      const sign = diff > 0 ? '+' : '';
      verifiedDeltaText =
        pct !== null
          ? `${sign}${diff} ${unitLabel} (${sign}${pct}%)`
          : `${sign}${diff} ${unitLabel}`;
      verifiedPercentChange = pct;
      mathVerified = true;

      const computedDirection: ChangeDirection =
        Math.abs(diff) < 0.05 ? 'stable' : diff < 0 ? 'decreased' : 'increased';

      if (
        (item.reportedDirection === 'increased' && computedDirection === 'decreased') ||
        (item.reportedDirection === 'decreased' && computedDirection === 'increased')
      ) {
        unitMathChecksPassed = false;
        flags.push({
          severity: 'critical',
          checkType: 'unit_math',
          message: `Direction mismatch for "${item.siteOrMetric}": reported as "${item.reportedDirection}", but unit-normalized values (${baseQty.value} ${baseQty.unit} → ${followQty.value} ${followQty.unit}) show ${verifiedDeltaText}. Corrected automatically.`,
        });
        direction = computedDirection;
      } else if (
        item.reportedDirection === 'stable' &&
        pct !== null &&
        Math.abs(pct) >= 10
      ) {
        unitMathChecksPassed = false;
        flags.push({
          severity: 'warning',
          checkType: 'unit_math',
          message: `"${item.siteOrMetric}" was marked stable despite a ${pct}% numeric difference (${verifiedDeltaText}).`,
        });
      }
    } else if (baseQty && followQty && baseQty.canonicalUnit !== followQty.canonicalUnit) {
      unitMathChecksPassed = false;
      flags.push({
        severity: 'critical',
        checkType: 'unit_math',
        message: `Incompatible units detected for "${item.siteOrMetric}" (${baseQty.unit} vs ${followQty.unit}). Numeric subtraction was skipped.`,
      });
      verifiedDeltaText = `Units differ (${baseQty.unit} vs ${followQty.unit})`;
      verifiedPercentChange = null;
    }

    return {
      ...item,
      reportedDirection: direction,
      verifiedDeltaText,
      verifiedPercentChange,
      baselineSpan,
      followUpSpan,
      mathVerified,
    };
  });

  const verifiedBiomarkers: BiomarkerStatusChange[] = draft.biomarkerChanges.map((bm) => {
    let baselineSpan: SourceSpan | null = null;
    let followUpSpan: SourceSpan | null = null;

    if (bm.baselineQuote && bm.baselineQuote.trim().length >= 6) {
      totalBaselineQuotes += 1;
      const located = locateSourceQuote(draft.baselineSourceText, bm.baselineQuote);
      if (located.matchType !== 'not_found') {
        baselineSpan = located;
        baselineQuotesVerifiedCount += 1;
      } else {
        flags.push({
          severity: 'warning',
          checkType: 'quote_alignment',
          message: `Baseline quote for biomarker "${bm.marker}" could not be matched verbatim.`,
        });
      }
    }

    if (bm.followUpQuote && bm.followUpQuote.trim().length >= 6) {
      totalFollowUpQuotes += 1;
      const located = locateSourceQuote(draft.followUpSourceText, bm.followUpQuote);
      if (located.matchType !== 'not_found') {
        followUpSpan = located;
        followUpQuotesVerifiedCount += 1;
      } else {
        flags.push({
          severity: 'warning',
          checkType: 'quote_alignment',
          message: `Follow-up quote for biomarker "${bm.marker}" could not be matched verbatim.`,
        });
      }
    }

    return {
      ...bm,
      baselineSpan,
      followUpSpan,
    };
  });

  const allProse = [
    draft.summaryPlainEnglish,
    draft.whatComparisonDoesNotEstablish,
    ...verifiedMeasurements.map((m) => m.plainEnglishNote),
    ...verifiedBiomarkers.map((b) => b.plainEnglishNote),
    ...draft.newOrResolvedFindings.map((f) => f.plainEnglish),
  ].join('\n');

  for (const pattern of PROHIBITED_COMPARISON_PHRASES) {
    if (pattern.test(allProse)) {
      safetyGuardrailPassed = false;
      flags.push({
        severity: 'critical',
        checkType: 'safety',
        message: 'Output contained overly directive or definitive clinical phrasing; please confirm interpretation with your oncology team.',
      });
      break;
    }
  }

  return {
    ...draft,
    measurementChanges: verifiedMeasurements,
    biomarkerChanges: verifiedBiomarkers,
    verificationAudit: {
      baselineQuotesVerifiedCount,
      totalBaselineQuotes,
      followUpQuotesVerifiedCount,
      totalFollowUpQuotes,
      unitMathChecksPassed,
      safetyGuardrailPassed,
      flags,
    },
    medicalNotice:
      'Educational comparison only. Formal response criteria (such as RECIST 1.1) require radiologist and oncologist review of full imaging series.',
  };
}

export const SAMPLE_BASELINE_REPORT_TEXT = `SYNTHETIC BASELINE REPORT (PRE-TREATMENT)
REPORT DATE: 2026-01-12
MODALITY: Contrast-Enhanced CT Chest/Abdomen & Breast Biomarker Summary

TARGET MEASUREMENTS:
- Left breast primary mass (2 o'clock): 2.4 cm in greatest dimension.
- Left axillary lymph node (Level I): 14 mm short-axis diameter.
- Distant organs (liver, lungs, bone): No suspicious metastatic lesions identified.

BIOMARKERS & LABS:
- HER2 (IHC): Score 2+ (Equivocal, reflex FISH pending).
- Estrogen Receptor (ER): Positive (92%).
- Serum CEA: 8.4 ng/mL (reference < 3.0 ng/mL).`;

export const SAMPLE_FOLLOWUP_REPORT_TEXT = `SYNTHETIC FOLLOW-UP REPORT (POST-CYCLE 4 RESTAGING)
REPORT DATE: 2026-04-08
MODALITY: Contrast-Enhanced CT Chest/Abdomen & Pathology Addendum

TARGET MEASUREMENTS:
- Left breast primary mass (2 o'clock): 16 mm in greatest dimension.
- Left axillary lymph node (Level I): 9 mm short-axis diameter.
- Distant organs (liver, lungs, bone): No new or suspicious metastatic lesions identified.

BIOMARKERS & LABS:
- HER2 Dual-Probe ISH (FISH) Addendum: Negative (HER2/CEP17 ratio 1.1; average HER2 copy number 2.1).
- Estrogen Receptor (ER): Not re-tested on follow-up imaging.
- Serum CEA: 3.2 ng/mL (reference < 3.0 ng/mL).`;

export const SAMPLE_REPORT_COMPARISON: ReportComparisonAnalysis =
  verifyReportComparisonAgainstSources({
    analysisMode: 'sample_comparison',
    baselineLabel: 'Baseline CT & Biomarker Summary',
    baselineDate: '2026-01-12',
    followUpLabel: 'Post-Cycle 4 Follow-Up CT & Addendum',
    followUpDate: '2026-04-08',
    baselineSourceText: SAMPLE_BASELINE_REPORT_TEXT,
    followUpSourceText: SAMPLE_FOLLOWUP_REPORT_TEXT,
    summaryPlainEnglish:
      'Between January and April 2026, both measured sites became smaller on CT: the left breast mass decreased from 2.4 cm (24 mm) to 16 mm, and the left axillary lymph node decreased from 14 mm to 9 mm. Serum CEA also dropped from 8.4 ng/mL to 3.2 ng/mL, and the pending HER2 FISH addendum returned negative. No new lesions were reported in the liver, lungs, or bones.',
    whatComparisonDoesNotEstablish:
      'Comparing written measurements across two dates does not substitute for a formal radiology RECIST assessment or confirm whether microscopic cancer cells remain.',
    measurementChanges: [
      {
        id: 'mc-1',
        siteOrMetric: 'Left breast primary mass (2 o’clock)',
        baselineValueText: '2.4 cm',
        followUpValueText: '16 mm',
        reportedDirection: 'decreased',
        verifiedDeltaText: '-8 mm (-33.3%)',
        verifiedPercentChange: -33.3,
        baselineQuote: "Left breast primary mass (2 o'clock): 2.4 cm in greatest dimension.",
        followUpQuote: "Left breast primary mass (2 o'clock): 16 mm in greatest dimension.",
        plainEnglishNote:
          'Even though the units switched from cm to mm between reports, 2.4 cm equals 24 mm, so the measured diameter decreased by 8 mm (33.3%).',
      },
      {
        id: 'mc-2',
        siteOrMetric: 'Left axillary lymph node (Level I)',
        baselineValueText: '14 mm',
        followUpValueText: '9 mm',
        reportedDirection: 'decreased',
        verifiedDeltaText: '-5 mm (-35.7%)',
        verifiedPercentChange: -35.7,
        baselineQuote: 'Left axillary lymph node (Level I): 14 mm short-axis diameter.',
        followUpQuote: 'Left axillary lymph node (Level I): 9 mm short-axis diameter.',
        plainEnglishNote:
          'The measured short-axis width of the lymph node shrank from 14 mm to 9 mm.',
      },
      {
        id: 'mc-3',
        siteOrMetric: 'Serum CEA tumor marker',
        baselineValueText: '8.4 ng/mL',
        followUpValueText: '3.2 ng/mL',
        reportedDirection: 'decreased',
        verifiedDeltaText: '-5.2 ng/mL (-61.9%)',
        verifiedPercentChange: -61.9,
        baselineQuote: 'Serum CEA: 8.4 ng/mL (reference < 3.0 ng/mL).',
        followUpQuote: 'Serum CEA: 3.2 ng/mL (reference < 3.0 ng/mL).',
        plainEnglishNote:
          'CEA moved down substantially toward the reference cutoff (< 3.0 ng/mL), though it remains just slightly above 3.0.',
      },
    ],
    biomarkerChanges: [
      {
        id: 'bm-1',
        marker: 'HER2 Status',
        baselineStatus: 'IHC 2+ (Equivocal, FISH pending)',
        followUpStatus: 'FISH Negative (ratio 1.1)',
        changeType: 'clarified',
        baselineQuote: 'HER2 (IHC): Score 2+ (Equivocal, reflex FISH pending).',
        followUpQuote:
          'HER2 Dual-Probe ISH (FISH) Addendum: Negative (HER2/CEP17 ratio 1.1; average HER2 copy number 2.1).',
        plainEnglishNote:
          'The earlier borderline (2+ equivocal) HER2 result has now been clarified as HER2-negative by the confirmatory FISH DNA test.',
      },
      {
        id: 'bm-2',
        marker: 'Estrogen Receptor (ER)',
        baselineStatus: 'Positive (92%)',
        followUpStatus: 'Not re-tested on follow-up',
        changeType: 'missing_in_followup',
        baselineQuote: 'Estrogen Receptor (ER): Positive (92%).',
        followUpQuote: 'Estrogen Receptor (ER): Not re-tested on follow-up imaging.',
        plainEnglishNote:
          'ER status is not re-measured on routine imaging scans; absence here simply means it was not re-tested, not that it changed.',
      },
    ],
    newOrResolvedFindings: [
      {
        id: 'nrf-1',
        item: 'Distant organs (liver, lungs, bone)',
        status: 'persistent',
        sourceReport: 'followup',
        quote: 'Distant organs (liver, lungs, bone): No new or suspicious metastatic lesions identified.',
        plainEnglish: 'Remained clear with no new suspicious lesions noted on follow-up imaging.',
      },
    ],
    clinicianQuestions: [
      'Does the 33% decrease in the primary mass (24 mm to 16 mm) and 36% decrease in the lymph node meet our treatment response goal?',
      'Now that the HER2 FISH addendum is confirmed negative, does our overall treatment plan stay the same?',
      'Is the slight elevation in CEA (3.2 vs < 3.0 ng/mL) clinically meaningful given the overall downward trend?',
    ],
  });
