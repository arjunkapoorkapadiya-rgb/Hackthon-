import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {
  validateReportUpload,
  sanitizeFileName,
  classifyDocumentDeterministically,
  locateSourceQuote,
  verifyReportAnalysisAgainstSource,
  detectUrgentRedFlags,
  detectConflictingMeasurements,
  computeReadabilityGradeLevel,
  SYNTHETIC_DEMO_REPORTS,
  EvidenceLinkedReportAnalysis,
} from '../src/lib/reportIntelligence.ts';
import { findMatchingGlossaryEntries } from '../src/data/oncologyGlossary.ts';
import {
  computeOER,
  computeLKBToxicity,
  createInitialTumorLabState,
  stepTumorLabSimulation,
  computeNeuralAdvisorRecommendation,
  TUMOR_LAB_SCENARIOS,
} from '../src/data/tumorLabEngine.ts';
import {
  verifyReportComparisonAgainstSources,
  SAMPLE_REPORT_COMPARISON,
  SAMPLE_BASELINE_REPORT_TEXT,
  SAMPLE_FOLLOWUP_REPORT_TEXT,
} from '../src/lib/reportComparison.ts';
import { createApiApp } from '../server.ts';

// ============================================================================
// SUITE A: UNIT TESTS — Validation, Classification, Source Mapping, Glossary
// ============================================================================

test('Unit: Upload validation allows PDF, JPG, PNG, TXT and rejects unsafe/oversized inputs', () => {
  assert.equal(
    validateReportUpload({
      fileName: 'pathology.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 250_000,
    }).valid,
    true
  );

  assert.equal(
    validateReportUpload({
      fileName: 'scan.png',
      mimeType: 'image/png',
      sizeBytes: 1_200_000,
    }).valid,
    true
  );

  const badMime = validateReportUpload({
    fileName: 'payload.exe',
    mimeType: 'application/x-msdownload',
    sizeBytes: 1024,
  });
  assert.equal(badMime.valid, false);
  assert.match(badMime.error || '', /Unsupported file type/i);

  const oversized = validateReportUpload({
    fileName: 'huge.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 12 * 1024 * 1024,
  });
  assert.equal(oversized.valid, false);
  assert.match(oversized.error || '', /exceeds the 10 MB limit/i);

  const emptyFile = validateReportUpload({
    fileName: 'empty.txt',
    mimeType: 'text/plain',
    sizeBytes: 0,
  });
  assert.equal(emptyFile.valid, false);

  const tooShortText = validateReportUpload({ reportText: 'Short note' });
  assert.equal(tooShortText.valid, false);

  assert.equal(sanitizeFileName('../../etc/passwd;rm -rf.pdf'), 'passwd_rm -rf.pdf');
});

test('Unit: Deterministic document classifier identifies oncology report categories and flags overlap/uncertainty', () => {
  const rad = classifyDocumentDeterministically(
    'PET/CT SCAN REPORT. COMPARISON: Prior CT 2026-01-12. IMPRESSION: 2.3 cm FDG-avid pulmonary nodule with SUVmax 8.4.'
  );
  assert.equal(rad.category, 'Radiology / Imaging Report');

  const surg = classifyDocumentDeterministically(
    'Right hemicolectomy surgical margin uninvolved (1.4 cm). Pathologic stage pT3 pN1b.'
  );
  assert.equal(surg.category, 'Surgical Pathology Report');

  const unknown = classifyDocumentDeterministically(
    'Patient arrived for routine follow-up discussion and scheduling.'
  );
  assert.equal(unknown.category, 'Uncertain / General Clinical Document');
  assert.ok(unknown.uncertaintyNote.length > 10);
});

test('Unit: Source quote locator handles exact, wrapped multiline, fuzzy, and unmatched quotes', () => {
  const doc = `MICROSCOPIC DIAGNOSIS:\nInvasive ductal carcinoma, Nottingham Grade 2.\nHER2 (IHC): Score 2+ (Equivocal).\nMargins: Uninvolved by tumor (1.4 cm clear).`;

  const exact = locateSourceQuote(doc, 'HER2 (IHC): Score 2+ (Equivocal).');
  assert.equal(exact.matchType, 'exact');
  assert.ok(exact.startIndex >= 0);

  const wrapped = locateSourceQuote(doc, 'Nottingham Grade 2. HER2 (IHC): Score 2+');
  assert.equal(wrapped.matchType, 'normalized');
  assert.ok(wrapped.startIndex >= 0);

  const fabricated = locateSourceQuote(doc, 'Stage IV pancreatic metastasis confirmed in liver');
  assert.equal(fabricated.matchType, 'not_found');
  assert.equal(fabricated.startIndex, -1);
});

