import React, { useEffect } from 'react';
import { X, ShieldCheck, Lock, FileSearch, AlertTriangle, Trash2 } from 'lucide-react';

interface PrivacyMethodologyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onClearAllLocalData: () => void;
  localDataCleared: boolean;
}

export default function PrivacyMethodologyModal({
  isOpen,
  onClose,
  onClearAllLocalData,
  localDataCleared,
}: PrivacyMethodologyModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#111318]/65 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-methodology-title"
    >
      <div className="cura-card max-w-3xl w-full max-h-[88vh] overflow-y-auto shadow-[6px_6px_0_#111318]">
        <div className="sticky top-0 bg-white border-b border-[#DCDAD0] px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-[#0F5132]" aria-hidden="true" />
            <h2
              id="privacy-methodology-title"
              className="text-lg font-extrabold text-[#111318]"
            >
              Privacy, Verification Methodology &amp; Medical Limitations
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close privacy and methodology modal"
            className="p-2 rounded-lg text-[#4D5361] hover:text-[#111318] hover:bg-[#F4F3EE] border border-transparent hover:border-[#CFCCC0] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0F5132]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 text-sm text-slate-700 leading-relaxed">
          {/* Medical Safety Scope */}
          <section className="p-4 rounded-xl bg-amber-50/80 border border-amber-200 space-y-2">
            <div className="flex items-center gap-2 font-bold text-amber-950">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
              <h3>Educational Scope &amp; Medical Limitations</h3>
            </div>
            <p className="text-amber-950/90">
              Verdant Oncology (<strong>cura.</strong>) provides plain-English educational explanations
              and terminology lookups to help patients and caregivers prepare for conversations with
              qualified healthcare professionals.
            </p>
            <ul className="list-disc pl-5 space-y-1 text-amber-950/90 text-xs">
              <li>It does <strong>not</strong> diagnose cancer, interpret clinical images independently, prescribe or change treatments, or predict survival probabilities.</li>
              <li>Automated verification checks improve fidelity but are <strong>not</strong> clinical validation or a replacement for a pathologist or oncologist.</li>
              <li>If you are experiencing urgent symptoms (such as fever during chemotherapy, severe bleeding, new neurological weakness, or breathing difficulty), seek immediate medical care.</li>
            </ul>
          </section>

          {/* How Data Is Processed */}
          <section className="space-y-2.5">
            <div className="flex items-center gap-2 font-bold text-slate-950">
              <Lock className="w-4 h-4 text-[#0F5132]" aria-hidden="true" />
              <h3>Privacy &amp; Data Handling Disclosure</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-[#FAF9F6] border border-slate-200 space-y-1">
                <p className="font-bold text-slate-900">What is processed</p>
                <p className="text-slate-600">
                  Only the document file or report text you explicitly submit for live analysis. No account or personal identity registration is required.
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#FAF9F6] border border-slate-200 space-y-1">
                <p className="font-bold text-slate-900">External AI consent</p>
                <p className="text-slate-600">
                  Live analysis only runs after you check the consent box. Requests go server-side to Google Gemini API (<span className="font-mono-data">gemini-4-hydrogen</span>). Remove personal identifiers (name, DOB, MRN) first.
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#FAF9F6] border border-slate-200 space-y-1">
                <p className="font-bold text-slate-900">Server storage &amp; logging</p>
                <p className="text-slate-600">
                  Documents are processed statelessly in server memory and are <strong>not stored in a server database</strong>. Server error logs exclude report content and PHI.
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#FAF9F6] border border-slate-200 space-y-1">
                <p className="font-bold text-slate-900">Opt-in browser storage &amp; deletion</p>
                <p className="text-slate-600">
                  Report history auto-saving is <strong>off by default</strong>. When you opt in, minimized summaries (no raw report text) stay in <span className="font-mono-data">localStorage</span> for 7 days and can be erased below.
                </p>
              </div>
            </div>
            <p className="text-xs text-slate-500">
              Regulatory notice: CURA is an educational tool and is not a HIPAA-certified medical record system, FDA-cleared medical device, or CE-marked clinical product. Please remove personal identifiers before uploading documents.
            </p>
          </section>

          {/* 4-Stage Verification Methodology */}
          <section className="space-y-2.5">
            <div className="flex items-center gap-2 font-bold text-slate-950">
              <FileSearch className="w-4 h-4 text-[#0F5132]" aria-hidden="true" />
              <h3>4-Stage Evidence-Linked Verification Architecture</h3>
            </div>
            <ol className="space-y-2 text-xs text-slate-700 list-decimal pl-5">
              <li>
                <strong>Stage 1 — File Signature &amp; Verbatim Extraction:</strong> Strict MIME, magic-byte file content, and 10 MB size checks; uploaded documents are wrapped as untrusted data to block prompt injection. OCR marks illegible regions as <span className="font-mono-data">[UNREADABLE]</span>.
              </li>
              <li>
                <strong>Stage 2 — Document Classification:</strong> Categorizes pathology, biopsy, IHC, molecular, radiology, or lab reports and surfaces uncertainty when headers overlap or are missing.
              </li>
              <li>
                <strong>Stage 3 — Structured Evidence Extraction:</strong> Uses typed JSON schemas requiring verbatim <span className="font-mono-data">exactSourceQuote</span> passages and explicit status labels (<span className="font-mono-data">explicitly_stated</span>, <span className="font-mono-data">explicitly_negative</span>, <span className="font-mono-data">equivocal_uncertain</span>, <span className="font-mono-data">not_found_in_report</span>).
              </li>
              <li>
                <strong>Stage 4 — Deterministic Verification Engine (Non-LLM):</strong> Audits quote alignment, numerical &amp; unit preservation (<span className="font-mono-data">mm</span> vs <span className="font-mono-data">cm</span>, <span className="font-mono-data">%</span>, ratios), negation polarity, equivocal qualifiers, duplicate pages, prompt-injection patterns, and abstention thresholds.
              </li>
            </ol>
          </section>

          {/* One-click local data deletion */}
          <section className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="font-bold text-slate-900 text-sm">Delete Local Browser Data</p>
              <p className="text-xs text-slate-500">
                Permanently removes saved report lookups, chat history, and profile fields from this browser.
              </p>
            </div>
            <button
              onClick={onClearAllLocalData}
              className="px-4 py-2.5 rounded-lg border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-rose-600"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{localDataCleared ? 'All Local Browser Data Cleared' : 'Clear All Browser Data'}</span>
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
