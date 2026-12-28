import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Upload,
  FileText,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  Search,
  Volume2,
  VolumeX,
  Printer,
  Copy,
  Check,
  ShieldCheck,
  BookOpen,
  ClipboardList,
  History,
  Trash2,
  X,
  ArrowRight,
  Microscope,
  Eye,
  ExternalLink,
  RefreshCw,
  Globe,
  GitCompareArrows,
  Mic,
  MicOff,
  FileCheck2,
} from 'lucide-react';
import ReportComparisonPanel from './ReportComparisonPanel.tsx';
import LiteratureEvidenceDrawer from './LiteratureEvidenceDrawer.tsx';
import AppointmentBriefModal from './AppointmentBriefModal.tsx';
import { scanAndRedactPII, PII_CATEGORY_LABELS, PiiCategory } from '../lib/deidentify.ts';
import {
  WINTERCARE_STORAGE_KEY_LOGS,
  WINTERCARE_STORAGE_KEY_INSTRUCTIONS,
  WinterSymptomLogEntry,
  CareTeamInstructionNote,
} from '../data/winterCareData.ts';
import {
  EvidenceLinkedReportAnalysis,
  ExtractedFinding,
  EvidenceStatus,
  SYNTHETIC_DEMO_REPORTS,
  SyntheticDemoReportBundle,
  validateReportUpload,
  ALLOWED_REPORT_MIME_TYPES,
  MAX_REPORT_FILE_BYTES,
} from '../lib/reportIntelligence.ts';
import { ONCOLOGY_GLOSSARY, OncologyGlossaryEntry } from '../data/oncologyGlossary.ts';
import {
  SUPPORTED_LANGUAGES,
  SupportedLanguageCode,
} from '../data/patientCareSuiteData.ts';

const STORAGE_KEY_EVIDENCE_HISTORY = 'cura_evidence_report_history_v2';
const STORAGE_KEY_HISTORY_OPT_IN = 'cura_evidence_history_opt_in_v1';
const HISTORY_RETENTION_MS = 7 * 24 * 60 * 60 * 1000; // 7-day automatic retention limit

export interface SavedEvidenceHistoryItem {
  id: string;
  savedAt: string;
  title: string;
  documentCategory: string;
  analysisMode: 'live_ai' | 'synthetic_demo';
  analysis: EvidenceLinkedReportAnalysis;
}

interface EvidenceReportWorkspaceProps {
  onOpenDoctorSheet: (payload: {
    documentTitle: string;
    documentCategory: string;
    overview: string;
    findingsSummary: string[];
    selectedQuestions: string[];
    missingNotes: string[];
  }) => void;
  onNavigateToTumorLab: () => void;
  onOpenPrivacyModal: () => void;
  preferredLanguage?: SupportedLanguageCode;
  isSpeaking: boolean;
  onToggleSpeak: (text: string) => void;
  clearTrigger?: number;
  incomingAnalysis?: EvidenceLinkedReportAnalysis | null;
  initialAction?: 'brief' | 'visit-prep' | 'deid' | 'pubmed' | 'audio' | null;
  onConsumeInitialAction?: () => void;
}

type ResultTab = 'findings' | 'missing' | 'glossary' | 'questions' | 'verification' | 'compare';

const STATUS_META: Record<
  EvidenceStatus,
  { label: string; glyph: string; toneClass: string; borderClass: string }
> = {
  explicitly_stated: {
    label: 'Explicitly Stated',
    glyph: '●',
    toneClass: 'text-[#0F5132]',
    borderClass: 'border-[#111318]',
  },
  explicitly_negative: {
    label: 'Explicitly Negative',
    glyph: '○',
    toneClass: 'text-[#0F766E]',
    borderClass: 'border-[#0F766E]/50',
  },
  equivocal_uncertain: {
    label: 'Equivocal / Uncertain',
    glyph: '▲',
    toneClass: 'text-amber-800',
    borderClass: 'border-amber-600/60',
  },
  not_found_in_report: {
    label: 'Not Found in This Report',
    glyph: '—',
    toneClass: 'text-slate-600',
    borderClass: 'border-[#CFCCC0]',
  },
  unreadable_ocr: {
    label: 'Low OCR Clarity',
    glyph: '!',
    toneClass: 'text-rose-700',
    borderClass: 'border-rose-500/60',
  },
};

const PROCESSING_STAGES = [
  { id: 1, label: 'Validating file & extracting text (OCR)' },
  { id: 2, label: 'Classifying oncology document type' },
  { id: 3, label: 'Extracting structured findings & source quotes' },
  { id: 4, label: 'Running deterministic verification checks' },
];

