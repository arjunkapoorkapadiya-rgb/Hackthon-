/**
 * Official ClinicalTrials.gov REST API v2 client helper.
 * Features: strict input validation, bounded TTL caching, request timeouts,
 * pagination support, explicit eligibility disclaimers, and zero fabricated records.
 */

export const ALLOWED_TRIAL_STATUSES = [
  'RECRUITING',
  'NOT_YET_RECRUITING',
  'ACTIVE_NOT_RECRUITING',
  'ENROLLING_BY_INVITATION',
] as const;

export type TrialOverallStatus = (typeof ALLOWED_TRIAL_STATUSES)[number];

export const ALLOWED_TRIAL_PHASES = [
  'EARLY_PHASE1',
  'PHASE1',
  'PHASE2',
  'PHASE3',
  'PHASE4',
] as const;

export type TrialPhaseFilter = (typeof ALLOWED_TRIAL_PHASES)[number];

export interface ClinicalTrialSearchRequest {
  conditionOrBiomarker?: string;
  biomarker?: string;
  location?: string;
  status?: string;
  phase?: string;
  pageSize?: number;
  pageToken?: string;
}

export interface ClinicalTrialLocationItem {
  facility: string;
  city: string;
  state?: string;
  country: string;
}

export interface LiveClinicalTrialItem {
  nctId: string;
  title: string;
  officialTitle: string;
  status: string;
  phase: string;
  interventions: string;
  briefSummary: string;
  eligibilityCriteriaSnippet: string;
  locations: string;
  locationDetails: ClinicalTrialLocationItem[];
  lastUpdated: string;
  url: string;
  matchQualification: 'potentially_relevant_study_not_confirmed_eligibility';
}

export interface ClinicalTrialSearchResponse {
  trials: LiveClinicalTrialItem[];
  totalCount: number;
  nextPageToken: string | null;
  pageSize: number;
  cached: boolean;
  queriedAt: string;
  sourceRegistry: 'ClinicalTrials.gov API v2';
  eligibilityDisclaimer: string;
}

export type TrialsFetchLike = (
  input: string | URL,
  init?: RequestInit
) => Promise<{
  ok: boolean;
  status: number;
  json: () => Promise<unknown>;
}>;

const ELIGIBILITY_DISCLAIMER =
  'Potentially relevant study based on keyword search only — NOT confirmed eligibility. Always verify full inclusion/exclusion criteria with your oncology team or the trial coordinator.';

const CACHE_TTL_MS = 5 * 60 * 1000;
const MAX_CACHE_ENTRIES = 64;
const NCT_ID_REGEX = /^NCT\d{8}$/i;

export class ClinicalTrialsClientError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ClinicalTrialsClientError';
    this.status = status;
  }
}

function sanitizeQueryText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export interface ValidatedTrialSearchParams {
  term: string;
  biomarker: string;
  location: string;
  status: TrialOverallStatus;
  phase: TrialPhaseFilter | '';
  pageSize: number;
  pageToken: string;
}

