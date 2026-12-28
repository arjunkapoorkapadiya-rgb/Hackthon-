import React, { useState } from 'react';
import {
  ArrowRight,
  Heart,
  FileText,
  Activity,
  ShieldCheck,
  MessageSquareText,
  Microscope,
  Download,
  Upload,
  Loader2,
} from 'lucide-react';
import type { EvidenceLinkedReportAnalysis } from '../lib/reportIntelligence.ts';

export type QuickToolId =
  | 'brief'
  | 'visit-prep'
  | 'openfda'
  | 'audio'
  | 'deid'
  | 'caregiver'
  | 'red-flags'
  | 'timeline'
  | 'pubmed'
  | 'aid';

export type LandingPageRoute =
  | 'home'
  | 'report'
  | 'calm'
  | 'diagnosis'
  | 'daily-care'
  | 'tumor-lab'
  | 'care-hub'
  | 'diagnosis-ai-working';

interface LandingHomePageProps {
  savedDiagnosisCount: number;
  backupNotice: string | null;
  onNavigate: (page: LandingPageRoute) => void;
  onOpenPrivacyModal: () => void;
  onExportNotebook: () => void;
  onTriggerImportNotebook: () => void;
  onOpenReportWithAnalysis?: (analysis: EvidenceLinkedReportAnalysis) => void;
  onLaunchQuickTool?: (tool: QuickToolId) => void;
}

const HERO_QUICK_TOOLS: {
  id: QuickToolId;
  label: string;
  title: string;
}[] = [
  { id: 'brief', label: '1-Page Brief', title: 'Printable 1-Page Appointment Brief (PDF)' },
  { id: 'visit-prep', label: 'Visit Prep', title: 'Oncologist Question Generator & Live Visit Prep Notes' },
  { id: 'openfda', label: 'OpenFDA', title: 'Live OpenFDA Drug Label & NLM RxNorm Lookup' },
  { id: 'audio', label: 'Audio & Lang', title: 'Plain-Language Read-Aloud & Multilingual Mode' },
  { id: 'deid', label: 'De-ID Scrub', title: 'On-Device De-Identification Scrubber' },
  { id: 'caregiver', label: 'Caregiver', title: 'Caregiver Handoff Summary' },
  { id: 'red-flags', label: 'Red Flags', title: 'Rule-Based Red-Flag Symptom Triage Card' },
  { id: 'timeline', label: 'Timeline', title: 'Visual Oncology Timeline' },
  { id: 'pubmed', label: 'PubMed', title: 'Live PubMed & NCI Literature Evidence Drawer' },
  { id: 'aid', label: 'Aid & Grants', title: 'Financial Toxicity & Winter Support Navigator' },
];

const SINGLE_HOME_SAMPLE = {
  category: 'Sample Biopsy & IHC Report',
  clinicalNote: `SPECIMEN: Right breast core needle biopsy.
DIAGNOSIS: Invasive ductal carcinoma, Grade 2, 14 mm.
LYMPHOVASCULAR INVASION: Not identified.
BIOMARKERS: ER Positive (90%), PR Positive (70%), HER2 2+ (Equivocal, FISH pending), Ki-67 18%.`,
  findings: [
    {
      field: 'Diagnosis & Size',
      status: 'Stated' as const,
      quote: 'Invasive ductal carcinoma, Grade 2, 14 mm.',
      plainEnglish: 'Cancer started in a milk duct, measures 14 mm, and grows at an intermediate pace.',
    },
    {
      field: 'HER2 Biomarker',
      status: 'Equivocal' as const,
      quote: 'HER2 2+ (Equivocal, FISH pending)',
      plainEnglish: 'Borderline initial result. A confirmatory DNA test (FISH) is already in progress.',
    },
    {
      field: 'Vessel Invasion',
      status: 'Negative' as const,
      quote: 'LYMPHOVASCULAR INVASION: Not identified.',
      plainEnglish: 'No cancer cells were seen inside blood or lymph vessels in this sample.',
    },
  ],
  questions: [
    'When will the confirmatory HER2 FISH result be ready?',
    'How do the ER 90% and PR 70% results guide our next steps?',
    'What imaging or lymph node checks are needed next?',
  ],
};