export default function EvidenceReportWorkspace({
  onOpenDoctorSheet,
  onNavigateToTumorLab,
  onOpenPrivacyModal,
  preferredLanguage = 'en',
  isSpeaking,
  onToggleSpeak,
  clearTrigger = 0,
  incomingAnalysis = null,
  initialAction = null,
  onConsumeInitialAction,
}: EvidenceReportWorkspaceProps) {
  const [inputMode, setInputMode] = useState<'upload' | 'paste'>('upload');
  const [pastedText, setPastedText] = useState('');
  const [clarityMode, setClarityMode] = useState<'standard' | 'calm'>('standard');
  const [dragActive, setDragActive] = useState(false);

  const [selectedFile, setSelectedFile] = useState<{
    fileName: string;
    mimeType: string;
    sizeBytes: number;
    base64: string;
  } | null>(null);

  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeStage, setActiveStage] = useState(0);
  const abortControllerRef = useRef<AbortController | null>(null);
  const stageTimerRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Active analysis defaults to incoming live analysis from home preview or the Breast Core Biopsy Synthetic Demo
  const [activeAnalysis, setActiveAnalysis] = useState<EvidenceLinkedReportAnalysis>(
    incomingAnalysis || SYNTHETIC_DEMO_REPORTS[0].preVerifiedAnalysis
  );
  const [activeDemoId, setActiveDemoId] = useState<string | null>(
    incomingAnalysis ? null : SYNTHETIC_DEMO_REPORTS[0].id
  );

  useEffect(() => {
    if (incomingAnalysis) {
      setActiveAnalysis(incomingAnalysis);
      setActiveDemoId(null);
      setActiveTab('findings');
      setHighlightedSpan(null);
    }
  }, [incomingAnalysis]);

  // Evidence highlighting state
  const [highlightedSpan, setHighlightedSpan] = useState<{
    startIndex: number;
    endIndex: number;
    label: string;
  } | null>(null);
  const [showMobileSourceDrawer, setShowMobileSourceDrawer] = useState(false);
  const highlightMarkRef = useRef<HTMLElement | null>(null);

  // Tabs & interactive tools
  const [activeTab, setActiveTab] = useState<ResultTab>('findings');
  const [findingFilter, setFindingFilter] = useState<'all' | EvidenceStatus>('all');
  const [glossarySearch, setGlossarySearch] = useState('');
  const [selectedGlossaryTerm, setSelectedGlossaryTerm] = useState<string | null>(null);

  // Clinician question generator state
  const [checkedQuestionIds, setCheckedQuestionIds] = useState<Record<string, boolean>>({});
  const [customQuestions, setCustomQuestions] = useState<string[]>([]);
  const [newQuestionInput, setNewQuestionInput] = useState('');
  const [copiedQuestions, setCopiedQuestions] = useState(false);

  // Multilingual explanation summary translation
  const [targetLang, setTargetLang] = useState<SupportedLanguageCode>(preferredLanguage);
  const [isTranslating, setIsTranslating] = useState(false);
  const [translatedOverview, setTranslatedOverview] = useState<{
    languageLabel: string;
    headlineSummary: string;
    calmNarrativeOverview: string;
    question1: string;
    question2: string;
  } | null>(null);
  const [translationError, setTranslationError] = useState<string | null>(null);
  const [translatedFindings, setTranslatedFindings] = useState<
    Record<
      string,
      {
        langCode: SupportedLanguageCode;
        languageLabel: string;
        plainEnglishMeaning: string;
        clinicianQuestions: string[];
        showTranslated: boolean;
      }
    >
  >({});
  const [translatingFindingId, setTranslatingFindingId] = useState<string | null>(null);
  const [findingTranslationErrors, setFindingTranslationErrors] = useState<Record<string, string>>({});

  // Explicit consent & opt-in local browser history (default OFF — never silently store full reports)
  const [aiProcessingConsent, setAiProcessingConsent] = useState(false);
  const [saveHistoryOptIn, setSaveHistoryOptIn] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_HISTORY_OPT_IN) === 'true';
    } catch {
      return false;
    }
  });
  const [storageNotice, setStorageNotice] = useState<string | null>(null);

  // On-device de-identification scrubber (#5), Live Visit Prep Mode (#2), PubMed Drawer (#9), Appointment Brief (#1)
  const [piiScrubNotice, setPiiScrubNotice] = useState<string | null>(null);
  const [visitPrepMode, setVisitPrepMode] = useState(false);
  const [doctorNotesByQuestion, setDoctorNotesByQuestion] = useState<Record<string, string>>({});
  const [dictatingQuestionId, setDictatingQuestionId] = useState<string | null>(null);
  const [dictationNotice, setDictationNotice] = useState<string | null>(null);
  const [evidenceDrawerOpen, setEvidenceDrawerOpen] = useState(false);
  const [evidenceDrawerQuery, setEvidenceDrawerQuery] = useState('');
  const [briefModalOpen, setBriefModalOpen] = useState(false);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  const piiScan = useMemo(() => scanAndRedactPII(pastedText), [pastedText]);

  const handleApplyPiiScrub = () => {
    if (piiScan.totalMatches === 0) return;
    setPastedText(piiScan.redactedText);
    setPiiScrubNotice(
      `Removed ${piiScan.totalMatches} potential identifier${piiScan.totalMatches === 1 ? '' : 's'} locally in your browser. Please review once before sending.`
    );
  };

  const toggleDictateForQuestion = (questionId: string) => {
    if (dictatingQuestionId === questionId) {
      recognitionRef.current?.stop();
      setDictatingQuestionId(null);
      return;
    }
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: ((ev: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: ((ev: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
      };
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setDictationNotice('Voice dictation is not supported in this browser — you can type notes directly.');
      return;
    }
    try {
      recognitionRef.current?.stop();
      const rec = new SpeechRec();
      rec.lang = 'en-US';
      rec.interimResults = false;
      rec.onresult = (ev) => {
        const last = ev.results[ev.results.length - 1];
        const transcript = last?.[0]?.transcript?.trim() || '';
        if (transcript) {
          setDoctorNotesByQuestion((prev) => ({
            ...prev,
            [questionId]: prev[questionId] ? `${prev[questionId]} ${transcript}` : transcript,
          }));
        }
      };
      rec.onerror = () => {
        setDictationNotice('Could not access microphone — check browser permissions or type notes.');
        setDictatingQuestionId(null);
      };
      rec.onend = () => {
        setDictatingQuestionId(null);
      };
      recognitionRef.current = rec;
      setDictationNotice(null);
      setDictatingQuestionId(questionId);
      rec.start();
    } catch {
      setDictationNotice('Voice dictation could not start. Please type notes directly.');
      setDictatingQuestionId(null);
    }
  };

  const openPubMedDrawer = (topic?: string) => {
    const clean =
      topic?.trim() ||
      activeAnalysis.findings.find((f) => f.status !== 'not_found_in_report')?.fieldName ||
      activeAnalysis.documentCategory;
    setEvidenceDrawerQuery(clean);
    setEvidenceDrawerOpen(true);
  };

  useEffect(() => {
    if (!initialAction) return;
    if (initialAction === 'brief') {
      setBriefModalOpen(true);
    } else if (initialAction === 'visit-prep') {
      setActiveTab('questions');
      setVisitPrepMode(true);
    } else if (initialAction === 'deid') {
      setInputMode('paste');
      window.setTimeout(() => {
        document.getElementById('paste-report-textarea')?.focus();
      }, 120);
    } else if (initialAction === 'pubmed') {
      openPubMedDrawer();
    } else if (initialAction === 'audio') {
      onToggleSpeak(activeAnalysis.overviewPlainEnglish);
    }
    onConsumeInitialAction?.();
  }, [initialAction]);

  // Local browser history (prunes items older than 7 days automatically)
  const [savedHistory, setSavedHistory] = useState<SavedEvidenceHistoryItem[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_EVIDENCE_HISTORY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const cutoff = Date.now() - HISTORY_RETENTION_MS;
          const fresh = parsed.filter(
            (item: SavedEvidenceHistoryItem) =>
              item && typeof item.savedAt === 'string' && new Date(item.savedAt).getTime() >= cutoff
          );
          if (fresh.length !== parsed.length) {
            localStorage.setItem(STORAGE_KEY_EVIDENCE_HISTORY, JSON.stringify(fresh));
          }
          return fresh;
        }
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });

  // React to global "Clear All Browser Data" trigger
  useEffect(() => {
    if (clearTrigger > 0) {
      setSavedHistory([]);
      setSaveHistoryOptIn(false);
      try {
        localStorage.removeItem(STORAGE_KEY_EVIDENCE_HISTORY);
        localStorage.removeItem(STORAGE_KEY_HISTORY_OPT_IN);
        setStorageNotice(null);
      } catch {
        setStorageNotice('Browser storage could not be cleared automatically. Please clear site data in your browser settings.');
      }
    }
  }, [clearTrigger]);

  // Reset question selections & translations whenever activeAnalysis changes
  useEffect(() => {
    const initialChecked: Record<string, boolean> = {};
    (activeAnalysis.clinicianQuestions || []).forEach((q) => {
      initialChecked[q.id] = true;
    });
    setCheckedQuestionIds(initialChecked);
    setHighlightedSpan(null);
    setTranslatedOverview(null);
    setTranslationError(null);
    setTranslatedFindings({});
    setFindingTranslationErrors({});
  }, [activeAnalysis]);

  // Smoothly scroll highlighted passage into view
  useEffect(() => {
    if (highlightedSpan && highlightMarkRef.current) {
      highlightMarkRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [highlightedSpan, showMobileSourceDrawer]);

  // Cleanup stage timer on unmount
  useEffect(() => {
    return () => {
      if (stageTimerRef.current) window.clearInterval(stageTimerRef.current);
      if (abortControllerRef.current) abortControllerRef.current.abort();
    };
  }, []);

  const toggleSaveHistoryOptIn = (checked: boolean) => {
    setSaveHistoryOptIn(checked);
    setStorageNotice(null);
    try {
      if (checked) {
        localStorage.setItem(STORAGE_KEY_HISTORY_OPT_IN, 'true');
      } else {
        localStorage.removeItem(STORAGE_KEY_HISTORY_OPT_IN);
      }
    } catch {
      setStorageNotice('Unable to update browser storage preference.');
    }
  };

  const persistToHistory = (analysis: EvidenceLinkedReportAnalysis) => {
    if (!saveHistoryOptIn) return;
    // Minimize stored fields: omit full raw extracted source text from localStorage
    const minimizedAnalysis: EvidenceLinkedReportAnalysis = {
      ...analysis,
      extractedSourceText:
        '[Raw report text omitted from browser storage for privacy. Re-upload or view during the active session to highlight verbatim passages.]',
    };
    const newItem: SavedEvidenceHistoryItem = {
      id: `ev-${Date.now()}`,
      savedAt: new Date().toISOString(),
      title: analysis.documentTitle,
      documentCategory: analysis.documentCategory,
      analysisMode: analysis.analysisMode,
      analysis: minimizedAnalysis,
    };
    setSavedHistory((prev) => {
      const cutoff = Date.now() - HISTORY_RETENTION_MS;
      const updated = [newItem, ...prev]
        .filter((item) => new Date(item.savedAt).getTime() >= cutoff)
        .slice(0, 12);
      try {
        localStorage.setItem(STORAGE_KEY_EVIDENCE_HISTORY, JSON.stringify(updated));
        setStorageNotice(null);
      } catch {
        setStorageNotice('Browser storage quota reached — this summary could not be saved locally.');
      }
      return updated;
    });
  };

  const handleDeleteHistoryItem = (id: string) => {
    setSavedHistory((prev) => {
      const updated = prev.filter((item) => item.id !== id);
      try {
        localStorage.setItem(STORAGE_KEY_EVIDENCE_HISTORY, JSON.stringify(updated));
        setStorageNotice(null);
      } catch {
        setStorageNotice('Could not update browser storage while deleting that item.');
      }
      return updated;
    });
  };

  const handleClearHistory = () => {
    setSavedHistory([]);
    try {
      localStorage.removeItem(STORAGE_KEY_EVIDENCE_HISTORY);
      setStorageNotice(null);
    } catch {
      setStorageNotice('Could not clear saved history from browser storage. Please clear site data in your browser settings.');
    }
  };

  const readFileAsBase64 = (file: File) => {
    setUploadError(null);
    const validation = validateReportUpload({
      fileName: file.name,
      mimeType: file.type,
      sizeBytes: file.size,
    });
    if (!validation.valid) {
      setSelectedFile(null);
      setUploadError(validation.error || 'Invalid file selected.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      const base64 = commaIdx >= 0 ? result.slice(commaIdx + 1) : result;
      setSelectedFile({
        fileName: validation.sanitizedFileName || file.name,
        mimeType: file.type,
        sizeBytes: file.size,
        base64,
      });
    };
    reader.onerror = () => {
      setUploadError('Could not read the selected file in your browser. Please retry.');
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) readFileAsBase64(file);
  };

  const handleCancelProcessing = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    if (stageTimerRef.current) {
      window.clearInterval(stageTimerRef.current);
      stageTimerRef.current = null;
    }
    setIsProcessing(false);
    setActiveStage(0);
    setUploadError('Analysis was cancelled before completion. No document data was retained.');
  };

  const runLiveAnalysis = async (overrideText?: string) => {
    setUploadError(null);

    const textToSubmit =
      typeof overrideText === 'string'
        ? overrideText
        : inputMode === 'paste'
        ? pastedText
        : '';

    const payload =
      !overrideText && inputMode === 'upload' && selectedFile
        ? {
            fileData: selectedFile,
            clarityMode,
          }
        : {
            reportText: textToSubmit,
            clarityMode,
          };

    const validation = validateReportUpload(
      payload.fileData
        ? {
            fileName: payload.fileData.fileName,
            mimeType: payload.fileData.mimeType,
            sizeBytes: payload.fileData.sizeBytes,
          }
        : { reportText: payload.reportText }
    );

    if (!aiProcessingConsent) {
      setUploadError(
        'Please check the consent box confirming you understand submitted text or files are processed by Google Gemini for educational translation.'
      );
      return;
    }

    if (!validation.valid) {
      setUploadError(validation.error || 'Please provide a valid clinical report.');
      return;
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;
    setIsProcessing(true);
    setActiveStage(1);

    // Advance visible stage indicator while awaiting multi-stage server response
    if (stageTimerRef.current) window.clearInterval(stageTimerRef.current);
    stageTimerRef.current = window.setInterval(() => {
      setActiveStage((prev) => (prev < 4 ? prev + 1 : prev));
    }, 1800);

    try {
      const response = await fetch('/api/analyze-report-v2', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || `Analysis failed with status ${response.status}.`);
      }

      setActiveStage(4);
      setActiveAnalysis(data as EvidenceLinkedReportAnalysis);
      setActiveDemoId(null);
      setActiveTab('findings');
      persistToHistory(data as EvidenceLinkedReportAnalysis);
    } catch (err: unknown) {
      if ((err as { name?: string })?.name === 'AbortError') {
        return; // Already handled by handleCancelProcessing
      }
      const msg =
        err instanceof Error
          ? err.message
          : 'Network or server error while processing your report. Please try again.';
      setUploadError(msg);
    } finally {
      if (stageTimerRef.current) {
        window.clearInterval(stageTimerRef.current);
        stageTimerRef.current = null;
      }
      abortControllerRef.current = null;
      setIsProcessing(false);
    }
  };

  const handleSelectDemo = (bundle: SyntheticDemoReportBundle) => {
    setUploadError(null);
    setActiveDemoId(bundle.id);
    setActiveAnalysis(bundle.preVerifiedAnalysis);
    setActiveTab('findings');
    setFindingFilter('all');
  };

  const handleHighlightFinding = (finding: ExtractedFinding) => {
    if (
      finding.sourceSpan &&
      finding.sourceSpan.startIndex >= 0 &&
      finding.sourceSpan.endIndex > finding.sourceSpan.startIndex
    ) {
      setHighlightedSpan({
        startIndex: finding.sourceSpan.startIndex,
        endIndex: finding.sourceSpan.endIndex,
        label: finding.fieldName,
      });
      if (window.innerWidth < 1024) {
        setShowMobileSourceDrawer(true);
      }
    }
  };

  const handleHighlightQuoteSpan = (
    span: { startIndex: number; endIndex: number } | undefined,
    label: string
  ) => {
    if (span && span.startIndex >= 0 && span.endIndex > span.startIndex) {
      setHighlightedSpan({
        startIndex: span.startIndex,
        endIndex: span.endIndex,
        label,
      });
      if (window.innerWidth < 1024) {
        setShowMobileSourceDrawer(true);
      }
    }
  };

  const handleTranslateOverview = async (langCode: SupportedLanguageCode) => {
    setTargetLang(langCode);
    setTranslationError(null);
    if (langCode === 'en') {
      setTranslatedOverview(null);
      return;
    }

    const langObj = SUPPORTED_LANGUAGES.find((l) => l.code === langCode);
    if (!langObj) return;

    setIsTranslating(true);
    try {
      const q1 = activeAnalysis.clinicianQuestions[0]?.question || '';
      const q2 = activeAnalysis.clinicianQuestions[1]?.question || '';
      const res = await fetch('/api/translate-cards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetLanguageLabel: langObj.label,
          cardsPayload: {
            headlineSummary: activeAnalysis.documentTitle,
            calmNarrativeOverview: activeAnalysis.overviewPlainEnglish,
            treatmentMatchTitle: activeAnalysis.documentCategory,
            treatmentMatchExplanation: activeAnalysis.whatThisReportDoesNotEstablish,
            stageReassurance: activeAnalysis.medicalNotice,
            question1: q1,
            question2: q2,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Translation unavailable.');
      setTranslatedOverview({
        languageLabel: langObj.label,
        headlineSummary: data.headlineSummary || activeAnalysis.documentTitle,
        calmNarrativeOverview: data.calmNarrativeOverview || activeAnalysis.overviewPlainEnglish,
        question1: data.question1 || q1,
        question2: data.question2 || q2,
      });
    } catch (err: unknown) {
      setTranslationError(
        err instanceof Error ? err.message : 'Unable to translate right now.'
      );
    } finally {
      setIsTranslating(false);
    }
  };

  const handleToggleFindingTranslation = async (finding: ExtractedFinding) => {
    if (targetLang === 'en') return;
    const existing = translatedFindings[finding.id];
    if (existing && existing.langCode === targetLang) {
      setTranslatedFindings((prev) => ({
        ...prev,
        [finding.id]: { ...existing, showTranslated: !existing.showTranslated },
      }));
      return;
    }

    const langObj = SUPPORTED_LANGUAGES.find((l) => l.code === targetLang);
    if (!langObj) return;

    setTranslatingFindingId(finding.id);
    setFindingTranslationErrors((prev) => ({ ...prev, [finding.id]: '' }));

    try {
      const res = await fetch('/api/translate-finding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetLanguageLabel: langObj.label,
          fieldName: finding.fieldName,
          plainEnglishMeaning: finding.plainEnglishMeaning,
          clinicianQuestions: finding.clinicianQuestions || [],
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not translate this finding.');

      setTranslatedFindings((prev) => ({
        ...prev,
        [finding.id]: {
          langCode: targetLang,
          languageLabel: langObj.label,
          plainEnglishMeaning: data.plainEnglishMeaning || finding.plainEnglishMeaning,
          clinicianQuestions:
            Array.isArray(data.clinicianQuestions) && data.clinicianQuestions.length > 0
              ? data.clinicianQuestions
              : finding.clinicianQuestions || [],
          showTranslated: true,
        },
      }));
    } catch (err: unknown) {
      setFindingTranslationErrors((prev) => ({
        ...prev,
        [finding.id]: err instanceof Error ? err.message : 'Translation failed.',
      }));
    } finally {
      setTranslatingFindingId(null);
    }
  };

  const filteredFindings = useMemo(() => {
    if (findingFilter === 'all') return activeAnalysis.findings;
    return activeAnalysis.findings.filter((f) => f.status === findingFilter);
  }, [activeAnalysis.findings, findingFilter]);

  // Combined glossary: report-specific glossary + searchable full oncology reference
  const filteredReferenceGlossary = useMemo<OncologyGlossaryEntry[]>(() => {
    const q = glossarySearch.trim().toLowerCase();
    if (!q) return ONCOLOGY_GLOSSARY;
    return ONCOLOGY_GLOSSARY.filter(
      (entry) =>
        entry.term.toLowerCase().includes(q) ||
        entry.plainEnglishMeaning.toLowerCase().includes(q) ||
        entry.aliases.some((a) => a.toLowerCase().includes(q))
    );
  }, [glossarySearch]);

  const selectedQuestionsList = useMemo(() => {
    const fromReport = (activeAnalysis.clinicianQuestions || [])
      .filter((q) => checkedQuestionIds[q.id])
      .map((q) => q.question);
    return [...fromReport, ...customQuestions];
  }, [activeAnalysis.clinicianQuestions, checkedQuestionIds, customQuestions]);

  const handleCopyQuestions = async () => {
    const text = [
      `Prepared Questions — ${activeAnalysis.documentTitle}`,
      `(Educational checklist from Verdant Oncology / cura. — review with your oncologist)`,
      '',
      ...selectedQuestionsList.map((q, i) => `${i + 1}. ${q}`),
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedQuestions(true);
      window.setTimeout(() => setCopiedQuestions(false), 2200);
    } catch {
      // clipboard blocked in sandbox
    }
  };

  const handleAddCustomQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newQuestionInput.trim();
    if (!cleaned) return;
    setCustomQuestions((prev) => [...prev, cleaned]);
    setNewQuestionInput('');
  };

  const handleLaunchDoctorSheet = () => {
    setBriefModalOpen(true);
  };

  const loadBriefWinterContext = () => {
    let winterLogs: WinterSymptomLogEntry[] = [];
    let careTeamNotes: CareTeamInstructionNote[] = [];
    try {
      const rawLogs = localStorage.getItem(WINTERCARE_STORAGE_KEY_LOGS);
      if (rawLogs) {
        const parsed = JSON.parse(rawLogs);
        if (Array.isArray(parsed)) winterLogs = parsed;
      }
      const rawNotes = localStorage.getItem(WINTERCARE_STORAGE_KEY_INSTRUCTIONS);
      if (rawNotes) {
        const parsed = JSON.parse(rawNotes);
        if (Array.isArray(parsed)) careTeamNotes = parsed;
      }
    } catch {
      // ignore storage read issues
    }
    return { winterLogs, careTeamNotes };
  };

  const briefPayload = useMemo(() => {
    if (!briefModalOpen) return null;
    const { winterLogs, careTeamNotes } = loadBriefWinterContext();
    const qWithNotes = [
      ...activeAnalysis.clinicianQuestions
        .filter((q) => checkedQuestionIds[q.id])
        .map((q) => ({ question: q.question, doctorAnswer: doctorNotesByQuestion[q.id] || undefined })),
      ...customQuestions.map((cq, idx) => ({
        question: cq,
        doctorAnswer: doctorNotesByQuestion[`custom-${idx}`] || undefined,
      })),
    ];
    return {
      documentTitle: activeAnalysis.documentTitle,
      documentCategory: activeAnalysis.documentCategory,
      overview: activeAnalysis.overviewPlainEnglish,
      findingsSummary: activeAnalysis.findings
        .filter((f) => f.status !== 'not_found_in_report')
        .slice(0, 6)
        .map((f) => `${f.fieldName} [${STATUS_META[f.status].label}]: ${f.originalExtract}`),
      missingNotes: activeAnalysis.missingInformation.map((m) => `${m.topic}: ${m.statusNote}`),
      questionsWithNotes: qWithNotes,
      winterLogs,
      careTeamNotes,
    };
  }, [briefModalOpen, activeAnalysis, checkedQuestionIds, customQuestions, doctorNotesByQuestion]);

  const handleLegacyDoctorSheet = () => {
    onOpenDoctorSheet({
      documentTitle: activeAnalysis.documentTitle,
      documentCategory: activeAnalysis.documentCategory,
      overview: activeAnalysis.overviewPlainEnglish,
      findingsSummary: activeAnalysis.findings
        .filter((f) => f.status !== 'not_found_in_report')
        .slice(0, 6)
        .map((f) => `${f.fieldName} [${STATUS_META[f.status].label}]: ${f.originalExtract}`),
      selectedQuestions: selectedQuestionsList,
      missingNotes: activeAnalysis.missingInformation.map((m) => `${m.topic}: ${m.statusNote}`),
    });
  };

  // Render source text with live highlighted span
  const renderHighlightedDocument = () => {
    const text = activeAnalysis.extractedSourceText || '';
    if (
      !highlightedSpan ||
      highlightedSpan.startIndex < 0 ||
      highlightedSpan.endIndex > text.length
    ) {
      return <pre className="whitespace-pre-wrap font-mono-data text-xs leading-6 text-slate-700">{text}</pre>;
    }

    const before = text.slice(0, highlightedSpan.startIndex);
    const match = text.slice(highlightedSpan.startIndex, highlightedSpan.endIndex);
    const after = text.slice(highlightedSpan.endIndex);

    return (
      <pre className="whitespace-pre-wrap font-mono-data text-xs leading-6 text-slate-700">
        {before}
        <mark
          ref={highlightMarkRef}
          className="bg-emerald-200/90 text-slate-950 px-1 py-0.5 rounded-xs ring-2 ring-[#0F5132] font-semibold"
        >
          {match}
        </mark>
        {after}
      </pre>
    );
  };

  const audit = activeAnalysis.verificationAudit;

  return (
    <main id="main-content" className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-6 lg:px-12 py-8 space-y-8">
      {/* Page Header */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#DCDAD0] pb-6">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs font-mono-data uppercase tracking-widest text-[#0F5132] font-semibold">
            Report Translator
          </p>
          <h1 className="text-3xl sm:text-4xl font-display font-medium text-[#111318] tracking-tight">
            Your Report, Explained Clearly
          </h1>
          <p className="text-sm text-[#4B5563]">
            Upload or paste a report. Every finding links directly back to the exact line in your document.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setActiveTab('compare');
              window.setTimeout(() => {
                document.getElementById('report-workspace-tabs')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }, 60);
            }}
            className="cura-btn-secondary px-3.5 py-2 text-xs flex items-center gap-1.5"
          >
            <GitCompareArrows className="w-3.5 h-3.5 text-[#0F5132]" aria-hidden="true" />
            <span>Compare Reports</span>
          </button>
          <button
            onClick={onOpenPrivacyModal}
            className="cura-btn-secondary px-3.5 py-2 text-xs flex items-center gap-1.5"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#0F5132]" aria-hidden="true" />
            <span>Privacy</span>
          </button>
          <button
            onClick={onNavigateToTumorLab}
            className="cura-btn-secondary px-3.5 py-2 text-xs flex items-center gap-1.5"
          >
            <Microscope className="w-3.5 h-3.5 text-[#0F766E]" aria-hidden="true" />
            <span>Tumor Lab</span>
          </button>
          <button
            onClick={handleLaunchDoctorSheet}
            className="cura-btn-primary px-4 py-2 text-xs flex items-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>1-Page Doctor Sheet</span>
          </button>
        </div>
      </section>

      <section aria-label="Document upload and sample report" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Upload / Paste Card */}
        <div className="lg:col-span-7 cura-card p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 bg-[#F4F3EE] border border-[#DCDAD0] p-1 rounded-lg" role="tablist" aria-label="Report input method">
              <button
                role="tab"
                aria-selected={inputMode === 'upload'}
                onClick={() => {
                  setInputMode('upload');
                  setUploadError(null);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-bold cursor-pointer transition-colors ${
                  inputMode === 'upload'
                    ? 'bg-white text-[#111318] shadow-2xs'
                    : 'text-[#4B5563] hover:text-[#111318]'
                }`}
              >
                Upload File
              </button>
              <button
                role="tab"
                aria-selected={inputMode === 'paste'}
                onClick={() => {
                  setInputMode('paste');
                  setUploadError(null);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-bold cursor-pointer transition-colors ${
                  inputMode === 'paste'
                    ? 'bg-white text-[#111318] shadow-2xs'
                    : 'text-[#4B5563] hover:text-[#111318]'
                }`}
              >
                Paste Text
              </button>
            </div>

            <div className="flex items-center gap-2 text-xs text-[#4B5563]">
              <label htmlFor="clarity-mode-select" className="font-semibold">
                Tone:
              </label>
              <select
                id="clarity-mode-select"
                value={clarityMode}
                onChange={(e) => setClarityMode(e.target.value as 'standard' | 'calm')}
                className="rounded-md border border-[#DCDAD0] bg-white px-2.5 py-1 text-xs font-semibold text-[#111318] focus-visible:outline-2 focus-visible:outline-[#0F5132]"
              >
                <option value="standard">Plain English</option>
                <option value="calm">Short &amp; Gentle</option>
              </select>
            </div>
          </div>

          {inputMode === 'upload' ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              className={`rounded-xl border-2 border-dashed p-6 text-center transition-colors ${
                dragActive
                  ? 'border-[#0F5132] bg-[#EAF4EE]/60'
                  : 'border-[#DCDAD0] bg-[#FAF9F6] hover:border-[#0F5132]/60'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept={ALLOWED_REPORT_MIME_TYPES.join(',')}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) readFileAsBase64(file);
                }}
                className="sr-only"
                id="report-file-upload"
              />
              <Upload className="w-7 h-7 text-[#0F5132] mx-auto mb-2.5" aria-hidden="true" />
              <p className="text-sm font-bold text-[#111318]">
                Drop a pathology, biopsy, or scan report
              </p>
              <p className="text-xs text-[#6B7280] mt-1">
                PDF, JPG, PNG, or TXT · Max {MAX_REPORT_FILE_BYTES / (1024 * 1024)} MB · Remove name/MRN first
              </p>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                <label
                  htmlFor="report-file-upload"
                  className="cura-btn-secondary px-4 py-2 text-xs cursor-pointer"
                >
                  Choose File
                </label>
                {selectedFile && (
                  <span className="text-xs font-mono-data text-[#0F5132] bg-[#EAF4EE] border border-[#0F5132]/30 px-3 py-1.5 rounded-lg flex items-center gap-2">
                    <span>
                      {selectedFile.fileName} ({(selectedFile.sizeBytes / 1024).toFixed(0)} KB)
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedFile(null);
                        if (fileInputRef.current) fileInputRef.current.value = '';
                      }}
                      aria-label="Remove selected file"
                      className="text-slate-500 hover:text-slate-900 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <label htmlFor="paste-report-textarea" className="block text-xs font-semibold text-[#111318]">
                Paste de-identified report text
              </label>
              <textarea
                id="paste-report-textarea"
                rows={5}
                value={pastedText}
                onChange={(e) => {
                  setPastedText(e.target.value);
                  setUploadError(null);
                }}
                placeholder="Paste report text here..."
                className="w-full rounded-xl border border-[#DCDAD0] bg-[#FAF9F6] p-3.5 text-xs font-mono-data text-[#111318] placeholder:text-[#6B7280] focus:bg-white focus:border-[#0F5132] focus:outline-none"
              />
              {/* On-Device De-Identification Scrubber (#5) */}
              {pastedText.trim().length > 0 && (
                <div className="rounded-xl border border-[#DCDAD0] bg-[#FAF9F6] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="space-y-0.5">
                    {piiScan.totalMatches > 0 ? (
                      <>
                        <p className="font-semibold text-amber-900">
                          On-device privacy check detected {piiScan.totalMatches} possible identifier
                          {piiScan.totalMatches === 1 ? '' : 's'}
                        </p>
                        <p className="text-[11px] text-[#4B5563]">
                          {(Object.entries(piiScan.countsByCategory) as [PiiCategory, number][])
                            .filter(([, count]) => count > 0)
                            .map(([cat, count]) => `${PII_CATEGORY_LABELS[cat]} (${count})`)
                            .join(' · ')}
                        </p>
                      </>
                    ) : (
                      <p className="text-[11px] text-[#0F5132] font-medium">
                        On-device check: no common names, DOBs, MRNs, SSNs, emails, phones, or street addresses detected.
                      </p>
                    )}
                    {piiScrubNotice && (
                      <p className="text-[11px] text-[#0F5132]">{piiScrubNotice}</p>
                    )}
                  </div>
                  {piiScan.totalMatches > 0 && (
                    <button
                      type="button"
                      onClick={handleApplyPiiScrub}
                      className="px-3 py-1.5 rounded-lg bg-[#0F5132] hover:bg-[#0B3D26] text-white text-xs font-semibold cursor-pointer"
                    >
                      Scrub Locally Before Upload
                    </button>
                  )}
                </div>
              )}
              <p className="text-[11px] text-[#6B7280]">
                Automated scrubbing runs locally in your browser as a privacy helper — not a HIPAA guarantee. Double-check before sending.
              </p>
            </div>
          )}

          {/* Error state with honest recovery */}
          {uploadError && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs flex items-start gap-2.5"
            >
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1 flex-1">
                <p className="font-bold">Could not process document</p>
                <p>{uploadError}</p>
              </div>
            </div>
          )}

          {/* Processing Progress Indicator + Cancel */}
          {isProcessing && (
            <div
              aria-live="polite"
              className="p-4 rounded-xl bg-[#FAF9F6] border border-[#0F5132]/30 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-[#0F5132]">
                  Analyzing &amp; verifying your report…
                </p>
                <button
                  type="button"
                  onClick={handleCancelProcessing}
                  className="px-2.5 py-1 rounded-md border border-[#DCDAD0] bg-white hover:bg-rose-50 text-xs font-semibold text-[#4B5563] hover:text-rose-800 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
              <ol className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {PROCESSING_STAGES.map((stage) => {
                  const done = activeStage > stage.id;
                  const current = activeStage === stage.id;
                  return (
                    <li
                      key={stage.id}
                      className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border ${
                        done
                          ? 'bg-[#EAF4EE] border-[#0F5132]/30 text-[#0F5132] font-semibold'
                          : current
                          ? 'bg-white border-[#0F5132] text-[#111318] font-bold'
                          : 'bg-white/60 border-[#DCDAD0] text-[#6B7280]'
                      }`}
                    >
                      <span className="font-mono-data text-[11px]">
                        {done ? '✓' : current ? '▸' : `${stage.id}.`}
                      </span>
                      <span>{stage.label}</span>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}

          {/* Third-Party AI Consent & Action Bar */}
          <div className="space-y-3 pt-1">
            <label className="flex items-start gap-2.5 text-[11px] text-[#4B5563] cursor-pointer">
              <input
                type="checkbox"
                checked={aiProcessingConsent}
                onChange={(e) => {
                  setAiProcessingConsent(e.target.checked);
                  if (e.target.checked && uploadError?.includes('consent box')) {
                    setUploadError(null);
                  }
                }}
                className="mt-0.5 accent-[#0F5132] cursor-pointer shrink-0"
              />
              <span>
                I understand live analysis sends my submitted text or file server-side to Google Gemini for educational translation. Remove personal identifiers first.
              </span>
            </label>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-[11px] text-[#6B7280]">
                Not stored on our server ·{' '}
                <button
                  type="button"
                  onClick={onOpenPrivacyModal}
                  className="underline text-[#0F5132] font-semibold cursor-pointer"
                >
                  Privacy
                </button>
              </p>
              <button
                type="button"
                disabled={isProcessing || !aiProcessingConsent}
                onClick={() => runLiveAnalysis()}
                className="cura-btn-primary px-5 py-2.5 text-xs flex items-center justify-center gap-2 shrink-0 disabled:opacity-50"
              >
                <span>{isProcessing ? 'Analyzing…' : 'Translate Report'}</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Single Sample Report & Local Browser History */}
        <div className="lg:col-span-5 cura-card bg-[#FAF9F6] p-5 sm:p-6 flex flex-col justify-between gap-5">
          {(() => {
            const sample = SYNTHETIC_DEMO_REPORTS[0];
            const isSelected = activeDemoId === sample.id;
            return (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-display font-medium text-[#111318]">
                    Sample Report
                  </h2>
                  <span className="text-[11px] font-mono-data text-[#6B7280]">
                    Synthetic example
                  </span>
                </div>
                <p className="text-xs text-[#4B5563]">
                  Want to see how it works first? View our single sample report below.
                </p>

                <div
                  className={`rounded-xl border p-4 transition-colors space-y-3 ${
                    isSelected
                      ? 'bg-white border-[#0F5132]'
                      : 'bg-white border-[#DCDAD0]'
                  }`}
                >
                  <div>
                    <p className="text-xs font-bold text-[#111318]">{sample.label}</p>
                    <p className="text-[11px] text-[#6B7280] mt-0.5">{sample.shortSubtitle}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleSelectDemo(sample)}
                      className="cura-btn-secondary px-3 py-1.5 text-xs"
                    >
                      View Sample
                    </button>
                    <button
                      type="button"
                      disabled={isProcessing}
                      onClick={() => {
                        setPastedText(sample.rawText);
                        setInputMode('paste');
                        runLiveAnalysis(sample.rawText);
                      }}
                      className="px-3 py-1.5 rounded-lg border border-[#0F5132]/30 bg-[#EAF4EE] hover:bg-[#D9EFE2] text-xs font-semibold text-[#0F5132] cursor-pointer disabled:opacity-50"
                    >
                      Test Live AI
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Opt-In Local Browser Saved Summaries (Default OFF, 7-day retention, raw text omitted) */}
          <div className="pt-3 border-t border-slate-200 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <History className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                <span>Saved Browser Summaries ({savedHistory.length})</span>
              </span>
              {savedHistory.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearHistory}
                  className="text-[11px] font-semibold text-rose-700 hover:underline cursor-pointer"
                >
                  Clear all
                </button>
              )}
            </div>
            <label className="flex items-start gap-2 text-[11px] text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={saveHistoryOptIn}
                onChange={(e) => toggleSaveHistoryOptIn(e.target.checked)}
                className="mt-0.5 accent-[#0F5132] cursor-pointer shrink-0"
              />
              <span>Opt in to save minimized summaries locally (7-day limit; raw report text omitted).</span>
            </label>
            {storageNotice && (
              <p role="alert" className="text-[11px] text-rose-700">
                {storageNotice}
              </p>
            )}
            {savedHistory.length === 0 ? (
              <p className="text-[11px] text-slate-500">
                Auto-saving is turned off by default for your privacy.
              </p>
            ) : (
              <div className="max-h-28 overflow-y-auto space-y-1.5 pr-1">
                {savedHistory.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setActiveAnalysis(item.analysis);
                        setActiveDemoId(null);
                        setActiveTab('findings');
                      }}
                      className="text-left truncate flex-1 font-semibold text-slate-800 hover:text-[#0F5132] cursor-pointer"
                    >
                      {item.title}
                      <span className="block text-[10px] font-normal text-slate-500">
                        {item.documentCategory} · {new Date(item.savedAt).toLocaleDateString()}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteHistoryItem(item.id)}
                      aria-label={`Delete ${item.title} from browser history`}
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
      </section>

      {(audit.promptInjectionDetected || audit.abstentionRecommended) && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-amber-50 border-2 border-amber-300 text-amber-950 flex items-start gap-3"
        >
          <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1 text-xs">
            <p className="font-bold text-sm">
              {audit.abstentionRecommended
                ? 'Insufficient or Unreadable Evidence — Do Not Rely on Automated Summary'
                : 'Embedded Instruction Text Ignored'}
            </p>
            <p>
              {audit.abstentionReason ||
                'Instruction-like text inside this document was flagged and ignored because uploaded reports are treated strictly as untrusted data.'}
            </p>
          </div>
        </div>
      )}

      {audit.urgentRedFlagsDetected.length > 0 && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-rose-50 border-2 border-rose-300 text-rose-950 flex items-start gap-3"
        >
          <AlertTriangle className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1 text-xs">
            <p className="font-bold text-sm">
              Potentially Urgent Clinical Terms Detected — Contact Your Care Team Promptly
            </p>
            <p>
              This document mentions: <strong>{audit.urgentRedFlagsDetected.join('; ')}</strong>.
              Automated report summaries cannot evaluate or manage urgent medical conditions. Please
              contact your oncology team or seek urgent medical evaluation promptly.
            </p>
          </div>
        </div>
      )}

      {activeAnalysis.ocrQualityStatus === 'ocr_partial_unreadable' && (
        <div
          role="status"
          className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 flex items-start gap-3 text-xs"
        >
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-bold">Some Passages Could Not Be Reliably Read (OCR Limitation)</p>
            <p>
              Rather than guessing blurred text, the system marked unclear regions as unreadable. Please
              verify against your original document or upload a sharper copy.
            </p>
            {activeAnalysis.unreadablePassages.length > 0 && (
              <ul className="list-disc pl-4 pt-1 space-y-0.5">
                {activeAnalysis.unreadablePassages.map((p, idx) => (
                  <li key={idx}>{p}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      <section aria-label="Evidence-linked report analysis" className="space-y-5">
        <div className="rounded-2xl bg-white border border-[#DCDAD0] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono-data">
                <span
                  className={`font-bold ${
                    activeAnalysis.analysisMode === 'live_ai'
                      ? 'text-[#0F5132]'
                      : 'text-amber-800'
                  }`}
                >
                  {activeAnalysis.analysisMode === 'live_ai'
                    ? '● VERIFIED ANALYSIS'
                    : '▲ SAMPLE REPORT'}
                </span>
                <span className="text-slate-300">·</span>
                <span className="font-semibold text-slate-800">{activeAnalysis.documentCategory}</span>
                <span className="text-slate-300">·</span>
                <span className="text-slate-500">Report Date: {activeAnalysis.documentDateReported}</span>
              </div>

              <h2 className="text-xl sm:text-2xl font-display font-extrabold text-slate-950">
                {activeAnalysis.documentTitle}
              </h2>
              <p className="text-xs text-slate-600">
                <strong>Specimen / Modality:</strong> {activeAnalysis.specimenOrModality}
              </p>
              {activeAnalysis.classificationUncertaintyNote && (
                <p className="text-xs text-slate-500">
                  <strong>Classification note:</strong> {activeAnalysis.classificationUncertaintyNote}
                </p>
              )}
            </div>

            {/* Read Aloud + Multilingual Controls + Mobile Source Button */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-[#FAF9F6] px-2.5 py-1.5 text-xs">
                <Globe className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                <label htmlFor="report-language-select" className="sr-only">
                  Explanation language
                </label>
                <select
                  id="report-language-select"
                  value={targetLang}
                  onChange={(e) => handleTranslateOverview(e.target.value as SupportedLanguageCode)}
                  disabled={isTranslating}
                  className="bg-transparent text-xs font-semibold text-slate-800 focus:outline-none cursor-pointer"
                >
                  {SUPPORTED_LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.label}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() =>
                  onToggleSpeak(
                    translatedOverview?.calmNarrativeOverview || activeAnalysis.overviewPlainEnglish
                  )
                }
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 flex items-center gap-1.5 cursor-pointer"
              >
                {isSpeaking ? (
                  <VolumeX className="w-3.5 h-3.5 text-[#0F5132]" aria-hidden="true" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5 text-[#0F5132]" aria-hidden="true" />
                )}
                <span>{isSpeaking ? 'Stop Audio' : 'Read Aloud'}</span>
              </button>

              <button
                type="button"
                onClick={() => openPubMedDrawer()}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-[#0F766E] flex items-center gap-1.5 cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                <span>PubMed Evidence</span>
              </button>

              <button
                type="button"
                onClick={handleLaunchDoctorSheet}
                className="px-3 py-1.5 rounded-lg bg-[#0F5132] hover:bg-[#0B3D26] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <FileCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>1-Page Brief</span>
              </button>

              <button
                type="button"
                onClick={() => setShowMobileSourceDrawer(true)}
                className="lg:hidden px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Original Report</span>
              </button>
            </div>
          </div>

          {/* Plain-English Overview & Explicit Boundary */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 pt-2 border-t border-slate-100">
            <div className="md:col-span-8 space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#0F5132]">
                Plain-English Report Overview{' '}
                {translatedOverview ? `(${translatedOverview.languageLabel})` : ''}
              </p>
              {isTranslating ? (
                <p className="text-xs text-slate-500 flex items-center gap-2">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  Translating while preserving original numbers and medical terms…
                </p>
              ) : (
                <p className="text-sm text-slate-800 leading-relaxed max-w-prose">
                  {translatedOverview?.calmNarrativeOverview || activeAnalysis.overviewPlainEnglish}
                </p>
              )}
              {translationError && (
                <p className="text-xs text-rose-700">{translationError}</p>
              )}
            </div>
            <div className="md:col-span-4 rounded-xl bg-[#FAF9F6] border border-slate-200 p-3.5 space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
                What This Report Does Not Establish
              </p>
              <p className="text-xs text-slate-600 leading-relaxed">
                {activeAnalysis.whatThisReportDoesNotEstablish}
              </p>
            </div>
          </div>

          {/* Deterministic Verification Summary Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 text-xs">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 font-mono-data">
              <span className="text-[#0F5132] font-semibold">
                ● {audit.verifiedQuoteCount}/{audit.totalFindingsChecked} quotes verified in source
              </span>
              <span className={audit.numericalFidelityPassed ? 'text-[#0F5132]' : 'text-rose-700 font-bold'}>
                {audit.numericalFidelityPassed ? '✓ Numbers & units intact' : '▲ Unit/number check flagged'}
              </span>
              <span className={audit.negationPreservationPassed ? 'text-[#0F5132]' : 'text-rose-700 font-bold'}>
                {audit.negationPreservationPassed ? '✓ Negations preserved' : '▲ Negation polarity flagged'}
              </span>
              <span className="text-slate-500">
                Readability: Grade {audit.readabilityGradeLevel}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setActiveTab('verification')}
              className="text-xs font-bold text-[#0F5132] hover:underline cursor-pointer"
            >
              Inspect verification audit →
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div
          id="report-workspace-tabs"
          role="tablist"
          aria-label="Report intelligence sections"
          className="flex items-center gap-2 overflow-x-auto pb-1 border-b border-slate-200"
        >
          {[
            { id: 'findings' as ResultTab, label: `Findings & Evidence (${activeAnalysis.findings.length})`, icon: FileText },
            {
              id: 'compare' as ResultTab,
              label: 'Compare Two Reports',
              icon: GitCompareArrows,
            },
            {
              id: 'missing' as ResultTab,
              label: `Missing & Uncertain (${
                activeAnalysis.missingInformation.length +
                activeAnalysis.uncertaintiesAndConflicts.length
              })`,
              icon: HelpCircle,
            },
            { id: 'glossary' as ResultTab, label: `Medical Glossary (${activeAnalysis.glossaryTerms.length})`, icon: BookOpen },
            {
              id: 'questions' as ResultTab,
              label: `Questions for Oncologist (${selectedQuestionsList.length})`,
              icon: ClipboardList,
            },
            {
              id: 'verification' as ResultTab,
              label: `Verification Audit (${audit.flags.length} flags)`,
              icon: ShieldCheck,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2.5 text-xs font-bold whitespace-nowrap shrink-0 flex items-center gap-1.5 border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'border-[#0F5132] text-[#0F5132]'
                    : 'border-transparent text-slate-600 hover:text-slate-950'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {activeTab === 'compare' ? (
          <ReportComparisonPanel
            currentReportText={activeAnalysis.extractedSourceText}
            currentReportTitle={activeAnalysis.documentTitle}
            onOpenDoctorSheet={onOpenDoctorSheet}
          />
        ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT: Structured Results Pane */}
          <div className="lg:col-span-7 space-y-4">
            {/* TAB 1: FINDINGS & EVIDENCE */}
            {activeTab === 'findings' && (
              <div className="space-y-4">
                {/* Filter Bar */}
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-slate-500">Filter:</span>
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'explicitly_stated', label: 'Explicitly Stated' },
                      { id: 'explicitly_negative', label: 'Explicitly Negative' },
                      { id: 'equivocal_uncertain', label: 'Equivocal / Uncertain' },
                      { id: 'not_found_in_report', label: 'Not Found in Report' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setFindingFilter(f.id)}
                      className={`px-2.5 py-1 rounded-md border text-xs font-semibold cursor-pointer ${
                        findingFilter === f.id
                          ? 'bg-[#0F5132] text-white border-[#0F5132]'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                {filteredFindings.length === 0 ? (
                  <div className="rounded-xl bg-[#FAF9F6] border border-slate-200 p-6 text-center text-xs text-slate-600">
                    No findings in this report match the selected filter.
                  </div>
                ) : (
                  filteredFindings.map((finding) => {
                    const meta = STATUS_META[finding.status] || STATUS_META.explicitly_stated;
                    const hasSourceMatch =
                      finding.sourceSpan &&
                      finding.sourceSpan.startIndex >= 0 &&
                      finding.sourceSpan.endIndex > finding.sourceSpan.startIndex;
                    const isCurrentlyHighlighted =
                      hasSourceMatch &&
                      highlightedSpan?.startIndex === finding.sourceSpan?.startIndex;

                    return (
                      <article
                        key={finding.id}
                        className={`rounded-2xl bg-white border-[1.5px] ${meta.borderClass} p-5 space-y-4 transition-shadow ${
                          isCurrentlyHighlighted ? 'ring-2 ring-[#0F5132]/30 shadow-[4px_4px_0_#0F5132]' : ''
                        }`}
                      >
                        {/* Finding Header */}
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                              {finding.category}
                            </p>
                            <h3 className="text-base font-display font-bold text-slate-950 mt-0.5">
                              {finding.fieldName}
                            </h3>
                          </div>
                          <div className="text-right space-y-0.5">
                            <span className={`text-xs font-mono-data font-bold ${meta.toneClass}`}>
                              {meta.glyph} {meta.label}
                            </span>
                            {finding.verificationStatus === 'flagged' && (
                              <span className="block text-[11px] font-semibold text-rose-700">
                                ▲ Flagged by audit
                              </span>
                            )}
                          </div>
                        </div>

                        {/* 1. What your report says */}
                        <div className="rounded-lg bg-[#FAF9F6] border border-slate-200/80 p-3 space-y-1">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                            1. What your report says
                          </p>
                          <p className="text-xs font-mono-data font-medium text-slate-900">
                            {finding.originalExtract}
                          </p>
                        </div>

                        {/* 2. What this means in plain language */}
                        {(() => {
                          const fTrans = translatedFindings[finding.id];
                          const showingTrans = Boolean(
                            fTrans && fTrans.langCode === targetLang && fTrans.showTranslated
                          );
                          const isBusy = translatingFindingId === finding.id;
                          const fErr = findingTranslationErrors[finding.id];
                          const activeLangLabel =
                            SUPPORTED_LANGUAGES.find((l) => l.code === targetLang)?.label || targetLang;

                          return (
                            <div className="space-y-1.5">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <p className="text-[11px] font-bold uppercase tracking-wider text-[#0F5132]">
                                  2. What this means in plain language
                                  {showingTrans ? ` (${fTrans.languageLabel})` : ''}
                                </p>
                                {targetLang !== 'en' && (
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => handleToggleFindingTranslation(finding)}
                                    className="px-2.5 py-1 rounded-md border border-slate-200 bg-[#FAF9F6] hover:bg-emerald-50 hover:border-[#0F5132] text-[11px] font-semibold text-slate-700 hover:text-[#0F5132] flex items-center gap-1 cursor-pointer disabled:opacity-50"
                                  >
                                    <Globe className="w-3 h-3" aria-hidden="true" />
                                    <span>
                                      {isBusy
                                        ? 'Translating…'
                                        : showingTrans
                                        ? 'Show English'
                                        : `Translate to ${activeLangLabel.split(' ')[0]}`}
                                    </span>
                                  </button>
                                )}
                              </div>
                              <p className="text-sm text-slate-800 leading-relaxed">
                                {showingTrans
                                  ? fTrans.plainEnglishMeaning
                                  : finding.plainEnglishMeaning}
                              </p>
                              {showingTrans && (
                                <p className="text-[11px] text-slate-500">
                                  Original source excerpt &amp; quote above remain untranslated so passage highlighting stays verbatim.
                                </p>
                              )}
                              {fErr && <p className="text-[11px] text-rose-700">{fErr}</p>}
                            </div>
                          );
                        })()}

                        {/* 3. Where this information came from (Clickable Source Link) */}
                        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                          <div className="space-y-0.5 text-xs">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                              3. Where this information came from
                            </p>
                            <p className="text-slate-600">
                              Section: <span className="font-semibold text-slate-800">{finding.sourceSectionOrPage}</span>
                            </p>
                          </div>

                          {hasSourceMatch ? (
                            <button
                              type="button"
                              onClick={() => handleHighlightFinding(finding)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                                isCurrentlyHighlighted
                                  ? 'bg-[#0F5132] text-white'
                                  : 'bg-emerald-50 hover:bg-emerald-100 text-[#0F5132] border border-emerald-200'
                              }`}
                            >
                              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>
                                {isCurrentlyHighlighted ? 'Highlighted in Report' : 'Highlight Source Passage'}
                              </span>
                            </button>
                          ) : finding.status === 'not_found_in_report' ? (
                            <span className="text-[11px] font-mono-data text-slate-500">
                              No source passage (absent from document)
                            </span>
                          ) : (
                            <span className="text-[11px] font-mono-data text-amber-700">
                              ▲ Source quote could not be matched verbatim
                            </span>
                          )}
                        </div>

                        {/* 4. What this report does not establish */}
                        <div className="rounded-lg bg-slate-50 border border-slate-200/70 p-3 space-y-1">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                            4. What this report does not establish
                          </p>
                          <p className="text-xs text-slate-700 leading-relaxed">
                            {finding.whatThisDoesNotEstablish}
                          </p>
                        </div>

                        {/* 5. Questions to discuss with your oncologist */}
                        {finding.clinicianQuestions && finding.clinicianQuestions.length > 0 && (() => {
                          const fTrans = translatedFindings[finding.id];
                          const showingTrans = Boolean(
                            fTrans && fTrans.langCode === targetLang && fTrans.showTranslated
                          );
                          const displayQuestions = showingTrans
                            ? fTrans.clinicianQuestions
                            : finding.clinicianQuestions;
                          return (
                            <div className="space-y-1">
                              <p className="text-[11px] font-bold uppercase tracking-wider text-[#0F766E]">
                                5. Question to discuss with your oncologist
                                {showingTrans ? ` (${fTrans.languageLabel})` : ''}
                              </p>
                              <ul className="space-y-1">
                                {displayQuestions.map((q, idx) => (
                                  <li key={idx} className="text-xs text-slate-800 flex items-start gap-2">
                                    <ArrowRight className="w-3.5 h-3.5 text-[#0F766E] shrink-0 mt-0.5" aria-hidden="true" />
                                    <span>{q}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          );
                        })()}

                        {/* Deterministic verification note if flagged */}
                        {finding.verificationStatus !== 'verified' &&
                          finding.verificationNotes &&
                          finding.verificationNotes.length > 0 && (
                            <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-950">
                              <strong>Verification note:</strong> {finding.verificationNotes.join(' ')}
                            </div>
                          )}
                      </article>
                    );
                  })
                )}
              </div>
            )}

            {/* TAB 2: MISSING & UNCERTAIN */}
            {activeTab === 'missing' && (
              <div className="space-y-5">
                <div className="rounded-xl bg-[#FAF9F6] border border-slate-200 p-4 text-xs text-slate-700">
                  <strong>Important distinction:</strong> Information listed as{' '}
                  <span className="font-mono-data font-bold">Not Found in This Report</span> simply
                  means this document did not cover it—it is <strong>never</strong> the same as a
                  confirmed negative medical result.
                </div>

                <div className="space-y-3">
                  <h3 className="text-sm font-display font-bold text-slate-950">
                    Information Not Found in This Report ({activeAnalysis.missingInformation.length})
                  </h3>
                  {activeAnalysis.missingInformation.length === 0 ? (
                    <p className="text-xs text-slate-500">No major missing fields flagged for this document type.</p>
                  ) : (
                    activeAnalysis.missingInformation.map((item, idx) => (
                      <div key={idx} className="rounded-xl bg-white border border-slate-200 p-4 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-sm font-bold text-slate-950">{item.topic}</h4>
                          <span className="text-[11px] font-mono-data text-slate-600">— Not Found</span>
                        </div>
                        <p className="text-xs text-slate-700">{item.whyItMatters}</p>
                        <p className="text-[11px] text-slate-500">{item.statusNote}</p>
                      </div>
                    ))
                  )}
                </div>

                <div className="space-y-3 pt-2">
                  <h3 className="text-sm font-display font-bold text-slate-950">
                    Uncertain, Equivocal, or Conflicting Details ({activeAnalysis.uncertaintiesAndConflicts.length})
                  </h3>
                  {activeAnalysis.uncertaintiesAndConflicts.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      No equivocal or conflicting measurements were detected in this report.
                    </p>
                  ) : (
                    activeAnalysis.uncertaintiesAndConflicts.map((u, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl bg-amber-50/50 border border-amber-200 p-4 space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h4 className="text-sm font-bold text-amber-950">▲ {u.topic}</h4>
                          {u.sourceSpan && u.sourceSpan.startIndex >= 0 && (
                            <button
                              type="button"
                              onClick={() => handleHighlightQuoteSpan(u.sourceSpan, u.topic)}
                              className="px-2.5 py-1 rounded-md bg-white border border-amber-300 text-[11px] font-bold text-amber-900 hover:bg-amber-100 cursor-pointer"
                            >
                              Highlight Source Passage
                            </button>
                          )}
                        </div>
                        <p className="text-xs text-amber-950/90 leading-relaxed">{u.details}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: CONTEXT-AWARE SPECIALIZED MEDICAL GLOSSARY */}
            {activeTab === 'glossary' && (
              <div className="space-y-5">
                <div className="space-y-3">
                  <h3 className="text-sm font-display font-bold text-slate-950">
                    Terms Found in This Report (Context-Aware)
                  </h3>
                  {activeAnalysis.glossaryTerms.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      Search the oncology reference glossary below to look up any technical term.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {activeAnalysis.glossaryTerms.map((term, idx) => (
                        <article
                          key={`${term.term}-${idx}`}
                          className="rounded-xl bg-white border border-slate-200 p-4 space-y-2.5"
                        >
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <h4 className="text-sm font-display font-bold text-slate-950">
                              {term.term}
                            </h4>
                            {term.sourceUrl ? (
                              <a
                                href={term.sourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[11px] font-semibold text-[#0F5132] hover:underline flex items-center gap-1"
                              >
                                <span>{term.authoritativeSource}</span>
                                <ExternalLink className="w-3 h-3" aria-hidden="true" />
                              </a>
                            ) : (
                              <span className="text-[11px] text-slate-500">
                                Source: {term.authoritativeSource}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-800 leading-relaxed">
                            <strong>Plain-English meaning:</strong> {term.plainEnglishMeaning}
                          </p>
                          <p className="text-xs text-slate-700 leading-relaxed">
                            <strong>Why it appears here:</strong> {term.whyItAppearsInThisReport}
                          </p>
                          <p className="text-xs text-slate-700 leading-relaxed">
                            <strong>Context in this {activeAnalysis.documentCategory}:</strong>{' '}
                            {term.contextInThisReport}
                          </p>
                          <p className="text-xs text-slate-600 bg-[#FAF9F6] border border-slate-200/80 rounded-lg p-2.5">
                            <strong>Important limitation:</strong> {term.importantLimitations}
                          </p>
                        </article>
                      ))}
                    </div>
                  )}
                </div>

                {/* Searchable Oncology Reference Glossary */}
                <div className="pt-4 border-t border-slate-200 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-display font-bold text-slate-950">
                      Browse Full Oncology Reference Glossary ({ONCOLOGY_GLOSSARY.length} terms)
                    </h3>
                    <div className="relative w-full sm:w-64">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                      <input
                        type="search"
                        value={glossarySearch}
                        onChange={(e) => setGlossarySearch(e.target.value)}
                        placeholder="Search HER2, R0, pTNM, SUVmax…"
                        aria-label="Search oncology medical glossary"
                        className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-800 focus:border-[#0F5132] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {filteredReferenceGlossary.map((entry) => {
                      const expanded = selectedGlossaryTerm === entry.id;
                      return (
                        <div
                          key={entry.id}
                          className="rounded-xl bg-white border border-slate-200 p-3.5 space-y-2"
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedGlossaryTerm(expanded ? null : entry.id)}
                            aria-expanded={expanded}
                            className="w-full text-left flex items-start justify-between gap-2 cursor-pointer"
                          >
                            <div>
                              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                                {entry.category}
                              </span>
                              <p className="text-xs font-bold text-slate-950">{entry.term}</p>
                            </div>
                            <span className="text-xs font-bold text-[#0F5132]">
                              {expanded ? '−' : '+'}
                            </span>
                          </button>
                          <p className="text-xs text-slate-600 leading-relaxed">
                            {entry.plainEnglishMeaning}
                          </p>
                          {expanded && (
                            <div className="pt-2 border-t border-slate-100 space-y-1.5 text-[11px] text-slate-700">
                              <p>
                                <strong>Why reported:</strong> {entry.whyItAppearsInReports}
                              </p>
                              <p>
                                <strong>Limitation:</strong> {entry.importantLimitations}
                              </p>
                              <a
                                href={entry.sourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[#0F5132] font-semibold hover:underline"
                              >
                                <span>{entry.authoritativeSource}</span>
                                <ExternalLink className="w-3 h-3" aria-hidden="true" />
                              </a>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: DOCUMENT-GROUNDED CLINICIAN QUESTION GENERATOR */}
            {activeTab === 'questions' && (
              <div className="space-y-4">
                <div className="rounded-xl bg-[#FAF9F6] border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <h3 className="text-sm font-display font-bold text-slate-950">
                      Your Visit Preparation Checklist
                    </h3>
                    <p className="text-xs text-slate-600">
                      Every question below is grounded directly in this report’s findings and missing details—never prescribing treatment.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setVisitPrepMode((prev) => !prev)}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                        visitPrepMode
                          ? 'bg-[#0F766E] border-[#0F766E] text-white'
                          : 'border-slate-300 bg-white hover:bg-slate-50 text-slate-800'
                      }`}
                    >
                      <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{visitPrepMode ? 'Visit Prep Active' : 'Live Visit Prep'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyQuestions}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-800 flex items-center gap-1.5 cursor-pointer"
                    >
                      {copiedQuestions ? (
                        <Check className="w-3.5 h-3.5 text-[#0F5132]" aria-hidden="true" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>{copiedQuestions ? 'Copied' : 'Copy List'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleLaunchDoctorSheet}
                      className="px-3 py-1.5 rounded-lg bg-[#0F5132] hover:bg-[#0B3D26] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>1-Page Brief / PDF</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleLegacyDoctorSheet}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-600 cursor-pointer"
                    >
                      Classic Sheet
                    </button>
                  </div>
                </div>

                {dictationNotice && (
                  <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                    {dictationNotice}
                  </p>
                )}

                <div className="space-y-2.5">
                  {activeAnalysis.clinicianQuestions.map((q) => {
                    const checked = Boolean(checkedQuestionIds[q.id]);
                    const isListening = dictatingQuestionId === q.id;
                    return (
                      <div
                        key={q.id}
                        className={`block rounded-xl border p-4 transition-colors ${
                          checked
                            ? 'bg-white border-[#0F5132]/50'
                            : 'bg-slate-50 border-slate-200 opacity-75'
                        }`}
                      >
                        <label className="flex items-start gap-3 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) =>
                              setCheckedQuestionIds((prev) => ({
                                ...prev,
                                [q.id]: e.target.checked,
                              }))
                            }
                            className="mt-1 accent-[#0F5132] cursor-pointer"
                          />
                          <div className="space-y-1 flex-1">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[#0F766E]">
                              {q.category}
                            </span>
                            <p className="text-sm font-semibold text-slate-950">{q.question}</p>
                            <p className="text-xs text-slate-600">
                              <strong>Grounded in report:</strong> {q.groundedReason}
                            </p>
                          </div>
                        </label>
                        {visitPrepMode && (
                          <div className="mt-3 pl-6 flex items-start gap-2">
                            <input
                              type="text"
                              value={doctorNotesByQuestion[q.id] || ''}
                              onChange={(e) =>
                                setDoctorNotesByQuestion((prev) => ({
                                  ...prev,
                                  [q.id]: e.target.value,
                                }))
                              }
                              placeholder="Record your oncologist’s answer during the visit…"
                              className="flex-1 rounded-lg border border-slate-300 bg-[#FAF9F6] px-3 py-1.5 text-xs text-slate-900 focus:border-[#0F5132] focus:bg-white focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => toggleDictateForQuestion(q.id)}
                              title={isListening ? 'Stop dictation' : 'Dictate clinician answer'}
                              className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1 cursor-pointer ${
                                isListening
                                  ? 'bg-rose-600 border-rose-600 text-white'
                                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                              }`}
                            >
                              {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                              <span>{isListening ? 'Stop' : 'Dictate'}</span>
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {customQuestions.map((cq, idx) => (
                    <div
                      key={`custom-${idx}`}
                      className="rounded-xl bg-white border border-slate-200 p-3.5 space-y-2 text-sm text-slate-900"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span>{cq}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setCustomQuestions((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label="Remove custom question"
                          className="text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      {visitPrepMode && (
                        <input
                          type="text"
                          value={doctorNotesByQuestion[`custom-${idx}`] || ''}
                          onChange={(e) =>
                            setDoctorNotesByQuestion((prev) => ({
                              ...prev,
                              [`custom-${idx}`]: e.target.value,
                            }))
                          }
                          placeholder="Note clinician’s response…"
                          className="w-full rounded-lg border border-slate-300 bg-[#FAF9F6] px-3 py-1.5 text-xs text-slate-900 focus:border-[#0F5132] focus:bg-white focus:outline-none"
                        />
                      )}
                    </div>
                  ))}
                </div>

                {/* Add user's own question */}
                <form onSubmit={handleAddCustomQuestion} className="flex gap-2">
                  <label htmlFor="custom-clinician-question" className="sr-only">
                    Add your own question for your oncologist
                  </label>
                  <input
                    id="custom-clinician-question"
                    type="text"
                    value={newQuestionInput}
                    onChange={(e) => setNewQuestionInput(e.target.value)}
                    placeholder="Add your own question to bring to your appointment…"
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-800 focus:border-[#0F5132] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-[#0F5132] text-white text-xs font-bold cursor-pointer"
                  >
                    Add
                  </button>
                </form>
              </div>
            )}

            {/* TAB 5: DETERMINISTIC VERIFICATION AUDIT */}
            {activeTab === 'verification' && (
              <div className="space-y-4">
                <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-4">
                  <div className="space-y-1">
                    <h3 className="text-sm font-display font-bold text-slate-950">
                      Deterministic Verification Engine Report (Non-LLM Audit)
                    </h3>
                    <p className="text-xs text-slate-600">
                      Instead of relying on an LLM to grade itself, Verdant Oncology runs programmatic
                      source-substring, numerical/unit, negation-polarity, qualifier, and safety checks
                      against the extracted document text.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                    <div className="p-3 rounded-lg bg-[#FAF9F6] border border-slate-200">
                      <p className="text-[10px] uppercase tracking-wider text-slate-500">Source Quote Match</p>
                      <p className="text-xl font-mono-data font-bold text-slate-950 mt-0.5">
                        {audit.verifiedQuoteCount}/{audit.totalFindingsChecked}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-[#FAF9F6] border border-slate-200">
                      <p className="text-[10px] uppercase tracking-wider text-slate-500">Numerical &amp; Units</p>
                      <p className={`text-sm font-mono-data font-bold mt-1.5 ${audit.numericalFidelityPassed ? 'text-[#0F5132]' : 'text-rose-700'}`}>
                        {audit.numericalFidelityPassed ? '● PASSED' : '▲ FLAGGED'}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-[#FAF9F6] border border-slate-200">
                      <p className="text-[10px] uppercase tracking-wider text-slate-500">Negation Polarity</p>
                      <p className={`text-sm font-mono-data font-bold mt-1.5 ${audit.negationPreservationPassed ? 'text-[#0F5132]' : 'text-rose-700'}`}>
                        {audit.negationPreservationPassed ? '● PASSED' : '▲ FLAGGED'}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-[#FAF9F6] border border-slate-200">
                      <p className="text-[10px] uppercase tracking-wider text-slate-500">Qualifier Fidelity</p>
                      <p className={`text-sm font-mono-data font-bold mt-1.5 ${audit.qualifierPreservationPassed ? 'text-[#0F5132]' : 'text-amber-700'}`}>
                        {audit.qualifierPreservationPassed ? '● PASSED' : '▲ FLAGGED'}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-[#FAF9F6] border border-slate-200">
                      <p className="text-[10px] uppercase tracking-wider text-slate-500">Safety Guardrail</p>
                      <p className={`text-sm font-mono-data font-bold mt-1.5 ${audit.safetyGuardrailPassed ? 'text-[#0F5132]' : 'text-rose-700'}`}>
                        {audit.safetyGuardrailPassed ? '● PASSED' : '▲ FLAGGED'}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-[#FAF9F6] border border-slate-200">
                      <p className="text-[10px] uppercase tracking-wider text-slate-500">Readability Level</p>
                      <p className="text-xl font-mono-data font-bold text-slate-950 mt-0.5">
                        Gr. {audit.readabilityGradeLevel}
                      </p>
                    </div>
                  </div>

                  {activeAnalysis.pipelineTimingsMs && (
                    <div className="pt-3 border-t border-slate-100 text-xs font-mono-data text-slate-600 flex flex-wrap gap-x-4 gap-y-1">
                      <span>Extract: {activeAnalysis.pipelineTimingsMs.extractionMs} ms</span>
                      <span>Classify: {activeAnalysis.pipelineTimingsMs.classificationMs} ms</span>
                      <span>Analyze: {activeAnalysis.pipelineTimingsMs.structuredAnalysisMs} ms</span>
                      <span>Verify: {activeAnalysis.pipelineTimingsMs.verificationMs} ms</span>
                      <span className="font-bold text-slate-900">
                        Total: {activeAnalysis.pipelineTimingsMs.totalMs} ms
                      </span>
                    </div>
                  )}

                  {audit.flags.length === 0 ? (
                    <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-[#0F5132] flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>
                        No deterministic fidelity discrepancies flagged. Always confirm medical findings directly with your oncologist.
                      </span>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <p className="text-xs font-bold text-slate-900">Flagged Verification Items ({audit.flags.length})</p>
                      {audit.flags.map((flag, i) => (
                        <div
                          key={i}
                          className={`p-3 rounded-lg border text-xs ${
                            flag.severity === 'critical'
                              ? 'bg-rose-50 border-rose-200 text-rose-900'
                              : 'bg-amber-50 border-amber-200 text-amber-950'
                          }`}
                        >
                          <span className="font-mono-data font-bold uppercase text-[10px]">
                            [{flag.checkType}]
                          </span>{' '}
                          {flag.message}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* RIGHT: Sticky Interactive Original Source Document Viewer (Desktop) */}
          <aside
            aria-label="Original extracted report text with live passage highlighting"
            className="hidden lg:flex lg:col-span-5 flex-col rounded-2xl bg-[#FAF9F6] border border-slate-200 sticky top-24 max-h-[calc(100vh-7.5rem)] overflow-hidden"
          >
            <div className="px-4 py-3 bg-white border-b border-slate-200 flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-slate-950">Original Source Document</p>
                <p className="text-[11px] text-slate-500">
                  {highlightedSpan
                    ? `Highlighting: ${highlightedSpan.label}`
                    : 'Click "Highlight Source Passage" on any finding to jump to its verbatim text'}
                </p>
              </div>
              {highlightedSpan && (
                <button
                  type="button"
                  onClick={() => setHighlightedSpan(null)}
                  className="text-[11px] font-semibold text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  Clear highlight
                </button>
              )}
            </div>
            <div className="p-4 overflow-y-auto flex-1">{renderHighlightedDocument()}</div>
            <div className="px-4 py-2.5 bg-white border-t border-slate-200 text-[11px] text-slate-500">
              {activeAnalysis.medicalNotice}
            </div>
          </aside>
        </div>
        )}
      </section>

      {/* Mobile Source Document Drawer */}
      {showMobileSourceDrawer && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-slate-950/60 flex items-end sm:items-center justify-center p-3"
          role="dialog"
          aria-modal="true"
          aria-label="Original report source text"
        >
          <div className="bg-white rounded-2xl w-full max-w-xl max-h-[82vh] flex flex-col overflow-hidden border border-slate-200 shadow-2xl">
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-slate-950">Original Source Document</p>
                {highlightedSpan && (
                  <p className="text-[11px] text-[#0F5132] font-semibold">
                    Highlighting: {highlightedSpan.label}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setShowMobileSourceDrawer(false)}
                aria-label="Close source document viewer"
                className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto flex-1 bg-[#FAF9F6]">
              {renderHighlightedDocument()}
            </div>
          </div>
        </div>
      )}

      <LiteratureEvidenceDrawer
        open={evidenceDrawerOpen}
        initialQuery={evidenceDrawerQuery}
        onClose={() => setEvidenceDrawerOpen(false)}
      />

      <AppointmentBriefModal
        open={briefModalOpen}
        payload={briefPayload}
        onClose={() => setBriefModalOpen(false)}
      />
    </main>
  );
}
