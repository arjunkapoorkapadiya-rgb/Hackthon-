/**
 * Official NCBI PubMed E-utilities Client.
 * Free, keyless public biomedical literature API:
 *   - https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi
 *   - https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi
 *
 * SAFETY & HONESTY:
 * - Zero fabricated articles or PMIDs.
 * - Fixed official NCBI HTTPS host only.
 * - Strict PMID numeric regex validation & safe HTTPS link construction.
 */

import { ExternalFetchLike } from './openFda.ts';

export interface PubMedArticleSummary {
  pmid: string;
  title: string;
  authors: string[];
  journal: string;
  pubDate: string;
  doi: string | null;
  pubmedUrl: string;
  doiUrl: string | null;
  source: 'NCBI PubMed E-utilities';
}

export interface PubMedSearchResponse {
  query: string;
  totalCount: number;
  articles: PubMedArticleSummary[];
  cached: boolean;
  queriedAt: string;
  nciDictionaryUrl: string;
  disclaimer: string;
}

export class PubMedClientError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'PubMedClientError';
    this.status = status;
  }
}

const CACHE_TTL_MS = 10 * 60 * 1000;
const MAX_CACHE_ENTRIES = 64;
const PMID_REGEX = /^\d{1,12}$/;
const DOI_REGEX = /^10\.\d{4,9}\/[-._;()/:A-Za-z0-9]+$/;

export function sanitizePubMedQuery(raw: unknown, maxLen = 140): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function buildPubMedSearchUrl(query: string, maxResults = 5): string {
  const safeMax = Math.min(Math.max(1, Math.floor(maxResults)), 8);
  const params = new URLSearchParams({
    db: 'pubmed',
    term: query,
    retmax: String(safeMax),
    retmode: 'json',
    sort: 'relevance',
  });
  return `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?${params.toString()}`;
}

export function buildPubMedSummaryUrl(pmids: string[]): string {
  const cleanIds = pmids.filter((id) => PMID_REGEX.test(id)).slice(0, 8);
  const params = new URLSearchParams({
    db: 'pubmed',
    id: cleanIds.join(','),
    retmode: 'json',
  });
  return `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?${params.toString()}`;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

export function createPubMedClient(options?: {
  fetchImpl?: ExternalFetchLike;
  timeoutMs?: number;
}) {
  const fetchImpl: ExternalFetchLike = options?.fetchImpl ?? (globalThis.fetch as ExternalFetchLike);
  const timeoutMs = options?.timeoutMs ?? 8000;
  const cache = new Map<string, { expiresAt: number; payload: PubMedSearchResponse }>();

  async function fetchJsonWithTimeout(url: string): Promise<unknown> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetchImpl(url, {
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });
      if (!response.ok) {
        throw new PubMedClientError(
          `PubMed API returned HTTP ${response.status}.`,
          response.status === 429 ? 429 : 502
        );
      }
      return await response.json();
    } catch (err) {
      if (err instanceof PubMedClientError) throw err;
      if (err instanceof Error && err.name === 'AbortError') {
        throw new PubMedClientError('PubMed lookup timed out. Please retry shortly.', 504);
      }
      throw new PubMedClientError('Unable to reach NCBI PubMed E-utilities.', 502);
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    async search(rawQuery: unknown, maxResults = 5): Promise<PubMedSearchResponse> {
      const query = sanitizePubMedQuery(rawQuery);
      if (!query || query.length < 2) {
        throw new PubMedClientError('Enter a medical term or biomarker (at least 2 characters).', 400);
      }

      const safeMax = Math.min(Math.max(1, Math.floor(maxResults)), 8);
      const cacheKey = `${query.toLowerCase()}||${safeMax}`;
      const hit = cache.get(cacheKey);
      if (hit && hit.expiresAt > Date.now()) {
        return { ...hit.payload, cached: true };
      }

      const searchData = await fetchJsonWithTimeout(buildPubMedSearchUrl(query, safeMax));
      const esearchresult =
        isRecord(searchData) && isRecord(searchData.esearchresult)
          ? searchData.esearchresult
          : {};
      const totalCount =
        typeof esearchresult.count === 'string' && /^\d+$/.test(esearchresult.count)
          ? Number.parseInt(esearchresult.count, 10)
          : 0;
      const rawIds = Array.isArray(esearchresult.idlist) ? esearchresult.idlist : [];
      const pmids = rawIds.filter((id): id is string => typeof id === 'string' && PMID_REGEX.test(id)).slice(0, safeMax);

      let articles: PubMedArticleSummary[] = [];
      if (pmids.length > 0) {
        const summaryData = await fetchJsonWithTimeout(buildPubMedSummaryUrl(pmids));
        const resultObj =
          isRecord(summaryData) && isRecord(summaryData.result) ? summaryData.result : {};

        articles = pmids
          .map((pmid): PubMedArticleSummary | null => {
            const entry = resultObj[pmid];
            if (!isRecord(entry)) return null;
            const title = typeof entry.title === 'string' ? entry.title.replace(/<[^>]+>/g, '').trim() : '';
            if (!title) return null;

            const rawAuthors = Array.isArray(entry.authors) ? entry.authors : [];
            const authors = rawAuthors
              .map((a) => (isRecord(a) && typeof a.name === 'string' ? a.name.trim() : ''))
              .filter(Boolean)
              .slice(0, 4);

            const journal =
              typeof entry.fulljournalname === 'string' && entry.fulljournalname.trim()
                ? entry.fulljournalname.trim()
                : typeof entry.source === 'string'
                ? entry.source.trim()
                : 'Peer-reviewed journal';
            const pubDate =
              typeof entry.pubdate === 'string' && entry.pubdate.trim()
                ? entry.pubdate.trim()
                : 'Date unlisted';

            let doi: string | null = null;
            const articleIds = Array.isArray(entry.articleids) ? entry.articleids : [];
            for (const aid of articleIds) {
              if (
                isRecord(aid) &&
                aid.idtype === 'doi' &&
                typeof aid.value === 'string' &&
                DOI_REGEX.test(aid.value.trim())
              ) {
                doi = aid.value.trim();
                break;
              }
            }

            return {
              pmid,
              title,
              authors,
              journal,
              pubDate,
              doi,
              pubmedUrl: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`,
              doiUrl: doi ? `https://doi.org/${doi}` : null,
              source: 'NCBI PubMed E-utilities',
            };
          })
          .filter((item): item is PubMedArticleSummary => item !== null);
      }

      const payload: PubMedSearchResponse = {
        query,
        totalCount,
        articles,
        cached: false,
        queriedAt: new Date().toISOString(),
        nciDictionaryUrl: `https://www.cancer.gov/publications/dictionaries/cancer-terms`,
        disclaimer:
          'Peer-reviewed article metadata retrieved live from NCBI PubMed E-utilities. Individual studies do not establish personal treatment recommendations — discuss findings with your oncology team.',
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