export function validateTrialSearchRequest(
  raw: ClinicalTrialSearchRequest
): { valid: true; value: ValidatedTrialSearchParams } | { valid: false; error: string } {
  const term = sanitizeQueryText(raw?.conditionOrBiomarker, 140);
  const biomarker = sanitizeQueryText(raw?.biomarker, 80);
  const location = sanitizeQueryText(raw?.location, 80);

  if (!term && !biomarker) {
    return {
      valid: false,
      error: 'Please enter a cancer condition or biomarker to search ClinicalTrials.gov.',
    };
  }

  const rawStatus = sanitizeQueryText(raw?.status, 40).toUpperCase();
  let status: TrialOverallStatus = 'RECRUITING';
  if (rawStatus) {
    if (!(ALLOWED_TRIAL_STATUSES as readonly string[]).includes(rawStatus)) {
      return {
        valid: false,
        error: `Unsupported trial status "${rawStatus}". Allowed values: ${ALLOWED_TRIAL_STATUSES.join(', ')}.`,
      };
    }
    status = rawStatus as TrialOverallStatus;
  }

  const rawPhase = sanitizeQueryText(raw?.phase, 24).toUpperCase();
  let phase: TrialPhaseFilter | '' = '';
  if (rawPhase && rawPhase !== 'ALL') {
    if (!(ALLOWED_TRIAL_PHASES as readonly string[]).includes(rawPhase)) {
      return {
        valid: false,
        error: `Unsupported trial phase "${rawPhase}". Allowed values: ${ALLOWED_TRIAL_PHASES.join(', ')}.`,
      };
    }
    phase = rawPhase as TrialPhaseFilter;
  }

  const parsedPageSize =
    typeof raw?.pageSize === 'number' && Number.isFinite(raw.pageSize)
      ? Math.floor(raw.pageSize)
      : 6;
  const pageSize = Math.max(1, Math.min(20, parsedPageSize));

  const pageToken = sanitizeQueryText(raw?.pageToken, 160);
  if (pageToken && !/^[a-zA-Z0-9._~:/?#[\]@!$&'()*+,;=-]+$/.test(pageToken)) {
    return { valid: false, error: 'Invalid pagination token.' };
  }

  return {
    valid: true,
    value: {
      term,
      biomarker,
      location,
      status,
      phase,
      pageSize,
      pageToken,
    },
  };
}

export function buildClinicalTrialsApiUrl(params: ValidatedTrialSearchParams): string {
  const combinedQuery = [params.term, params.biomarker].filter(Boolean).join(' ');
  const qs = new URLSearchParams({
    'query.term': combinedQuery,
    'filter.overallStatus': params.status,
    pageSize: String(params.pageSize),
    countTotal: 'true',
  });

  if (params.location) {
    qs.set('query.locn', params.location);
  }
  if (params.phase) {
    qs.set('filter.advanced', `AREA[Phase]${params.phase}`);
  }
  if (params.pageToken) {
    qs.set('pageToken', params.pageToken);
  }

  return `https://clinicaltrials.gov/api/v2/studies?${qs.toString()}`;
}

function formatEligibilitySnippet(raw: unknown): string {
  if (typeof raw !== 'string' || !raw.trim()) {
    return 'Eligibility criteria not provided in API summary; review full study record on ClinicalTrials.gov.';
  }
  const normalized = raw.replace(/\s+/g, ' ').trim();
  return normalized.length > 360 ? `${normalized.slice(0, 357)}…` : normalized;
}

export function createClinicalTrialsClient(options?: {
  fetchImpl?: TrialsFetchLike;
  timeoutMs?: number;
  cacheTtlMs?: number;
}) {
  const fetchImpl: TrialsFetchLike = options?.fetchImpl ?? ((url, init) => fetch(url, init));
  const timeoutMs = options?.timeoutMs ?? 10_000;
  const cacheTtlMs = options?.cacheTtlMs ?? CACHE_TTL_MS;
  const cache = new Map<string, { expiresAt: number; payload: ClinicalTrialSearchResponse }>();

  function pruneCache(now: number) {
    for (const [key, entry] of cache.entries()) {
      if (now >= entry.expiresAt) {
        cache.delete(key);
      }
    }
    while (cache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = cache.keys().next().value;
      if (!oldestKey) break;
      cache.delete(oldestKey);
    }
  }

  async function search(
    rawRequest: ClinicalTrialSearchRequest
  ): Promise<ClinicalTrialSearchResponse> {
    const validated = validateTrialSearchRequest(rawRequest);
    if (!validated.valid) {
      throw new ClinicalTrialsClientError(validated.error, 400);
    }

    const apiUrl = buildClinicalTrialsApiUrl(validated.value);
    const now = Date.now();
    const cached = cache.get(apiUrl);
    if (cached && now < cached.expiresAt) {
      return {
        ...cached.payload,
        cached: true,
      };
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    let ctRes: Awaited<ReturnType<TrialsFetchLike>>;
    try {
      ctRes = await fetchImpl(apiUrl, {
        headers: {
          Accept: 'application/json',
          'User-Agent': 'Verdant-Oncology-Cura/2.0',
        },
        signal: controller.signal,
      });
    } catch (err: unknown) {
      const name = (err as { name?: string })?.name || '';
      if (name === 'AbortError' || name === 'TimeoutError') {
        throw new ClinicalTrialsClientError(
          'ClinicalTrials.gov did not respond before the timeout window. Please try again shortly.',
          504
        );
      }
      throw new ClinicalTrialsClientError(
        'Unable to connect to the official ClinicalTrials.gov registry right now.',
        502
      );
    } finally {
      clearTimeout(timer);
    }

    if (ctRes.status === 429) {
      throw new ClinicalTrialsClientError(
        'ClinicalTrials.gov is temporarily rate-limiting requests. Please wait a few seconds and retry.',
        429
      );
    }
    if (!ctRes.ok) {
      throw new ClinicalTrialsClientError(
        `ClinicalTrials.gov returned an upstream error (HTTP ${ctRes.status}).`,
        502
      );
    }

    const ctData = (await ctRes.json()) as {
      studies?: unknown[];
      nextPageToken?: unknown;
      totalCount?: unknown;
    };
    const studies = Array.isArray(ctData?.studies) ? ctData.studies : [];

    // Filter out any malformed records lacking a valid official NCT identifier — never fabricate placeholders
    const formattedTrials: LiveClinicalTrialItem[] = [];
    for (const study of studies) {
      const proto = (study as { protocolSection?: Record<string, any> })?.protocolSection;
      if (!proto) continue;

      const idMod = proto.identificationModule || {};
      const statusMod = proto.statusModule || {};
      const designMod = proto.designModule || {};
      const descMod = proto.descriptionModule || {};
      const armsMod = proto.armsInterventionsModule || {};
      const contactsMod = proto.contactsLocationsModule || {};
      const eligMod = proto.eligibilityModule || {};

      const rawNctId = typeof idMod.nctId === 'string' ? idMod.nctId.trim().toUpperCase() : '';
      if (!NCT_ID_REGEX.test(rawNctId)) continue;

      const briefTitle =
        typeof idMod.briefTitle === 'string' && idMod.briefTitle.trim()
          ? idMod.briefTitle.trim()
          : '';
      const officialTitle =
        typeof idMod.officialTitle === 'string' && idMod.officialTitle.trim()
          ? idMod.officialTitle.trim()
          : briefTitle || 'Untitled Clinical Study';
      const title = briefTitle || officialTitle;

      const phases = Array.isArray(designMod.phases) && designMod.phases.length > 0
        ? designMod.phases.map((p: unknown) => String(p)).join(' / ')
        : 'Not Specified';

      const interventions = Array.isArray(armsMod.interventions)
        ? armsMod.interventions
            .slice(0, 4)
            .map((i: { name?: unknown }) => (typeof i?.name === 'string' ? i.name.trim() : ''))
            .filter(Boolean)
            .join(' + ') || 'See full study record'
        : 'See full study record';

      const locationDetails: ClinicalTrialLocationItem[] = Array.isArray(contactsMod.locations)
        ? contactsMod.locations
            .slice(0, 4)
            .map((l: Record<string, unknown>) => ({
              facility: typeof l?.facility === 'string' ? l.facility.trim() : '',
              city: typeof l?.city === 'string' ? l.city.trim() : '',
              state: typeof l?.state === 'string' ? l.state.trim() : undefined,
              country: typeof l?.country === 'string' ? l.country.trim() : '',
            }))
            .filter((l: ClinicalTrialLocationItem) => l.facility || l.city || l.country)
        : [];

      const locations =
        locationDetails.length > 0
          ? locationDetails
              .slice(0, 2)
              .map((l) => [l.facility, l.city, l.state, l.country].filter(Boolean).join(', '))
              .join(' · ')
          : 'Locations not listed in summary';

      const lastUpdated =
        typeof statusMod.lastUpdatePostDateStruct?.date === 'string'
          ? statusMod.lastUpdatePostDateStruct.date
          : typeof statusMod.lastUpdateSubmitDate === 'string'
          ? statusMod.lastUpdateSubmitDate
          : 'Not reported';

      formattedTrials.push({
        nctId: rawNctId,
        title,
        officialTitle,
        status: typeof statusMod.overallStatus === 'string' ? statusMod.overallStatus : 'UNKNOWN',
        phase: phases,
        interventions,
        briefSummary:
          typeof descMod.briefSummary === 'string' && descMod.briefSummary.trim()
            ? descMod.briefSummary.trim().slice(0, 280)
            : 'Summary not provided in API response.',
        eligibilityCriteriaSnippet: formatEligibilitySnippet(eligMod.eligibilityCriteria),
        locations,
        locationDetails,
        lastUpdated,
        url: `https://clinicaltrials.gov/study/${encodeURIComponent(rawNctId)}`,
        matchQualification: 'potentially_relevant_study_not_confirmed_eligibility',
      });
    }

    const totalCount =
      typeof ctData?.totalCount === 'number' && Number.isFinite(ctData.totalCount)
        ? ctData.totalCount
        : formattedTrials.length;

    const nextPageToken =
      typeof ctData?.nextPageToken === 'string' && ctData.nextPageToken.trim()
        ? ctData.nextPageToken.trim()
        : null;

    const payload: ClinicalTrialSearchResponse = {
      trials: formattedTrials,
      totalCount,
      nextPageToken,
      pageSize: validated.value.pageSize,
      cached: false,
      queriedAt: new Date(now).toISOString(),
      sourceRegistry: 'ClinicalTrials.gov API v2',
      eligibilityDisclaimer: ELIGIBILITY_DISCLAIMER,
    };

    pruneCache(now);
    cache.set(apiUrl, { expiresAt: now + cacheTtlMs, payload });

    return payload;
  }

  return {
    search,
    clearCache: () => cache.clear(),
  };
}
