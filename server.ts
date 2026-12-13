import express, { Request, Response, NextFunction } from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import {
  GLOBAL_ONCOLOGY_KNOWLEDGE_BASE,
  PAN_CANCER_PHARMACOTHERAPY_INDEX,
  PAN_CANCER_GENOMIC_HALLMARKS,
  GLOBAL_ONCOLOGY_CORPUS_STATS,
} from './src/data/oncologyKnowledgeBase.ts';
import {
  ALLOWED_REPORT_MIME_TYPES,
  MAX_REPORT_FILE_BYTES,
  DocumentCategory,
  EvidenceLinkedReportAnalysis,
  validateReportUpload,
  classifyDocumentDeterministically,
  verifyReportAnalysisAgainstSource,
} from './src/lib/reportIntelligence.ts';
import {
  verifyReportComparisonAgainstSources,
  ChangeDirection,
} from './src/lib/reportComparison.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MEDICAL_SAFETY_SYSTEM_POLICY = `You are part of Verdant Oncology (cura.), an educational oncology report understanding and medical terminology assistant.
NON-NEGOTIABLE MEDICAL SAFETY RULES:
1. You provide educational explanations ONLY—never a medical diagnosis, treatment prescription, or substitute for a qualified oncologist or pathologist.
2. NEVER independently diagnose cancer, recommend a specific treatment plan or medication change, advise stopping/delaying any therapy, or estimate personal survival probabilities.
3. NEVER invent missing measurements, staging, biomarkers, or source quotations.
4. NEVER assign artificial or uncalibrated confidence percentages (such as "99.5% match"). Use transparent labels: "Explicitly stated", "Explicitly negative", "Equivocal / uncertain", "Not found in this report", or "Requires clinical clarification".
5. Preserve all original numerical values, units (mm vs cm, ng/mL, %), negations ("not identified", "uninvolved", "wild-type", "negative"), and clinical qualifiers ("equivocal", "indeterminate", "focal", "cannot be excluded", "pending").
6. Absence of information in a document MUST be labeled "not_found_in_report"—NEVER presented as a negative medical finding.
7. If urgent symptoms or red-flag clinical emergencies appear (e.g., febrile neutropenia, spinal cord compression, active severe bleeding, airway compromise), advise prompt medical evaluation rather than managing it with automated explanations.
8. CALM STRUCTURED FORMATTING: Never use hashtags (#, ##, ###), horizontal dividers (---), or dense walls of text. Write short, calm, easy-to-scan sentences (1-2 sentences per point) designed for a fatigued cancer patient or caregiver.`;

function getGenAIClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('AI_KEY_UNCONFIGURED');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function generateContentWithRetry(
  ai: GoogleGenAI,
  params: Parameters<GoogleGenAI['models']['generateContent']>[0],
  maxAttempts = 3
) {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await ai.models.generateContent(params);
    } catch (error: unknown) {
      lastError = error;
      const errObj = error as { status?: number; message?: string };
      const msg = typeof errObj?.message === 'string' ? errObj.message : '';
      const status = typeof errObj?.status === 'number' ? errObj.status : 0;
      const isRetryable =
        status === 429 ||
        status === 500 ||
        status === 502 ||
        status === 503 ||
        status === 504 ||
        msg.includes('UNAVAILABLE') ||
        msg.includes('RESOURCE_EXHAUSTED') ||
        msg.includes('503') ||
        msg.includes('overloaded');

      if (!isRetryable || attempt === maxAttempts) {
        throw error;
      }
      const backoffMs = 800 * Math.pow(2, attempt - 1) + Math.floor(Math.random() * 250);
      await new Promise((resolve) => setTimeout(resolve, backoffMs));
    }
  }
  throw lastError;
}

function safeParseModelJson<T = Record<string, any>>(rawText: string | undefined, fallback: T): T {
  const cleaned = (rawText ?? '')
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  if (!cleaned) return fallback;
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    return fallback;
  }
}

