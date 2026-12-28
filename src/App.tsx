import React, { useState, useRef, useEffect, Suspense, lazy } from 'react';
import { Printer, X, Check, Copy } from 'lucide-react';
import {
  PatientProfileData,
  DEFAULT_PATIENT_PROFILE,
  BiomarkerTrendAnalysis,
} from './data/patientCareSuiteData.ts';
import type { EvidenceLinkedReportAnalysis } from './lib/reportIntelligence.ts';
import PrivacyMethodologyModal from './components/PrivacyMethodologyModal.tsx';
import LandingHomePage, { LandingPageRoute, QuickToolId } from './components/LandingHomePage.tsx';
import { AuthProvider } from './components/AuthContext.tsx';
import { CARE_LOCAL_KEYS } from './lib/careStore.ts';

const EvidenceReportWorkspace = lazy(() => import('./components/EvidenceReportWorkspace.tsx'));
const CalmBreathePage = lazy(() => import('./components/CalmBreathePage.tsx'));
const TreatmentContextPage = lazy(() => import('./components/TreatmentContextPage.tsx'));
const DailyCarePage = lazy(() => import('./components/DailyCarePage.tsx'));
const TumorLabView = lazy(() => import('./components/TumorLabView.tsx'));
const DiagnosisAIWorkingPage = lazy(() => import('./components/DiagnosisAIWorkingPage.tsx'));
const CareHubPage = lazy(() => import('./components/CareHubPage.tsx'));
const SharedBriefViewer = lazy(() => import('./components/SharedBriefViewer.tsx'));
const StandaloneQuickToolPage = lazy(() => import('./components/StandaloneQuickToolPage.tsx'));

type PageRoute = LandingPageRoute | 'tool';

const VALID_QUICK_TOOL_IDS: QuickToolId[] = [
  'brief',
  'visit-prep',
  'openfda',
  'audio',
  'deid',
  'caregiver',
  'red-flags',
  'timeline',
  'pubmed',
  'aid',
];

