/**
 * Official OpenFDA Drug Label + NLM RxNorm Client.
 * Free, keyless public U.S. government APIs:
 *   - https://rxnav.nlm.nih.gov/REST/
 *   - https://api.fda.gov/drug/label.json
 *
 * SAFETY & HONESTY:
 * - Zero fabricated fallback records.
 * - Fixed official HTTPS hosts only (no user-supplied URLs).
 * - Official FDA drug-label excerpts are reference text, NOT personalized
 *   pharmacist review or exhaustive interaction guarantees.
 */

export type ExternalFetchLike = (
  input: string | URL,
  init?: RequestInit
) => Promise<{
  ok: boolean;
  status: number;
  json: () => Promise<unknown>;
}>;

export interface OpenFdaDrugLabelSummary {
  brandName: string;
  genericName: string;
  manufacturer: string;
  rxCui: string | null;
  normalizedRxName: string | null;
  setId: string | null;
  effectiveTime: string;
  warningsSnippet: string;
  drugInteractionsSnippet: string;
  boxedWarningSnippet: string;
  coMedMentionFound: boolean | null;
  coMedMatchContext: string | null;
  fdaLabelUrl: string;
  rxNormUrl: string | null;
  sourceAttribution: 'U.S. FDA openFDA Drug Label API & NLM RxNorm';
  disclaimer: string;
}

export interface DrugReferenceResponse {
  queryDrug: string;
  queryCoMed: string | null;
  rxCui: string | null;
  normalizedName: string | null;
  labels: OpenFdaDrugLabelSummary[];
  cached: boolean;
  queriedAt: string;
  sources: {
    openFda: string;
    rxNorm: string;
  };
  disclaimer: string;
}

export class OpenFdaClientError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'OpenFdaClientError';
    this.status = status;
  }
}

const CACHE_TTL_MS = 10 * 60 * 1000;
const MAX_CACHE_ENTRIES = 64;
const FDA_DISCLAIMER =
  'Official FDA structured product label excerpts and NLM RxNorm normalization for educational reference only. Absence of a co-medication mention does NOT guarantee safety — always confirm with an oncology pharmacist.';

