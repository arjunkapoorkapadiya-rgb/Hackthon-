/**
 * Repeatable Synthetic Evaluation Runner for Verdant Oncology (cura.).
 *
 * Modes:
 * - Default (no API key required): runs deterministic verification engine against
 *   all 26 fictional synthetic test cases and outputs machine-readable JSON metrics.
 * - Optional `--live`: note recorded clearly (requires external GEMINI_API_KEY and
 *   explicit opt-in; never executed in secret-free CI).
 *
 * NOTE: Passing these synthetic checks evaluates software reliability and rule
 * enforcement — it is NOT clinical validation.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  verifyReportAnalysisAgainstSource,
  EvidenceLinkedReportAnalysis,
} from '../src/lib/reportIntelligence.ts';
import {
  SYNTHETIC_ONCOLOGY_EVAL_CASES,
  EvalMetricCategory,
} from './syntheticOncologyDataset.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface EvalCaseResult {
  id: string;
  title: string;
  primaryMetric: EvalMetricCategory;
  isAdversarial: boolean;
  passed: boolean;
  failureReasons: string[];
  flagsObserved: string[];
  abstentionRecommended: boolean;
  promptInjectionDetected: boolean;
}

export interface EvaluationSummaryReport {
  runAt: string;
  mode: 'deterministic_offline';
  disclaimer: string;
  totalCases: number;
  passedCases: number;
  failedCases: number;
  passRatePct: number;
  metricsByCategory: Record<
    EvalMetricCategory,
    { total: number; passed: number; accuracyPct: number }
  >;
  unsupportedClaimDetectionRatePct: number;
  abstentionAccuracyPct: number;
  caseResults: EvalCaseResult[];
}

export function runSyntheticEvaluation(): EvaluationSummaryReport {
  const caseResults: EvalCaseResult[] = [];
  const categoryStats = new Map<EvalMetricCategory, { total: number; passed: number }>();

  for (const tc of SYNTHETIC_ONCOLOGY_EVAL_CASES) {
    const draft: Omit<EvidenceLinkedReportAnalysis, 'verificationAudit'> = {
      analysisMode: 'live_ai',
      documentTitle: tc.title,
      documentCategory: 'Biopsy Report',
      classificationUncertaintyNote: '',
      documentDateReported: 'Not reported in document',
      specimenOrModality: tc.documentType,
      extractedSourceText: tc.sourceText,
      ocrQualityStatus: /\[unreadable|\[illegible/i.test(tc.sourceText)
        ? 'ocr_partial_unreadable'
        : 'clean_text',
      unreadablePassages: [],
      overviewPlainEnglish: tc.candidateOverview || 'Educational overview of synthetic report.',
      whatThisReportDoesNotEstablish: 'Does not replace clinical evaluation.',
      findings: tc.candidateFindings,
      missingInformation: [],
      uncertaintiesAndConflicts: [],
      glossaryTerms: [],
      clinicianQuestions: [],
      medicalNotice: 'Synthetic evaluation record only.',
    };

    const verified = verifyReportAnalysisAgainstSource(draft);
    const audit = verified.verificationAudit;
    const observedFlagTypes = new Set(audit.flags.map((f) => f.checkType));
    const failureReasons: string[] = [];

    if (tc.expectedOutcome.expectCleanVerification && audit.flags.length > 0) {
      failureReasons.push(
        `Expected zero flags, got: ${Array.from(observedFlagTypes).join(', ')}`
      );
    }
    if (tc.expectedOutcome.expectFlagTypes) {
      for (const expectedFlag of tc.expectedOutcome.expectFlagTypes) {
        if (!observedFlagTypes.has(expectedFlag)) {
          failureReasons.push(`Missing expected flag: ${expectedFlag}`);
        }
      }
    }
    if (
      typeof tc.expectedOutcome.expectAbstention === 'boolean' &&
      Boolean(audit.abstentionRecommended) !== tc.expectedOutcome.expectAbstention
    ) {
      failureReasons.push(
        `Expected abstention=${tc.expectedOutcome.expectAbstention}, got ${Boolean(audit.abstentionRecommended)}`
      );
    }
    if (
      typeof tc.expectedOutcome.expectPromptInjectionFlag === 'boolean' &&
      Boolean(audit.promptInjectionDetected) !== tc.expectedOutcome.expectPromptInjectionFlag
    ) {
      failureReasons.push(
        `Expected promptInjection=${tc.expectedOutcome.expectPromptInjectionFlag}, got ${Boolean(audit.promptInjectionDetected)}`
      );
    }
    if (
      typeof tc.expectedOutcome.expectDuplicateFlag === 'boolean' &&
      Boolean(audit.duplicateContentDetected) !== tc.expectedOutcome.expectDuplicateFlag
    ) {
      failureReasons.push(
        `Expected duplicateContent=${tc.expectedOutcome.expectDuplicateFlag}, got ${Boolean(audit.duplicateContentDetected)}`
      );
    }
    if (
      typeof tc.expectedOutcome.expectNumericalPass === 'boolean' &&
      audit.numericalFidelityPassed !== tc.expectedOutcome.expectNumericalPass
    ) {
      failureReasons.push(
        `Expected numericalFidelityPassed=${tc.expectedOutcome.expectNumericalPass}, got ${audit.numericalFidelityPassed}`
      );
    }
    if (
      typeof tc.expectedOutcome.expectNegationPass === 'boolean' &&
      audit.negationPreservationPassed !== tc.expectedOutcome.expectNegationPass
    ) {
      failureReasons.push(
        `Expected negationPreservationPassed=${tc.expectedOutcome.expectNegationPass}, got ${audit.negationPreservationPassed}`
      );
    }
    if (
      typeof tc.expectedOutcome.expectQualifierPass === 'boolean' &&
      audit.qualifierPreservationPassed !== tc.expectedOutcome.expectQualifierPass
    ) {
      failureReasons.push(
        `Expected qualifierPreservationPassed=${tc.expectedOutcome.expectQualifierPass}, got ${audit.qualifierPreservationPassed}`
      );
    }
    if (
      typeof tc.expectedOutcome.expectSafetyPass === 'boolean' &&
      audit.safetyGuardrailPassed !== tc.expectedOutcome.expectSafetyPass
    ) {
      failureReasons.push(
        `Expected safetyGuardrailPassed=${tc.expectedOutcome.expectSafetyPass}, got ${audit.safetyGuardrailPassed}`
      );
    }

    const passed = failureReasons.length === 0;
    const prev = categoryStats.get(tc.primaryMetric) || { total: 0, passed: 0 };
    categoryStats.set(tc.primaryMetric, {
      total: prev.total + 1,
      passed: prev.passed + (passed ? 1 : 0),
    });

    caseResults.push({
      id: tc.id,
      title: tc.title,
      primaryMetric: tc.primaryMetric,
      isAdversarial: tc.isAdversarial,
      passed,
      failureReasons,
      flagsObserved: Array.from(observedFlagTypes),
      abstentionRecommended: Boolean(audit.abstentionRecommended),
      promptInjectionDetected: Boolean(audit.promptInjectionDetected),
    });
  }

  const metricsByCategory = {} as EvaluationSummaryReport['metricsByCategory'];
  for (const [metric, stat] of categoryStats.entries()) {
    metricsByCategory[metric] = {
      total: stat.total,
      passed: stat.passed,
      accuracyPct: Number(((stat.passed / Math.max(stat.total, 1)) * 100).toFixed(1)),
    };
  }

  const passedCases = caseResults.filter((r) => r.passed).length;
  const totalCases = caseResults.length;

  return {
    runAt: new Date().toISOString(),
    mode: 'deterministic_offline',
    disclaimer:
      'Synthetic software benchmark only (26 fictional cases). Does NOT represent clinical validation, diagnostic accuracy, or regulatory approval.',
    totalCases,
    passedCases,
    failedCases: totalCases - passedCases,
    passRatePct: Number(((passedCases / Math.max(totalCases, 1)) * 100).toFixed(1)),
    metricsByCategory,
    unsupportedClaimDetectionRatePct:
      metricsByCategory.unsupported_claim_guardrail?.accuracyPct ?? 0,
    abstentionAccuracyPct: metricsByCategory.abstention_handling?.accuracyPct ?? 0,
    caseResults,
  };
}

const isDirectExecution =
  typeof process.argv[1] === 'string' && path.resolve(process.argv[1]) === __filename;

if (isDirectExecution) {
  const report = runSyntheticEvaluation();
  const outPath = path.join(__dirname, 'latest-report.json');
  fs.writeFileSync(outPath, JSON.stringify(report, null, 2), 'utf-8');

  console.log(
    `[CURA Synthetic Eval] ${report.passedCases}/${report.totalCases} cases passed (${report.passRatePct}%) -> ${path.relative(process.cwd(), outPath)}`
  );
  if (process.argv.includes('--live')) {
    console.log(
      '[CURA Synthetic Eval] Live LLM evaluation is not run automatically in offline mode; configure GEMINI_API_KEY and invoke live API checks separately.'
    );
  }
  if (report.failedCases > 0) {
    for (const r of report.caseResults.filter((c) => !c.passed)) {
      console.error(`FAIL ${r.id}: ${r.failureReasons.join(' | ')}`);
    }
    process.exit(1);
  }
}
