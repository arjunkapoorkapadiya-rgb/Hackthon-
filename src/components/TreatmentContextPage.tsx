import React, { useState, useEffect } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Clock,
  History,
  ShieldCheck,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { SAMPLE_DIAGNOSTIC_CASES } from '../data/oncologyKnowledgeBase.ts';
import {
  PRESET_DIAGNOSIS_SYNTHESES,
  DiagnosisSynthesisResult,
} from '../data/presetInstantAnalyses.ts';
import {
  StoredDiagnosisHistoryItem,
  INITIAL_SAVED_DIAGNOSIS_HISTORY,
} from '../data/llmDiagnosisPresets.ts';
import { PatientProfileData } from '../data/patientCareSuiteData.ts';

const STORAGE_KEY_DIAGNOSES = 'cura_recent_diagnosis_history_v1';

interface TreatmentContextPageProps {
  patientProfile: PatientProfileData;
  onNavigateHome: () => void;
  onNavigateToProfile: () => void;
  onNavigateToDiagnosisAI: () => void;
  clearTrigger?: number;
  onHistoryCountChange?: (count: number) => void;
}

function formatTimeNow(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function TreatmentContextPage({
  patientProfile,
  onNavigateHome,
  onNavigateToProfile,
  onNavigateToDiagnosisAI,
  clearTrigger = 0,
  onHistoryCountChange,
}: TreatmentContextPageProps) {
  const [diagSymptoms, setDiagSymptoms] = useState(
    patientProfile.clinicalSummaryNotes || SAMPLE_DIAGNOSTIC_CASES[2].presentingSymptoms
  );
  const [diagBiomarkers, setDiagBiomarkers] = useState(
    `${patientProfile.cancerType} · ${patientProfile.staging} · ${patientProfile.keyBiomarkerOrGene}`
  );
  const [diagGenomics, setDiagGenomics] = useState(
    `${patientProfile.keyBiomarkerOrGene} · Current therapy: ${patientProfile.currentPrimaryMedication}`
  );

  const [selectedCaseId, setSelectedCaseId] = useState<string>(SAMPLE_DIAGNOSTIC_CASES[2].id);
  const [diagnosisResult, setDiagnosisResult] = useState<DiagnosisSynthesisResult>(
    PRESET_DIAGNOSIS_SYNTHESES[SAMPLE_DIAGNOSTIC_CASES[2].id]
  );
  const [isDiagnosing, setIsDiagnosing] = useState(false);
  const [diagError, setDiagError] = useState<string | null>(null);
  const [isLiveResult, setIsLiveResult] = useState(false);

  const [savedHistory, setSavedHistory] = useState<StoredDiagnosisHistoryItem[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_DIAGNOSES);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return INITIAL_SAVED_DIAGNOSIS_HISTORY;
  });

  useEffect(() => {
    onHistoryCountChange?.(savedHistory.length);
  }, [savedHistory.length, onHistoryCountChange]);

  useEffect(() => {
    if (clearTrigger > 0) {
      setSavedHistory([]);
      try {
        localStorage.removeItem(STORAGE_KEY_DIAGNOSES);
      } catch {
        // ignore
      }
    }
  }, [clearTrigger]);

  // Sync inputs when patientProfile updates
  useEffect(() => {
    setDiagSymptoms(patientProfile.clinicalSummaryNotes || '');
    setDiagBiomarkers(
      `${patientProfile.cancerType} · ${patientProfile.staging} · ${patientProfile.keyBiomarkerOrGene}`
    );
    setDiagGenomics(
      `${patientProfile.keyBiomarkerOrGene} · Co-Med/PGx: ${patientProfile.coMedicationOrPGxGene}`
    );
  }, [patientProfile]);

  const persistHistory = (items: StoredDiagnosisHistoryItem[]) => {
    setSavedHistory(items);
    try {
      localStorage.setItem(STORAGE_KEY_DIAGNOSES, JSON.stringify(items));
    } catch {
      // ignore
    }
  };

  const handleLoadSampleCase = (caseId: string) => {
    const found = SAMPLE_DIAGNOSTIC_CASES.find((c) => c.id === caseId);
    if (!found) return;
    setSelectedCaseId(caseId);
    setDiagSymptoms(found.presentingSymptoms);
    setDiagBiomarkers(found.biomarkersAndLabs);
    setDiagGenomics(found.genomicProfile);
    setDiagError(null);
    if (PRESET_DIAGNOSIS_SYNTHESES[caseId]) {
      setDiagnosisResult(PRESET_DIAGNOSIS_SYNTHESES[caseId]);
      setIsLiveResult(false);
    }
  };

  const handleRunLiveSynthesis = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!diagSymptoms.trim() && !diagBiomarkers.trim() && !diagGenomics.trim()) {
      setDiagError('Please enter symptoms, biomarkers, or molecular details before synthesizing.');
      return;
    }

    setIsDiagnosing(true);
    setDiagError(null);
    try {
      const res = await fetch('/api/diagnose-case', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          demographics: `${patientProfile.patientName}, ${patientProfile.ageAndSex}, ${patientProfile.cancerType} (${patientProfile.staging})`,
          presentingSymptoms: diagSymptoms,
          biomarkersAndLabs: diagBiomarkers,
          imagingAndHistology: `${patientProfile.cancerType} ${patientProfile.staging}`,
          genomicProfile: diagGenomics,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Unable to synthesize educational treatment context.');
      }

      const parsed = data as DiagnosisSynthesisResult;
      setDiagnosisResult(parsed);
      setIsLiveResult(true);

      const newHistoryItem: StoredDiagnosisHistoryItem = {
        id: `diag-${Date.now()}`,
        title: parsed.primaryDiagnosis?.diseaseEntity || 'Educational Biomarker Synthesis',
        markersSummary: diagGenomics.slice(0, 80) || diagBiomarkers.slice(0, 80),
        timestamp: `Saved ${formatTimeNow()}`,
        presentingSymptoms: diagSymptoms,
        biomarkersAndLabs: diagBiomarkers,
        genomicProfile: diagGenomics,
        result: parsed,
      };
      persistHistory([newHistoryItem, ...savedHistory].slice(0, 12));
    } catch (err: unknown) {
      setDiagError(
        err instanceof Error
          ? err.message
          : 'Live AI synthesis is unavailable right now. You can still inspect the synthetic reference cases.'
      );
    } finally {
      setIsDiagnosing(false);
    }
  };

  return (
    <main
      id="main-content"
      className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-6 lg:px-12 py-8 space-y-8"
    >
      {/* Header */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#DCDAD0] pb-5">
        <div className="space-y-1.5 max-w-xl">
          <button
            type="button"
            onClick={onNavigateHome}
            className="text-xs font-semibold text-[#4D5361] hover:text-[#111318] flex items-center gap-1 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Home</span>
          </button>
          <h1 className="text-3xl font-extrabold text-[#111318] tracking-tight">
            Treatment Context
          </h1>
          <p className="text-sm text-[#4D5361]">
            Educational biomarker pathways and guideline context to discuss with your oncologist.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onNavigateToProfile}
            className="px-3.5 py-2 rounded-lg border border-[#CFCCC0] bg-white hover:border-[#111318] text-[#111318] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <UserCheck className="w-3.5 h-3.5 text-[#0F5132]" aria-hidden="true" />
            <span>{patientProfile.patientName}</span>
          </button>
          <button
            type="button"
            onClick={onNavigateToDiagnosisAI}
            className="cura-btn-primary px-4 py-2 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <span>Diagnosis AI</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* Main Split Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Input Form (with 1 Sample Button) + Local History */}
        <div className="lg:col-span-5 space-y-5">
          <form
            onSubmit={handleRunLiveSynthesis}
            className="cura-card p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-[#111318]">
                Biomarker Context Lookup
              </h2>
              <button
                type="button"
                onClick={() => handleLoadSampleCase(SAMPLE_DIAGNOSTIC_CASES[2].id)}
                className="px-2.5 py-1 rounded-md border border-[#CFCCC0] hover:border-[#111318] bg-[#F4F3EE] text-[11px] font-bold text-[#111318] cursor-pointer"
              >
                Try Sample Case
              </button>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="ctx-symptoms" className="block text-xs font-semibold text-slate-700">
                Clinical Context &amp; Notes
              </label>
              <textarea
                id="ctx-symptoms"
                rows={3}
                value={diagSymptoms}
                onChange={(e) => setDiagSymptoms(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-[#FAF9F6] p-3 text-xs text-slate-800 focus:bg-white focus:border-[#0F5132] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="ctx-biomarkers" className="block text-xs font-semibold text-slate-700">
                Cancer Subtype, Staging &amp; Lab Markers
              </label>
              <textarea
                id="ctx-biomarkers"
                rows={2}
                value={diagBiomarkers}
                onChange={(e) => setDiagBiomarkers(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-[#FAF9F6] p-3 text-xs text-slate-800 focus:bg-white focus:border-[#0F5132] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="ctx-genomics" className="block text-xs font-semibold text-slate-700">
                Molecular / Genomic Alterations (EGFR, ALK, BRCA2, DPYD, HER2)
              </label>
              <textarea
                id="ctx-genomics"
                rows={2}
                value={diagGenomics}
                onChange={(e) => setDiagGenomics(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-[#FAF9F6] p-3 text-xs font-mono-data text-slate-800 focus:bg-white focus:border-[#0F5132] focus:outline-none"
              />
            </div>

            {diagError && (
              <div
                role="alert"
                className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-900"
              >
                {diagError}
              </div>
            )}

            <button
              type="submit"
              disabled={isDiagnosing}
              className="w-full px-4 py-2.5 rounded-lg bg-[#0F5132] hover:bg-[#0B3D26] disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Activity className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {isDiagnosing
                  ? 'Synthesizing Context…'
                  : 'Get Treatment Context'}
              </span>
            </button>
          </form>

          {/* Local Browser History */}
          <div className="rounded-2xl bg-[#FAF9F6] border border-slate-200 p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <History className="w-3.5 h-3.5 text-[#0F5132]" aria-hidden="true" />
                <span>Saved Local Lookups ({savedHistory.length})</span>
              </h2>
              {savedHistory.length > 0 && (
                <button
                  type="button"
                  onClick={() => persistHistory([])}
                  className="text-[11px] font-semibold text-rose-700 hover:underline cursor-pointer"
                >
                  Clear all
                </button>
              )}
            </div>

            {savedHistory.length === 0 ? (
              <p className="text-xs text-slate-500">
                Syntheses you run are saved locally in this browser so you can revisit them anytime.
              </p>
            ) : (
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {savedHistory.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setDiagSymptoms(item.presentingSymptoms);
                        setDiagBiomarkers(item.biomarkersAndLabs);
                        setDiagGenomics(item.genomicProfile);
                        setDiagnosisResult(item.result);
                        setIsLiveResult(true);
                      }}
                      className="text-left flex-1 min-w-0 cursor-pointer"
                    >
                      <p className="font-bold text-slate-900 truncate hover:text-[#0F5132]">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate flex items-center gap-1 mt-0.5">
                        <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span>{item.timestamp}</span>
                        <span>·</span>
                        <span className="truncate">{item.markersSummary}</span>
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        persistHistory(savedHistory.filter((h) => h.id !== item.id))
                      }
                      aria-label={`Delete ${item.title} from lookup history`}
                      className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Structured Educational Synthesis View */}
        <div className="lg:col-span-7 space-y-5">
          {/* Primary Classification Summary */}
          <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <span
                className={`text-xs font-mono-data font-bold ${
                  isLiveResult ? 'text-[#0F5132]' : 'text-amber-800'
                }`}
              >
                {isLiveResult
                  ? '● LIVE AI EDUCATIONAL CONTEXT'
                  : '▲ SYNTHETIC REFERENCE CASE (PRE-LOADED)'}
              </span>
              <span className="text-xs font-mono-data text-slate-500">
                {diagnosisResult.primaryDiagnosis.icd11AndHistologicalSubtype}
              </span>
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Reference Disease Context (Confirm with Oncologist)
              </p>
              <h2 className="text-2xl font-display font-extrabold text-slate-950">
                {diagnosisResult.primaryDiagnosis.diseaseEntity}
              </h2>
              <p className="text-xs font-semibold text-[#0F766E]">
                {diagnosisResult.primaryDiagnosis.estimatedStageOrRiskGroup}
              </p>
            </div>

            <p className="text-sm text-slate-700 leading-relaxed">
              {diagnosisResult.primaryDiagnosis.pathophysiologicalSynthesis}
            </p>
          </div>

          {/* Molecular & Biomarker Drivers */}
          <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#0F5132]" aria-hidden="true" />
              <h3 className="text-base font-display font-bold text-slate-950">
                Molecular &amp; Biomarker Drivers
              </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {(diagnosisResult.molecularAndBiomarkerDrivers || []).map((driver, idx) => (
                <div
                  key={idx}
                  className="rounded-xl bg-[#FAF9F6] border border-slate-200 p-4 space-y-2"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-sm font-bold text-slate-950">{driver.biomarkerOrGene}</p>
                    <span className="text-[11px] font-mono-data font-semibold text-[#0F5132]">
                      {driver.observedAlteration}
                    </span>
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    {driver.signalingPathwayImpact}
                  </p>
                  <p className="text-xs text-[#0F766E] font-medium pt-1 border-t border-slate-200/70">
                    {driver.therapeuticActionability}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Guideline-Referenced Therapy Concepts */}
          <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
            <div className="space-y-0.5">
              <h3 className="text-base font-display font-bold text-slate-950">
                Guideline-Referenced Therapy Concepts to Discuss
              </h3>
              <p className="text-xs text-slate-500">
                Published literature benchmarks for appointment discussion—individual eligibility
                depends on full clinical evaluation.
              </p>
            </div>
            <div className="space-y-3">
              {(diagnosisResult.precisionMedicationProtocols || []).map((proto, idx) => (
                <article
                  key={idx}
                  className="rounded-xl border border-[#CFCCC0] bg-[#FAF9F6] p-4 space-y-2"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#0F5132]">
                      {proto.lineOfTherapy}
                    </span>
                    <span className="text-xs font-mono-data text-slate-500">
                      {proto.agentsAndDosingSchedule}
                    </span>
                  </div>
                  <h4 className="text-sm font-display font-bold text-slate-950">
                    {proto.regimenNameAndTrialBenchmark}
                  </h4>
                  <p className="text-xs text-slate-700 leading-relaxed">{proto.mechanismOfAction}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-xs">
                    <div className="p-2.5 rounded-lg bg-[#FAF9F6] text-slate-700">
                      <strong className="text-slate-900">Published context:</strong>{' '}
                      {proto.expectedClinicalOutcomes}
                    </div>
                    <div className="p-2.5 rounded-lg bg-amber-50/70 text-amber-950">
                      <strong>Safety &amp; monitoring to ask about:</strong>{' '}
                      {proto.pharmacogenomicAndToxicityMonitoring}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>

          {/* Key Evaluation Topics & Differential Context */}
          {(diagnosisResult.immediateDiagnosticAndStabilizationSteps || []).length > 0 && (
            <div className="rounded-2xl bg-[#FAF9F6] border border-slate-200 p-6 space-y-3">
              <h3 className="text-sm font-display font-bold text-slate-950">
                Common Workup &amp; Care-Team Discussion Steps
              </h3>
              <ul className="space-y-2">
                {diagnosisResult.immediateDiagnosticAndStabilizationSteps.map((step, idx) => (
                  <li
                    key={idx}
                    className="rounded-lg bg-white border border-slate-200 p-3.5 text-xs space-y-1"
                  >
                    <p className="font-bold text-slate-950">{step.stepTitle}</p>
                    <p className="text-slate-600 leading-relaxed">{step.clinicalRationale}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