export function sanitizeDrugTerm(raw: unknown, maxLen = 80): string {
  if (typeof raw !== 'string') return '';
  // Extract primary drug token before parenthetical notes like "Oxaliplatin (Eloxatin / FOLFOX)"
  const primary = raw.split('(')[0].split('/')[0];
  return primary
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/[^a-zA-Z0-9\s\-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function truncateText(raw: unknown, maxLen = 650): string {
  const str = Array.isArray(raw)
    ? raw.filter((x) => typeof x === 'string').join(' ')
    : typeof raw === 'string'
    ? raw
    : '';
  const clean = str.replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  return clean.length > maxLen ? `${clean.slice(0, maxLen - 1).trim()}…` : clean;
}

function extractContextSnippet(haystack: string, needle: string, radius = 140): string | null {
  if (!haystack || !needle) return null;
  const lowerHay = haystack.toLowerCase();
  const lowerNeedle = needle.toLowerCase();
  const idx = lowerHay.indexOf(lowerNeedle);
  if (idx === -1) return null;
  const start = Math.max(0, idx - radius);
  const end = Math.min(haystack.length, idx + needle.length + radius);
  const prefix = start > 0 ? '…' : '';
  const suffix = end < haystack.length ? '…' : '';
  return `${prefix}${haystack.slice(start, end).trim()}${suffix}`;
}

export function buildRxNormUrl(drugName: string): string {
  const params = new URLSearchParams({ name: drugName });
  return `https://rxnav.nlm.nih.gov/REST/rxcui.json?${params.toString()}`;
}

export function buildOpenFdaLabelUrl(drugName: string, limit = 2): string {
  const safeTerm = drugName.replace(/"/g, '').trim();
  const search = `openfda.generic_name:"${safeTerm}"+openfda.brand_name:"${safeTerm}"`;
  const params = new URLSearchParams({
    search,
    limit: String(Math.min(Math.max(1, limit), 5)),
  });
  return `https://api.fda.gov/drug/label.json?${params.toString()}`;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

export function createOpenFdaClient(options?: {
  fetchImpl?: ExternalFetchLike;
  timeoutMs?: number;
}) {
  const fetchImpl: ExternalFetchLike = options?.fetchImpl ?? (globalThis.fetch as ExternalFetchLike);
  const timeoutMs = options?.timeoutMs ?? 8000;
  const cache = new Map<string, { expiresAt: number; payload: DrugReferenceResponse }>();

  async function fetchJsonWithTimeout(url: string): Promise<{ status: number; ok: boolean; body: unknown }> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetchImpl(url, {
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });
      if (response.status === 404) {
        return { status: 404, ok: false, body: null };
      }
      if (!response.ok) {
        throw new OpenFdaClientError(
          `Upstream drug reference API returned HTTP ${response.status}.`,
          response.status === 429 ? 429 : 502
        );
      }
      const body = await response.json();
      return { status: response.status, ok: true, body };
    } catch (err) {
      if (err instanceof OpenFdaClientError) throw err;
      if (err instanceof Error && err.name === 'AbortError') {
        throw new OpenFdaClientError('Drug reference lookup timed out. Please retry shortly.', 504);
      }
      throw new OpenFdaClientError('Unable to reach official OpenFDA / RxNorm services.', 502);
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    async lookupDrug(rawDrug: unknown, rawCoMed?: unknown): Promise<DrugReferenceResponse> {
      const queryDrug = sanitizeDrugTerm(rawDrug);
      const queryCoMed = sanitizeDrugTerm(rawCoMed) || null;

      if (!queryDrug || queryDrug.length < 2) {
        throw new OpenFdaClientError('Please enter a valid medication name (at least 2 characters).', 400);
      }

      const cacheKey = `${queryDrug.toLowerCase()}||${(queryCoMed || '').toLowerCase()}`;
      const hit = cache.get(cacheKey);
      if (hit && hit.expiresAt > Date.now()) {
        return { ...hit.payload, cached: true };
      }

      // 1) Normalize via NLM RxNorm (best-effort; continues if RxNorm unavailable/empty)
      let rxCui: string | null = null;
      let normalizedName: string | null = null;
      try {
        const rxRes = await fetchJsonWithTimeout(buildRxNormUrl(queryDrug));
        if (rxRes.ok && isRecord(rxRes.body) && isRecord(rxRes.body.idGroup)) {
          const ids = rxRes.body.idGroup.rxnormId;
          if (Array.isArray(ids) && typeof ids[0] === 'string' && /^\d+$/.test(ids[0])) {
            rxCui = ids[0];
          }
          if (typeof rxRes.body.idGroup.name === 'string') {
            normalizedName = rxRes.body.idGroup.name;
          }
        }
      } catch {
        // Non-fatal: still query openFDA directly using sanitized drug term
      }

      // 2) Query OpenFDA official drug labeling
      const fdaUrl = buildOpenFdaLabelUrl(queryDrug, 2);
      const fdaRes = await fetchJsonWithTimeout(fdaUrl);
      const results =
        fdaRes.ok && isRecord(fdaRes.body) && Array.isArray(fdaRes.body.results)
          ? fdaRes.body.results
          : [];

      const labels: OpenFdaDrugLabelSummary[] = results
        .filter((item): item is Record<string, unknown> => isRecord(item))
        .slice(0, 2)
        .map((item) => {
          const openfda = isRecord(item.openfda) ? item.openfda : {};
          const brandName =
            Array.isArray(openfda.brand_name) && typeof openfda.brand_name[0] === 'string'
              ? openfda.brand_name[0]
              : queryDrug;
          const genericName =
            Array.isArray(openfda.generic_name) && typeof openfda.generic_name[0] === 'string'
              ? openfda.generic_name[0]
              : normalizedName || queryDrug;
          const manufacturer =
            Array.isArray(openfda.manufacturer_name) && typeof openfda.manufacturer_name[0] === 'string'
              ? openfda.manufacturer_name[0]
              : 'Not listed';
          const setId = typeof item.set_id === 'string' && /^[a-zA-Z0-9\-]+$/.test(item.set_id) ? item.set_id : null;
          const rawEff = typeof item.effective_time === 'string' ? item.effective_time : '';
          const effectiveTime = /^\d{8}$/.test(rawEff)
            ? `${rawEff.slice(0, 4)}-${rawEff.slice(4, 6)}-${rawEff.slice(6, 8)}`
            : rawEff || 'Not listed';

          const fullInteractions = truncateText(item.drug_interactions, 4000);
          const fullWarnings = truncateText(item.warnings_and_cautions ?? item.warnings, 4000);
          const fullBoxed = truncateText(item.boxed_warning, 600);

          let coMedMentionFound: boolean | null = null;
          let coMedMatchContext: string | null = null;
          if (queryCoMed && queryCoMed.length >= 3) {
            const combined = `${fullInteractions} ${fullWarnings} ${fullBoxed}`;
            const context = extractContextSnippet(combined, queryCoMed);
            coMedMentionFound = Boolean(context);
            coMedMatchContext = context;
          }

          const fdaLabelUrl = setId
            ? `https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${encodeURIComponent(setId)}`
            : 'https://open.fda.gov/apis/drug/label/';

          return {
            brandName,
            genericName,
            manufacturer,
            rxCui,
            normalizedRxName: normalizedName,
            setId,
            effectiveTime,
            warningsSnippet: truncateText(fullWarnings, 520),
            drugInteractionsSnippet: truncateText(fullInteractions, 620),
            boxedWarningSnippet: fullBoxed,
            coMedMentionFound,
            coMedMatchContext,
            fdaLabelUrl,
            rxNormUrl: rxCui ? `https://mor.nlm.nih.gov/download/rxnav/RxNormAPIs.html` : null,
            sourceAttribution: 'U.S. FDA openFDA Drug Label API & NLM RxNorm',
            disclaimer: FDA_DISCLAIMER,
          };
        });

      const payload: DrugReferenceResponse = {
        queryDrug,
        queryCoMed,
        rxCui,
        normalizedName,
        labels,
        cached: false,
        queriedAt: new Date().toISOString(),
        sources: {
          openFda: 'https://open.fda.gov/apis/drug/label/',
          rxNorm: 'https://mor.nlm.nih.gov/download/rxnav/RxNormAPIs.html',
        },
        disclaimer: FDA_DISCLAIMER,
      };

      if (cache.size >= MAX_CACHE_ENTRIES) {
        const oldestKey = cache.keys().next().value;
        if (oldestKey) cache.delete(oldestKey);
      }
      cache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, payload });

      return payload;
    },
  };
}