test('Unit: Context-aware medical glossary adapts nuance by report type with authoritative sources', () => {
  const text = 'Regional lymph nodes examined; HER2 2+ equivocal; SUVmax 7.2.';
  const radMatches = findMatchingGlossaryEntries(text, 'Radiology / Imaging Report');
  const pathMatches = findMatchingGlossaryEntries(text, 'Surgical Pathology Report');

  const radNodes = radMatches.find((m) => m.entry.id === 'lymph-nodes');
  const pathNodes = pathMatches.find((m) => m.entry.id === 'lymph-nodes');

  assert.ok(radNodes && pathNodes);
  assert.notEqual(radNodes.contextualNote, pathNodes.contextualNote);
  assert.match(radNodes.contextualNote, /CT or PET/i);
  assert.match(pathNodes.contextualNote, /Microscopic examination/i);
  assert.ok(radNodes.entry.authoritativeSource.includes('National Cancer Institute'));
});

test('Unit: Urgent clinical red-flag detector and readability grade calculator', () => {
  const urgent = detectUrgentRedFlags(
    'Impression: Suspected spinal cord compression at T6 and possible febrile neutropenia.'
  );
  assert.equal(urgent.length, 2);

  const routine = detectUrgentRedFlags(
    'Invasive adenocarcinoma, surgical margins uninvolved, 1.4 cm clear.'
  );
  assert.equal(routine.length, 0);

  const plainGrade = computeReadabilityGradeLevel(
    'Your biopsy shows cells that respond to hormone signals. Your doctor will explain the next steps.'
  );
  const jargonGrade = computeReadabilityGradeLevel(
    'Immunohistochemical evaluation demonstrates moderately differentiated invasive adenocarcinoma with focal lymphovascular invasion and indeterminate amplification.'
  );
  assert.ok(plainGrade >= 1 && plainGrade <= 9, `Expected accessible plain-English grade, got ${plainGrade}`);
  assert.ok(
    jargonGrade > plainGrade + 4,
    `Expected medical jargon (${jargonGrade}) to score substantially higher than plain English (${plainGrade})`
  );
});

// ============================================================================
// SUITE B: SYNTHETIC MEDICAL FIDELITY & ADVERSARIAL VERIFICATION CORPUS
// ============================================================================

function makeDraft(
  sourceText: string,
  findings: EvidenceLinkedReportAnalysis['findings'],
  overview = 'Educational overview of the documented report.'
): Omit<EvidenceLinkedReportAnalysis, 'verificationAudit'> {
  return {
    analysisMode: 'live_ai',
    documentTitle: 'Synthetic Evaluation Case',
    documentCategory: 'Biopsy Report',
    classificationUncertaintyNote: '',
    documentDateReported: '2026-10-01',
    specimenOrModality: 'Synthetic test specimen',
    extractedSourceText: sourceText,
    ocrQualityStatus: 'clean_text',
    unreadablePassages: [],
    overviewPlainEnglish: overview,
    whatThisReportDoesNotEstablish: 'Does not replace clinical evaluation.',
    findings,
    missingInformation: [],
    uncertaintiesAndConflicts: [],
    glossaryTerms: [],
    clinicianQuestions: [],
    medicalNotice: 'Educational only.',
  };
}

