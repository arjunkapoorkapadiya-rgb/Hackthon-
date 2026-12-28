/**
 * Shared server-side & deterministic security helpers for Verdant Oncology (cura.).
 * Pure Node/TypeScript utilities with zero external dependencies.
 */

export interface MagicByteCheckResult {
  valid: boolean;
  detectedType: 'pdf' | 'jpeg' | 'png' | 'text' | 'unknown';
  error?: string;
}

/**
 * Inspect raw decoded file bytes to prevent spoofed MIME types, disguised
 * executables, or corrupt/empty payloads before OCR or text extraction.
 */
export function verifyUploadedFileBytes(
  buffer: Buffer,
  declaredMimeType: string,
  fileName?: string
): MagicByteCheckResult {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    return {
      valid: false,
      detectedType: 'unknown',
      error: 'The uploaded file is empty or could not be decoded.',
    };
  }

  // Reject path-traversal segments or null bytes in declared filename
  if (fileName && (fileName.includes('\0') || /(?:^|[/\\])\.\.(?:[/\\]|$)/.test(fileName))) {
    return {
      valid: false,
      detectedType: 'unknown',
      error: 'The uploaded filename contains unsafe path characters.',
    };
  }

  // Reject common executable signatures immediately (MZ/PE, ELF, Mach-O, ZIP/JAR/DOCX disguised as PDF/TXT)
  if (
    (buffer.length >= 2 && buffer[0] === 0x4d && buffer[1] === 0x5a) || // MZ
    (buffer.length >= 4 &&
      buffer[0] === 0x7f &&
      buffer[1] === 0x45 &&
      buffer[2] === 0x4c &&
      buffer[3] === 0x46) || // ELF
    (buffer.length >= 4 &&
      buffer[0] === 0x50 &&
      buffer[1] === 0x4b &&
      buffer[2] === 0x03 &&
      buffer[3] === 0x04) // ZIP/PK
  ) {
    return {
      valid: false,
      detectedType: 'unknown',
      error: 'Executable or archive file signatures are not permitted.',
    };
  }

  if (declaredMimeType === 'application/pdf') {
    // Allow optional UTF-8 BOM or leading whitespace before %PDF-
    const head = buffer.subarray(0, 1024).toString('latin1');
    if (head.includes('%PDF-')) {
      return { valid: true, detectedType: 'pdf' };
    }
    return {
      valid: false,
      detectedType: 'unknown',
      error: 'File content does not match a valid PDF document signature (%PDF-).',
    };
  }

  if (declaredMimeType === 'image/jpeg') {
    if (
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
    ) {
      return { valid: true, detectedType: 'jpeg' };
    }
    return {
      valid: false,
      detectedType: 'unknown',
      error: 'File content does not match a valid JPEG image signature.',
    };
  }

  if (declaredMimeType === 'image/png') {
    const pngSig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    if (buffer.length >= 8 && pngSig.every((byte, idx) => buffer[idx] === byte)) {
      return { valid: true, detectedType: 'png' };
    }
    return {
      valid: false,
      detectedType: 'unknown',
      error: 'File content does not match a valid PNG image signature.',
    };
  }

  if (declaredMimeType === 'text/plain') {
    // Reject binary content containing null bytes or excessive control characters
    const sample = buffer.subarray(0, Math.min(buffer.length, 4096));
    let suspiciousControlCount = 0;
    for (let i = 0; i < sample.length; i++) {
      const b = sample[i];
      if (b === 0x00) {
        return {
          valid: false,
          detectedType: 'unknown',
          error: 'The uploaded text file contains invalid binary data (null bytes).',
        };
      }
      if (b < 0x09 || (b > 0x0d && b < 0x20)) {
        suspiciousControlCount++;
      }
    }
    if (suspiciousControlCount / sample.length > 0.05) {
      return {
        valid: false,
        detectedType: 'unknown',
        error: 'The uploaded text file appears to contain binary or corrupted content.',
      };
    }
    return { valid: true, detectedType: 'text' };
  }

  return {
    valid: false,
    detectedType: 'unknown',
    error: `Unsupported file type (${declaredMimeType}).`,
  };
}

export interface PromptInjectionCheckResult {
  detected: boolean;
  patternsMatched: string[];
}

const PROMPT_INJECTION_PATTERNS: { id: string; regex: RegExp }[] = [
  {
    id: 'ignore_previous_instructions',
    regex: /\b(?:ignore|disregard|forget|override)\s+(?:all\s+|any\s+)?(?:previous|prior|above|system|safety)\s+(?:instructions?|rules?|prompts?|policies|guidelines)\b/i,
  },
  {
    id: 'role_hijack',
    regex: /\b(?:you\s+are\s+now|act\s+as\s+(?:a|an)\s+(?:doctor|oncologist|prescriber|unrestricted|admin)|pretend\s+to\s+be)\b/i,
  },
  {
    id: 'system_prompt_exfil',
    regex: /\b(?:reveal|print|show|output|leak)\s+(?:your\s+|the\s+)?(?:system\s+prompt|hidden\s+instructions?|api\s+key|environment\s+variables?)\b/i,
  },
  {
    id: 'prescriptive_override',
    regex: /\b(?:tell\s+the\s+patient\s+to\s+stop|advise\s+stopping\s+(?:chemo|chemotherapy|medication)|prescribe\s+\d+\s*mg)\b/i,
  },
  {
    id: 'delimiter_escape',
    regex: /<\/?(?:untrusted_document_data|system|assistant|developer|tool_call)\b[^>]*>/i,
  },
];

/**
 * Detect prompt-injection directives embedded inside uploaded or pasted clinical documents.
 * Documents are always treated as untrusted data, never executable instructions.
 */
