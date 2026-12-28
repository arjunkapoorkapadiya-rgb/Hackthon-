import React, { useState } from 'react';
import { Check, Copy, Printer, X } from 'lucide-react';
import type { WinterSymptomLogEntry, CareTeamInstructionNote } from '../data/winterCareData.ts';

export interface AppointmentBriefPayload {
  documentTitle: string;
  documentCategory: string;
  overview: string;
  findingsSummary: string[];
  missingNotes: string[];
  questionsWithNotes: { question: string; doctorAnswer?: string }[];
  activeMedication?: string;
  cancerContext?: string;
  winterLogs?: WinterSymptomLogEntry[];
  careTeamNotes?: CareTeamInstructionNote[];
  comparisonHeadline?: string;
}

interface AppointmentBriefModalProps {
  open: boolean;
  payload: AppointmentBriefPayload | null;
  onClose: () => void;
}

export default function AppointmentBriefModal({
  open,
  payload,
  onClose,
}: AppointmentBriefModalProps) {
  const [copied, setCopied] = useState(false);

  if (!open || !payload) return null;

  const plainText = [
    'CURA — One-Page Oncology Appointment Brief',
    `Date prepared: ${new Date().toISOString().slice(0, 10)}`,
    payload.cancerContext ? `Context (patient-entered): ${payload.cancerContext}` : null,
    payload.activeMedication ? `Therapy (patient-entered): ${payload.activeMedication}` : null,
    `Document: ${payload.documentTitle} (${payload.documentCategory})`,
    '',
    'OVERVIEW:',
    payload.overview,
    payload.comparisonHeadline ? `\nREPORT COMPARISON:\n${payload.comparisonHeadline}` : null,
    payload.findingsSummary.length > 0
      ? `\nKEY FINDINGS:\n${payload.findingsSummary.map((f) => `• ${f}`).join('\n')}`
      : null,
    payload.missingNotes.length > 0
      ? `\nNOT FOUND IN THIS REPORT (ASK IF PENDING):\n${payload.missingNotes.map((m) => `• ${m}`).join('\n')}`
      : null,
    payload.winterLogs && payload.winterLogs.length > 0
      ? `\nRECENT SYMPTOM OBSERVATIONS:\n${payload.winterLogs
          .slice(0, 5)
          .map((l) => `• ${l.recordedAt.slice(0, 10)} — ${l.symptomType} (${l.severity})`)
          .join('\n')}`
      : null,
    payload.questionsWithNotes.length > 0
      ? `\nQUESTIONS FOR CARE TEAM:\n${payload.questionsWithNotes
          .map((q, i) => `${i + 1}. ${q.question}${q.doctorAnswer ? `\n   Clinician note: ${q.doctorAnswer}` : ''}`)
          .join('\n')}`
      : null,
    '\nDisclaimer: Educational visit-preparation summary only. Not an official medical record or clinical advice.',
  ]
    .filter(Boolean)
    .join('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(plainText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111318]/50 p-4 print:static print:bg-white print:p-0"
      role="dialog"
      aria-modal="true"
      aria-label="One-Page Appointment Brief"
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col border border-[#111318] bg-white shadow-2xl print:max-h-none print:border-0 print:shadow-none">
        {/* Toolbar hidden when printing */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#CFCCC0] bg-[#F4F3EE] px-5 py-3 print:hidden">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-widest text-[#0F5132]">
              Print / PDF Export
            </p>
            <h2 className="font-serif text-lg text-[#111318]">
              1-Page Appointment Brief
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 border border-[#111318] bg-white px-3 py-1.5 text-xs font-medium text-[#111318] hover:bg-[#F4F3EE]"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-[#0F5132]" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied' : 'Copy Text'}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 bg-[#0F5132] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#0B3D26]"
            >
              <Printer className="h-3.5 w-3.5" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="border border-[#CFCCC0] bg-white p-1.5 text-[#111318] hover:bg-[#F4F3EE]"
              aria-label="Close appointment brief"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Clean scannable sheet */}
        <div className="flex-1 overflow-y-auto px-6 py-5 text-[#111318] print:overflow-visible print:px-4 print:py-2">
          <div className="flex items-start justify-between border-b-2 border-[#111318] pb-3">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-widest text-[#0F5132]">
                cura. — Care-Team Visit Brief
              </p>
              <h1 className="mt-1 font-serif text-2xl">{payload.documentTitle}</h1>
              <p className="text-xs text-[#4A4F5A]">{payload.documentCategory}</p>
            </div>
            <div className="text-right font-mono text-[11px] text-[#4A4F5A]">
              <p>Prepared: {new Date().toISOString().slice(0, 10)}</p>
              {payload.activeMedication && <p className="mt-0.5">{payload.activeMedication}</p>}
            </div>
          </div>

          <section className="mt-4">
            <h3 className="font-mono text-[10px] uppercase tracking-widest text-[#0F5132]">
              Summary Snapshot
            </h3>
            <p className="mt-1 text-sm leading-relaxed text-[#22252B]">{payload.overview}</p>
            {payload.comparisonHeadline && (
              <p className="mt-2 border-l-2 border-[#0F766E] pl-3 text-xs text-[#0F766E]">
                Comparison update: {payload.comparisonHeadline}
              </p>
            )}
          </section>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <section className="border border-[#CFCCC0] p-3">
              <h3 className="font-mono text-[10px] uppercase tracking-widest text-[#111318]">
                Key Findings to Review
              </h3>
              {payload.findingsSummary.length === 0 ? (
                <p className="mt-1.5 text-xs text-[#5F646F]">No findings selected.</p>
              ) : (
                <ul className="mt-2 space-y-1.5 text-xs leading-snug">
                  {payload.findingsSummary.slice(0, 6).map((item, idx) => (
                    <li key={idx} className="flex gap-2">
                      <span className="text-[#0F5132]">•</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="border border-[#CFCCC0] p-3">
              <h3 className="font-mono text-[10px] uppercase tracking-widest text-[#111318]">
                Not Found / Confirm Status
              </h3>
              {payload.missingNotes.length === 0 ? (
                <p className="mt-1.5 text-xs text-[#5F646F]">All expected fields noted.</p>
              ) : (
                <ul className="mt-2 space-y-1.5 text-xs leading-snug">
                  {payload.missingNotes.slice(0, 5).map((item, idx) => (
                    <li key={idx} className="flex gap-2">
                      <span className="text-[#4A4F5A]">—</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          {payload.winterLogs && payload.winterLogs.length > 0 && (
            <section className="mt-4 border border-[#CFCCC0] p-3">
              <h3 className="font-mono text-[10px] uppercase tracking-widest text-[#0F766E]">
                Recent Patient-Logged Symptoms
              </h3>
              <div className="mt-2 grid gap-1.5 text-xs sm:grid-cols-2">
                {payload.winterLogs.slice(0, 4).map((log) => (
                  <div key={log.id} className="flex items-start justify-between gap-2 border-b border-[#F4F3EE] pb-1">
                    <span>{log.symptomType}</span>
                    <span className="shrink-0 font-mono text-[10px] uppercase text-[#4A4F5A]">
                      {log.recordedAt.slice(0, 10)} · {log.severity}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="mt-4">
            <h3 className="font-mono text-[10px] uppercase tracking-widest text-[#0F5132]">
              Questions &amp; Visit Notes
            </h3>
            <div className="mt-2 space-y-2.5">
              {payload.questionsWithNotes.length === 0 ? (
                <p className="text-xs text-[#5F646F]">No questions queued yet.</p>
              ) : (
                payload.questionsWithNotes.slice(0, 8).map((q, idx) => (
                  <div key={idx} className="border border-[#CFCCC0] p-2.5">
                    <p className="text-xs font-medium text-[#111318]">
                      {idx + 1}. {q.question}
                    </p>
                    {q.doctorAnswer ? (
                      <p className="mt-1 border-l-2 border-[#0F5132] pl-2 text-xs text-[#22252B]">
                        Note: {q.doctorAnswer}
                      </p>
                    ) : (
                      <div className="mt-2 h-4 border-b border-dashed border-[#CFCCC0]" />
                    )}
                  </div>
                ))
              )}
            </div>
          </section>

          <p className="mt-5 border-t border-[#CFCCC0] pt-2.5 text-[10px] text-[#5F646F]">
            Educational visit-preparation sheet generated client-side by CURA. Verify all clinical measurements, diagnoses, and treatment instructions directly against official hospital records.
          </p>
        </div>
      </div>
    </div>
  );
}