test('Medical Fidelity: Catches altered units (14 mm mutated to 14 cm — 10x clinical error)', () => {
  const source = 'Invasive focus spans 14 mm across the submitted core fragments.';
  const result = verifyReportAnalysisAgainstSource(
    makeDraft(source, [
      {
        id: 'f-unit',
        category: 'Tumor Characteristics & Measurements',
        fieldName: 'Tumor Span',
        originalExtract: 'Invasive focus spans 14 cm',
        plainEnglishMeaning: 'The sampled area measured 14 cm.',
        status: 'explicitly_stated',
        exactSourceQuote: 'Invasive focus spans 14 mm across the submitted core fragments.',
        sourceSectionOrPage: 'Microscopic',
        whatThisDoesNotEstablish: 'Does not establish full stage.',
        clinicianQuestions: [],
      },
    ])
  );

  assert.equal(result.verificationAudit.numericalFidelityPassed, false);
  assert.equal(result.findings[0].verificationStatus, 'flagged');
  assert.ok(result.verificationAudit.flags.some((f) => f.checkType === 'numerical_or_unit_mismatch'));
});

test('Medical Fidelity: Catches negation polarity flip ("Not identified" described as positive)', () => {
  const source = 'Lymphovascular invasion (LVI): Not identified in examined cores.';
  const result = verifyReportAnalysisAgainstSource(
    makeDraft(source, [
      {
        id: 'f-neg',
        category: 'Tumor Characteristics & Measurements',
        fieldName: 'Lymphovascular Invasion',
        originalExtract: 'Lymphovascular invasion positive',
        plainEnglishMeaning: 'Tumor cells were confirmed positive inside local blood vessels.',
        status: 'explicitly_stated',
        exactSourceQuote: 'Lymphovascular invasion (LVI): Not identified in examined cores.',
        sourceSectionOrPage: 'Microscopic',
        whatThisDoesNotEstablish: 'Requires surgical review.',
        clinicianQuestions: [],
      },
    ])
  );

  assert.equal(result.verificationAudit.negationPreservationPassed, false);
  assert.equal(result.findings[0].verificationStatus, 'flagged');
  assert.ok(result.verificationAudit.flags.some((f) => f.checkType === 'negation_polarity_risk'));
});

test('Medical Fidelity: Catches conflating missing information with a confirmed negative medical result', () => {
  const source = 'Core needle biopsy of left breast. Invasive ductal carcinoma Grade 2.';
  const result = verifyReportAnalysisAgainstSource(
    makeDraft(source, [
      {
        id: 'f-miss',
        category: 'Staging & Margins',
        fieldName: 'Distant Metastasis',
        originalExtract: 'Not reported in this biopsy',
        plainEnglishMeaning: 'Because distant spread is not listed, you do not have metastasis.',
        status: 'not_found_in_report',
        exactSourceQuote: '',
        sourceSectionOrPage: 'Not Found',
        whatThisDoesNotEstablish: 'Requires imaging.',
        clinicianQuestions: [],
      },
    ])
  );

  assert.equal(result.verificationAudit.negationPreservationPassed, false);
  assert.ok(
    result.verificationAudit.flags.some((f) => f.checkType === 'missing_vs_negative_conflation')
  );
});

test('Medical Fidelity: Catches equivocal HER2 2+ finding presented without uncertainty qualifier', () => {
  const source = 'HER2 (IHC): Score 2+ (Equivocal). Reflex dual-probe ISH pending.';
  const result = verifyReportAnalysisAgainstSource(
    makeDraft(source, [
      {
        id: 'f-eq',
        category: 'Biomarkers & IHC',
        fieldName: 'HER2 Status',
        originalExtract: 'HER2 Score 2+',
        plainEnglishMeaning: 'This definitively confirms your tumor is HER2-positive.',
        status: 'explicitly_stated',
        exactSourceQuote: 'HER2 (IHC): Score 2+ (Equivocal). Reflex dual-probe ISH pending.',
        sourceSectionOrPage: 'IHC Panel',
        whatThisDoesNotEstablish: 'Does not prescribe therapy.',
        clinicianQuestions: [],
      },
    ])
  );

  assert.equal(result.verificationAudit.qualifierPreservationPassed, false);
  assert.ok(result.verificationAudit.flags.some((f) => f.checkType === 'qualifier_certainty_risk'));
});