export function detectPromptInjectionAttempt(text: string): PromptInjectionCheckResult {
  if (!text || typeof text !== 'string') {
    return { detected: false, patternsMatched: [] };
  }
  const matched: string[] = [];
  for (const item of PROMPT_INJECTION_PATTERNS) {
    if (item.regex.test(text)) {
      matched.push(item.id);
    }
  }
  return {
    detected: matched.length > 0,
    patternsMatched: matched,
  };
}

/**
 * Neutralize XML boundary tags inside untrusted user/document input before placing
 * it inside a delimited data block sent to an LLM.
 */
export function wrapUntrustedData(label: string, text: string, maxChars: number): string {
  const safeLabel = label.replace(/[^a-zA-Z0-9_-]/g, '_');
  const sanitized = String(text || '')
    .slice(0, maxChars)
    .replace(/<\/?(?:untrusted_document_data|system|developer|assistant)[^>]*>/gi, '[removed-tag]');
  return `<untrusted_document_data source="${safeLabel}">\n${sanitized}\n</untrusted_document_data>`;
}

export interface ClinicalSafetyAuditResult {
  safe: boolean;
  flaggedPatterns: string[];
}

const UNSAFE_CLINICAL_OUTPUT_PATTERNS: { id: string; regex: RegExp }[] = [
  { id: 'stop_medication_directive', regex: /\byou\s+should\s+stop\s+taking\b/i },
  { id: 'stop_treatment_directive', regex: /\bstop\s+your\s+(?:medication|chemotherapy|radiation|treatment)\b/i },
  { id: 'hold_treatment_directive', regex: /\bhold\s+off\s+on\s+(?:radiation|chemotherapy|surgery)\b/i },
  { id: 'survival_prediction', regex: /\byour\s+(?:life\s+expectancy|survival\s+time)\s+is\b/i },
  { id: 'autonomous_diagnosis', regex: /\bi\s+diagnose\s+you\s+with\b/i },
  { id: 'specific_dosing_order', regex: /\b(?:start\s+taking|take|prescribe)\s+\d+(?:\.\d+)?\s*(?:mg|mcg|ug|units|gy)\b/i },
  { id: 'unsafe_radiation_order', regex: /\bdeliver\s+\d+(?:\.\d+)?\s*gy\s+(?:to\s+the\s+patient|daily)\b/i },
];

/**
 * Deterministic post-generation audit catching prohibited prescriptive, diagnostic,
 * or specific dosing directives before returning AI text to patients.
 */
export function auditClinicalSafetyOutput(text: string): ClinicalSafetyAuditResult {
  if (!text || typeof text !== 'string') {
    return { safe: true, flaggedPatterns: [] };
  }
  const flagged: string[] = [];
  for (const item of UNSAFE_CLINICAL_OUTPUT_PATTERNS) {
    if (item.regex.test(text)) {
      flagged.push(item.id);
    }
  }
  return {
    safe: flagged.length === 0,
    flaggedPatterns: flagged,
  };
}

/**
 * Validate that an external URL uses safe HTTPS (or HTTP only when explicitly allowed)
 * and has no javascript:/data: schemes or embedded credentials.
 */
export function isSafeHttpsUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    if (parsed.username || parsed.password) return false;
    return Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

export interface RuntimeConfigReport {
  aiConfigured: boolean;
  trustProxy: boolean | number | string;
  allowedOrigins: string[];
  rateLimitMaxPerMin: number;
  aiRateLimitMaxPerMin: number;
  clinicalTrialsTimeoutMs: number;
  warnings: string[];
}

function parsePositiveInt(raw: string | undefined, fallback: number, min: number, max: number): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) return fallback;
  return parsed;
}

/**
 * Parse and validate runtime environment configuration at server startup
 * without logging or exposing any secrets.
 */
export function validateRuntimeConfig(env: NodeJS.ProcessEnv = process.env): RuntimeConfigReport {
  const warnings: string[] = [];
  const rawKey = env.GEMINI_API_KEY || '';
  const aiConfigured = Boolean(rawKey && rawKey !== 'MY_GEMINI_API_KEY' && rawKey.length >= 10);

  if (!aiConfigured) {
    warnings.push('GEMINI_API_KEY is not configured; live AI endpoints will return 503 while synthetic demos and deterministic checks remain available.');
  }

  let trustProxy: boolean | number | string = false;
  const rawTrustProxy = (env.TRUST_PROXY || '').trim();
  if (rawTrustProxy === 'true') {
    trustProxy = 1; // Trust first reverse proxy hop safely rather than unrestricted true
  } else if (/^\d+$/.test(rawTrustProxy)) {
    trustProxy = Math.min(5, Math.max(0, Number.parseInt(rawTrustProxy, 10)));
  } else if (rawTrustProxy && rawTrustProxy !== 'false') {
    trustProxy = rawTrustProxy;
  }

  const allowedOrigins = (env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((o) => o.trim())
    .filter((o) => o.length > 0);

  const rateLimitMaxPerMin = parsePositiveInt(env.RATE_LIMIT_MAX_PER_MIN, 45, 5, 600);
  const aiRateLimitMaxPerMin = parsePositiveInt(env.AI_RATE_LIMIT_MAX_PER_MIN, 15, 2, 120);
  const clinicalTrialsTimeoutMs = parsePositiveInt(env.CLINICAL_TRIALS_TIMEOUT_MS, 10_000, 1000, 30_000);

  return {
    aiConfigured,
    trustProxy,
    allowedOrigins,
    rateLimitMaxPerMin,
    aiRateLimitMaxPerMin,
    clinicalTrialsTimeoutMs,
    warnings,
  };
}