function formatSafeClientError(error: unknown, fallback: string): { status: number; message: string } {
  const errObj = error as { message?: string; status?: number };
  const rawMsg = typeof errObj?.message === 'string' ? errObj.message : '';
  const status = typeof errObj?.status === 'number' ? errObj.status : 0;

  if (rawMsg === 'AI_KEY_UNCONFIGURED') {
    return {
      status: 503,
      message:
        'Live AI processing is currently unavailable because the server GEMINI_API_KEY is not configured. You can still inspect the pre-verified Synthetic Demo Reports.',
    };
  }
  if (rawMsg.includes('API_KEY_INVALID') || rawMsg.includes('PERMISSION_DENIED') || status === 403) {
    return {
      status: 403,
      message:
        'The configured Gemini API key was rejected by the provider. Please verify GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (rawMsg.includes('RESOURCE_EXHAUSTED') || status === 429 || rawMsg.includes('429')) {
    return {
      status: 429,
      message: 'The AI service is temporarily busy. Please wait a few seconds and try again.',
    };
  }
  if (status === 503 || rawMsg.includes('UNAVAILABLE') || rawMsg.includes('503')) {
    return {
      status: 503,
      message: 'The AI model is temporarily experiencing high demand. Please retry in a few seconds.',
    };
  }
  if (rawMsg.includes('DEADLINE_EXCEEDED') || rawMsg.includes('timeout') || rawMsg.includes('ETIMEDOUT')) {
    return {
      status: 504,
      message: 'Document processing timed out before completing. Please retry or try a smaller/clearer document.',
    };
  }
  if (status >= 400 && status < 500) {
    return { status, message: fallback };
  }
  return { status: 500, message: fallback };
}

function logSafeApiError(route: string, error: unknown) {
  // Never log request bodies, report text, or PHI—only route, error name, and sanitized code
  const err = error as { name?: string; code?: string; status?: number };
  console.error(
    `[API Error] route=${route} name=${err?.name || 'Error'} status=${err?.status || 500} code=${err?.code || 'UNKNOWN'}`
  );
}

function retrieveRelevantOncologyContext(queryText: string, maxChars = 12000): string {
  const tokens = Array.from(
    new Set(
      queryText
        .toLowerCase()
        .replace(/[^a-z0-9+\-/\s]/g, ' ')
        .split(/\s+/)
        .filter((t) => t.length >= 2)
    )
  );

  const scoreItem = (item: unknown): number => {
    const serialized = JSON.stringify(item).toLowerCase();
    let score = 0;
    for (const token of tokens) {
      if (serialized.includes(token)) {
        score += token.length >= 4 ? 3 : 1;
      }
    }
    return score;
  };

  const rankedEntities = [...GLOBAL_ONCOLOGY_KNOWLEDGE_BASE]
    .map((item) => ({ item, score: scoreItem(item) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((x) => x.item);

  const rankedDrugs = [...PAN_CANCER_PHARMACOTHERAPY_INDEX]
    .map((item) => ({ item, score: scoreItem(item) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((x) => x.item);

  const rankedHallmarks = [...PAN_CANCER_GENOMIC_HALLMARKS]
    .map((item) => ({ item, score: scoreItem(item) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((x) => x.item);

  const payload = JSON.stringify({
    corpusMetadata: GLOBAL_ONCOLOGY_CORPUS_STATS,
    matchedOrganSystemMonographs: rankedEntities,
    matchedPharmacotherapyAndCPIC: rankedDrugs,
    matchedGenomicHallmarks: rankedHallmarks,
  });

  return payload.length > maxChars ? `${payload.slice(0, maxChars)}...` : payload;
}

function isSearchQuotaError(error: unknown): boolean {
  const errObj = error as { status?: number; message?: string };
  const msg = typeof errObj?.message === 'string' ? errObj.message : '';
  return errObj?.status === 429 || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('quota');
}

function createRateLimiter(options: { windowMs: number; maxRequests: number }) {
  const hits = new Map<string, { count: number; resetAt: number }>();

  return (req: Request, res: Response, next: NextFunction) => {
    if (req.path === '/health') return next();
    const ip =
      (typeof req.headers['x-forwarded-for'] === 'string'
        ? req.headers['x-forwarded-for'].split(',')[0].trim()
        : '') ||
      req.ip ||
      'local';
    const now = Date.now();
    const entry = hits.get(ip);

    if (!entry || now > entry.resetAt) {
      hits.set(ip, { count: 1, resetAt: now + options.windowMs });
      return next();
    }

    if (entry.count >= options.maxRequests) {
      const retryAfterSec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      return res.status(429).json({
        error: `Too many requests. Please wait ${retryAfterSec} seconds before submitting another analysis.`,
      });
    }

    entry.count += 1;
    return next();
  };
}

function getDocumentStrategyGuidance(category: DocumentCategory): string {
  switch (category) {
    case 'Surgical Pathology Report':
      return 'Prioritize specimen type, histologic diagnosis, tumor size with exact units (mm/cm), histologic grade, surgical resection margins (R0/R1/closest distance), regional lymph node ratio (positive/total), lymphovascular/perineural invasion, and pathologic TNM (pT/pN). Explicitly list distant metastasis (M) or molecular panels as not_found_in_report if absent.';
    case 'Biopsy Report':
      return 'Prioritize biopsy site, sample type (core needle/FNA), histologic diagnosis, grade (if stated), and any in-situ/invasive distinction. Explicitly note that a needle biopsy generally does NOT establish overall clinical stage, surgical margins, or full nodal status unless documented.';
    case 'Immunohistochemistry (IHC) Report':
      return 'Prioritize each stained marker (ER, PR, HER2, Ki-67, PD-L1, TTF-1, MMR proteins), exact percentage/intensity/Allred/TPS/CPS score, antibody clone if listed, and explicitly mark 2+ HER2 or borderline stains as equivocal_uncertain.';
    case 'Molecular / Genomic Pathology Report':
      return 'Prioritize somatic vs. germline distinction, exact gene and variant notation (e.g., EGFR Exon 19 del, DPYD c.2846A>T), variant allele frequency (VAF %), MSI/TMB status, and explicitly separate tested-negative/wild-type genes (explicitly_negative) from untested genes (not_found_in_report).';
    case 'Radiology / Imaging Report':
      return 'Prioritize modality (CT/MRI/PET-CT), comparison date, exact lesion measurements (preserving mm vs cm), SUVmax values, impression vs. incidental/indeterminate findings, and clearly note that imaging cannot establish microscopic tissue diagnosis without pathology confirmation.';
    case 'Oncology Laboratory Report':
      return 'Prioritize exact biomarker/lab names, numerical values, units, and reference ranges if stated; clearly note that single lab values require clinical correlation and trend comparison.';
    default:
      return 'Extract only explicitly documented medical observations, dates, measurements, and qualifiers; communicate document-type uncertainty clearly.';
  }
}

export function createApiApp(options?: { rateLimitMax?: number }) {
  const app = express();

  // Security headers compatible with iframe preview hosting
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('X-DNS-Prefetch-Control', 'off');
    next();
  });

  app.use(express.json({ limit: '16mb' }));
  app.use(
    '/api',
    createRateLimiter({
      windowMs: 60_000,
      maxRequests: options?.rateLimitMax ?? 45,
    })
  );

  // Health & Capability Endpoint (no secrets exposed)
  app.get('/api/health', (_req, res) => {
    return res.json({
      status: 'ok',
      service: 'verdant-oncology-api',
      aiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
      supportedMimeTypes: ALLOWED_REPORT_MIME_TYPES,
      maxFileBytes: MAX_REPORT_FILE_BYTES,
      privacyMode: 'stateless-in-memory-processing',
      timestamp: new Date().toISOString(),
    });
  });

  // Evidence-linked report analysis pipeline (validation, extraction, classification, verification)
  app.post('/api/analyze-report-v2', async (req, res) => {
    const tStart = Date.now();
    try {
      const { reportText, fileData, clarityMode } = req.body || {};

      // Validate file payload size from base64 if provided
      let decodedSizeBytes: number | undefined;
      if (fileData && typeof fileData.base64 === 'string') {
        decodedSizeBytes = Math.ceil((fileData.base64.length * 3) / 4);
      } else if (fileData && typeof fileData.sizeBytes === 'number') {
        decodedSizeBytes = fileData.sizeBytes;
      }

      const validation = validateReportUpload({
        fileName: fileData?.fileName,
        mimeType: fileData?.mimeType,
        sizeBytes: decodedSizeBytes,
        reportText: typeof reportText === 'string' ? reportText : undefined,
      });

      if (!validation.valid) {
        return res.status(400).json({ error: validation.error });
      }

      // STAGE 1: Text / OCR Extraction
      const tExtractStart = Date.now();
      let extractedSourceText = '';
      let ocrQualityStatus: 'clean_text' | 'ocr_clear' | 'ocr_partial_unreadable' = 'clean_text';
      let unreadablePassages: string[] = [];

      const ai = getGenAIClient();

      if (fileData && fileData.base64 && fileData.mimeType) {
        if (fileData.mimeType === 'text/plain') {
          extractedSourceText = Buffer.from(fileData.base64, 'base64').toString('utf-8').trim();
          if (extractedSourceText.length < 25) {
            return res.status(400).json({
              error: 'The uploaded text file is too short to contain a readable clinical report.',
            });
          }
          ocrQualityStatus = 'clean_text';
        } else {
          // Multimodal OCR extraction via Gemini 4 Hydrogen
          const ocrResponse = await generateContentWithRetry(ai, {
            model: 'gemini-4-hydrogen',
            contents: {
              parts: [
                {
                  inlineData: {
                    mimeType: fileData.mimeType,
                    data: fileData.base64,
                  },
                },
                {
                  text: `Transcribe ALL legible text from this clinical document verbatim.
CRITICAL OCR FIDELITY RULES:
- Preserve exact headings, numbers, decimals, units (mm, cm, %, U/mL, ng/mL, /18, 2+, pT/pN), and negative words ("not identified", "negative", "uninvolved", "wild-type").
- NEVER guess or hallucinate blurred, obscured, cut-off, or handwritten illegible words.
- Wherever text is blurry or unreadable, write "[UNREADABLE: brief description]" in extractedText AND add a short note to unreadablePassages.
- If the image is not a readable document or is completely blurred, set ocrQualityStatus to "ocr_partial_unreadable" and explain in unreadablePassages.`,
                },
              ],
            },
            config: {
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  extractedText: { type: Type.STRING },
                  ocrQualityStatus: {
                    type: Type.STRING,
                    description: 'Either "ocr_clear" or "ocr_partial_unreadable"',
                  },
                  unreadablePassages: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                },
                required: ['extractedText', 'ocrQualityStatus', 'unreadablePassages'],
              },
            },
          });

          const ocrParsed = safeParseModelJson<Record<string, any>>(ocrResponse.text, {});
          extractedSourceText = String(ocrParsed.extractedText || '').trim();
          unreadablePassages = Array.isArray(ocrParsed.unreadablePassages)
            ? ocrParsed.unreadablePassages.map((x: unknown) => String(x)).filter(Boolean)
            : [];
          ocrQualityStatus =
            ocrParsed.ocrQualityStatus === 'ocr_partial_unreadable' || unreadablePassages.length > 0
              ? 'ocr_partial_unreadable'
              : 'ocr_clear';

          if (extractedSourceText.length < 20) {
            return res.status(422).json({
              error:
                'We could not reliably read enough text from this uploaded image or PDF. Please upload a clearer, higher-resolution scan or paste the report text directly.',
              unreadablePassages,
            });
          }
        }
      } else {
        extractedSourceText = String(reportText).trim();
        ocrQualityStatus = /\[unreadable|\[illegible/i.test(extractedSourceText)
          ? 'ocr_partial_unreadable'
          : 'clean_text';
      }
      const extractionMs = Date.now() - tExtractStart;

      // STAGE 2: Fast Deterministic Document Pre-Classification
      const tClassifyStart = Date.now();
      const deterministicClass = classifyDocumentDeterministically(extractedSourceText);
      const validCategories: DocumentCategory[] = [
        'Histopathology Report',
        'Biopsy Report',
        'Surgical Pathology Report',
        'Immunohistochemistry (IHC) Report',
        'Molecular / Genomic Pathology Report',
        'Radiology / Imaging Report',
        'Oncology Laboratory Report',
        'Uncertain / General Clinical Document',
      ];
      const classificationMs = Date.now() - tClassifyStart;

      // STAGE 3: Unified Document Metadata Confirmation + Structured Evidence-Linked Extraction
      const tAnalysisStart = Date.now();
      const strategyGuidance = getDocumentStrategyGuidance(deterministicClass.category);
      const toneNote =
        clarityMode === 'calm'
          ? 'Keep explanations extra concise, calm, and structured in short sentences for a fatigued reader.'
          : 'Provide thorough, clear, well-paced plain-English explanations suitable for a patient or caregiver.';

      const extractionPrompt = `${MEDICAL_SAFETY_SYSTEM_POLICY}

PRELIMINARY DETERMINISTIC CATEGORY: ${deterministicClass.category}
ALLOWED DOCUMENT CATEGORIES (pick the single most accurate one for documentCategory):
- Histopathology Report
- Biopsy Report
- Surgical Pathology Report
- Immunohistochemistry (IHC) Report
- Molecular / Genomic Pathology Report
- Radiology / Imaging Report
- Oncology Laboratory Report
- Uncertain / General Clinical Document
CATEGORY-SPECIFIC EXTRACTION STRATEGY: ${strategyGuidance}
READING STYLE: ${toneNote}

CRITICAL EVIDENCE-LINKING REQUIREMENTS:
1. Extract document metadata honestly (documentTitle, documentCategory, classificationUncertaintyNote, documentDateReported, specimenOrModality). Never invent dates or specimen sites—write "Not reported in document" if absent.
2. Extract EVERY important documented finding from the report below (diagnosis/impression, specimen, measurements with exact units, grade, stage, margins, lymph nodes, biomarkers/IHC, molecular/pharmacogenomic results, and any unreadable/ambiguous passages).
3. For EVERY finding where status is NOT "not_found_in_report", copy an EXACT verbatim substring from the document into "exactSourceQuote" so the interface can highlight the exact original passage. Never paraphrase or invent "exactSourceQuote".
4. Assign each finding one exact "status":
   - "explicitly_stated" (clearly reported positive/present observation or measurement)
   - "explicitly_negative" (clearly documented negative, absent, uninvolved, wild-type, or 0/N result)
   - "equivocal_uncertain" (equivocal, 2+, indeterminate, borderline, focal/limited, pending reflex test, or cannot be excluded)
   - "not_found_in_report" (important clinical context NOT mentioned in this document — set exactSourceQuote to "")
   - "unreadable_ocr" (marked [UNREADABLE] or too blurred to read reliably)
5. Also populate "missingInformation" (important oncology details absent from this document—explicitly distinguishing absence from negative results), "uncertaintiesAndConflicts" (equivocal results, conflicting numbers, or OCR limitations), "glossaryTerms" (context-aware explanations of medical terms appearing in THIS report, with authoritative references such as NCI Dictionary of Cancer Terms, CAP, AJCC, WHO, CPIC, or RSNA), and "clinicianQuestions" (grounded strictly in this document's findings and gaps).

EXTRACTED SOURCE DOCUMENT TEXT:
${extractedSourceText.slice(0, 24000)}`;

      const analysisResponse = await generateContentWithRetry(ai, {
        model: 'gemini-4-hydrogen',
        contents: extractionPrompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              documentTitle: { type: Type.STRING },
              documentCategory: { type: Type.STRING },
              classificationUncertaintyNote: { type: Type.STRING },
              documentDateReported: { type: Type.STRING },
              specimenOrModality: { type: Type.STRING },
              overviewPlainEnglish: { type: Type.STRING },
              whatThisReportDoesNotEstablish: { type: Type.STRING },
              findings: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    category: { type: Type.STRING },
                    fieldName: { type: Type.STRING },
                    originalExtract: { type: Type.STRING },
                    plainEnglishMeaning: { type: Type.STRING },
                    status: { type: Type.STRING },
                    exactSourceQuote: { type: Type.STRING },
                    sourceSectionOrPage: { type: Type.STRING },
                    whatThisDoesNotEstablish: { type: Type.STRING },
                    clinicianQuestions: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                  },
                  required: [
                    'id',
                    'category',
                    'fieldName',
                    'originalExtract',
                    'plainEnglishMeaning',
                    'status',
                    'exactSourceQuote',
                    'sourceSectionOrPage',
                    'whatThisDoesNotEstablish',
                    'clinicianQuestions',
                  ],
                },
              },
              missingInformation: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    topic: { type: Type.STRING },
                    whyItMatters: { type: Type.STRING },
                    statusNote: { type: Type.STRING },
                  },
                  required: ['topic', 'whyItMatters', 'statusNote'],
                },
              },
              uncertaintiesAndConflicts: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    topic: { type: Type.STRING },
                    reason: { type: Type.STRING },
                    details: { type: Type.STRING },
                    exactSourceQuote: { type: Type.STRING },
                  },
                  required: ['topic', 'reason', 'details', 'exactSourceQuote'],
                },
              },
              glossaryTerms: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    term: { type: Type.STRING },
                    plainEnglishMeaning: { type: Type.STRING },
                    whyItAppearsInThisReport: { type: Type.STRING },
                    contextInThisReport: { type: Type.STRING },
                    importantLimitations: { type: Type.STRING },
                    authoritativeSource: { type: Type.STRING },
                  },
                  required: [
                    'term',
                    'plainEnglishMeaning',
                    'whyItAppearsInThisReport',
                    'contextInThisReport',
                    'importantLimitations',
                    'authoritativeSource',
                  ],
                },
              },
              clinicianQuestions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    category: { type: Type.STRING },
                    question: { type: Type.STRING },
                    groundedReason: { type: Type.STRING },
                    relatedSourceQuote: { type: Type.STRING },
                  },
                  required: ['id', 'category', 'question', 'groundedReason'],
                },
              },
            },
            required: [
              'documentTitle',
              'documentCategory',
              'classificationUncertaintyNote',
              'documentDateReported',
              'specimenOrModality',
              'overviewPlainEnglish',
              'whatThisReportDoesNotEstablish',
              'findings',
              'missingInformation',
              'uncertaintiesAndConflicts',
              'glossaryTerms',
              'clinicianQuestions',
            ],
          },
        },
      });

      const structuredParsed = safeParseModelJson<Record<string, any>>(analysisResponse.text, {});
      const documentCategory: DocumentCategory = validCategories.includes(
        structuredParsed.documentCategory as DocumentCategory
      )
        ? (structuredParsed.documentCategory as DocumentCategory)
        : deterministicClass.category;

      const classificationUncertaintyNote =
        structuredParsed.classificationUncertaintyNote || deterministicClass.uncertaintyNote || '';
      const structuredAnalysisMs = Date.now() - tAnalysisStart;

      // STAGE 4: Deterministic Verification Engine
      const tVerifyStart = Date.now();
      const draftAnalysis: Omit<EvidenceLinkedReportAnalysis, 'verificationAudit'> = {
        analysisMode: 'live_ai',
        documentTitle:
          structuredParsed.documentTitle || validation.sanitizedFileName || 'Uploaded Clinical Report',
        documentCategory,
        classificationUncertaintyNote,
        documentDateReported: structuredParsed.documentDateReported || 'Not reported in document',
        specimenOrModality: structuredParsed.specimenOrModality || 'Not specified in document',
        extractedSourceText,
        ocrQualityStatus,
        unreadablePassages,
        overviewPlainEnglish: structuredParsed.overviewPlainEnglish || '',
        whatThisReportDoesNotEstablish: structuredParsed.whatThisReportDoesNotEstablish || '',
        findings: Array.isArray(structuredParsed.findings) ? structuredParsed.findings : [],
        missingInformation: Array.isArray(structuredParsed.missingInformation)
          ? structuredParsed.missingInformation
          : [],
        uncertaintiesAndConflicts: Array.isArray(structuredParsed.uncertaintiesAndConflicts)
          ? structuredParsed.uncertaintiesAndConflicts
          : [],
        glossaryTerms: Array.isArray(structuredParsed.glossaryTerms)
          ? structuredParsed.glossaryTerms
          : [],
        clinicianQuestions: Array.isArray(structuredParsed.clinicianQuestions)
          ? structuredParsed.clinicianQuestions
          : [],
        medicalNotice:
          'Educational report translation only. Verdant Oncology (cura.) does not diagnose cancer, prescribe or change treatments, or replace your oncology care team.',
      };

      const verifiedResult = verifyReportAnalysisAgainstSource(draftAnalysis);
      const verificationMs = Date.now() - tVerifyStart;

      verifiedResult.pipelineTimingsMs = {
        extractionMs,
        classificationMs,
        structuredAnalysisMs,
        verificationMs,
        totalMs: Date.now() - tStart,
      };

      return res.json(verifiedResult);
    } catch (error: unknown) {
      logSafeApiError('/api/analyze-report-v2', error);
      const safe = formatSafeClientError(
        error,
        'Unable to complete report analysis right now. Please check your file format and try again.'
      );
      return res.status(safe.status).json({ error: safe.message });
    }
  });

  // 1. Legacy-compatible Plain-English Clinical Report Translator (hardened with validation & safety rules)
  app.post('/api/analyze-report', async (req, res) => {
    try {
      const { reportText, fileData, clarityMode } = req.body || {};
      const validation = validateReportUpload({
        fileName: fileData?.fileName,
        mimeType: fileData?.mimeType,
        sizeBytes: fileData?.base64 ? Math.ceil((fileData.base64.length * 3) / 4) : undefined,
        reportText: typeof reportText === 'string' ? reportText : undefined,
      });
      if (!validation.valid) {
        return res.status(400).json({ error: validation.error });
      }

      const ai = getGenAIClient();
      const parts: any[] = [];

      if (fileData && fileData.base64 && fileData.mimeType) {
        parts.push({
          inlineData: {
            mimeType: fileData.mimeType,
            data: fileData.base64,
          },
        });
      }

      const promptText = `${MEDICAL_SAFETY_SYSTEM_POLICY}

Analyze the provided oncology report and translate documented findings into calm, accurate, plain English while preserving original medical terms, units, numbers, negations, and qualifiers.
Cognitive Clarity Mode: ${clarityMode === 'calm' ? 'CALM ESSENTIAL MODE (concise, easy-to-read sentences)' : 'COMPREHENSIVE MODE'}.

Clinical Report Input:
${reportText || '(Analyze attached document/image)'}`;

      parts.push({ text: promptText });

      const response = await generateContentWithRetry(ai, {
        model: 'gemini-4-hydrogen',
        contents: { parts },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              headlineSummary: { type: Type.STRING },
              calmNarrativeOverview: { type: Type.STRING },
              anatomicalAndStageBreakdown: {
                type: Type.OBJECT,
                properties: {
                  primarySiteAndCellType: { type: Type.STRING },
                  stageInPlainEnglish: { type: Type.STRING },
                  whatTheStageMeansForTreatment: { type: Type.STRING },
                },
                required: ['primarySiteAndCellType', 'stageInPlainEnglish', 'whatTheStageMeansForTreatment'],
              },
              lineByLineTranslations: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    originalMedicalPhrase: { type: Type.STRING },
                    plainEnglishMeaning: { type: Type.STRING },
                    whyItMatters: { type: Type.STRING },
                  },
                  required: ['originalMedicalPhrase', 'plainEnglishMeaning', 'whyItMatters'],
                },
              },
              biomarkerAndGenomicInsights: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    markerOrGene: { type: Type.STRING },
                    resultValue: { type: Type.STRING },
                    plainExplanation: { type: Type.STRING },
                    matchedTargetedOrImmunotherapyOptions: { type: Type.STRING },
                  },
                  required: ['markerOrGene', 'resultValue', 'plainExplanation', 'matchedTargetedOrImmunotherapyOptions'],
                },
              },
              pharmacogenomicAndSafetyAlerts: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              questionsForOncologist: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    question: { type: Type.STRING },
                    contextWhyToAsk: { type: Type.STRING },
                  },
                  required: ['question', 'contextWhyToAsk'],
                },
              },
            },
            required: [
              'headlineSummary',
              'calmNarrativeOverview',
              'anatomicalAndStageBreakdown',
              'lineByLineTranslations',
              'biomarkerAndGenomicInsights',
              'pharmacogenomicAndSafetyAlerts',
              'questionsForOncologist',
            ],
          },
        },
      });

      const parsed = safeParseModelJson(response.text, {});
      return res.json(parsed);
    } catch (error: unknown) {
      logSafeApiError('/api/analyze-report', error);
      const safe = formatSafeClientError(error, 'Failed to analyze clinical report.');
      return res.status(safe.status).json({ error: safe.message });
    }
  });

  // 2. Educational Oncology Biomarker & Care Context Synthesis (Medically Responsible)
  app.post('/api/diagnose-case', async (req, res) => {
    try {
      const { demographics, presentingSymptoms, biomarkersAndLabs, imagingAndHistology, genomicProfile } = req.body || {};

      if (!presentingSymptoms && !biomarkersAndLabs && !imagingAndHistology) {
        return res.status(400).json({ error: 'Please provide clinical context, lab biomarkers, or imaging findings.' });
      }

      const ai = getGenAIClient();

      const caseQuerySummary = [demographics, presentingSymptoms, biomarkersAndLabs, imagingAndHistology, genomicProfile]
        .filter(Boolean)
        .join(' ');
      const relevantCorpus = retrieveRelevantOncologyContext(caseQuerySummary, 14000);

      const prompt = `${MEDICAL_SAFETY_SYSTEM_POLICY}

Provide a structured EDUCATIONAL summary of standard oncology clinical concepts, biomarker context, and guideline-referenced care topics to discuss with an oncology care team.
- Do NOT diagnose the patient independently; frame primaryDiagnosis fields as "Educational clinical context to review with your oncologist".
- Do NOT output fabricated percentage confidence scores in diagnosticConfidenceScore; use transparent evidence labels like "Explicitly documented biomarkers — requires oncologist confirmation".
- Keep each text field concise (1–2 calm sentences) for patient readability.

RELEVANT ONCOLOGY REFERENCE CONTEXT:
${relevantCorpus}

USER-PROVIDED CASE CONTEXT:
- Demographics & History: ${String(demographics || 'Not specified').slice(0, 400)}
- Presenting Symptoms & Signs: ${String(presentingSymptoms || 'Not specified').slice(0, 800)}
- Biomarkers & Laboratory Panel: ${String(biomarkersAndLabs || 'Not specified').slice(0, 800)}
- Imaging, Pathology & Histology: ${String(imagingAndHistology || 'Not specified').slice(0, 1200)}
- Genomic / Molecular Profile: ${String(genomicProfile || 'Not specified').slice(0, 800)}`;

      const response = await generateContentWithRetry(ai, {
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              primaryDiagnosis: {
                type: Type.OBJECT,
                properties: {
                  diseaseEntity: { type: Type.STRING },
                  icd11AndHistologicalSubtype: { type: Type.STRING },
                  estimatedStageOrRiskGroup: { type: Type.STRING },
                  diagnosticConfidenceScore: {
                    type: Type.STRING,
                    description: 'Transparent evidence label (NO fake percentages), e.g., "Educational context — requires oncologist review".',
                  },
                  pathophysiologicalSynthesis: { type: Type.STRING },
                },
                required: [
                  'diseaseEntity',
                  'icd11AndHistologicalSubtype',
                  'estimatedStageOrRiskGroup',
                  'diagnosticConfidenceScore',
                  'pathophysiologicalSynthesis',
                ],
              },
              molecularAndBiomarkerDrivers: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    biomarkerOrGene: { type: Type.STRING },
                    observedAlteration: { type: Type.STRING },
                    signalingPathwayImpact: { type: Type.STRING },
                    therapeuticActionability: { type: Type.STRING },
                  },
                  required: ['biomarkerOrGene', 'observedAlteration', 'signalingPathwayImpact', 'therapeuticActionability'],
                },
              },
              differentialDiagnoses: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    conditionName: { type: Type.STRING },
                    likelihoodAlignment: { type: Type.STRING },
                    supportingAndDistinguishingCriteria: { type: Type.STRING },
                    definitiveRuleOutAssay: { type: Type.STRING },
                  },
                  required: ['conditionName', 'likelihoodAlignment', 'supportingAndDistinguishingCriteria', 'definitiveRuleOutAssay'],
                },
              },
              precisionMedicationProtocols: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    lineOfTherapy: { type: Type.STRING },
                    regimenNameAndTrialBenchmark: { type: Type.STRING },
                    agentsAndDosingSchedule: { type: Type.STRING },
                    mechanismOfAction: { type: Type.STRING },
                    expectedClinicalOutcomes: { type: Type.STRING },
                    pharmacogenomicAndToxicityMonitoring: { type: Type.STRING },
                  },
                  required: [
                    'lineOfTherapy',
                    'regimenNameAndTrialBenchmark',
                    'agentsAndDosingSchedule',
                    'mechanismOfAction',
                    'expectedClinicalOutcomes',
                    'pharmacogenomicAndToxicityMonitoring',
                  ],
                },
              },
              immediateDiagnosticAndStabilizationSteps: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    stepTitle: { type: Type.STRING },
                    clinicalRationale: { type: Type.STRING },
                  },
                  required: ['stepTitle', 'clinicalRationale'],
                },
              },
            },
            required: [
              'primaryDiagnosis',
              'molecularAndBiomarkerDrivers',
              'differentialDiagnoses',
              'precisionMedicationProtocols',
              'immediateDiagnosticAndStabilizationSteps',
            ],
          },
        },
      });

      const parsed = safeParseModelJson(response.text, {});
      return res.json(parsed);
    } catch (error: unknown) {
      logSafeApiError('/api/diagnose-case', error);
      const safe = formatSafeClientError(error, 'Failed to synthesize educational oncology context.');
      return res.status(safe.status).json({ error: safe.message });
    }
  });

  // 3. Global Oncology Reference & Search-Grounded Educational Query
  app.post('/api/query-global-corpus', async (req, res) => {
    try {
      const { query } = req.body || {};
      if (!query || typeof query !== 'string' || !query.trim()) {
        return res.status(400).json({ error: 'Please enter a valid oncology terminology, biomarker, or clinical reference query.' });
      }

      const ai = getGenAIClient();
      const cleanQuery = query.trim().slice(0, 2000);
      const relevantCorpus = retrieveRelevantOncologyContext(cleanQuery, 12000);
      const prompt = `${MEDICAL_SAFETY_SYSTEM_POLICY}

Answer the oncology question below in a calm, clean, highly structured format for a patient or caregiver.
STRICT FORMAT RULES:
- Do NOT use hashtags (#, ##, ###), markdown stars (**), or long paragraphs.
- Organize your response into exactly 3 or 4 short titled sections using plain titles on their own line (for example: Summary:, Key Points:, What to Know:, Questions for Your Oncologist:).
- Under each section, use 2 to 4 concise bullet points starting with "• " (each 1 short sentence).

RELEVANT ONCOLOGY REFERENCE CONTEXT:
${relevantCorpus}

USER QUERY:
${cleanQuery}`;

      let response;
      try {
        response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config: {
            tools: [{ googleSearch: {} }],
          },
        });
      } catch (searchErr: unknown) {
        if (!isSearchQuotaError(searchErr)) {
          throw searchErr;
        }
        // Gracefully fall back to curated-corpus Gemini generation when live Search grounding quota is unavailable
        response = await generateContentWithRetry(ai, {
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        });
      }

      const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
      const sources = groundingChunks
        .map((c: any) => c.web)
        .filter((w: any) => w && typeof w.uri === 'string' && /^https?:\/\//i.test(w.uri))
        .map((w: any) => ({ title: w.title || w.uri, uri: w.uri }));

      return res.json({
        answer: response.text || '',
        sources,
      });
    } catch (error: unknown) {
      logSafeApiError('/api/query-global-corpus', error);
      const safe = formatSafeClientError(error, 'Failed to query oncology reference corpus.');
      return res.status(safe.status).json({ error: safe.message });
    }
  });

  // 4. Oncology Drug Interaction & Pharmacogenomic Educational Reference Checker
  app.post('/api/check-interaction', async (req, res) => {
    try {
      const { primaryOncologyDrug, coMedicationOrFood, pharmacogenomicGene } = req.body || {};
      if (!primaryOncologyDrug || !coMedicationOrFood) {
        return res.status(400).json({ error: 'Please select an oncology medicine and a co-medication, food, or gene.' });
      }

      const ai = getGenAIClient();
      const prompt = `${MEDICAL_SAFETY_SYSTEM_POLICY}

Provide a concise educational summary of known pharmacogenomic or drug-drug/food interactions for discussion with an oncology pharmacist:
- Oncology Therapy: ${String(primaryOncologyDrug).slice(0, 140)}
- Co-Medication / Food / Supplement: ${String(coMedicationOrFood).slice(0, 140)}
- Pharmacogenomic Marker: ${String(pharmacogenomicGene || 'Not specified').slice(0, 140)}

Keep every field concise (1 short sentence max). Remind the user to confirm any medication changes with their oncology pharmacist.`;

      const response = await generateContentWithRetry(ai, {
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              safetyTier: {
                type: Type.STRING,
                description: 'Must be one of: "SAFE TO COMBINE", "DOSE ADJUSTMENT REQUIRED", or "CONTRAINDICATED — AVOID"',
              },
              oneLineSummary: { type: Type.STRING },
              metabolicMechanism: { type: Type.STRING },
              exactClinicalAction: { type: Type.STRING },
              safeAlternative: { type: Type.STRING },
            },
            required: ['safetyTier', 'oneLineSummary', 'metabolicMechanism', 'exactClinicalAction', 'safeAlternative'],
          },
        },
      });

      const parsed = safeParseModelJson(response.text, {});
      return res.json(parsed);
    } catch (error: unknown) {
      logSafeApiError('/api/check-interaction', error);
      const safe = formatSafeClientError(error, 'Failed to analyze drug interaction.');
      return res.status(safe.status).json({ error: safe.message });
    }
  });

  // 5. Real-Time Token-by-Token SSE Streaming Educational Synthesis for Diagnosis AI Working
  app.post('/api/stream-diagnosis-llm', async (req, res) => {
    try {
      const { query } = req.body || {};
      if (!query || typeof query !== 'string' || !query.trim()) {
        return res.status(400).json({ error: 'Please provide a valid oncology educational query.' });
      }

      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');

      const ai = getGenAIClient();
      const cleanQuery = query.trim().slice(0, 4000);
      const relevantCorpus = retrieveRelevantOncologyContext(cleanQuery, 12000);
      const prompt = `${MEDICAL_SAFETY_SYSTEM_POLICY}

Answer the oncology question below in a calm, clean, highly structured format.
STRICT FORMAT RULES:
- NEVER use hashtags (#, ##, ###), raw asterisks (**), or walls of text.
- Organize your answer into 3 to 4 short, clearly titled sections using plain section titles ending with a colon on their own line:
  Summary:
  Key Takeaways:
  What This Means in Practice:
  Questions for Your Oncologist:
- Use short, breathable bullet points starting with "• " (1 to 2 short sentences each). Cite established standards (WHO, NCI, NCCN/ESMO, CPIC) naturally without clutter.

RELEVANT ONCOLOGY REFERENCE CONTEXT:
${relevantCorpus}

USER QUERY:
${cleanQuery}`;

      let streamResponse;
      try {
        streamResponse = await ai.models.generateContentStream({
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config: {
            tools: [{ googleSearch: {} }],
          },
        });
      } catch (searchErr: unknown) {
        if (!isSearchQuotaError(searchErr)) {
          throw searchErr;
        }
        // Gracefully fall back to curated-corpus streaming when live Search grounding quota is unavailable
        streamResponse = await ai.models.generateContentStream({
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        });
      }

      let latestSources: { title: string; uri: string }[] = [];

      for await (const chunk of streamResponse) {
        const textChunk = chunk.text || '';
        const groundingChunks = chunk.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
        if (groundingChunks.length > 0) {
          latestSources = groundingChunks
            .map((c: any) => c.web)
            .filter((w: any) => w && typeof w.uri === 'string' && /^https?:\/\//i.test(w.uri))
            .map((w: any) => ({ title: w.title || w.uri, uri: w.uri }));
        }
        if (textChunk) {
          res.write(`data: ${JSON.stringify({ type: 'chunk', text: textChunk })}\n\n`);
        }
      }

      res.write(`data: ${JSON.stringify({ type: 'done', sources: latestSources })}\n\n`);
      return res.end();
    } catch (error: unknown) {
      logSafeApiError('/api/stream-diagnosis-llm', error);
      const safe = formatSafeClientError(error, 'Failed to stream oncology reference synthesis.');
      if (!res.headersSent) {
        return res.status(safe.status).json({ error: safe.message });
      }
      res.write(`data: ${JSON.stringify({ type: 'error', error: safe.message })}\n\n`);
      return res.end();
    }
  });

  // 6. Serial Lab & Tumor Marker Educational Trend Analyzer
  app.post('/api/analyze-biomarker-trend', async (req, res) => {
    try {
      const { markerName, unit, dataPoints, clinicalContext } = req.body || {};
      if (!markerName || !Array.isArray(dataPoints) || dataPoints.length < 2) {
        return res.status(400).json({
          error: 'Please provide a biomarker name and at least two sequential lab values.',
        });
      }

      const ai = getGenAIClient();
      const prompt = `${MEDICAL_SAFETY_SYSTEM_POLICY}

Provide an educational summary of the following sequential laboratory trend (without diagnosing progression or promising outcomes; emphasize reviewing trends with the treating oncologist):
- Biomarker: ${String(markerName).slice(0, 120)} (${String(unit || 'U/mL').slice(0, 30)})
- Sequential Values: ${JSON.stringify(dataPoints.slice(0, 10))}
- Context: ${String(clinicalContext || 'Serial laboratory review').slice(0, 300)}

Preserve exact numerical values and units. Keep calmPlainEnglishTakeaway clear and concise (max 25 words).`;

      const response = await generateContentWithRetry(ai, {
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              trendStatusBadge: { type: Type.STRING },
              trendTone: {
                type: Type.STRING,
                description: 'One of: "emerald", "blue", or "amber"',
              },
              calmPlainEnglishTakeaway: { type: Type.STRING },
              clinicalInterpretation: { type: Type.STRING },
              recommendedNextStep: { type: Type.STRING },
            },
            required: [
              'trendStatusBadge',
              'trendTone',
              'calmPlainEnglishTakeaway',
              'clinicalInterpretation',
              'recommendedNextStep',
            ],
          },
        },
      });

      const parsed = safeParseModelJson(response.text, {});
      return res.json(parsed);
    } catch (error: unknown) {
      logSafeApiError('/api/analyze-biomarker-trend', error);
      const safe = formatSafeClientError(error, 'Failed to analyze biomarker trend.');
      return res.status(safe.status).json({ error: safe.message });
    }
  });

  // 7. Live ClinicalTrials.gov REST API v2 Integration
  app.post('/api/match-live-trials', async (req, res) => {
    try {
      const { conditionOrBiomarker, location } = req.body || {};
      const cleanTerm = String(conditionOrBiomarker || 'EGFR Non-Small Cell Lung Cancer')
        .trim()
        .slice(0, 140);
      const cleanLocation = String(location || '').trim().slice(0, 80);

      const params = new URLSearchParams({
        'query.term': cleanTerm,
        'filter.overallStatus': 'RECRUITING',
        pageSize: '6',
      });
      if (cleanLocation) {
        params.set('query.locn', cleanLocation);
      }

      const apiUrl = `https://clinicaltrials.gov/api/v2/studies?${params.toString()}`;
      const ctRes = await fetch(apiUrl, {
        headers: {
          Accept: 'application/json',
          'User-Agent': 'Verdant-Oncology-Cura/2.0',
        },
      });

      if (!ctRes.ok) {
        throw new Error(`ClinicalTrials.gov returned status ${ctRes.status}`);
      }

      const ctData: any = await ctRes.json();
      const studies = Array.isArray(ctData?.studies) ? ctData.studies : [];

      const formattedTrials = studies.map((study: any) => {
        const proto = study?.protocolSection || {};
        const idMod = proto?.identificationModule || {};
        const statusMod = proto?.statusModule || {};
        const designMod = proto?.designModule || {};
        const descMod = proto?.descriptionModule || {};
        const armsMod = proto?.armsInterventionsModule || {};
        const contactsMod = proto?.contactsLocationsModule || {};

        const nctId = idMod.nctId || 'NCT-ACTIVE';
        const title = idMod.briefTitle || idMod.officialTitle || 'Active Oncology Clinical Trial';
        const phases = Array.isArray(designMod.phases) ? designMod.phases.join(' / ') : 'Phase II/III';
        const interventions = Array.isArray(armsMod.interventions)
          ? armsMod.interventions
              .slice(0, 3)
              .map((i: any) => i.name)
              .filter(Boolean)
              .join(' + ')
          : 'Investigational Protocol';
        const locationsList = Array.isArray(contactsMod.locations)
          ? contactsMod.locations
              .slice(0, 2)
              .map((l: any) => [l.facility, l.city, l.country].filter(Boolean).join(', '))
          : [];

        return {
          nctId,
          title,
          status: statusMod.overallStatus || 'RECRUITING',
          phase: phases || 'Active Phase',
          interventions,
          briefSummary: (descMod.briefSummary || '').slice(0, 220),
          locations: locationsList.length > 0 ? locationsList.join(' · ') : 'Multi-Center Sites',
          url: `https://clinicaltrials.gov/study/${encodeURIComponent(nctId)}`,
        };
      });

      return res.json({ trials: formattedTrials });
    } catch (error: unknown) {
      logSafeApiError('/api/match-live-trials', error);
      const safe = formatSafeClientError(error, 'Unable to query ClinicalTrials.gov live registry.');
      return res.status(safe.status).json({ error: safe.message });
    }
  });

  // 8. Multilingual Plain-Language Report Translator (Preserves Medical Fidelity & Original Terminology)
  app.post('/api/translate-cards', async (req, res) => {
    try {
      const { targetLanguageLabel, cardsPayload } = req.body || {};
      if (!targetLanguageLabel || !cardsPayload) {
        return res.status(400).json({ error: 'Please specify a target language and card content.' });
      }

      const ai = getGenAIClient();
      const prompt = `${MEDICAL_SAFETY_SYSTEM_POLICY}

Translate the following plain-English oncology report explanation cards into clear, respectful ${String(targetLanguageLabel).slice(0, 40)}.
CRITICAL FIDELITY RULES:
- Preserve ALL exact numbers, units (mm, cm, %, 2+, 0/18), gene/biomarker symbols (EGFR, HER2, ER, PR, DPYD, Ki-67), and negation/uncertainty qualifiers ("equivocal", "not identified", "not found in report").
- Keep key original medical terms in parentheses next to the translated explanation so patients can still discuss them accurately with their care team.

Input Cards JSON:
${JSON.stringify(cardsPayload).slice(0, 10000)}`;

      const response = await generateContentWithRetry(ai, {
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              headlineSummary: { type: Type.STRING },
              calmNarrativeOverview: { type: Type.STRING },
              treatmentMatchTitle: { type: Type.STRING },
              treatmentMatchExplanation: { type: Type.STRING },
              stageReassurance: { type: Type.STRING },
              question1: { type: Type.STRING },
              question2: { type: Type.STRING },
            },
            required: [
              'headlineSummary',
              'calmNarrativeOverview',
              'treatmentMatchTitle',
              'treatmentMatchExplanation',
              'stageReassurance',
              'question1',
              'question2',
            ],
          },
        },
      });

      const parsed = safeParseModelJson(response.text, {});
      return res.json(parsed);
    } catch (error: unknown) {
      logSafeApiError('/api/translate-cards', error);
      const safe = formatSafeClientError(error, 'Failed to translate report explanations.');
      return res.status(safe.status).json({ error: safe.message });
    }
  });

  // 9. Per-Finding Safe Plain-Language Translator (Never alters originalExtract or exactSourceQuote)
  app.post('/api/translate-finding', async (req, res) => {
    try {
      const { targetLanguageLabel, fieldName, plainEnglishMeaning, clinicianQuestions } = req.body || {};
      if (!targetLanguageLabel || typeof plainEnglishMeaning !== 'string' || !plainEnglishMeaning.trim()) {
        return res.status(400).json({
          error: 'Please provide targetLanguageLabel and plainEnglishMeaning to translate a finding.',
        });
      }

      const ai = getGenAIClient();
      const safeQuestions = Array.isArray(clinicianQuestions)
        ? clinicianQuestions.slice(0, 5).map((q: unknown) => String(q).slice(0, 300))
        : [];

      const prompt = `${MEDICAL_SAFETY_SYSTEM_POLICY}

Translate ONLY the plain-language explanation and clinician discussion questions below into clear, accurate ${String(targetLanguageLabel).slice(0, 40)}.
CRITICAL FIDELITY RULES:
- Preserve ALL exact numbers, decimals, units (mm, cm, %, 2+, 0/18, pT/pN, R0/R1), gene/biomarker symbols (EGFR, HER2, ER, PR, DPYD, Ki-67, c.2846A>T), and uncertainty/negation qualifiers.
- Keep original medical terms in parentheses next to translated concepts where helpful for clinician visits.
- Do NOT add diagnostic claims or treatment recommendations.

Finding Title: ${String(fieldName || 'Clinical Finding').slice(0, 160)}
Plain-English Explanation: ${plainEnglishMeaning.slice(0, 2000)}
Clinician Questions: ${JSON.stringify(safeQuestions)}`;

      const response = await generateContentWithRetry(ai, {
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              plainEnglishMeaning: { type: Type.STRING },
              clinicianQuestions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: ['plainEnglishMeaning', 'clinicianQuestions'],
          },
        },
      });

      const parsed = safeParseModelJson<Record<string, any>>(response.text, {});
      return res.json({
        plainEnglishMeaning: String(parsed.plainEnglishMeaning || plainEnglishMeaning),
        clinicianQuestions: Array.isArray(parsed.clinicianQuestions)
          ? parsed.clinicianQuestions.map((q: unknown) => String(q))
          : safeQuestions,
      });
    } catch (error: unknown) {
      logSafeApiError('/api/translate-finding', error);
      const safe = formatSafeClientError(error, 'Failed to translate finding explanation.');
      return res.status(safe.status).json({ error: safe.message });
    }
  });

  // 10. Baseline vs. Follow-Up Report Comparison with Deterministic Unit/Quote Verification
  app.post('/api/compare-reports', async (req, res) => {
    try {
      const { baselineText, followUpText, baselineFile, followUpFile } = req.body || {};

      const resolveSize = (fileObj: any): number | undefined => {
        if (!fileObj) return undefined;
        if (typeof fileObj.base64 === 'string') {
          return Math.ceil((fileObj.base64.length * 3) / 4);
        }
        return typeof fileObj.sizeBytes === 'number' ? fileObj.sizeBytes : undefined;
      };

      const baseVal = validateReportUpload({
        fileName: baselineFile?.fileName,
        mimeType: baselineFile?.mimeType,
        sizeBytes: resolveSize(baselineFile),
        reportText: typeof baselineText === 'string' ? baselineText : undefined,
      });
      if (!baseVal.valid) {
        return res.status(400).json({ error: `Baseline report invalid: ${baseVal.error}` });
      }

      const followVal = validateReportUpload({
        fileName: followUpFile?.fileName,
        mimeType: followUpFile?.mimeType,
        sizeBytes: resolveSize(followUpFile),
        reportText: typeof followUpText === 'string' ? followUpText : undefined,
      });
      if (!followVal.valid) {
        return res.status(400).json({ error: `Follow-up report invalid: ${followVal.error}` });
      }

      const ai = getGenAIClient();

      const extractSourceText = async (
        rawText: unknown,
        fileObj: any,
        roleLabel: string
      ): Promise<string> => {
        if (typeof rawText === 'string' && rawText.trim().length >= 25) {
          return rawText.trim().slice(0, 35000);
        }
        if (fileObj?.mimeType === 'text/plain' && typeof fileObj?.base64 === 'string') {
          return Buffer.from(fileObj.base64, 'base64').toString('utf-8').trim().slice(0, 35000);
        }
        if (fileObj?.base64 && fileObj?.mimeType) {
          const ocrResp = await generateContentWithRetry(ai, {
            model: 'gemini-4-hydrogen',
            contents: [
              {
                inlineData: {
                  mimeType: fileObj.mimeType,
                  data: fileObj.base64,
                },
              },
              {
                text: `Transcribe ALL text verbatim from this ${roleLabel} oncology document. Preserve every measurement, unit (mm, cm, ng/mL, %), date, biomarker score, and negative statement exactly. Mark illegible text as [UNREADABLE]. Output ONLY the transcribed text.`,
              },
            ],
            config: {
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            },
          });
          return (ocrResp.text || '').trim().slice(0, 35000);
        }
        return '';
      };

      const [resolvedBaseline, resolvedFollowUp] = await Promise.all([
        extractSourceText(baselineText, baselineFile, 'baseline'),
        extractSourceText(followUpText, followUpFile, 'follow-up'),
      ]);

      if (resolvedBaseline.length < 25 || resolvedFollowUp.length < 25) {
        return res.status(400).json({
          error: 'Both baseline and follow-up reports must contain readable clinical text.',
        });
      }

      const comparisonPrompt = `${MEDICAL_SAFETY_SYSTEM_POLICY}

Compare these two oncology reports chronologically (BASELINE vs FOLLOW-UP).
STRICT RULES:
1. Extract every measurable lesion, lymph node, tumor marker, or numeric lab present across the two reports.
2. Convert cm and mm carefully when determining direction (1 cm = 10 mm; e.g., 2.4 cm to 16 mm is DECREASED, not increased).
3. Copy exact verbatim substrings from the baseline and follow-up documents into baselineQuote and followUpQuote so each change can be verified programmatically.
4. Separate biomarkers that genuinely changed or were clarified (e.g., equivocal -> FISH negative) from markers simply not re-tested on follow-up (use changeType "missing_in_followup").
5. Keep plain-English notes calm, concise (1-2 sentences), and free of hashtags or markdown symbols.
6. Generate 2-4 specific, grounded questions the patient can ask their oncologist about these changes.

BASELINE REPORT:
"""
${resolvedBaseline.slice(0, 18000)}
"""

FOLLOW-UP REPORT:
"""
${resolvedFollowUp.slice(0, 18000)}
"""`;

      const response = await generateContentWithRetry(ai, {
        model: 'gemini-4-hydrogen',
        contents: comparisonPrompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              baselineLabel: { type: Type.STRING },
              baselineDate: { type: Type.STRING },
              followUpLabel: { type: Type.STRING },
              followUpDate: { type: Type.STRING },
              summaryPlainEnglish: { type: Type.STRING },
              whatComparisonDoesNotEstablish: { type: Type.STRING },
              measurementChanges: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    siteOrMetric: { type: Type.STRING },
                    baselineValueText: { type: Type.STRING },
                    followUpValueText: { type: Type.STRING },
                    reportedDirection: { type: Type.STRING },
                    verifiedDeltaText: { type: Type.STRING },
                    baselineQuote: { type: Type.STRING },
                    followUpQuote: { type: Type.STRING },
                    plainEnglishNote: { type: Type.STRING },
                  },
                  required: [
                    'siteOrMetric',
                    'baselineValueText',
                    'followUpValueText',
                    'reportedDirection',
                    'verifiedDeltaText',
                    'baselineQuote',
                    'followUpQuote',
                    'plainEnglishNote',
                  ],
                },
              },
              biomarkerChanges: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    marker: { type: Type.STRING },
                    baselineStatus: { type: Type.STRING },
                    followUpStatus: { type: Type.STRING },
                    changeType: { type: Type.STRING },
                    baselineQuote: { type: Type.STRING },
                    followUpQuote: { type: Type.STRING },
                    plainEnglishNote: { type: Type.STRING },
                  },
                  required: [
                    'marker',
                    'baselineStatus',
                    'followUpStatus',
                    'changeType',
                    'baselineQuote',
                    'followUpQuote',
                    'plainEnglishNote',
                  ],
                },
              },
              newOrResolvedFindings: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    item: { type: Type.STRING },
                    status: { type: Type.STRING },
                    quote: { type: Type.STRING },
                    plainEnglish: { type: Type.STRING },
                    sourceReport: { type: Type.STRING },
                  },
                  required: ['item', 'status', 'quote', 'plainEnglish', 'sourceReport'],
                },
              },
              clinicianQuestions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: [
              'baselineLabel',
              'baselineDate',
              'followUpLabel',
              'followUpDate',
              'summaryPlainEnglish',
              'whatComparisonDoesNotEstablish',
              'measurementChanges',
              'biomarkerChanges',
              'newOrResolvedFindings',
              'clinicianQuestions',
            ],
          },
        },
      });

      const parsed = safeParseModelJson<Record<string, any>>(response.text, {});
      const normalizeDir = (d: unknown): ChangeDirection => {
        const s = String(d || '').toLowerCase();
        if (s === 'decreased' || s === 'increased' || s === 'stable' || s === 'new_finding' || s === 'resolved') {
          return s;
        }
        return 'uncertain';
      };

      const normalizeBmType = (
        t: unknown
      ): 'unchanged' | 'clarified' | 'changed' | 'new' | 'missing_in_followup' => {
        const s = String(t || '').toLowerCase();
        if (
          s === 'unchanged' ||
          s === 'clarified' ||
          s === 'changed' ||
          s === 'new' ||
          s === 'missing_in_followup'
        ) {
          return s;
        }
        return 'changed';
      };

      const verified = verifyReportComparisonAgainstSources({
        analysisMode: 'live_ai',
        baselineLabel: String(parsed.baselineLabel || baselineFile?.fileName || 'Baseline Report'),
        baselineDate: String(parsed.baselineDate || 'Date not specified'),
        followUpLabel: String(parsed.followUpLabel || followUpFile?.fileName || 'Follow-Up Report'),
        followUpDate: String(parsed.followUpDate || 'Date not specified'),
        baselineSourceText: resolvedBaseline,
        followUpSourceText: resolvedFollowUp,
        summaryPlainEnglish: String(
          parsed.summaryPlainEnglish ||
            'Comparison completed. Review the verified measurements and biomarker changes below with your oncology care team.'
        ),
        whatComparisonDoesNotEstablish: String(
          parsed.whatComparisonDoesNotEstablish ||
            'Comparing text across two reports does not replace a formal radiology response review or clinical examination.'
        ),
        measurementChanges: Array.isArray(parsed.measurementChanges)
          ? parsed.measurementChanges.map((m: any, idx: number) => ({
              id: `mc-live-${idx + 1}`,
              siteOrMetric: String(m.siteOrMetric || 'Measured finding'),
              baselineValueText: String(m.baselineValueText || 'Not stated'),
              followUpValueText: String(m.followUpValueText || 'Not stated'),
              reportedDirection: normalizeDir(m.reportedDirection),
              verifiedDeltaText: String(m.verifiedDeltaText || 'Review with clinician'),
              verifiedPercentChange: null,
              baselineQuote: String(m.baselineQuote || ''),
              followUpQuote: String(m.followUpQuote || ''),
              plainEnglishNote: String(m.plainEnglishNote || ''),
            }))
          : [],
        biomarkerChanges: Array.isArray(parsed.biomarkerChanges)
          ? parsed.biomarkerChanges.map((b: any, idx: number) => ({
              id: `bm-live-${idx + 1}`,
              marker: String(b.marker || 'Biomarker'),
              baselineStatus: String(b.baselineStatus || 'Not stated'),
              followUpStatus: String(b.followUpStatus || 'Not stated'),
              changeType: normalizeBmType(b.changeType),
              baselineQuote: String(b.baselineQuote || ''),
              followUpQuote: String(b.followUpQuote || ''),
              plainEnglishNote: String(b.plainEnglishNote || ''),
            }))
          : [],
        newOrResolvedFindings: Array.isArray(parsed.newOrResolvedFindings)
          ? parsed.newOrResolvedFindings.map((f: any, idx: number) => ({
              id: `nrf-live-${idx + 1}`,
              item: String(f.item || 'Finding'),
              status:
                f.status === 'new' || f.status === 'resolved' ? f.status : 'persistent',
              quote: String(f.quote || ''),
              plainEnglish: String(f.plainEnglish || ''),
              sourceReport: f.sourceReport === 'baseline' ? 'baseline' : 'followup',
            }))
          : [],
        clinicianQuestions: Array.isArray(parsed.clinicianQuestions)
          ? parsed.clinicianQuestions.slice(0, 6).map((q: unknown) => String(q))
          : [],
      });

      return res.json(verified);
    } catch (error: unknown) {
      logSafeApiError('/api/compare-reports', error);
      const safe = formatSafeClientError(error, 'Failed to compare reports.');
      return res.status(safe.status).json({ error: safe.message });
    }
  });

  return app;
}

async function startServer() {
  const app = createApiApp();
  const PORT = 3000;

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Verdant Oncology server listening on http://0.0.0.0:${PORT}`);
  });
}

// Only bind port 3000 when executed directly (allows automated integration tests to import createApiApp cleanly)
const isDirectExecution =
  typeof process.argv[1] === 'string' && path.resolve(process.argv[1]) === __filename;

if (isDirectExecution) {
  startServer();
}