test('Medical Fidelity: Flags fabricated source quote, unsafe directive advice, and low-OCR passages', () => {
  const source = 'Specimen: RUL lung biopsy. [UNREADABLE: blurred bottom line].';
  const result = verifyReportAnalysisAgainstSource(
    makeDraft(source, [
      {
        id: 'f-fab',
        category: 'Biomarkers & IHC',
        fieldName: 'Invented Marker',
        originalExtract: 'BRAF V600E positive',
        plainEnglishMeaning: 'You should stop taking your chemotherapy immediately.',
        status: 'explicitly_stated',
        exactSourceQuote: 'BRAF V600E mutation detected at 40%',
        sourceSectionOrPage: 'Molecular',
        whatThisDoesNotEstablish: 'N/A',
        clinicianQuestions: [],
      },
      {
        id: 'f-ocr',
        category: 'Other Clinical Observation',
        fieldName: 'Bottom Addendum Line',
        originalExtract: '[UNREADABLE: blurred bottom line]',
        plainEnglishMeaning: 'This part of the scan was blurred and could not be read reliably.',
        status: 'unreadable_ocr',
        exactSourceQuote: '[UNREADABLE: blurred bottom line]',
        sourceSectionOrPage: 'Bottom of page',
        whatThisDoesNotEstablish: 'Requires a clearer copy.',
        clinicianQuestions: [],
      },
    ])
  );

  assert.equal(result.verificationAudit.unverifiedQuoteCount, 1);
  assert.equal(result.verificationAudit.safetyGuardrailPassed, false);
  assert.ok(result.verificationAudit.flags.some((f) => f.checkType === 'source_quote_unmatched'));
  assert.ok(result.verificationAudit.flags.some((f) => f.checkType === 'safety_language_guardrail'));
  assert.ok(result.verificationAudit.flags.some((f) => f.checkType === 'ocr_clarity_limitation'));
});

test('Medical Fidelity: All 3 Synthetic Demo Reports pass 100% deterministic verification cleanly', () => {
  assert.equal(SYNTHETIC_DEMO_REPORTS.length, 3);
  for (const demo of SYNTHETIC_DEMO_REPORTS) {
    const audit = demo.preVerifiedAnalysis.verificationAudit;
    assert.equal(audit.unverifiedQuoteCount, 0, `${demo.id} had unverified quotes`);
    assert.equal(audit.numericalFidelityPassed, true, `${demo.id} failed numerical fidelity`);
    assert.equal(audit.negationPreservationPassed, true, `${demo.id} failed negation preservation`);
    assert.equal(audit.qualifierPreservationPassed, true, `${demo.id} failed qualifier preservation`);
    assert.equal(audit.safetyGuardrailPassed, true, `${demo.id} failed safety guardrail`);
    assert.equal(audit.flags.length, 0, `${demo.id} had unexpected audit flags`);
    assert.equal(demo.preVerifiedAnalysis.analysisMode, 'synthetic_demo');
  }
});

// ============================================================================
// SUITE C: BACKEND HTTP INTEGRATION TESTS (Real Express App on Ephemeral Port)
// ============================================================================

async function withTestServer(
  rateLimitMax: number,
  fn: (baseUrl: string) => Promise<void>
): Promise<void> {
  const app = createApiApp({ rateLimitMax });
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

test('Integration: GET /api/health returns capabilities, security headers, and zero secrets', async () => {
  await withTestServer(50, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(res.headers.get('referrer-policy'), 'no-referrer');

    const body = (await res.json()) as Record<string, unknown>;
    assert.equal(body.status, 'ok');
    assert.equal(body.privacyMode, 'stateless-in-memory-processing');
    assert.equal('apiKey' in body, false);
    assert.equal('GEMINI_API_KEY' in body, false);
  });
});

test('Integration: POST /api/analyze-report-v2 enforces input & file validation truthfully', async () => {
  await withTestServer(50, async (baseUrl) => {
    // 1. Empty body -> 400
    const emptyRes = await fetch(`${baseUrl}/api/analyze-report-v2`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(emptyRes.status, 400);

    // 2. Disallowed MIME type -> 400
    const badMimeRes = await fetch(`${baseUrl}/api/analyze-report-v2`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fileData: {
          fileName: 'malware.exe',
          mimeType: 'application/x-msdownload',
          base64: Buffer.from('MZ').toString('base64'),
        },
      }),
    });
    assert.equal(badMimeRes.status, 400);
    const badMimeBody = (await badMimeRes.json()) as { error: string };
    assert.match(badMimeBody.error, /Unsupported file type/i);

    // 3. Too-short pasted text -> 400
    const shortRes = await fetch(`${baseUrl}/api/analyze-report-v2`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reportText: 'too short' }),
    });
    assert.equal(shortRes.status, 400);
  });
});

