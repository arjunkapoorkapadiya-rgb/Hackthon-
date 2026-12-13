import React, { useState, useRef } from 'react';
import {
  ArrowRight,
  Upload,
  X,
  AlertTriangle,
  CheckCircle2,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  Minus,
  Printer,
  FileText,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  ALLOWED_REPORT_MIME_TYPES,
  MAX_REPORT_FILE_BYTES,
  validateReportUpload,
} from '../lib/reportIntelligence.ts';
import {
  ReportComparisonAnalysis,
  SAMPLE_BASELINE_REPORT_TEXT,
  SAMPLE_FOLLOWUP_REPORT_TEXT,
  SAMPLE_REPORT_COMPARISON,
  ChangeDirection,
} from '../lib/reportComparison.ts';

interface SelectedUploadFile {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  base64: string;
}

interface ReportComparisonPanelProps {
  currentReportText: string;
  currentReportTitle: string;
  onOpenDoctorSheet: (payload: {
    documentTitle: string;
    documentCategory: string;
    overview: string;
    findingsSummary: string[];
    selectedQuestions: string[];
    missingNotes: string[];
  }) => void;
}

function directionBadge(dir: ChangeDirection) {
  switch (dir) {
    case 'decreased':
      return {
        label: 'Decreased',
        className: 'bg-[#EAF4EE] text-[#0F5132] border-[#0F5132]/30',
        Icon: TrendingDown,
      };
    case 'increased':
      return {
        label: 'Increased',
        className: 'bg-amber-50 text-amber-900 border-amber-300',
        Icon: TrendingUp,
      };
    case 'resolved':
      return {
        label: 'Resolved',
        className: 'bg-[#EAF4EE] text-[#0F5132] border-[#0F5132]/30',
        Icon: CheckCircle2,
      };
    case 'new_finding':
      return {
        label: 'New Finding',
        className: 'bg-amber-50 text-amber-900 border-amber-300',
        Icon: AlertTriangle,
      };
    case 'stable':
      return {
        label: 'Stable',
        className: 'bg-[#F4F3EE] text-[#4D5361] border-[#CFCCC0]',
        Icon: Minus,
      };
    default:
      return {
        label: 'Review',
        className: 'bg-[#F4F3EE] text-[#4D5361] border-[#CFCCC0]',
        Icon: Minus,
      };
  }
}

function biomarkerBadge(
  changeType: 'unchanged' | 'clarified' | 'changed' | 'new' | 'missing_in_followup'
) {
  switch (changeType) {
    case 'clarified':
      return { label: 'Clarified', className: 'bg-[#EAF4EE] text-[#0F5132] border-[#0F5132]/30' };
    case 'changed':
      return { label: 'Changed', className: 'bg-amber-50 text-amber-900 border-amber-300' };
    case 'new':
      return { label: 'Newly Tested', className: 'bg-teal-50 text-[#0F766E] border-teal-200' };
    case 'missing_in_followup':
      return {
        label: 'Not Re-Tested',
        className: 'bg-[#F4F3EE] text-[#4D5361] border-[#CFCCC0]',
      };
    default:
      return { label: 'Unchanged', className: 'bg-[#F4F3EE] text-[#4D5361] border-[#CFCCC0]' };
  }
}

