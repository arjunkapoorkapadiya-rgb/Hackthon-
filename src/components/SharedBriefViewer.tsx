import React, { useEffect, useState } from 'react';
import { fetchSharedBrief, SharedBriefRecord } from '../lib/careStore.ts';
import { Printer } from 'lucide-react';

interface SharedBriefViewerProps {
  briefId: string;
  onExit: () => void;
}

export default function SharedBriefViewer({ briefId, onExit }: SharedBriefViewerProps) {
  const [brief, setBrief] = useState<SharedBriefRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchSharedBrief(briefId)
      .then((res) => {
        if (!active) return;
        if (!res) {
          setError('This shared brief link was not found or may have been removed.');
        } else {
          setBrief(res);
        }
      })
      .catch(() => {
        if (!active) return;
        setError('Unable to load this shared brief right now.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [briefId]);

  return (
    <main className="min-h-screen bg-[#F4F3EE] text-[#111318] px-4 py-10">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center justify-between border-b border-[#DCDAD0] pb-4 print:hidden">
          <img src="/cura-logo.png" alt="CURA" className="h-6 w-auto" />
          <div className="flex items-center gap-4 text-xs font-semibold">
            {brief && (
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 text-[#0F5132] hover:underline cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Print
              </button>
            )}
            <button
              type="button"
              onClick={onExit}
              className="text-[#4D5361] hover:text-[#111318] cursor-pointer"
            >
              Open CURA
            </button>
          </div>
        </div>

        {loading && <p className="text-sm text-[#4D5361]">Loading shared visit brief…</p>}
        {error && (
          <div className="cura-card-soft p-6 text-sm text-[#4D5361] space-y-2">
            <p className="font-bold text-[#111318]">Link unavailable</p>
            <p>{error}</p>
          </div>
        )}

        {brief && (
          <article className="cura-card p-6 sm:p-8 space-y-6 print:border-0 print:shadow-none">
            <div className="border-b border-[#DCDAD0] pb-4">
              <p className="font-mono-data text-[11px] uppercase tracking-widest text-[#0F5132]">
                Read-Only Visit Snapshot
              </p>
              <h1 className="mt-1 font-editorial text-3xl text-[#111318]">{brief.title}</h1>
              <p className="mt-1 text-xs text-[#4D5361]">
                Expires: {brief.expiresAtIso.slice(0, 10)} · Patient-shared for clinic discussion
              </p>
            </div>

            <section className="space-y-1">
              <h2 className="font-mono-data text-[10px] uppercase tracking-widest text-[#4D5361]">
                Summary
              </h2>
              <p className="text-sm leading-relaxed whitespace-pre-wrap">{brief.summaryText}</p>
            </section>

            {brief.activeMedsText && (
              <section className="space-y-1 border-t border-[#DCDAD0] pt-4">
                <h2 className="font-mono-data text-[10px] uppercase tracking-widest text-[#4D5361]">
                  Active Medications &amp; Therapy (Patient-Entered)
                </h2>
                <p className="text-sm leading-relaxed whitespace-pre-wrap">{brief.activeMedsText}</p>
              </section>
            )}

            {brief.keyFindingsText && (
              <section className="space-y-1 border-t border-[#DCDAD0] pt-4">
                <h2 className="font-mono-data text-[10px] uppercase tracking-widest text-[#4D5361]">
                  Key Report Findings
                </h2>
                <p className="text-sm leading-relaxed whitespace-pre-wrap">{brief.keyFindingsText}</p>
              </section>
            )}

            {brief.questionsText && (
              <section className="space-y-1 border-t border-[#DCDAD0] pt-4">
                <h2 className="font-mono-data text-[10px] uppercase tracking-widest text-[#4D5361]">
                  Questions for Care Team
                </h2>
                <p className="text-sm leading-relaxed whitespace-pre-wrap">{brief.questionsText}</p>
              </section>
            )}

            <p className="border-t border-[#DCDAD0] pt-4 text-[11px] text-[#4D5361]">
              Voluntarily shared patient snapshot — not an official electronic health record. Verify clinical measurements directly with hospital records.
            </p>
          </article>
        )}
      </div>
    </main>
  );
}