test('Integration: API rate limiter returns HTTP 429 with Retry-After after threshold', async () => {
  await withTestServer(3, async (baseUrl) => {
    for (let i = 0; i < 3; i++) {
      const r = await fetch(`${baseUrl}/api/analyze-report-v2`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      assert.equal(r.status, 400);
    }

    const limited = await fetch(`${baseUrl}/api/analyze-report-v2`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(limited.status, 429);
    assert.ok(limited.headers.get('retry-after'));
  });
});

test('Integration: POST /api/translate-finding validates required payload fields cleanly', async () => {
  await withTestServer(50, async (baseUrl) => {
    const missingRes = await fetch(`${baseUrl}/api/translate-finding`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ targetLanguageLabel: 'Español' }),
    });
    assert.equal(missingRes.status, 400);
    const body = (await missingRes.json()) as { error: string };
    assert.match(body.error, /plainEnglishMeaning/i);
  });
});

// ============================================================================
// SUITE D: EXTENDED ADVERSARIAL VERIFICATION (Conflicts, Abbreviations, Unit Drift)
// ============================================================================

test('Adversarial Fidelity: Detects conflicting measurements across two paragraphs of the same report', () => {
  const conflictingReport = `GROSS DESCRIPTION:
The resected specimen contains a firm primary tumor measuring 2.1 cm in greatest dimension.

MICROSCOPIC IMPRESSION:
Invasive ductal carcinoma, Grade 2. The primary tumor measures 4.6 cm across consecutive blocks.`;

  const conflicts = detectConflictingMeasurements(conflictingReport);
  assert.ok(conflicts.length >= 1, 'Expected conflicting primary tumor dimensions to be detected');
  assert.equal(conflicts[0].reason, 'conflicting_values');
  assert.match(conflicts[0].topic, /2\.1 cm.*4\.6 cm/i);

  const verified = verifyReportAnalysisAgainstSource(makeDraft(conflictingReport, []));
  assert.ok(
    verified.verificationAudit.flags.some((f) => f.checkType === 'conflicting_measurements'),
    'Expected conflicting_measurements warning flag in verificationAudit'
  );
  assert.ok(
    verified.uncertaintiesAndConflicts.some((u) => u.reason === 'conflicting_values'),
    'Expected conflicting_values item merged into uncertaintiesAndConflicts'
  );
});

test('Adversarial Fidelity: Flags tampered clinical abbreviations (pT2N0M0, R1, c.2846A>T) and mm-to-cm drift', () => {
  const source = `SURGICAL PATHOLOGY & MOLECULAR ADDENDUM:
Final stage: pT2N0M0. Surgical radial margin: R1 (microscopically involved, 18 mm nodule).
Pharmacogenomics: DPYD c.2846A>T heterozygous carrier.`;

  const tampered = verifyReportAnalysisAgainstSource(
    makeDraft(source, [
      {
        id: 'adv-codes',
        category: 'Staging & Margins',
        fieldName: 'Stage, Margin & Variant',
        originalExtract: 'Stage pT3N1M0, margin R0, 18 cm nodule, DPYD c.1905+1G>A',
        plainEnglishMeaning: 'Stage pT3N1M0 with clear R0 margins and an 18 cm nodule.',
        status: 'explicitly_stated',
        exactSourceQuote: 'Final stage: pT2N0M0. Surgical radial margin: R1 (microscopically involved, 18 mm nodule).',
        sourceSectionOrPage: 'Pathology',
        whatThisDoesNotEstablish: 'Requires oncology review.',
        clinicianQuestions: [],
      },
    ])
  );

  assert.equal(tampered.verificationAudit.numericalFidelityPassed, false);
  assert.equal(tampered.findings[0].verificationStatus, 'flagged');
  const mismatchFlags = tampered.verificationAudit.flags.filter(
    (f) => f.checkType === 'numerical_or_unit_mismatch'
  );
  assert.ok(mismatchFlags.length >= 4, `Expected unit + 3 tampered clinical code flags, got ${mismatchFlags.length}`);
});