export default function ReportComparisonPanel({
  currentReportText,
  currentReportTitle,
  onOpenDoctorSheet,
}: ReportComparisonPanelProps) {
  const [baselineText, setBaselineText] = useState('');
  const [followUpText, setFollowUpText] = useState('');
  const [baselineFile, setBaselineFile] = useState<SelectedUploadFile | null>(null);
  const [followUpFile, setFollowUpFile] = useState<SelectedUploadFile | null>(null);
  const [comparison, setComparison] = useState<ReportComparisonAnalysis>(SAMPLE_REPORT_COMPARISON);
  const [isComparing, setIsComparing] = useState(false);
  const [compareError, setCompareError] = useState<string | null>(null);
  const [expandedQuotesId, setExpandedQuotesId] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const baselineFileRef = useRef<HTMLInputElement | null>(null);
  const followUpFileRef = useRef<HTMLInputElement | null>(null);

  const readUpload = (file: File, side: 'baseline' | 'followup') => {
    setCompareError(null);
    const val = validateReportUpload({
      fileName: file.name,
      mimeType: file.type,
      sizeBytes: file.size,
    });
    if (!val.valid) {
      setCompareError(val.error || 'Unsupported file.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
      const filePayload: SelectedUploadFile = {
        fileName: file.name,
        mimeType: file.type || 'application/octet-stream',
        sizeBytes: file.size,
        base64,
      };
      if (side === 'baseline') {
        setBaselineFile(filePayload);
        setBaselineText('');
      } else {
        setFollowUpFile(filePayload);
        setFollowUpText('');
      }
    };
    reader.onerror = () => setCompareError('Could not read the selected file.');
    reader.readAsDataURL(file);
  };

  const runLiveComparison = async (overrideBaseline?: string, overrideFollowUp?: string) => {
    setCompareError(null);
    const bText = overrideBaseline !== undefined ? overrideBaseline : baselineText;
    const fText = overrideFollowUp !== undefined ? overrideFollowUp : followUpText;
    const bFile = overrideBaseline !== undefined ? null : baselineFile;
    const fFile = overrideFollowUp !== undefined ? null : followUpFile;

    if (!bFile && bText.trim().length < 25) {
      setCompareError('Please paste or upload a baseline (earlier) report first.');
      return;
    }
    if (!fFile && fText.trim().length < 25) {
      setCompareError('Please paste or upload a follow-up (newer) report to compare.');
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setIsComparing(true);

    try {
      const res = await fetch('/api/compare-reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          baselineText: bFile ? undefined : bText.trim(),
          followUpText: fFile ? undefined : fText.trim(),
          baselineFile: bFile || undefined,
          followUpFile: fFile || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Unable to compare reports right now.');
      }
      setComparison(data as ReportComparisonAnalysis);
      setExpandedQuotesId(null);
    } catch (err: unknown) {
      if ((err as { name?: string })?.name === 'AbortError') {
        setCompareError('Comparison cancelled.');
      } else {
        setCompareError(err instanceof Error ? err.message : 'Unable to compare reports.');
      }
    } finally {
      setIsComparing(false);
    }
  };

  const handleLoadSample = () => {
    setBaselineFile(null);
    setFollowUpFile(null);
    setBaselineText(SAMPLE_BASELINE_REPORT_TEXT);
    setFollowUpText(SAMPLE_FOLLOWUP_REPORT_TEXT);
    setComparison(SAMPLE_REPORT_COMPARISON);
    setCompareError(null);
  };

  const handleLaunchSheet = () => {
    onOpenDoctorSheet({
      documentTitle: `Report Comparison: ${comparison.baselineDate} → ${comparison.followUpDate}`,
      documentCategory: 'Longitudinal Report Comparison',
      overview: comparison.summaryPlainEnglish,
      findingsSummary: [
        ...comparison.measurementChanges.map(
          (m) =>
            `${m.siteOrMetric}: ${m.baselineValueText} → ${m.followUpValueText} (${m.verifiedDeltaText})`
        ),
        ...comparison.biomarkerChanges.map(
          (b) => `${b.marker}: ${b.baselineStatus} → ${b.followUpStatus}`
        ),
      ],
      selectedQuestions: comparison.clinicianQuestions,
      missingNotes: comparison.biomarkerChanges
        .filter((b) => b.changeType === 'missing_in_followup')
        .map((b) => `${b.marker}: not re-tested on follow-up report`),
    });
  };

  const audit = comparison.verificationAudit;

  return (
    <div className="space-y-6">
      {/* Dual Input Workspace */}
      <div className="cura-card p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DCDAD0] pb-4">
          <div className="space-y-1">
            <h2 className="text-lg font-display font-medium text-[#111318]">
              Compare Two Reports Over Time
            </h2>
            <p className="text-xs text-[#4D5361]">
              Track size changes (with automatic cm/mm unit verification) and biomarker updates between an earlier and newer report.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleLoadSample}
              className="cura-btn-secondary px-3.5 py-1.5 text-xs"
            >
              Load Sample Pair
            </button>
            <button
              type="button"
              disabled={isComparing}
              onClick={() => {
                setBaselineFile(null);
                setFollowUpFile(null);
                setBaselineText(SAMPLE_BASELINE_REPORT_TEXT);
                setFollowUpText(SAMPLE_FOLLOWUP_REPORT_TEXT);
                runLiveComparison(SAMPLE_BASELINE_REPORT_TEXT, SAMPLE_FOLLOWUP_REPORT_TEXT);
              }}
              className="px-3.5 py-1.5 rounded-lg border border-[#0F5132]/30 bg-[#EAF4EE] hover:bg-[#D9EFE2] text-xs font-semibold text-[#0F5132] cursor-pointer disabled:opacity-50"
            >
              Test Sample Live
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Baseline Report */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="compare-baseline-input"
                className="text-xs font-bold text-[#111318]"
              >
                1. Baseline Report (Earlier)
              </label>
              <div className="flex items-center gap-2">
                {currentReportText.trim().length >= 25 && (
                  <button
                    type="button"
                    onClick={() => {
                      setBaselineFile(null);
                      setBaselineText(currentReportText);
                      setCompareError(null);
                    }}
                    title={`Pre-fill from "${currentReportTitle}"`}
                    className="text-[11px] font-semibold text-[#0F5132] hover:underline cursor-pointer"
                  >
                    Use Current Report
                  </button>
                )}
                <input
                  ref={baselineFileRef}
                  id="compare-baseline-file"
                  type="file"
                  accept={ALLOWED_REPORT_MIME_TYPES.join(',')}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) readUpload(f, 'baseline');
                  }}
                  className="sr-only"
                />
                <label
                  htmlFor="compare-baseline-file"
                  className="text-[11px] font-semibold text-[#4D5361] hover:text-[#111318] inline-flex items-center gap-1 cursor-pointer"
                >
                  <Upload className="w-3 h-3" aria-hidden="true" />
                  <span>Upload</span>
                </label>
              </div>
            </div>

            {baselineFile ? (
              <div className="rounded-xl border border-[#0F5132]/40 bg-[#EAF4EE]/60 p-3.5 flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 truncate font-mono-data text-[#0F5132]">
                  <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    {baselineFile.fileName} ({(baselineFile.sizeBytes / 1024).toFixed(0)} KB)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setBaselineFile(null);
                    if (baselineFileRef.current) baselineFileRef.current.value = '';
                  }}
                  aria-label="Remove baseline file"
                  className="text-[#4D5361] hover:text-[#111318] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <textarea
                id="compare-baseline-input"
                rows={5}
                value={baselineText}
                onChange={(e) => {
                  setBaselineText(e.target.value);
                  setCompareError(null);
                }}
                placeholder="Paste earlier scan, biopsy, or lab report text..."
                className="w-full rounded-xl border border-[#DCDAD0] bg-[#FAF9F6] p-3 text-xs font-mono-data text-[#111318] placeholder:text-[#6B7280] focus:bg-white focus:border-[#0F5132] focus:outline-none"
              />
            )}
          </div>

          {/* Follow-Up Report */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="compare-followup-input"
                className="text-xs font-bold text-[#111318]"
              >
                2. Follow-Up Report (Newer)
              </label>
              <div className="flex items-center gap-2">
                <input
                  ref={followUpFileRef}
                  id="compare-followup-file"
                  type="file"
                  accept={ALLOWED_REPORT_MIME_TYPES.join(',')}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) readUpload(f, 'followup');
                  }}
                  className="sr-only"
                />
                <label
                  htmlFor="compare-followup-file"
                  className="text-[11px] font-semibold text-[#4D5361] hover:text-[#111318] inline-flex items-center gap-1 cursor-pointer"
                >
                  <Upload className="w-3 h-3" aria-hidden="true" />
                  <span>Upload</span>
                </label>
              </div>
            </div>

            {followUpFile ? (
              <div className="rounded-xl border border-[#0F5132]/40 bg-[#EAF4EE]/60 p-3.5 flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 truncate font-mono-data text-[#0F5132]">
                  <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    {followUpFile.fileName} ({(followUpFile.sizeBytes / 1024).toFixed(0)} KB)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setFollowUpFile(null);
                    if (followUpFileRef.current) followUpFileRef.current.value = '';
                  }}
                  aria-label="Remove follow-up file"
                  className="text-[#4D5361] hover:text-[#111318] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <textarea
                id="compare-followup-input"
                rows={5}
                value={followUpText}
                onChange={(e) => {
                  setFollowUpText(e.target.value);
                  setCompareError(null);
                }}
                placeholder="Paste newer follow-up scan, addendum, or lab report text..."
                className="w-full rounded-xl border border-[#DCDAD0] bg-[#FAF9F6] p-3 text-xs font-mono-data text-[#111318] placeholder:text-[#6B7280] focus:bg-white focus:border-[#0F5132] focus:outline-none"
              />
            )}
          </div>
        </div>

        {compareError && (
          <div
            role="alert"
            className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs flex items-center gap-2"
          >
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" aria-hidden="true" />
            <span>{compareError}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="text-[11px] text-[#6B7280]">
            PDF, JPG, PNG, or TXT (max {MAX_REPORT_FILE_BYTES / (1024 * 1024)} MB each) · Remove names/MRNs before uploading
          </p>
          <div className="flex items-center gap-2.5">
            {isComparing && (
              <button
                type="button"
                onClick={() => abortRef.current?.abort()}
                className="px-3.5 py-2 rounded-lg border border-[#DCDAD0] bg-white hover:bg-rose-50 text-xs font-semibold text-[#4D5361] hover:text-rose-800 cursor-pointer"
              >
                Cancel
              </button>
            )}
            <button
              type="button"
              disabled={isComparing}
              onClick={() => runLiveComparison()}
              className="cura-btn-primary px-5 py-2.5 text-xs flex items-center gap-2 disabled:opacity-50"
            >
              <span>{isComparing ? 'Comparing & Verifying…' : 'Compare Reports'}</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Comparison Results */}
      <div className="rounded-2xl bg-white border border-[#DCDAD0] p-5 sm:p-6 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#DCDAD0] pb-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono-data">
              <span
                className={`font-bold ${
                  comparison.analysisMode === 'live_ai' ? 'text-[#0F5132]' : 'text-amber-800'
                }`}
              >
                {comparison.analysisMode === 'live_ai' ? '● VERIFIED COMPARISON' : '▲ SAMPLE COMPARISON'}
              </span>
              <span className="text-slate-300">·</span>
              <span className="text-[#4D5361]">
                {comparison.baselineDate} → {comparison.followUpDate}
              </span>
            </div>
            <h3 className="text-xl font-display font-medium text-[#111318]">
              {comparison.baselineLabel} vs. {comparison.followUpLabel}
            </h3>
          </div>

          <button
            type="button"
            onClick={handleLaunchSheet}
            className="cura-btn-secondary px-3.5 py-2 text-xs inline-flex items-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5 text-[#0F5132]" aria-hidden="true" />
            <span>Add to Visit Sheet</span>
          </button>
        </div>

        {/* Summary & Boundary */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-8 space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#0F5132]">
              What Changed Between Reports
            </p>
            <p className="text-sm text-[#111318] leading-relaxed">
              {comparison.summaryPlainEnglish}
            </p>
          </div>
          <div className="md:col-span-4 rounded-xl bg-[#FAF9F6] border border-[#DCDAD0] p-3.5 space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#4D5361]">
              Scope Limit
            </p>
            <p className="text-xs text-[#4D5361] leading-relaxed">
              {comparison.whatComparisonDoesNotEstablish}
            </p>
          </div>
        </div>

        {/* Deterministic Verification Strip */}
        <div className="rounded-xl bg-[#FAF9F6] border border-[#DCDAD0] p-3.5 space-y-2 text-xs">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 font-mono-data">
            <span className="text-[#0F5132] font-semibold inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                Baseline quotes: {audit.baselineQuotesVerifiedCount}/{audit.totalBaselineQuotes}
              </span>
            </span>
            <span className="text-[#0F5132] font-semibold">
              Follow-up quotes: {audit.followUpQuotesVerifiedCount}/{audit.totalFollowUpQuotes}
            </span>
            <span
              className={
                audit.unitMathChecksPassed ? 'text-[#0F5132] font-semibold' : 'text-rose-700 font-bold'
              }
            >
              {audit.unitMathChecksPassed
                ? '✓ Unit & delta math verified'
                : '▲ Unit/direction discrepancy auto-checked'}
            </span>
          </div>
          {audit.flags.length > 0 && (
            <div className="space-y-1.5 pt-1">
              {audit.flags.map((flag, i) => (
                <p
                  key={i}
                  className={`text-xs px-2.5 py-1.5 rounded-lg border ${
                    flag.severity === 'critical'
                      ? 'bg-rose-50 border-rose-200 text-rose-900'
                      : 'bg-amber-50 border-amber-200 text-amber-950'
                  }`}
                >
                  {flag.message}
                </p>
              ))}
            </div>
          )}
        </div>

        {/* Measurement Changes */}
        {comparison.measurementChanges.length > 0 && (
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#4D5361]">
              Tracked Measurements &amp; Labs ({comparison.measurementChanges.length})
            </h4>
            <div className="space-y-3">
              {comparison.measurementChanges.map((item) => {
                const badge = directionBadge(item.reportedDirection);
                const BadgeIcon = badge.Icon;
                const quotesOpen = expandedQuotesId === item.id;
                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-[#DCDAD0] bg-[#FAF9F6] p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-bold text-[#111318]">{item.siteOrMetric}</p>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md border text-[11px] font-bold ${badge.className}`}
                      >
                        <BadgeIcon className="w-3 h-3" aria-hidden="true" />
                        <span>{badge.label}</span>
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                      <div className="rounded-lg bg-white border border-[#DCDAD0] p-2.5">
                        <span className="block text-[10px] font-mono-data uppercase text-[#6B7280]">
                          Baseline ({comparison.baselineDate})
                        </span>
                        <span className="font-mono-data font-bold text-[#111318]">
                          {item.baselineValueText}
                        </span>
                      </div>
                      <div className="rounded-lg bg-white border border-[#DCDAD0] p-2.5">
                        <span className="block text-[10px] font-mono-data uppercase text-[#6B7280]">
                          Follow-Up ({comparison.followUpDate})
                        </span>
                        <span className="font-mono-data font-bold text-[#111318]">
                          {item.followUpValueText}
                        </span>
                      </div>
                      <div className="rounded-lg bg-white border border-[#0F5132]/30 p-2.5">
                        <span className="block text-[10px] font-mono-data uppercase text-[#0F5132]">
                          Verified Change
                        </span>
                        <span className="font-mono-data font-bold text-[#0F5132]">
                          {item.verifiedDeltaText}
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-[#4D5361] leading-relaxed">{item.plainEnglishNote}</p>

                    <button
                      type="button"
                      onClick={() => setExpandedQuotesId(quotesOpen ? null : item.id)}
                      className="text-[11px] font-semibold text-[#0F5132] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span>{quotesOpen ? 'Hide source quotes' : 'View exact quotes from both reports'}</span>
                      {quotesOpen ? (
                        <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                    </button>

                    {quotesOpen && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 text-[11px] font-mono-data">
                        <div className="rounded-lg bg-white border border-[#DCDAD0] p-2.5 space-y-1">
                          <p className="font-bold text-[#4D5361]">
                            Baseline {item.baselineSpan ? '✓ matched' : '• unverified'}
                          </p>
                          <p className="text-[#111318]">“{item.baselineQuote || 'Not quoted'}”</p>
                        </div>
                        <div className="rounded-lg bg-white border border-[#DCDAD0] p-2.5 space-y-1">
                          <p className="font-bold text-[#4D5361]">
                            Follow-Up {item.followUpSpan ? '✓ matched' : '• unverified'}
                          </p>
                          <p className="text-[#111318]">“{item.followUpQuote || 'Not quoted'}”</p>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Biomarker & Status Updates */}
        {comparison.biomarkerChanges.length > 0 && (
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#4D5361]">
              Biomarker &amp; Status Updates ({comparison.biomarkerChanges.length})
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {comparison.biomarkerChanges.map((bm) => {
                const badge = biomarkerBadge(bm.changeType);
                return (
                  <div
                    key={bm.id}
                    className="rounded-xl border border-[#DCDAD0] bg-white p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold text-[#111318]">{bm.marker}</p>
                      <span
                        className={`px-2 py-0.5 rounded-md border text-[11px] font-bold ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </div>
                    <div className="text-xs font-mono-data space-y-1 text-[#4D5361]">
                      <p>
                        <strong className="text-[#111318]">Baseline:</strong> {bm.baselineStatus}
                      </p>
                      <p>
                        <strong className="text-[#111318]">Follow-Up:</strong> {bm.followUpStatus}
                      </p>
                    </div>
                    <p className="text-xs text-[#4D5361] leading-relaxed">{bm.plainEnglishNote}</p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Questions for Oncologist */}
        {comparison.clinicianQuestions.length > 0 && (
          <div className="rounded-xl bg-[#EAF4EE]/60 border border-[#0F5132]/30 p-4 space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#0F5132]">
              Questions for Your Oncologist
            </p>
            <ul className="space-y-1.5 text-xs sm:text-sm text-[#111318]">
              {comparison.clinicianQuestions.map((q, idx) => (
                <li key={idx}>• {q}</li>
              ))}
            </ul>
          </div>
        )}

        <p className="text-[11px] text-[#6B7280]">{comparison.medicalNotice}</p>
      </div>
    </div>
  );
}
