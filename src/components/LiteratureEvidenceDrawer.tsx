import React, { useEffect, useState } from 'react';
import { BookOpen, ExternalLink, Search, X, Loader2 } from 'lucide-react';
import type { PubMedSearchResponse } from '../lib/pubmed.ts';

interface LiteratureEvidenceDrawerProps {
  open: boolean;
  initialQuery: string;
  onClose: () => void;
}

export default function LiteratureEvidenceDrawer({
  open,
  initialQuery,
  onClose,
}: LiteratureEvidenceDrawerProps) {
  const [query, setQuery] = useState(initialQuery);
  const [result, setResult] = useState<PubMedSearchResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runSearch = async (term: string) => {
    const clean = term.trim();
    if (clean.length < 2) {
      setError('Enter at least 2 characters to search PubMed.');
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const resp = await fetch('/api/pubmed-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: clean, maxResults: 5 }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data?.error || 'Could not reach PubMed right now.');
      }
      setResult(data as PubMedSearchResponse);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load PubMed evidence.');
      setResult(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      setQuery(initialQuery);
      if (initialQuery.trim().length >= 2) {
        void runSearch(initialQuery);
      }
    }
  }, [open, initialQuery]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#111318]/40 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="PubMed and NCI Literature Evidence"
    >
      <div className="flex h-full w-full max-w-lg flex-col border-l border-[#111318] bg-[#F4F3EE] shadow-xl">
        <div className="flex items-start justify-between border-b border-[#CFCCC0] bg-white px-5 py-4">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-widest text-[#0F5132]">
              Live Literature Evidence
            </p>
            <h2 className="mt-0.5 font-serif text-xl text-[#111318]">
              PubMed &amp; NCI Evidence Drawer
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="border border-[#CFCCC0] p-1.5 text-[#111318] transition-colors hover:bg-[#F4F3EE]"
            aria-label="Close evidence drawer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runSearch(query);
          }}
          className="border-b border-[#CFCCC0] bg-white px-5 py-3"
        >
          <div className="flex gap-2">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g., HER2 2+ equivocal breast cancer, oxaliplatin neuropathy"
              className="flex-1 border border-[#CFCCC0] bg-[#F4F3EE]/50 px-3 py-2 text-sm text-[#111318] outline-none focus:border-[#0F5132]"
            />
            <button
              type="submit"
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 bg-[#0F5132] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#0B3D26] disabled:opacity-60"
            >
              {isLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}
              Search
            </button>
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#4A4F5A]">
            <span>Source: Official NCBI PubMed E-utilities (no AI-invented citations)</span>
            <a
              href="https://www.cancer.gov/publications/dictionaries/cancer-terms"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-[#0F766E] underline underline-offset-2 hover:text-[#0F5132]"
            >
              NCI Dictionary
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </form>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {error && (
            <div className="border border-amber-600/40 bg-amber-50 p-3 text-xs text-amber-900">
              {error}
            </div>
          )}

          {isLoading && (
            <div className="flex items-center gap-2 py-8 text-sm text-[#4A4F5A]">
              <Loader2 className="h-4 w-4 animate-spin text-[#0F5132]" />
              Querying NCBI PubMed live index…
            </div>
          )}

          {!isLoading && result && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-[11px] text-[#4A4F5A]">
                <span>
                  {result.totalCount.toLocaleString()} indexed records · showing {result.articles.length}
                </span>
                {result.cached && (
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[#0F766E]">
                    Cached
                  </span>
                )}
              </div>

              {result.articles.length === 0 ? (
                <div className="border border-[#CFCCC0] bg-white p-4 text-sm text-[#4A4F5A]">
                  No indexed PubMed entries matched that exact phrase. Try a shorter biomarker or drug term.
                </div>
              ) : (
                result.articles.map((article) => (
                  <article key={article.pmid} className="border border-[#CFCCC0] bg-white p-4">
                    <div className="flex items-start gap-2">
                      <BookOpen className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0F5132]" />
                      <h3 className="text-sm font-medium leading-snug text-[#111318]">
                        {article.title}
                      </h3>
                    </div>
                    <p className="mt-1.5 text-xs text-[#4A4F5A]">
                      {article.journal} · {article.pubDate}
                    </p>
                    {article.authors.length > 0 && (
                      <p className="mt-1 text-[11px] text-[#5F646F]">
                        {article.authors.join(', ')}
                      </p>
                    )}
                    <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px]">
                      <a
                        href={article.pubmedUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-[#0F5132] underline underline-offset-2 hover:text-[#0B3D26]"
                      >
                        PMID {article.pmid}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                      {article.doiUrl && article.doi && (
                        <a
                          href={article.doiUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-[#0F766E] underline underline-offset-2"
                        >
                          DOI: {article.doi}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </article>
                ))
              )}

              <p className="border-t border-[#CFCCC0] pt-3 text-[11px] leading-relaxed text-[#5F646F]">
                {result.disclaimer}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