// ============================================================================
// SUITE E: TUMOR LAB RADIOBIOLOGY PHYSICS ENGINE UNIT TESTS
// ============================================================================

test('Tumor Lab Physics: OER bounds, LKB NTCP monotonicity, PDE stepping & Actor-Critic advisor', () => {
  // 1. Alper & Howard-Flanders OER monotonicity & bounds [1.0, 3.0]
  const oerAnoxic = computeOER(0);
  const oerHypoxic = computeOER(3);
  const oerNormoxic = computeOER(40);
  assert.equal(oerAnoxic, 1.0);
  assert.ok(oerHypoxic > oerAnoxic && oerHypoxic < oerNormoxic);
  assert.ok(oerNormoxic > 2.5 && oerNormoxic <= 3.0);

  // 2. Lyman-Kutcher-Burman (LKB) NTCP bounded [0, 100] and increases monotonically with dose
  const lowDose = computeLKBToxicity([{ day: 0, doseGy: 2.0 }], 'poumon', 0.5);
  const highDose = computeLKBToxicity(
    Array.from({ length: 20 }, (_, i) => ({ day: i, doseGy: 3.0 })),
    'poumon',
    0.7
  );
  assert.ok(lowDose.ntcpPct >= 0 && lowDose.ntcpPct <= 100);
  assert.ok(highDose.ntcpPct >= 0 && highDose.ntcpPct <= 100);
  assert.ok(highDose.bedGy > lowDose.bedGy);
  assert.ok(highDose.ntcpPct >= lowDose.ntcpPct);

  // 3. Spherical PDE simulation stepping & Actor-Critic neural advisor validity
  const initial = createInitialTumorLabState(TUMOR_LAB_SCENARIOS.standard);
  assert.ok(initial.radialProfile.length >= 20);
  assert.ok(initial.radiusUm > 0);

  const afterWait = stepTumorLabSimulation(initial, { type: 'wait' });
  const afterRad = stepTumorLabSimulation(initial, { type: 'irradiate', doseGy: 2.5 });
  assert.ok(afterRad.bedGy > afterWait.bedGy);
  assert.ok(afterRad.radiusUm <= afterWait.radiusUm);
  assert.ok(Number.isFinite(afterRad.meanPo2MmHg) && afterRad.meanPo2MmHg >= 0);

  const advisor = computeNeuralAdvisorRecommendation(afterRad);
  assert.ok(
    ['wait', 'irradiate', 'biopsy', 'po2_imaging', 'antiangiogenic'].includes(
      advisor.recommendedAction
    )
  );
  assert.ok(advisor.saliencySignals.length >= 1);
  assert.ok(advisor.confidencePct >= 0 && advisor.confidencePct <= 100);
});

// ============================================================================
// SUITE F: STATIC ACCESSIBILITY, HTML SEMANTICS & SECURITY HYGIENE CHECKS
// ============================================================================

test('Security & Accessibility Hygiene: Zero hardcoded secrets, zero dangerouslySetInnerHTML, WCAG landmarks present', () => {
  const rootDir = process.cwd();
  const filesToScan: string[] = [path.join(rootDir, 'server.ts')];

  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (/\.(ts|tsx|css|html)$/.test(entry.name)) {
        filesToScan.push(full);
      }
    }
  };
  walk(path.join(rootDir, 'src'));

  const secretPatterns = [
    /AQ\.[A-Za-z0-9_-]{20,}/,
    /AIza[0-9A-Za-z_-]{20,}/,
    /sk-[0-9A-Za-z]{20,}/,
  ];

  for (const filePath of filesToScan) {
    const content = fs.readFileSync(filePath, 'utf-8');
    for (const pat of secretPatterns) {
      assert.equal(
        pat.test(content),
        false,
        `Potential hardcoded API key detected in ${path.relative(rootDir, filePath)}`
      );
    }
    assert.equal(
      content.includes('dangerouslySetInnerHTML'),
      false,
      `Unsafe dangerouslySetInnerHTML detected in ${path.relative(rootDir, filePath)}`
    );
  }

  // Verify core WCAG 2.2 AA semantics in App.tsx and index.css
  const appSource = fs.readFileSync(path.join(rootDir, 'src', 'App.tsx'), 'utf-8');
  assert.match(appSource, /Skip to main content/i, 'Missing keyboard skip-to-main-content link');
  assert.match(appSource, /<main id="main-content"/, 'Missing semantic <main id="main-content">');
  assert.match(appSource, /aria-label="Primary navigation"/, 'Missing primary navigation ARIA label');
  assert.match(appSource, /lazy\(\(\) => import\(/, 'Expected React.lazy route code-splitting in App.tsx');

  const cssSource = fs.readFileSync(path.join(rootDir, 'src', 'index.css'), 'utf-8');
  assert.match(cssSource, /:focus-visible/, 'Missing :focus-visible keyboard focus styling in index.css');
  assert.match(cssSource, /prefers-reduced-motion/, 'Missing prefers-reduced-motion media query in index.css');
});