export default function LandingHomePage({
  savedDiagnosisCount,
  backupNotice,
  onNavigate,
  onOpenPrivacyModal,
  onExportNotebook,
  onTriggerImportNotebook,
  onOpenReportWithAnalysis,
  onLaunchQuickTool,
}: LandingHomePageProps) {
  const [previewTab, setPreviewTab] = useState<'note' | 'simplified' | 'questions'>('simplified');
  const [pasteMode, setPasteMode] = useState(false);
  const [customSnippet, setCustomSnippet] = useState('');
  const [liveAnalyzing, setLiveAnalyzing] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [liveResult, setLiveResult] = useState<EvidenceLinkedReportAnalysis | null>(null);

  const handleAnalyzeCustomSnippet = async () => {
    const trimmed = customSnippet.trim();
    if (trimmed.length < 25) {
      setLiveError('Please paste at least one short clinical sentence (25+ characters).');
      return;
    }
    setLiveAnalyzing(true);
    setLiveError(null);
    try {
      const res = await fetch('/api/analyze-report-v2', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reportText: trimmed, clarityMode: 'calm' }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Unable to analyze right now.');
      }
      setLiveResult(data as EvidenceLinkedReportAnalysis);
      setPasteMode(false);
      setPreviewTab('simplified');
    } catch (err: unknown) {
      setLiveError(err instanceof Error ? err.message : 'Unable to analyze right now.');
    } finally {
      setLiveAnalyzing(false);
    }
  };

  return (
    <main id="main-content" className="flex-1 bg-[#F4F3EE] text-[#111318]">
      <section className="max-w-[1120px] w-full mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-10 sm:pt-5 sm:pb-12">
        <nav
          aria-label="Quick tools"
          className="flex items-center justify-start md:justify-center gap-x-5 lg:gap-x-6 overflow-x-auto pb-3 mb-7 sm:mb-9 border-b border-[#DCDAD0]"
        >
          {HERO_QUICK_TOOLS.map((tool) => (
            <button
              key={tool.id}
              type="button"
              title={tool.title}
              onClick={() => onLaunchQuickTool?.(tool.id)}
              className="text-xs font-semibold text-[#4D5361] hover:text-[#0F5132] py-0.5 border-b border-transparent hover:border-[#0F5132] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {tool.label}
            </button>
          ))}
        </nav>

        <div className="max-w-2xl space-y-6">
          <h1
            className="text-[2.6rem] sm:text-[3.75rem] font-extrabold text-[#111318] tracking-[-0.035em] leading-[1.04]"
            style={{ textWrap: 'balance' }}
          >
            Your oncology report,
            <span className="block font-editorial italic font-normal text-[#0F5132] pt-1">
              explained clearly.
            </span>
          </h1>

          <p className="font-editorial text-lg sm:text-xl text-[#2A3247] leading-relaxed">
            Upload or paste a report for calm, plain-English explanations linked directly to your
            document.
          </p>

          <div className="flex flex-wrap items-center gap-3.5 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('report')}
              className="cura-btn-primary px-6 py-3.5 text-sm font-bold cursor-pointer inline-flex items-center gap-2 whitespace-nowrap"
            >
              <span>Decode Report</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('calm')}
              className="cura-btn-secondary px-5 py-3.5 text-sm font-bold cursor-pointer inline-flex items-center gap-2 whitespace-nowrap"
            >
              <Heart className="w-4 h-4 text-[#0F766E]" aria-hidden="true" />
              <span>Calm &amp; Breathe</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#4D5361]">
            <span>No account required</span>
            <span aria-hidden="true">·</span>
            <span>Not stored on any server</span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={onOpenPrivacyModal}
              className="font-semibold text-[#0F5132] hover:underline cursor-pointer"
            >
              Privacy &amp; safety
            </button>
          </div>
        </div>
      </section>

      <section className="max-w-[1120px] w-full mx-auto px-4 sm:px-6 lg:px-8 pb-14 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-extrabold text-[#111318] tracking-tight">
            {liveResult ? 'Your Live Result' : 'Interactive Sample'}
          </h2>
          <div className="flex items-center gap-2">
            {liveResult && (
              <button
                type="button"
                onClick={() => {
                  setLiveResult(null);
                  setPasteMode(false);
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-white border border-[#CFCCC0] hover:border-[#111318] text-[#111318] cursor-pointer"
              >
                Show Sample
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setPasteMode((v) => !v);
                setLiveError(null);
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                pasteMode
                  ? 'bg-[#111318] text-white border-[#111318]'
                  : 'bg-white text-[#0F5132] border-[#0F5132] hover:bg-[#DFF2E8]/50'
              }`}
            >
              {pasteMode ? 'Close Paste' : 'Paste Your Report'}
            </button>
          </div>
        </div>

        {pasteMode && (
          <div className="cura-card p-5 space-y-3">
            <label htmlFor="home-quick-paste" className="sr-only">
              Paste report text
            </label>
            <textarea
              id="home-quick-paste"
              rows={3}
              value={customSnippet}
              onChange={(e) => setCustomSnippet(e.target.value)}
              placeholder="Paste a de-identified excerpt from your pathology, biopsy, or scan report..."
              className="w-full rounded-xl border border-[#CFCCC0] focus:border-[#0F5132] bg-[#FAF9F6] px-4 py-3 text-sm font-mono-data text-[#111318] resize-y"
            />
            {liveError && (
              <p role="alert" className="text-xs font-semibold text-rose-700">
                {liveError}
              </p>
            )}
            <div className="flex justify-end">
              <button
                type="button"
                disabled={liveAnalyzing}
                onClick={handleAnalyzeCustomSnippet}
                className="cura-btn-primary px-5 py-2 text-xs font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {liveAnalyzing ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    <span>Analyzing…</span>
                  </>
                ) : (
                  <>
                    <span>Explain Report</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        <div className="cura-card overflow-hidden">
          <div className="bg-[#FAF9F6] border-b-[1.5px] border-[#111318] px-5 py-3 flex flex-wrap items-center justify-between gap-3">
            <span className="font-mono-data text-xs text-[#4D5361]">
              {liveResult ? liveResult.documentCategory : SINGLE_HOME_SAMPLE.category}
            </span>

            <div
              role="tablist"
              aria-label="Preview modes"
              className="flex items-center gap-1 p-1 bg-[#EAE8E0] rounded-lg border border-[#CFCCC0]"
            >
              {[
                { id: 'note' as const, label: 'Original' },
                { id: 'simplified' as const, label: 'Plain English' },
                { id: 'questions' as const, label: 'Doctor Questions' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  aria-selected={previewTab === tab.id}
                  onClick={() => setPreviewTab(tab.id)}
                  className={`px-3 py-1 rounded-md text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    previewTab === tab.id
                      ? 'bg-[#111318] text-white'
                      : 'text-[#4D5361] hover:text-[#111318]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="p-6 bg-white">
            {previewTab === 'note' && (
              <pre className="whitespace-pre-wrap font-mono-data text-xs sm:text-sm leading-relaxed text-[#111318] bg-[#FAF9F6] border border-[#DCDAD0] rounded-xl p-4 overflow-x-auto">
                {liveResult ? liveResult.extractedSourceText : SINGLE_HOME_SAMPLE.clinicalNote}
              </pre>
            )}

            {previewTab === 'simplified' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {(liveResult
                  ? liveResult.findings.slice(0, 3).map((f) => ({
                      field: f.fieldName,
                      status:
                        f.status === 'explicitly_negative'
                          ? ('Negative' as const)
                          : f.status === 'equivocal_uncertain'
                            ? ('Equivocal' as const)
                            : ('Stated' as const),
                      quote: f.exactSourceQuote || f.originalExtract,
                      plainEnglish: f.plainEnglishMeaning,
                    }))
                  : SINGLE_HOME_SAMPLE.findings
                ).map((item, idx) => (
                  <div
                    key={idx}
                    className="border border-[#CFCCC0] rounded-xl p-4 bg-[#FAF9F6] space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-[#111318]">{item.field}</span>
                      <span
                        className={`font-mono-data text-[11px] font-semibold ${
                          item.status === 'Equivocal'
                            ? 'text-[#6B4300]'
                            : item.status === 'Negative'
                              ? 'text-[#0F766E]'
                              : 'text-[#0F5132]'
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>
                    {item.quote && (
                      <p className="font-mono-data text-[11px] text-[#4D5361] bg-white border border-[#DCDAD0] rounded-lg px-2.5 py-1.5">
                        “{item.quote}”
                      </p>
                    )}
                    <p className="text-sm text-[#111318] leading-relaxed">{item.plainEnglish}</p>
                  </div>
                ))}
              </div>
            )}

            {previewTab === 'questions' && (
              <ul className="space-y-2.5">
                {(liveResult
                  ? liveResult.clinicianQuestions.slice(0, 4).map((q) => q.question)
                  : SINGLE_HOME_SAMPLE.questions
                ).map((q, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-3 p-3.5 rounded-xl bg-[#FAF9F6] border border-[#DCDAD0] text-sm font-semibold text-[#111318]"
                  >
                    <span className="font-mono-data text-xs text-[#0F5132] pt-0.5">
                      0{idx + 1}
                    </span>
                    <span>{q}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="bg-[#FAF9F6] border-t border-[#DCDAD0] px-5 py-3 flex items-center justify-between gap-3">
            <span className="text-xs text-[#4D5361]">PDF, photo OCR &amp; printable visit sheet</span>
            <button
              type="button"
              onClick={() => {
                if (liveResult && onOpenReportWithAnalysis) {
                  onOpenReportWithAnalysis(liveResult);
                } else {
                  onNavigate('report');
                }
              }}
              className="text-xs font-bold text-[#0F5132] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Open Full Workspace</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      <section className="max-w-[1120px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 border-t border-[#DCDAD0] space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-2xl font-extrabold text-[#111318] tracking-tight">Tools</h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onExportNotebook}
              className="px-3 py-1.5 rounded-lg bg-white border border-[#111318] hover:bg-[#FAF9F6] text-xs font-bold text-[#111318] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Export</span>
            </button>
            <button
              type="button"
              onClick={onTriggerImportNotebook}
              className="px-3 py-1.5 rounded-lg bg-white border border-[#CFCCC0] hover:border-[#111318] text-xs font-bold text-[#111318] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Restore</span>
            </button>
          </div>
        </div>

        {backupNotice && (
          <p role="status" className="text-xs font-bold text-[#0F5132]">
            {backupNotice}
          </p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            {
              page: 'report' as LandingPageRoute,
              title: 'Decode Report',
              desc: 'Plain-English findings linked to your report.',
              icon: FileText,
            },
            {
              page: 'calm' as LandingPageRoute,
              title: 'Calm & Breathe',
              desc: '4-second breathing circle and soft ambient audio.',
              icon: Heart,
            },
            {
              page: 'diagnosis' as LandingPageRoute,
              title: 'Treatment Context',
              desc: `Biomarker pathways and ${savedDiagnosisCount} saved lookups.`,
              icon: Activity,
            },
            {
              page: 'daily-care' as LandingPageRoute,
              title: 'Daily Care',
              desc: 'Patient profile, drug safety, cycle, and trials.',
              icon: ShieldCheck,
            },
            {
              page: 'tumor-lab' as LandingPageRoute,
              title: 'Tumor Lab',
              desc: 'Interactive radiobiology and fractionation simulator.',
              icon: Microscope,
            },
            {
              page: 'diagnosis-ai-working' as LandingPageRoute,
              title: 'Clinical Q&A',
              desc: 'Structured oncology Q&A and lab trend charts.',
              icon: MessageSquareText,
            },
          ].map((tool) => {
            const Icon = tool.icon;
            return (
              <button
                key={tool.page}
                type="button"
                onClick={() => onNavigate(tool.page)}
                className="group text-left cura-card p-5 cura-card-lift cursor-pointer flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <Icon className="w-5 h-5 text-[#0F5132]" aria-hidden="true" />
                  <h3 className="text-base font-extrabold text-[#111318] group-hover:text-[#0F5132] transition-colors">
                    {tool.title}
                  </h3>
                  <p className="text-sm text-[#4D5361]">{tool.desc}</p>
                </div>
                <span className="text-xs font-bold text-[#0F5132] inline-flex items-center gap-1">
                  <span>Open</span>
                  <ArrowRight
                    className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </main>
  );
}