function parseHashRoute(rawHash: string): { page: PageRoute; toolId: QuickToolId | null } {
  const cleaned = rawHash.replace(/^#\/?/, '').trim();
  if (cleaned.startsWith('tool/')) {
    const candidate = cleaned.slice('tool/'.length) as QuickToolId;
    if (VALID_QUICK_TOOL_IDS.includes(candidate)) {
      return { page: 'tool', toolId: candidate };
    }
  }
  if (
    cleaned === 'report' ||
    cleaned === 'calm' ||
    cleaned === 'diagnosis' ||
    cleaned === 'daily-care' ||
    cleaned === 'tumor-lab' ||
    cleaned === 'care-hub' ||
    cleaned === 'diagnosis-ai-working'
  ) {
    return { page: cleaned, toolId: null };
  }
  return { page: 'home', toolId: null };
}

const STORAGE_KEY_REPORTS = 'cura_recent_report_lookups_v1';
const STORAGE_KEY_DIAGNOSES = 'cura_recent_diagnosis_history_v1';
const STORAGE_KEY_LLM_CHAT = 'cura_llm_diagnosis_chat_v1';
const STORAGE_KEY_PATIENT_PROFILE = 'cura_patient_profile_v1';
const STORAGE_KEY_EVIDENCE_HISTORY = 'cura_evidence_report_history_v2';

function WorkspaceLoader({ label }: { label: string }) {
  return (
    <main id="main-content" className="flex-1 max-w-[1240px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-20 flex flex-col items-center justify-center gap-3">
      <div className="w-8 h-8 rounded-full border-2 border-[#DCDAD0] border-t-[#0F5132] animate-spin" />
      <p className="text-xs font-mono-data text-[#4D5361]">Loading {label}…</p>
    </main>
  );
}

export default function App() {
  const initialRoute = parseHashRoute(window.location.hash);
  const [currentPage, setCurrentPage] = useState<PageRoute>(initialRoute.page);
  const [activeToolId, setActiveToolId] = useState<QuickToolId | null>(initialRoute.toolId);

  const navigateToPage = (page: LandingPageRoute) => {
    setActiveToolId(null);
    setCurrentPage(page);
    const targetHash = page === 'home' ? '#/' : `#/${page}`;
    if (window.location.hash !== targetHash) {
      window.history.pushState(null, '', targetHash);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateToTool = (tool: QuickToolId) => {
    setActiveToolId(tool);
    setCurrentPage('tool');
    const targetHash = `#/tool/${tool}`;
    if (window.location.hash !== targetHash) {
      window.history.pushState(null, '', targetHash);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    const handleHashChange = () => {
      const next = parseHashRoute(window.location.hash);
      setCurrentPage(next.page);
      setActiveToolId(next.toolId);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Persistent Patient Profile synced across all 6 workspaces
  const [patientProfile, setPatientProfile] = useState<PatientProfileData>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_PATIENT_PROFILE);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && parsed.cancerType) {
          return { ...DEFAULT_PATIENT_PROFILE, ...parsed };
        }
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_PATIENT_PROFILE;
  });

  const handleUpdatePatientProfile = (next: PatientProfileData) => {
    setPatientProfile(next);
    try {
      localStorage.setItem(STORAGE_KEY_PATIENT_PROFILE, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  // Global modals, handoff state, audio, and local backup state
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const [localDataCleared, setLocalDataCleared] = useState(false);
  const [clearTrigger, setClearTrigger] = useState(0);
  const [dailyCareInitialTab, setDailyCareInitialTab] = useState<
    'profile' | 'safety' | 'cycle' | 'symptoms' | 'wintercare' | 'timeline' | 'support' | 'trials'
  >('profile');
  const [reportInitialAction, setReportInitialAction] = useState<
    'brief' | 'visit-prep' | 'deid' | 'pubmed' | 'audio' | null
  >(null);
  const [handoffReportAnalysis, setHandoffReportAnalysis] =
    useState<EvidenceLinkedReportAnalysis | null>(null);

  const handleLaunchQuickTool = (tool: QuickToolId) => {
    navigateToTool(tool);
  };

  const [savedDiagnosisCount, setSavedDiagnosisCount] = useState<number>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_DIAGNOSES);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed.length;
      }
    } catch {
      // ignore
    }
    return 3;
  });

  // Tumor Lab -> Diagnosis AI Working bridge handoff payload
  const [tumorLabBridgePayload, setTumorLabBridgePayload] = useState<{
    id: number;
    promptSummary: string;
    instantSynthesis: string;
    biomarkerTrajectory: BiomarkerTrendAnalysis;
  } | null>(null);

  // 1-Page Printable Doctor Visit Sheet modal state
  const [showDoctorSheetModal, setShowDoctorSheetModal] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [evidenceSheetPayload, setEvidenceSheetPayload] = useState<{
    documentTitle: string;
    documentCategory: string;
    overview: string;
    findingsSummary: string[];
    selectedQuestions: string[];
    missingNotes: string[];
  } | null>(null);

  // Web Speech API gentle read-aloud helper
  const [isSpeaking, setIsSpeaking] = useState(false);
  const toggleReadAloud = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.92;
    utterance.pitch = 1.0;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleCopySummary = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 2200);
    } catch {
      // clipboard blocked
    }
  };

  // Care Notebook JSON Export / Import
  const backupInputRef = useRef<HTMLInputElement | null>(null);
  const [backupNotice, setBackupNotice] = useState<string | null>(null);

  const handleExportCareNotebook = () => {
    try {
      const payload = {
        exportedAt: new Date().toISOString(),
        app: 'Verdant Oncology (cura.)',
        patientProfile,
        evidenceReports: JSON.parse(localStorage.getItem(STORAGE_KEY_EVIDENCE_HISTORY) || '[]'),
        diagnosisHistory: JSON.parse(localStorage.getItem(STORAGE_KEY_DIAGNOSES) || '[]'),
        llmChat: JSON.parse(localStorage.getItem(STORAGE_KEY_LLM_CHAT) || '[]'),
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `verdant-oncology-notebook-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setBackupNotice('Exported local Care Notebook backup (.json).');
      window.setTimeout(() => setBackupNotice(null), 3000);
    } catch {
      setBackupNotice('Unable to export Care Notebook.');
    }
  };

  const handleImportCareNotebook = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        if (parsed.patientProfile && typeof parsed.patientProfile === 'object') {
          handleUpdatePatientProfile({ ...DEFAULT_PATIENT_PROFILE, ...parsed.patientProfile });
        }
        if (Array.isArray(parsed.evidenceReports)) {
          localStorage.setItem(STORAGE_KEY_EVIDENCE_HISTORY, JSON.stringify(parsed.evidenceReports));
        }
        if (Array.isArray(parsed.diagnosisHistory)) {
          localStorage.setItem(STORAGE_KEY_DIAGNOSES, JSON.stringify(parsed.diagnosisHistory));
          setSavedDiagnosisCount(parsed.diagnosisHistory.length);
        }
        if (Array.isArray(parsed.llmChat)) {
          localStorage.setItem(STORAGE_KEY_LLM_CHAT, JSON.stringify(parsed.llmChat));
        }
        setBackupNotice('Restored Care Notebook backup in browser.');
        window.setTimeout(() => setBackupNotice(null), 3200);
      } catch {
        setBackupNotice('Invalid backup JSON file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleClearAllLocalData = () => {
    try {
      localStorage.removeItem(STORAGE_KEY_REPORTS);
      localStorage.removeItem(STORAGE_KEY_DIAGNOSES);
      localStorage.removeItem(STORAGE_KEY_LLM_CHAT);
      localStorage.removeItem(STORAGE_KEY_PATIENT_PROFILE);
      localStorage.removeItem(STORAGE_KEY_EVIDENCE_HISTORY);
      localStorage.removeItem('cura_evidence_history_opt_in_v1');
      localStorage.removeItem('cura_wintercare_logs_optin_v1');
      localStorage.removeItem('cura_wintercare_instructions_optin_v1');
      Object.values(CARE_LOCAL_KEYS).forEach((k) => localStorage.removeItem(k));
    } catch {
      setBackupNotice('Could not clear all browser storage keys automatically. Please clear site data in your browser settings.');
    }
    setPatientProfile(DEFAULT_PATIENT_PROFILE);
    setSavedDiagnosisCount(0);
    setHandoffReportAnalysis(null);
    setClearTrigger((prev) => prev + 1);
    setLocalDataCleared(true);
    window.setTimeout(() => setLocalDataCleared(false), 3000);
  };

  const sharedBriefParam = new URLSearchParams(window.location.search).get('brief');
  if (sharedBriefParam && /^[a-zA-Z0-9_\-]{8,128}$/.test(sharedBriefParam)) {
    return (
      <AuthProvider>
        <Suspense fallback={<WorkspaceLoader label="Shared Visit Brief" />}>
          <SharedBriefViewer
            briefId={sharedBriefParam}
            onExit={() => {
              const url = new URL(window.location.href);
              url.searchParams.delete('brief');
              window.history.replaceState({}, '', url.toString());
              window.location.reload();
            }}
          />
        </Suspense>
      </AuthProvider>
    );
  }

  return (
    <AuthProvider>
    <div className="min-h-screen bg-[#F4F3EE] text-[#111318] flex flex-col overflow-x-hidden">
      {/* Hidden local Care Notebook backup importer */}
      <input
        ref={backupInputRef}
        type="file"
        accept=".json"
        onChange={handleImportCareNotebook}
        className="hidden"
      />

      {/* Skip to Main Content (WCAG 2.2 AA Keyboard Navigation) */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[#0F5132] focus:text-white focus:text-xs focus:font-bold"
      >
        Skip to main content
      </a>

      {/* Privacy, Verification Methodology & Medical Limitations Modal */}
      <PrivacyMethodologyModal
        isOpen={showPrivacyModal}
        onClose={() => setShowPrivacyModal(false)}
        onClearAllLocalData={handleClearAllLocalData}
        localDataCleared={localDataCleared}
      />

      {/* 1-Page Printable / Shareable Doctor Visit Sheet Modal */}
      {showDoctorSheetModal && (
        <div
          className="fixed inset-0 z-50 bg-[#111318]/65 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Printable 1-page oncologist appointment preparation sheet"
        >
          <div className="cura-card max-w-2xl w-full p-6 sm:p-8 shadow-[6px_6px_0_#111318] space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-[#DCDAD0] pb-4 gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2.5">
                  <img src="/cura-logo.png" alt="CURA" className="h-4 w-auto block" />
                  <span className="font-mono-data text-[11px] font-semibold uppercase tracking-[0.1em] text-[#0F5132]">
                    1-Page Visit Sheet
                  </span>
                </div>
                <h3 className="text-xl sm:text-2xl font-extrabold text-[#111318] mt-1">
                  {evidenceSheetPayload?.documentTitle ||
                    `${patientProfile.patientName} — Visit Summary & Questions`}
                </h3>
                <p className="text-xs text-[#4D5361] mt-0.5">
                  {evidenceSheetPayload
                    ? `${evidenceSheetPayload.documentCategory} · Educational summary to review with your oncologist`
                    : `${patientProfile.cancerType} · ${patientProfile.staging} · ${patientProfile.keyBiomarkerOrGene}`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowDoctorSheetModal(false)}
                aria-label="Close appointment sheet"
                className="p-2 rounded-lg bg-[#F4F3EE] hover:bg-[#EAE8E0] text-[#111318] border border-[#CFCCC0] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4 text-sm">
              <div className="p-4 rounded-xl bg-[#F4F3EE] border border-[#DCDAD0] space-y-1">
                <div className="font-mono-data text-[11px] font-semibold uppercase tracking-wider text-[#0F5132]">
                  1. Plain-English Overview
                </div>
                <p className="text-xs sm:text-sm text-[#111318] leading-relaxed">
                  {evidenceSheetPayload?.overview || patientProfile.clinicalSummaryNotes}
                </p>
              </div>

              {evidenceSheetPayload && evidenceSheetPayload.findingsSummary.length > 0 && (
                <div className="p-4 rounded-xl bg-white border border-[#DCDAD0] space-y-1.5">
                  <div className="font-mono-data text-[11px] font-semibold uppercase tracking-wider text-[#4D5361]">
                    2. Documented Findings Extracted from Report
                  </div>
                  <ul className="space-y-1 text-xs font-mono-data text-[#111318]">
                    {evidenceSheetPayload.findingsSummary.map((item, idx) => (
                      <li key={idx}>• {item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {evidenceSheetPayload && evidenceSheetPayload.missingNotes.length > 0 && (
                <div className="p-4 rounded-xl bg-[#FFE3B0]/45 border border-[#F5B84A] space-y-1">
                  <div className="font-mono-data text-[11px] font-semibold uppercase tracking-wider text-[#6B4300]">
                    3. Items Not Found or Pending in This Report
                  </div>
                  <ul className="space-y-1 text-xs text-[#6B4300]">
                    {evidenceSheetPayload.missingNotes.map((m, idx) => (
                      <li key={idx}>• {m}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="p-4 rounded-xl bg-[#DFF2E8]/60 border border-[#0F5132]/30 space-y-2">
                <div className="font-mono-data text-[11px] font-semibold uppercase tracking-wider text-[#0F5132]">
                  Questions to Discuss with My Oncologist
                </div>
                <ul className="space-y-1.5 text-xs sm:text-sm font-semibold text-[#111318]">
                  {(evidenceSheetPayload?.selectedQuestions?.length
                    ? evidenceSheetPayload.selectedQuestions
                    : [
                        'Which findings in my report are most important for our next decision?',
                        'Are any confirmatory biomarker, molecular, or imaging tests still pending?',
                      ]
                  ).map((q, idx) => (
                    <li key={idx}>• {q}</li>
                  ))}
                </ul>
              </div>

              <p className="text-[11px] text-[#4D5361]">
                Educational preparation aid only — always confirm findings against your signed
                clinical report with your oncology care team.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-[#DCDAD0]">
              <button
                type="button"
                onClick={() => {
                  const qs = evidenceSheetPayload?.selectedQuestions?.length
                    ? evidenceSheetPayload.selectedQuestions
                    : ['Which findings in my report are most important for our next decision?'];
                  handleCopySummary(
                    `VERDANT ONCOLOGY (CURA.) APPOINTMENT PREPARATION SHEET\n\nOverview: ${
                      evidenceSheetPayload?.overview || patientProfile.clinicalSummaryNotes
                    }\n\nQuestions for Oncologist:\n${qs.map((q, i) => `${i + 1}. ${q}`).join('\n')}`
                  );
                }}
                className="cura-btn-secondary px-4 py-2 text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                {copiedSummary ? (
                  <Check className="w-4 h-4 text-[#0F5132]" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
                <span>{copiedSummary ? 'Copied to Clipboard' : 'Copy Notes'}</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="cura-btn-primary px-5 py-2 text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Print / Save as PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <header className="sticky top-0 z-40 bg-[#F4F3EE]/95 backdrop-blur-md border-b border-[#DCDAD0]">
        <div className="max-w-[1240px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => navigateToPage('home')}
            aria-label="CURA home"
            className="flex items-center shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0F5132] rounded-sm"
          >
            <img
              src="/cura-logo.png"
              alt="CURA"
              className="h-6 sm:h-7 w-auto block select-none"
            />
          </button>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 lg:gap-7 text-sm font-semibold text-[#4D5361]"
          >
            {[
              { id: 'calm' as LandingPageRoute, label: 'Calm & Breathe' },
              { id: 'diagnosis' as LandingPageRoute, label: 'Treatment Context' },
              { id: 'daily-care' as LandingPageRoute, label: 'Daily Care' },
              { id: 'care-hub' as LandingPageRoute, label: 'Care Notebook' },
              { id: 'tumor-lab' as LandingPageRoute, label: 'Tumor Lab' },
              { id: 'diagnosis-ai-working' as LandingPageRoute, label: 'Clinical Q&A' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateToPage(item.id)}
                aria-current={currentPage === item.id ? 'page' : undefined}
                className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1 ${
                  currentPage === item.id
                    ? 'text-[#0F5132] font-bold border-b-2 border-[#0F5132]'
                    : 'hover:text-[#111318] border-b-2 border-transparent hover:border-[#CFCCC0]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => navigateToPage('report')}
              className="cura-btn-primary px-4 py-2 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
            >
              Decode Report
            </button>
          </div>
        </div>
      </header>

      {/* Compact Mobile Navigation Strip */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden flex items-center gap-2 overflow-x-auto px-4 py-2 border-b border-[#DCDAD0] bg-[#F4F3EE]"
      >
        {[
          { id: 'home' as LandingPageRoute, label: 'Home' },
          { id: 'report' as LandingPageRoute, label: 'Decode Report' },
          { id: 'calm' as LandingPageRoute, label: 'Calm & Breathe' },
          { id: 'diagnosis' as LandingPageRoute, label: 'Treatment Context' },
          { id: 'daily-care' as LandingPageRoute, label: 'Daily Care' },
          { id: 'care-hub' as LandingPageRoute, label: 'Care Notebook' },
          { id: 'tumor-lab' as LandingPageRoute, label: 'Tumor Lab' },
          { id: 'diagnosis-ai-working' as LandingPageRoute, label: 'Clinical Q&A' },
        ].map((nav) => (
          <button
            key={nav.id}
            type="button"
            onClick={() => navigateToPage(nav.id)}
            aria-current={currentPage === nav.id ? 'page' : undefined}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer border ${
              currentPage === nav.id
                ? 'bg-[#111318] text-white border-[#111318]'
                : 'bg-white text-[#111318] border-[#CFCCC0]'
            }`}
          >
            {nav.label}
          </button>
        ))}
      </nav>

      {currentPage === 'home' && (
        <LandingHomePage
          savedDiagnosisCount={savedDiagnosisCount}
          backupNotice={backupNotice}
          onNavigate={navigateToPage}
          onOpenPrivacyModal={() => setShowPrivacyModal(true)}
          onExportNotebook={handleExportCareNotebook}
          onTriggerImportNotebook={() => backupInputRef.current?.click()}
          onOpenReportWithAnalysis={(analysis) => {
            setHandoffReportAnalysis(analysis);
            navigateToPage('report');
          }}
          onLaunchQuickTool={handleLaunchQuickTool}
        />
      )}

      {currentPage === 'report' && (
        <Suspense fallback={<WorkspaceLoader label="Evidence-Linked Report Workspace" />}>
          <EvidenceReportWorkspace
            preferredLanguage={patientProfile.preferredLanguage || 'en'}
            isSpeaking={isSpeaking}
            onToggleSpeak={toggleReadAloud}
            onNavigateToTumorLab={() => navigateToPage('tumor-lab')}
            onOpenPrivacyModal={() => setShowPrivacyModal(true)}
            clearTrigger={clearTrigger}
            incomingAnalysis={handoffReportAnalysis}
            initialAction={reportInitialAction}
            onConsumeInitialAction={() => setReportInitialAction(null)}
            onOpenDoctorSheet={(payload) => {
              setEvidenceSheetPayload(payload);
              setShowDoctorSheetModal(true);
            }}
          />
        </Suspense>
      )}

      {currentPage === 'calm' && (
        <Suspense fallback={<WorkspaceLoader label="Calm & Breathe Sanctuary" />}>
          <CalmBreathePage
            onNavigateHome={() => navigateToPage('home')}
            onNavigateReport={() => navigateToPage('report')}
            isSpeaking={isSpeaking}
            onToggleSpeak={toggleReadAloud}
          />
        </Suspense>
      )}

      {currentPage === 'diagnosis' && (
        <Suspense fallback={<WorkspaceLoader label="Treatment Context Workspace" />}>
          <TreatmentContextPage
            patientProfile={patientProfile}
            onNavigateHome={() => navigateToPage('home')}
            onNavigateToProfile={() => {
              setDailyCareInitialTab('profile');
              navigateToPage('daily-care');
            }}
            onNavigateToDiagnosisAI={() => navigateToPage('diagnosis-ai-working')}
            clearTrigger={clearTrigger}
            onHistoryCountChange={setSavedDiagnosisCount}
          />
        </Suspense>
      )}

      {currentPage === 'daily-care' && (
        <Suspense fallback={<WorkspaceLoader label="Daily Care Helper" />}>
          <DailyCarePage
            patientProfile={patientProfile}
            onUpdatePatientProfile={handleUpdatePatientProfile}
            onNavigateHome={() => navigateToPage('home')}
            initialSubTab={dailyCareInitialTab}
          />
        </Suspense>
      )}

      {currentPage === 'care-hub' && (
        <Suspense fallback={<WorkspaceLoader label="Care Notebook" />}>
          <CareHubPage
            onNavigateHome={() => navigateToPage('home')}
            defaultCancerContext={patientProfile.cancerType}
            defaultPrimaryMed={patientProfile.currentPrimaryMedication}
          />
        </Suspense>
      )}

      {currentPage === 'tool' && activeToolId && (
        <Suspense fallback={<WorkspaceLoader label="Tool" />}>
          <StandaloneQuickToolPage
            toolId={activeToolId}
            patientProfile={patientProfile}
            onNavigateHome={() => navigateToPage('home')}
          />
        </Suspense>
      )}

      {currentPage === 'tool' && activeToolId && (
        <Suspense fallback={<WorkspaceLoader label="Tool" />}>
          <StandaloneQuickToolPage
            toolId={activeToolId}
            patientProfile={patientProfile}
            onNavigateHome={() => navigateToPage('home')}
          />
        </Suspense>
      )}

      {currentPage === 'tumor-lab' && (
        <Suspense fallback={<WorkspaceLoader label="Tumor Lab" />}>
          <TumorLabView
            patientProfile={patientProfile}
            onNavigateToProfile={() => {
              setDailyCareInitialTab('profile');
              navigateToPage('daily-care');
            }}
            onSendSimulationToDiagnosisAI={(
              promptSummary,
              instantSynthesis,
              biomarkerTrajectory
            ) => {
              setTumorLabBridgePayload({
                id: Date.now(),
                promptSummary,
                instantSynthesis,
                biomarkerTrajectory,
              });
              navigateToPage('diagnosis-ai-working');
            }}
          />
        </Suspense>
      )}

      {currentPage === 'diagnosis-ai-working' && (
        <Suspense fallback={<WorkspaceLoader label="Clinical Q&A" />}>
          <DiagnosisAIWorkingPage
            patientProfile={patientProfile}
            onNavigateHome={() => navigateToPage('home')}
            incomingBridgePayload={tumorLabBridgePayload}
            clearTrigger={clearTrigger}
          />
        </Suspense>
      )}

      <footer className="mt-auto border-t border-[#DCDAD0] bg-[#F4F3EE]">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#4D5361]">
          <div className="space-y-2 max-w-2xl">
            <img src="/cura-logo.png" alt="CURA" className="h-4 w-auto block opacity-90" />
            <p className="leading-relaxed">
              Educational oncology report translation and appointment preparation companion. Always
              confirm findings against your signed clinical report with your oncology care team.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5 shrink-0">
            <button
              type="button"
              onClick={() => setShowPrivacyModal(true)}
              className="font-semibold text-[#111318] hover:text-[#0F5132] underline decoration-[#CFCCC0] underline-offset-4 cursor-pointer"
            >
              Privacy &amp; Methodology
            </button>
            <button
              type="button"
              onClick={handleClearAllLocalData}
              className="font-semibold text-rose-700 hover:underline cursor-pointer"
            >
              {localDataCleared ? 'Browser Data Cleared' : 'Clear Browser Data'}
            </button>
          </div>
        </div>
      </footer>
    </div>
    </AuthProvider>
  );
}