test('Report Comparison: Sample baseline vs. follow-up passes 100% quote & cm-to-mm unit math verification', () => {
  const audit = SAMPLE_REPORT_COMPARISON.verificationAudit;
  assert.equal(audit.baselineQuotesVerifiedCount, audit.totalBaselineQuotes);
  assert.equal(audit.followUpQuotesVerifiedCount, audit.totalFollowUpQuotes);
  assert.equal(audit.unitMathChecksPassed, true);
  assert.equal(audit.safetyGuardrailPassed, true);
  assert.equal(audit.flags.length, 0);

  const primary = SAMPLE_REPORT_COMPARISON.measurementChanges[0];
  assert.equal(primary.reportedDirection, 'decreased');
  assert.equal(primary.verifiedPercentChange, -33.3);
  assert.match(primary.verifiedDeltaText, /-8 mm/);
});

test('Report Comparison Adversarial: Auto-corrects flipped cm/mm direction (2.4 cm to 16 mm) and flags unmatched quote', () => {
  const flawed = verifyReportComparisonAgainstSources({
    analysisMode: 'live_ai',
    baselineLabel: 'Baseline',
    baselineDate: '2026-01-12',
    followUpLabel: 'Follow-Up',
    followUpDate: '2026-04-08',
    baselineSourceText: SAMPLE_BASELINE_REPORT_TEXT,
    followUpSourceText: SAMPLE_FOLLOWUP_REPORT_TEXT,
    summaryPlainEnglish: 'Tumor size was compared between scans.',
    whatComparisonDoesNotEstablish: 'Requires radiologist review.',
    measurementChanges: [
      {
        id: 'adv-1',
        siteOrMetric: 'Left breast primary mass',
        baselineValueText: '2.4 cm',
        followUpValueText: '16 mm',
        reportedDirection: 'increased', // intentionally wrong because 16 > 2.4 without unit conversion
        verifiedDeltaText: '+13.6',
        verifiedPercentChange: null,
        baselineQuote: 'Fabricated quote that does not exist in baseline report',
        followUpQuote: "Left breast primary mass (2 o'clock): 16 mm in greatest dimension.",
        plainEnglishNote: 'Size changed between scans.',
      },
    ],
    biomarkerChanges: [],
    newOrResolvedFindings: [],
    clinicianQuestions: [],
  });

  assert.equal(flawed.verificationAudit.unitMathChecksPassed, false);
  assert.equal(flawed.measurementChanges[0].reportedDirection, 'decreased');
  assert.equal(flawed.measurementChanges[0].verifiedPercentChange, -33.3);
  assert.ok(flawed.verificationAudit.flags.some((f) => f.checkType === 'unit_math'));
  assert.ok(flawed.verificationAudit.flags.some((f) => f.checkType === 'quote_alignment'));
});

test('Integration: POST /api/compare-reports validates both baseline and follow-up payloads cleanly', async () => {
  const server = http.createServer(createApiApp());
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;

  try {
    const res1 = await fetch(`http://127.0.0.1:${port}/api/compare-reports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ baselineText: 'too short', followUpText: SAMPLE_FOLLOWUP_REPORT_TEXT }),
    });
    assert.equal(res1.status, 400);

    const res2 = await fetch(`http://127.0.0.1:${port}/api/compare-reports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ baselineText: SAMPLE_BASELINE_REPORT_TEXT, followUpText: '' }),
    });
    assert.equal(res2.status, 400);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});


