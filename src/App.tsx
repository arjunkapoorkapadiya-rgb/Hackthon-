import React, { useState, useRef, useEffect } from 'react';
import {
  GLOBAL_ONCOLOGY_KNOWLEDGE_BASE,
  PAN_CANCER_PHARMACOTHERAPY_INDEX,
  PAN_CANCER_GENOMIC_HALLMARKS,
  GLOBAL_ONCOLOGY_CORPUS_STATS,
  SAMPLE_CLINICAL_REPORTS,
  SAMPLE_DIAGNOSTIC_CASES,
  SampleClinicalReport,
  SampleDiagnosticCase,
  OncologyEntity,
} from './data/oncologyKnowledgeBase.ts';
import {
  PRESET_REPORT_ANALYSES,
  PRESET_DIAGNOSIS_SYNTHESES,
  ReportAnalysisResult,
  DiagnosisSynthesisResult,
} from './data/presetInstantAnalyses.ts';
import {
  ONCOLOGY_DRUG_LIST,
  CO_MED_OR_GENE_LIST,
  LookupInstantInteraction,
  DrugInteractionResult,
  SYMPTOM_TRIAGE_ITEMS,
  TRIAL_AND_GRANT_MATCHES,
} from './data/patientCareSuiteData.ts';
import {
  StoredReportLookupItem,
  StoredDiagnosisHistoryItem,
  LLMChatMessage,
  INITIAL_SAVED_REPORT_HISTORY,
  INITIAL_SAVED_DIAGNOSIS_HISTORY,
  STARTER_LLM_DIAGNOSIS_PROMPTS,
  StarterLLMPrompt,
} from './data/llmDiagnosisPresets.ts';
import {
  Upload,
  Volume2,
  VolumeX,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  Check,
  Copy,
  Heart,
  FileText,
  Activity,
  ShieldCheck,
  CheckCircle2,
  Wind,
  History,
  Trash2,
  Bot,
  Database,
  Send,
  Search,
  Clock,
  RotateCcw,
  ExternalLink,
  Layers,
} from 'lucide-react';

type PageRoute =
  | 'home'
  | 'report'
  | 'calm'
  | 'diagnosis'
  | 'daily-care'
  | 'diagnosis-ai-working';

const STORAGE_KEY_REPORTS = 'cura_recent_report_lookups_v1';
const STORAGE_KEY_DIAGNOSES = 'cura_recent_diagnosis_history_v1';
const STORAGE_KEY_LLM_CHAT = 'cura_llm_diagnosis_chat_v1';

interface MentalHealthSupportCard {
  id: string;
  feelingLabel: string;
  shortTitle: string;
  comfortMessage: string;
  gentleAction: string;
}

const MENTAL_HEALTH_CARDS: MentalHealthSupportCard[] = [
  {
    id: 'scanxiety',
    feelingLabel: 'Waiting for scan or biopsy results',
    shortTitle: 'You do not have to carry tomorrow’s worries today.',
    comfortMessage:
      'Waiting for results ("scanxiety") is often the hardest part of the journey. Remember: modern oncology has targeted pills and gentle treatments for almost every marker a report can show.',
    gentleAction:
      'Put the phone down for 15 minutes, drink a warm glass of water, and take 3 slow breaths with the circle on the left.',
  },
  {
    id: 'night-fear',
    feelingLabel: 'Feeling scared or awake at 2 AM',
    shortTitle: 'Everything looks heavier in the middle of the night.',
    comfortMessage:
      'You are not alone right now. Your body is working hard for you, and your care team has a clear step-by-step plan waiting for you in the morning.',
    gentleAction:
      'Tap "Read Softly" above, close your eyes, and let your shoulders drop away from your ears.',
  },
  {
    id: 'chemo-fatigue',
    feelingLabel: 'Feeling exhausted or guilty for resting',
    shortTitle: 'Resting is not falling behind—resting is how your body heals.',
    comfortMessage:
      'Fatigue during treatment is a sign that your healthy cells are repairing and rebuilding. Give yourself full permission to do nothing today.',
    gentleAction:
      'Ask a loved one to handle one small chore today so you can take a guilt-free nap.',
  },
  {
    id: 'caregiver-heart',
    feelingLabel: 'I am a caregiver feeling overwhelmed',
    shortTitle: 'Your love and presence already mean more than perfection.',
    comfortMessage:
      'You do not need to memorize every medical word to be an extraordinary caregiver. Just sitting beside them and taking one step at a time is enough.',
    gentleAction:
      'Use the 2-question checklist on the Understand Report page so you don’t have to hold everything in your head.',
  },
];

function formatTimeNow(): string {
  const now = new Date();
  return now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function App() {
  // =========================================================================
  // MULTI-PAGE ROUTER STATE (Separate Dedicated Pages, Synced with URL Hash)
  // =========================================================================
  const [currentPage, setCurrentPage] = useState<PageRoute>(() => {
    const hash = window.location.hash.replace('#/', '').replace('#', '');
    if (
      hash === 'report' ||
      hash === 'calm' ||
      hash === 'diagnosis' ||
      hash === 'daily-care' ||
      hash === 'diagnosis-ai-working'
    ) {
      return hash;
    }
    return 'home';
  });

  const navigateToPage = (page: PageRoute) => {
    setCurrentPage(page);
    if (page === 'home') {
      window.history.pushState(null, '', window.location.pathname);
    } else {
      window.history.pushState(null, '', `#/${page}`);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    const onPopState = () => {
      const hash = window.location.hash.replace('#/', '').replace('#', '');
      if (
        hash === 'report' ||
        hash === 'calm' ||
        hash === 'diagnosis' ||
        hash === 'daily-care' ||
        hash === 'diagnosis-ai-working'
      ) {
        setCurrentPage(hash);
      } else {
        setCurrentPage('home');
      }
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Simplicity Slider: 1 = Ultra-Gentle, 2 = Simple, 3 = Full View
  const [simplicityLevel, setSimplicityLevel] = useState<number>(3);
  const [showDoctorNotes, setShowDoctorNotes] = useState<boolean>(false);

  // Interactive Breathing Sanctuary State
  const [isBreathingActive, setIsBreathingActive] = useState<boolean>(true);
  const [breathPhase, setBreathPhase] = useState<
    'Breathe In Gently...' | 'Hold Softly...' | 'Let Go Slowly...'
  >('Breathe In Gently...');
  const [selectedMentalCardId, setSelectedMentalCardId] = useState<string>(
    MENTAL_HEALTH_CARDS[0].id
  );

  // Voice Reading & Clipboard Feedback
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [checkedQuestions, setCheckedQuestions] = useState<Record<number, boolean>>({
    0: true,
  });

  // =========================================================================
  // LOCAL STORAGE: RECENT REPORT LOOKUPS & DIAGNOSTIC HISTORY
  // =========================================================================
  const [savedReportHistory, setSavedReportHistory] = useState<StoredReportLookupItem[]>(
    () => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY_REPORTS);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            return parsed;
          }
        }
      } catch {
        // fallback to default seeded history
      }
      return INITIAL_SAVED_REPORT_HISTORY;
    }
  );

  const [savedDiagnosisHistory, setSavedDiagnosisHistory] = useState<
    StoredDiagnosisHistoryItem[]
  >(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_DIAGNOSES);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // fallback to default seeded history
    }
    return INITIAL_SAVED_DIAGNOSIS_HISTORY;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_REPORTS, JSON.stringify(savedReportHistory));
    } catch {
      // ignore storage quota errors
    }
  }, [savedReportHistory]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_DIAGNOSES, JSON.stringify(savedDiagnosisHistory));
    } catch {
      // ignore storage quota errors
    }
  }, [savedDiagnosisHistory]);

  const recordReportInLocalStorage = (
    title: string,
    sourceLabel: string,
    rawText: string,
    result: ReportAnalysisResult,
    customId?: string
  ) => {
    const newItem: StoredReportLookupItem = {
      id: customId || `report-${Date.now()}`,
      title,
      sourceLabel,
      timestamp: `Viewed at ${formatTimeNow()}`,
      rawReportText: rawText,
      result,
    };
    setSavedReportHistory((prev) => {
      const filtered = prev.filter(
        (item) => item.id !== newItem.id && item.title !== newItem.title
      );
      return [newItem, ...filtered].slice(0, 12);
    });
  };

  const recordDiagnosisInLocalStorage = (
    title: string,
    markersSummary: string,
    symptoms: string,
    labs: string,
    genomics: string,
    result: DiagnosisSynthesisResult,
    customId?: string
  ) => {
    const newItem: StoredDiagnosisHistoryItem = {
      id: customId || `diag-${Date.now()}`,
      title,
      markersSummary,
      timestamp: `Analyzed at ${formatTimeNow()}`,
      presentingSymptoms: symptoms,
      biomarkersAndLabs: labs,
      genomicProfile: genomics,
      result,
    };
    setSavedDiagnosisHistory((prev) => {
      const filtered = prev.filter(
        (item) => item.id !== newItem.id && item.title !== newItem.title
      );
      return [newItem, ...filtered].slice(0, 12);
    });
  };

  // =========================================================================
  // PAGE: UNDERSTAND REPORT STATE
  // =========================================================================
  const [selectedSampleReportId, setSelectedSampleReportId] = useState<string>(
    SAMPLE_CLINICAL_REPORTS[2].id
  );
  const [activeSavedReportId, setActiveSavedReportId] = useState<string>(
    INITIAL_SAVED_REPORT_HISTORY[0].id
  );
  const [reportText, setReportText] = useState<string>(
    SAMPLE_CLINICAL_REPORTS[2].rawReportText
  );
  const [uploadedFile, setUploadedFile] = useState<{
    name: string;
    mimeType: string;
    base64: string;
  } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isAnalyzingReport, setIsAnalyzingReport] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);
  const [reportResult, setReportResult] = useState<ReportAnalysisResult>(
    PRESET_REPORT_ANALYSES[SAMPLE_CLINICAL_REPORTS[2].id]
  );
  const [showPasteBox, setShowPasteBox] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // =========================================================================
  // PAGE: TREATMENT MATCH (DIAGNOSIS) STATE
  // =========================================================================
  const [selectedCaseId, setSelectedCaseId] = useState<string>(
    SAMPLE_DIAGNOSTIC_CASES[2].id
  );
  const [activeSavedDiagnosisId, setActiveSavedDiagnosisId] = useState<string>(
    INITIAL_SAVED_DIAGNOSIS_HISTORY[0].id
  );
  const [presentingSymptoms, setPresentingSymptoms] = useState<string>(
    SAMPLE_DIAGNOSTIC_CASES[2].presentingSymptoms
  );
  const [biomarkersAndLabs, setBiomarkersAndLabs] = useState<string>(
    SAMPLE_DIAGNOSTIC_CASES[2].biomarkersAndLabs
  );
  const [genomicProfile, setGenomicProfile] = useState<string>(
    SAMPLE_DIAGNOSTIC_CASES[2].genomicProfile
  );
  const [isDiagnosing, setIsDiagnosing] = useState(false);
  const [diagnosisResult, setDiagnosisResult] = useState<DiagnosisSynthesisResult>(
    PRESET_DIAGNOSIS_SYNTHESES[SAMPLE_DIAGNOSTIC_CASES[2].id]
  );
  const [showCustomDiagnosisInput, setShowCustomDiagnosisInput] = useState<boolean>(false);

  // =========================================================================
  // PAGE: DAILY CARE HELPER STATE
  // =========================================================================
  const [dailyCareMode, setDailyCareMode] = useState<'safety' | 'symptom' | 'copay'>(
    'safety'
  );
  const [selectedOncologyDrug, setSelectedOncologyDrug] = useState<string>(
    ONCOLOGY_DRUG_LIST[0]
  );
  const [selectedCoMedOrGene, setSelectedCoMedOrGene] = useState<string>(
    CO_MED_OR_GENE_LIST[6]
  );
  const [interactionResult, setInteractionResult] = useState<DrugInteractionResult>(
    LookupInstantInteraction(ONCOLOGY_DRUG_LIST[0], CO_MED_OR_GENE_LIST[6])
  );
  const [selectedSymptomId, setSelectedSymptomId] = useState<string>(
    SYMPTOM_TRIAGE_ITEMS[3].id
  );

  // =========================================================================
  // PAGE: DIAGNOSIS AI WORKING (LLM-STYLE ENGINE + FULL DATASET EXPLORER)
  // =========================================================================
  const [llmMessages, setLlmMessages] = useState<LLMChatMessage[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_LLM_CHAT);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // fallback
    }
    const starter = STARTER_LLM_DIAGNOSIS_PROMPTS[0];
    return [
      {
        id: 'msg-welcome-user',
        role: 'user',
        timestamp: 'Just now',
        content: starter.fullPrompt,
      },
      {
        id: 'msg-welcome-ai',
        role: 'assistant',
        timestamp: 'Just now',
        content: starter.instantResponse,
        datasetBadges: starter.datasetBadges,
        structuredMetrics: starter.structuredMetrics,
      },
    ];
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_LLM_CHAT, JSON.stringify(llmMessages));
    } catch {
      // ignore quota error
    }
  }, [llmMessages]);

  const [llmInputPrompt, setLlmInputPrompt] = useState<string>('');
  const [isLlmThinking, setIsLlmThinking] = useState<boolean>(false);
  const [activeDatasetTab, setActiveDatasetTab] = useState<
    'monographs' | 'drugs' | 'genomics'
  >('monographs');
  const [datasetSearchQuery, setDatasetSearchQuery] = useState<string>('');
  const [selectedDatasetEntity, setSelectedDatasetEntity] = useState<OncologyEntity>(
    GLOBAL_ONCOLOGY_KNOWLEDGE_BASE[0]
  );
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Gentle 4-second breathing cycle timer
  useEffect(() => {
    if (!isBreathingActive) return;
    const phases: ('Breathe In Gently...' | 'Hold Softly...' | 'Let Go Slowly...')[] = [
      'Breathe In Gently...',
      'Hold Softly...',
      'Let Go Slowly...',
    ];
    let idx = 0;
    const interval = setInterval(() => {
      idx = (idx + 1) % phases.length;
      setBreathPhase(phases[idx]);
    }, 3600);
    return () => clearInterval(interval);
  }, [isBreathingActive]);

  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const toggleReadAloud = (textToSpeak: string) => {
    if (!('speechSynthesis' in window)) return;
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const cleanText = textToSpeak.replace(/[#*`-]/g, ' ');
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.rate = 0.92;
    utterance.pitch = 1.0;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleCopySummary = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 2200);
  };

  // =========================================================================
  // REPORT HANDLERS + LOCAL STORAGE TRACKING
  // =========================================================================
  const handleSelectSampleReport = (sample: SampleClinicalReport) => {
    setSelectedSampleReportId(sample.id);
    setReportText(sample.rawReportText);
    setUploadedFile(null);
    setReportError(null);
    const analysis = PRESET_REPORT_ANALYSES[sample.id];
    if (analysis) {
      setReportResult(analysis);
      const historyId = `hist-sample-${sample.id}`;
      setActiveSavedReportId(historyId);
      recordReportInLocalStorage(
        sample.title,
        sample.documentType,
        sample.rawReportText,
        analysis,
        historyId
      );
    }
  };

  const handleRevisitSavedReport = (item: StoredReportLookupItem) => {
    setActiveSavedReportId(item.id);
    setSelectedSampleReportId('');
    setUploadedFile(null);
    setReportError(null);
    setReportText(item.rawReportText);
    setReportResult(item.result);
  };

  const handleDeleteSavedReport = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSavedReportHistory((prev) => prev.filter((item) => item.id !== id));
  };

  const handleFileProcess = (file: File) => {
    setReportError(null);
    setSelectedSampleReportId('');
    if (
      file.type === 'text/plain' ||
      file.name.endsWith('.txt') ||
      file.name.endsWith('.md')
    ) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const content = e.target?.result as string;
        setReportText(content);
        setUploadedFile({ name: file.name, mimeType: 'text/plain', base64: '' });
      };
      reader.readAsText(file);
    } else {
      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUrl = e.target?.result as string;
        const base64 = dataUrl.split(',')[1] || '';
        setUploadedFile({
          name: file.name,
          mimeType: file.type || 'application/pdf',
          base64,
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileProcess(e.dataTransfer.files[0]);
    }
  };

  const handleAnalyzeReport = async () => {
    if (!reportText.trim() && !uploadedFile?.base64) {
      setReportError('Please drop a report file or paste your text first.');
      return;
    }
    setIsAnalyzingReport(true);
    setReportError(null);
    try {
      const response = await fetch('/api/analyze-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reportText,
          fileData: uploadedFile?.base64 ? uploadedFile : undefined,
          clarityMode: 'calm',
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not translate right now.');
      }
      setReportResult(data);
      setShowPasteBox(false);

      const newId = `custom-report-${Date.now()}`;
      setActiveSavedReportId(newId);
      const reportTitle = uploadedFile?.name
        ? `Uploaded: ${uploadedFile.name}`
        : data.anatomicalAndStageBreakdown?.primarySiteAndCellType ||
          'Custom Clinical Report';
      recordReportInLocalStorage(
        reportTitle,
        uploadedFile ? 'Uploaded File' : 'Custom Pasted Report',
        reportText,
        data,
        newId
      );
    } catch (err: any) {
      setReportError(err.message || 'Please try again in a moment.');
    } finally {
      setIsAnalyzingReport(false);
    }
  };

  // =========================================================================
  // DIAGNOSIS HANDLERS + LOCAL STORAGE TRACKING
  // =========================================================================
  const handleSelectDiagnosticCase = (c: SampleDiagnosticCase) => {
    setSelectedCaseId(c.id);
    setPresentingSymptoms(c.presentingSymptoms);
    setBiomarkersAndLabs(c.biomarkersAndLabs);
    setGenomicProfile(c.genomicProfile);
    const synthesis = PRESET_DIAGNOSIS_SYNTHESES[c.id];
    if (synthesis) {
      setDiagnosisResult(synthesis);
      const historyId = `hist-diag-${c.id}`;
      setActiveSavedDiagnosisId(historyId);
      recordDiagnosisInLocalStorage(
        synthesis.primaryDiagnosis.diseaseEntity,
        c.genomicProfile.slice(0, 56),
        c.presentingSymptoms,
        c.biomarkersAndLabs,
        c.genomicProfile,
        synthesis,
        historyId
      );
    }
  };

  const handleRevisitSavedDiagnosis = (item: StoredDiagnosisHistoryItem) => {
    setActiveSavedDiagnosisId(item.id);
    setSelectedCaseId('');
    setPresentingSymptoms(item.presentingSymptoms);
    setBiomarkersAndLabs(item.biomarkersAndLabs);
    setGenomicProfile(item.genomicProfile);
    setDiagnosisResult(item.result);
  };

  const handleDeleteSavedDiagnosis = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSavedDiagnosisHistory((prev) => prev.filter((item) => item.id !== id));
  };

  const handleRunDiagnosis = async () => {
    setIsDiagnosing(true);
    try {
      const response = await fetch('/api/diagnose-case', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          presentingSymptoms,
          biomarkersAndLabs,
          genomicProfile,
        }),
      });
      const data = await response.json();
      if (response.ok && data.primaryDiagnosis) {
        setDiagnosisResult(data);
        setShowCustomDiagnosisInput(false);
        const newId = `custom-diag-${Date.now()}`;
        setActiveSavedDiagnosisId(newId);
        recordDiagnosisInLocalStorage(
          data.primaryDiagnosis.diseaseEntity,
          genomicProfile || biomarkersAndLabs || 'Custom Clinical Presentation',
          presentingSymptoms,
          biomarkersAndLabs,
          genomicProfile,
          data,
          newId
        );
      }
    } finally {
      setIsDiagnosing(false);
    }
  };

  // =========================================================================
  // LLM-STYLE "DIAGNOSIS AI WORKING" HANDLERS
  // =========================================================================
  const handleSelectStarterLLMPrompt = (starter: StarterLLMPrompt) => {
    const userMsg: LLMChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      timestamp: formatTimeNow(),
      content: starter.fullPrompt,
    };
    const aiMsg: LLMChatMessage = {
      id: `ai-${Date.now() + 1}`,
      role: 'assistant',
      timestamp: formatTimeNow(),
      content: starter.instantResponse,
      datasetBadges: starter.datasetBadges,
      structuredMetrics: starter.structuredMetrics,
    };
    setLlmMessages((prev) => [...prev, userMsg, aiMsg]);
    setTimeout(() => {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  const handleLoadEntityIntoLLM = (entity: OncologyEntity) => {
    setSelectedDatasetEntity(entity);
    const firstRegimen = entity.firstLineRegimens[0];
    const topDrivers = entity.driverMutations
      .map((d) => `${d.gene} (${d.variant})`)
      .join(', ');
    const userMsg: LLMChatMessage = {
      id: `user-ent-${Date.now()}`,
      role: 'user',
      timestamp: formatTimeNow(),
      content: `Synthesize complete WHO/ICD-11 diagnostic criteria, genomic drivers, and first-line through salvage pharmacotherapy protocols for: ${entity.name} (${entity.icd11Code}).`,
    };
    const aiMsg: LLMChatMessage = {
      id: `ai-ent-${Date.now() + 1}`,
      role: 'assistant',
      timestamp: formatTimeNow(),
      datasetBadges: [
        `${entity.system} · ICD-11: ${entity.icd11Code}`,
        `WHO 5th Ed. Histology`,
        `NCCN / ESMO Tier 1A`,
      ],
      structuredMetrics: [
        { label: 'Disease Entity', value: entity.name },
        { label: 'Key Molecular Drivers', value: topDrivers || 'Multi-pathway' },
        {
          label: 'Primary 1st-Line Regimen',
          value: firstRegimen ? firstRegimen.regimenName : 'Standard Protocol',
        },
        {
          label: 'Benchmark Outcome',
          value: firstRegimen
            ? `${firstRegimen.medianPFS} · ORR: ${firstRegimen.objectiveResponseRate}`
            : 'High clinical activity',
        },
      ],
      content: `### ${entity.name} (${entity.icd11Code})
**Histopathology & Immunophenotype:** ${entity.histology}
**Staging Framework:** ${entity.stagingSummary}

### Molecular Drivers & Actionability
${entity.driverMutations
  .map(
    (d) =>
      `- **${d.gene} — ${d.variant}** (${d.prevalence}): Activates *${d.pathway}*. Actionability: **${d.actionabilityTier}**.`
  )
  .join('\n')}

### Precision First-Line Pharmacotherapy Protocols
${entity.firstLineRegimens
  .map(
    (r) =>
      `- **${r.regimenName}** (*${r.indicationCriteria}*)\n  - **Dosing Schedule:** ${r.dosingSchedule}\n  - **Mechanism:** ${r.mechanismOfAction}\n  - **Outcomes:** ${r.medianPFS} | Objective Response Rate: ${r.objectiveResponseRate}\n  - **Pharmacogenomic & Toxicity Watch:** ${r.pharmacogenomicWatch}`
  )
  .join('\n\n')}`,
    };
    setLlmMessages((prev) => [...prev, userMsg, aiMsg]);
    setTimeout(() => {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  const handleSubmitCustomLLMPrompt = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = llmInputPrompt.trim();
    if (!trimmed || isLlmThinking) return;

    const userMsg: LLMChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      timestamp: formatTimeNow(),
      content: trimmed,
    };
    setLlmMessages((prev) => [...prev, userMsg]);
    setLlmInputPrompt('');
    setIsLlmThinking(true);

    try {
      const response = await fetch('/api/query-global-corpus', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: trimmed }),
      });
      const data = await response.json();
      const aiMsg: LLMChatMessage = {
        id: `ai-${Date.now() + 1}`,
        role: 'assistant',
        timestamp: formatTimeNow(),
        content:
          data.answer ||
          'Diagnostic synthesis completed from the Global Oncology Knowledge Corpus.',
        datasetBadges: [
          'World Oncology Corpus (1,140+ Histologies)',
          'TCGA / COSMIC / OncoKB',
          'Live Biomedical Grounding',
        ],
        sources: data.sources || [],
      };
      setLlmMessages((prev) => [...prev, aiMsg]);
    } catch (err: any) {
      const fallbackMsg: LLMChatMessage = {
        id: `ai-err-${Date.now()}`,
        role: 'assistant',
        timestamp: formatTimeNow(),
        content: `Unable to reach live server right now (${err?.message || 'network error'}). You can still inspect all 14+ WHO Organ Monographs, CPIC Pharmacogenomic Rules, and Starter Clinical Prompts instantaneously.`,
      };
      setLlmMessages((prev) => [...prev, fallbackMsg]);
    } finally {
      setIsLlmThinking(false);
      setTimeout(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    }
  };

  const handlePickInteractionPair = (drug: string, coMed: string) => {
    setSelectedOncologyDrug(drug);
    setSelectedCoMedOrGene(coMed);
    setInteractionResult(LookupInstantInteraction(drug, coMed));
  };

  const activeMentalCard =
    MENTAL_HEALTH_CARDS.find((c) => c.id === selectedMentalCardId) ||
    MENTAL_HEALTH_CARDS[0];

  const activeSymptom =
    SYMPTOM_TRIAGE_ITEMS.find((s) => s.id === selectedSymptomId) ||
    SYMPTOM_TRIAGE_ITEMS[3];

  const filteredMonographs = GLOBAL_ONCOLOGY_KNOWLEDGE_BASE.filter((m) => {
    if (!datasetSearchQuery.trim()) return true;
    const q = datasetSearchQuery.toLowerCase();
    return (
      m.name.toLowerCase().includes(q) ||
      m.system.toLowerCase().includes(q) ||
      m.icd11Code.toLowerCase().includes(q) ||
      m.histology.toLowerCase().includes(q) ||
      m.driverMutations.some(
        (d) => d.gene.toLowerCase().includes(q) || d.variant.toLowerCase().includes(q)
      )
    );
  });

  const filteredDrugs = PAN_CANCER_PHARMACOTHERAPY_INDEX.filter((d) => {
    if (!datasetSearchQuery.trim()) return true;
    const q = datasetSearchQuery.toLowerCase();
    return (
      d.agentName.toLowerCase().includes(q) ||
      d.drugClass.toLowerCase().includes(q) ||
      d.molecularTargets.some((t) => t.toLowerCase().includes(q))
    );
  });

  const filteredGenomics = PAN_CANCER_GENOMIC_HALLMARKS.filter((g) => {
    if (!datasetSearchQuery.trim()) return true;
    const q = datasetSearchQuery.toLowerCase();
    return (
      g.geneOrSignature.toLowerCase().includes(q) ||
      g.functionalCategory.toLowerCase().includes(q) ||
      g.canonicalVariants.some((v) => v.toLowerCase().includes(q))
    );
  });

  return (
    <div className="min-h-screen bg-white text-[#111827] flex flex-col overflow-x-hidden">
      {/* ===================================================================== */}
      {/* TOP BAR CONTRACT: Multi-Page Navigation Links                         */}
      {/* ===================================================================== */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-100 px-6 lg:px-16 py-4 flex items-center justify-between gap-6">
        {/* Zone 1: Brand Wordmark (Navigates to Home Dashboard) */}
        <button
          onClick={() => navigateToPage('home')}
          className="text-2xl font-display font-extrabold tracking-tight text-slate-950 whitespace-nowrap shrink-0 cursor-pointer"
        >
          cura<span className="text-[#2563EB]">.</span>
        </button>

        {/* Zone 2: Separate Page Links + Diagnosis AI Working */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-slate-600">
          <button
            onClick={() => navigateToPage('report')}
            className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              currentPage === 'report'
                ? 'text-slate-950 underline underline-offset-8 decoration-[#2563EB] decoration-2'
                : 'hover:text-slate-950'
            }`}
          >
            Understand Report
          </button>
          <button
            onClick={() => navigateToPage('calm')}
            className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              currentPage === 'calm'
                ? 'text-slate-950 underline underline-offset-8 decoration-[#2563EB] decoration-2'
                : 'hover:text-slate-950'
            }`}
          >
            Calm & Breathe
          </button>
          <button
            onClick={() => navigateToPage('diagnosis')}
            className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              currentPage === 'diagnosis'
                ? 'text-slate-950 underline underline-offset-8 decoration-[#2563EB] decoration-2'
                : 'hover:text-slate-950'
            }`}
          >
            Treatment Match
          </button>
          <button
            onClick={() => navigateToPage('daily-care')}
            className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              currentPage === 'daily-care'
                ? 'text-slate-950 underline underline-offset-8 decoration-[#2563EB] decoration-2'
                : 'hover:text-slate-950'
            }`}
          >
            Daily Care Helper
          </button>
          <button
            onClick={() => navigateToPage('diagnosis-ai-working')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold transition-all whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
              currentPage === 'diagnosis-ai-working'
                ? 'bg-[#2563EB] text-white shadow-md shadow-blue-600/20'
                : 'bg-blue-50 text-[#2563EB] hover:bg-blue-100'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Diagnosis AI Working</span>
          </button>
        </nav>

        {/* Zone 3: Primary Action Button */}
        <div className="flex items-center gap-2 shrink-0">
          {currentPage !== 'home' && (
            <button
              onClick={() => navigateToPage('home')}
              className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-950 bg-slate-100 hover:bg-slate-200 rounded-full transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Home</span>
            </button>
          )}
          <button
            onClick={() => navigateToPage('calm')}
            className="px-5 py-2 text-xs font-bold text-slate-950 bg-white border-2 border-slate-900 rounded-full hover:bg-slate-950 hover:text-white transition-all cursor-pointer whitespace-nowrap shrink-0"
          >
            Take a Breath
          </button>
        </div>
      </header>

      {/* Mobile Navigation Bar for Small Screens */}
      <div className="md:hidden flex items-center gap-2 overflow-x-auto px-6 py-2.5 border-b border-slate-100 bg-slate-50/60">
        {[
          { id: 'home' as PageRoute, label: 'Home' },
          { id: 'report' as PageRoute, label: 'Understand Report' },
          { id: 'calm' as PageRoute, label: 'Calm & Breathe' },
          { id: 'diagnosis' as PageRoute, label: 'Treatment Match' },
          { id: 'daily-care' as PageRoute, label: 'Daily Care' },
          { id: 'diagnosis-ai-working' as PageRoute, label: 'Diagnosis AI Working' },
        ].map((nav) => (
          <button
            key={nav.id}
            onClick={() => navigateToPage(nav.id)}
            className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
              currentPage === nav.id
                ? 'bg-[#2563EB] text-white'
                : 'bg-white text-slate-700 border border-slate-200'
            }`}
          >
            {nav.label}
          </button>
        ))}
      </div>

      {/* ===================================================================== */}
      {/* PAGE 1: HOME DASHBOARD (Hero + Dedicated Page Launch Cards ONLY)      */}
      {/* ===================================================================== */}
      {currentPage === 'home' && (
        <div className="flex-1">
          {/* Hero Section Matching Attached Reference Screenshot */}
          <section className="relative bg-white pt-10 pb-14 lg:pt-14 lg:pb-20 px-6 lg:px-16 max-w-[1360px] w-full mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
              {/* Left Column */}
              <div className="lg:col-span-6 space-y-6 relative z-10">
                <p className="text-xs font-bold tracking-widest uppercase text-[#E11D48]">
                  GENTLE CANCER COMPANION
                </p>

                <div className="relative inline-block">
                  <div
                    aria-hidden="true"
                    className="w-24 h-24 sm:w-32 sm:h-32 rounded-full bg-gradient-to-br from-[#FF5E4D] via-[#FF7E47] to-[#FFB84D] absolute -right-2 sm:right-6 top-8 sm:top-10 -z-10 opacity-95"
                  />
                  <h1
                    className="text-5xl sm:text-6xl lg:text-[4.1rem] font-display font-extrabold text-slate-950 tracking-tight leading-[1.06]"
                    style={{ textWrap: 'balance' }}
                  >
                    Take a breath. We’ll explain everything in cura.
                  </h1>
                </div>

                <p className="text-base sm:text-lg text-slate-500 leading-relaxed max-w-md">
                  No scary medical jargon. No walls of text. Just calm, plain-English
                  answers and gentle support for you and your family.
                </p>

                {/* Primary Actions Redirecting to Separate Dedicated Pages */}
                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <button
                    onClick={() => navigateToPage('report')}
                    className="px-8 py-4 rounded-full bg-[#18181B] text-white text-sm font-bold hover:bg-[#2563EB] transition-colors cursor-pointer shadow-lg shadow-slate-900/10 whitespace-nowrap shrink-0"
                  >
                    Translate My Report
                  </button>

                  <button
                    onClick={() => navigateToPage('calm')}
                    className="px-6 py-4 rounded-full bg-blue-50 text-[#2563EB] text-sm font-bold hover:bg-blue-100 transition-colors cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0"
                  >
                    <Heart className="w-4 h-4 fill-[#2563EB]" />
                    <span>I Feel Overwhelmed</span>
                  </button>
                </div>
              </div>

              {/* Right Column: Diagonal Ribbons + Soothing Preview Card & Detail Slider */}
              <div className="lg:col-span-6 relative min-h-[390px] sm:min-h-[430px] flex items-center justify-center">
                <div className="absolute inset-0 overflow-hidden rounded-3xl pointer-events-none">
                  <svg
                    viewBox="0 0 600 520"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="w-full h-full object-cover"
                  >
                    <rect
                      x="260"
                      y="-40"
                      width="240"
                      height="620"
                      rx="48"
                      transform="rotate(28 260 -40)"
                      fill="#8CE0F5"
                    />
                    <rect
                      x="150"
                      y="190"
                      width="220"
                      height="480"
                      rx="44"
                      transform="rotate(28 150 190)"
                      fill="#1751F0"
                    />
                    <rect
                      x="410"
                      y="140"
                      width="240"
                      height="500"
                      rx="48"
                      transform="rotate(28 410 140)"
                      fill="#6EE7B7"
                    />
                    <circle cx="155" cy="435" r="8" fill="#FFFFFF" />
                    <circle cx="290" cy="495" r="44" fill="#FFFFFF" />
                  </svg>
                </div>

                {/* Central Soothing Preview Card */}
                <div className="relative z-10 w-full max-w-md bg-white/95 backdrop-blur-md rounded-3xl p-7 shadow-2xl shadow-blue-950/15 border border-slate-100 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
                      GOOD NEWS FIRST
                    </span>
                    <button
                      onClick={() => toggleReadAloud(reportResult.headlineSummary)}
                      className="px-3.5 py-1.5 rounded-full bg-blue-50 text-[#2563EB] text-xs font-bold hover:bg-blue-100 transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      {isSpeaking ? (
                        <VolumeX className="w-3.5 h-3.5" />
                      ) : (
                        <Volume2 className="w-3.5 h-3.5" />
                      )}
                      <span>{isSpeaking ? 'Stop Voice' : 'Read to Me'}</span>
                    </button>
                  </div>

                  <p className="text-lg font-display font-bold text-slate-900 leading-snug">
                    “{reportResult.headlineSummary}”
                  </p>

                  <div className="flex items-center justify-between pt-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {SAMPLE_CLINICAL_REPORTS.map((s, idx) => {
                        const labels = ['Lung Report', 'Breast Report', 'Colon Report'];
                        return (
                          <button
                            key={s.id}
                            onClick={() => handleSelectSampleReport(s)}
                            className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                              selectedSampleReportId === s.id
                                ? 'bg-[#2563EB] text-white'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            {labels[idx]}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Floating Bottom-Left Simplicity Slider Card */}
                <div className="bg-white rounded-3xl px-6 py-4 shadow-2xl shadow-slate-950/15 border border-slate-100 absolute -bottom-5 left-2 sm:left-4 z-20 w-[300px] sm:w-[320px]">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-xs font-bold text-slate-900">
                      How much detail do you want?
                    </span>
                    <span className="text-xs font-bold text-[#2563EB] whitespace-nowrap shrink-0">
                      {simplicityLevel === 1
                        ? 'Ultra-Gentle'
                        : simplicityLevel === 2
                        ? 'Simple'
                        : 'Full View'}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={3}
                    step={1}
                    value={simplicityLevel}
                    onChange={(e) => setSimplicityLevel(Number(e.target.value))}
                    aria-label="Detail level"
                    className="w-full accent-[#E11D48] cursor-pointer h-2 bg-gradient-to-r from-[#2563EB] via-[#A855F7] to-[#EC4899] rounded-lg"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Dedicated Page Launch Directory (Clicking any card opens its own separate page) */}
          <section className="max-w-[1360px] w-full mx-auto px-6 lg:px-16 pb-16 pt-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-[#2563EB]">
                  ORGANIZED DEDICATED SPACES
                </span>
                <h2 className="text-2xl sm:text-3xl font-display font-extrabold text-slate-950 mt-1">
                  Open any tool in its own dedicated page
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-slate-500">
                Your recent report lookups and diagnosis history are automatically saved in
                your browser.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              {[
                {
                  page: 'report' as PageRoute,
                  badge: `${savedReportHistory.length} Saved Lookups`,
                  title: 'Understand Report',
                  desc: 'Drop or choose any pathology or biopsy report for a calm, plain-English breakdown.',
                  icon: FileText,
                  accent: 'bg-blue-50 text-[#2563EB]',
                },
                {
                  page: 'calm' as PageRoute,
                  badge: '4-Sec Guided Breath',
                  title: 'Calm & Breathe',
                  desc: 'Ease scanxiety, late-night worry, and treatment fatigue with guided breathing and voice comfort.',
                  icon: Heart,
                  accent: 'bg-rose-50 text-[#E11D48]',
                },
                {
                  page: 'diagnosis' as PageRoute,
                  badge: `${savedDiagnosisHistory.length} Saved Analyses`,
                  title: 'Treatment Match',
                  desc: 'Match symptoms and biomarkers to gentle, targeted pills and revisit past lookups.',
                  icon: Activity,
                  accent: 'bg-emerald-50 text-emerald-600',
                },
                {
                  page: 'daily-care' as PageRoute,
                  badge: 'Meds · Relief · $0 Copay',
                  title: 'Daily Care Helper',
                  desc: 'Check food & pill safety interactions, ease side effects at home, and find $0 copay grants.',
                  icon: ShieldCheck,
                  accent: 'bg-purple-50 text-purple-600',
                },
                {
                  page: 'diagnosis-ai-working' as PageRoute,
                  badge: 'LLM + 100% Datasets',
                  title: 'Diagnosis AI Working',
                  desc: 'Full LLM-style oncology diagnostic engine connected to 1,140+ WHO histologies & 28.4M+ variants.',
                  icon: Bot,
                  accent: 'bg-slate-950 text-[#6EE7B7]',
                },
              ].map((card) => {
                const Icon = card.icon;
                return (
                  <button
                    key={card.page}
                    onClick={() => navigateToPage(card.page)}
                    className="group text-left rounded-3xl bg-slate-50 hover:bg-slate-950 hover:text-white p-6 transition-all cursor-pointer flex flex-col justify-between gap-5 border border-slate-100 shadow-2xs hover:shadow-xl"
                  >
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <div
                          className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${card.accent}`}
                        >
                          <Icon className="w-5 h-5" />
                        </div>
                        <span className="px-2.5 py-1 rounded-full bg-white text-slate-700 text-[11px] font-bold">
                          {card.badge}
                        </span>
                      </div>
                      <div className="space-y-1.5">
                        <h3 className="text-lg font-display font-extrabold">
                          {card.title}
                        </h3>
                        <p className="text-xs text-slate-500 group-hover:text-slate-300 leading-relaxed">
                          {card.desc}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#2563EB] group-hover:text-[#6EE7B7]">
                      <span>Open Dedicated Page</span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* ===================================================================== */}
      {/* PAGE 2: UNDERSTAND REPORT (Standalone Page + LocalStorage History)    */}
      {/* ===================================================================== */}
      {currentPage === 'report' && (
        <main className="flex-1 max-w-[1320px] w-full mx-auto px-6 lg:px-16 py-10 space-y-8">
          {/* Dedicated Page Header */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-6">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#2563EB]">
                <FileText className="w-4 h-4" />
                <span>DEDICATED REPORT TRANSLATOR PAGE</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-display font-extrabold text-slate-950 mt-1">
                Understand Your Clinical Report
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                Every report you view or upload is saved locally in your browser so you
                can revisit it anytime without re-uploading.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="px-4 py-2 rounded-2xl bg-slate-50 text-xs font-bold text-slate-700 flex items-center gap-2">
                <span>Detail Level:</span>
                {[
                  { level: 1, label: 'Ultra-Gentle' },
                  { level: 2, label: 'Simple' },
                  { level: 3, label: 'Full View' },
                ].map((opt) => (
                  <button
                    key={opt.level}
                    onClick={() => setSimplicityLevel(opt.level)}
                    className={`px-2.5 py-1 rounded-lg cursor-pointer transition-colors ${
                      simplicityLevel === opt.level
                        ? 'bg-[#2563EB] text-white'
                        : 'hover:bg-slate-200 text-slate-600'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: Upload / Examples + LocalStorage Recent Report Lookups */}
            <div className="lg:col-span-4 space-y-6">
              {/* Upload / Sample Card */}
              <div className="space-y-5 bg-slate-50 p-6 rounded-3xl">
                <div className="space-y-1">
                  <h2 className="text-lg font-display font-bold text-slate-950">
                    Choose or Drop a Report
                  </h2>
                  <p className="text-xs text-slate-500">
                    Tap an example below, or upload a photo/PDF of your report.
                  </p>
                </div>

                {/* 3 Friendly Example Buttons */}
                <div className="space-y-2">
                  {[
                    { sample: SAMPLE_CLINICAL_REPORTS[0], label: 'Lung Biopsy Example' },
                    { sample: SAMPLE_CLINICAL_REPORTS[1], label: 'Breast Biopsy Example' },
                    {
                      sample: SAMPLE_CLINICAL_REPORTS[2],
                      label: 'Colon Post-Surgery Example',
                    },
                  ].map(({ sample, label }) => {
                    const isSelected =
                      selectedSampleReportId === sample.id && !uploadedFile;
                    return (
                      <button
                        key={sample.id}
                        onClick={() => handleSelectSampleReport(sample)}
                        className={`w-full text-left px-4 py-3.5 rounded-2xl text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center justify-between ${
                          isSelected
                            ? 'bg-[#2563EB] text-white shadow-md shadow-blue-600/20'
                            : 'bg-white hover:bg-blue-50 text-slate-800'
                        }`}
                      >
                        <span>{label}</span>
                        <ArrowRight className="w-4 h-4 shrink-0" />
                      </button>
                    );
                  })}
                </div>

                {/* Drop Box */}
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`cursor-pointer rounded-2xl p-5 text-center transition-all border-2 border-dashed ${
                    isDragging
                      ? 'border-[#2563EB] bg-blue-50'
                      : uploadedFile
                      ? 'border-emerald-500 bg-emerald-50'
                      : 'border-slate-300 hover:border-[#2563EB] bg-white'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".txt,.md,.pdf,image/png,image/jpeg,image/webp"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        handleFileProcess(e.target.files[0]);
                      }
                    }}
                    className="hidden"
                  />
                  <Upload className="w-6 h-6 text-[#2563EB] mx-auto mb-2" />
                  <p className="text-xs sm:text-sm font-bold text-slate-900">
                    {uploadedFile
                      ? `Loaded: ${uploadedFile.name}`
                      : 'Upload Photo or PDF of Report'}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Automatically saves to your browser history
                  </p>
                </div>

                {/* Optional Paste Text Toggle */}
                <div className="pt-1">
                  <button
                    onClick={() => setShowPasteBox(!showPasteBox)}
                    className="text-xs font-bold text-[#2563EB] hover:underline cursor-pointer"
                  >
                    {showPasteBox ? 'Hide text box' : 'Or paste report text manually'}
                  </button>

                  {showPasteBox && (
                    <div className="mt-3 space-y-3">
                      <textarea
                        rows={4}
                        value={reportText}
                        onChange={(e) => {
                          setReportText(e.target.value);
                          setSelectedSampleReportId('');
                        }}
                        placeholder="Paste sentences from your report here..."
                        className="w-full rounded-2xl bg-white border border-slate-200 p-3 text-xs text-slate-800 focus:outline-none focus:border-[#2563EB]"
                      />
                    </div>
                  )}
                </div>

                {(uploadedFile || showPasteBox) && (
                  <button
                    onClick={handleAnalyzeReport}
                    disabled={isAnalyzingReport}
                    className="w-full py-3.5 px-5 rounded-full bg-[#18181B] hover:bg-[#2563EB] text-white text-xs sm:text-sm font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>
                      {isAnalyzingReport
                        ? 'Translating & Saving...'
                        : 'Explain & Save Report Now'}
                    </span>
                  </button>
                )}

                {reportError && (
                  <p className="text-xs text-rose-600 font-semibold">{reportError}</p>
                )}
              </div>

              {/* =============================================================== */}
              {/* LOCAL STORAGE PANEL: RECENT REPORT LOOKUPS                      */}
              {/* =============================================================== */}
              <div className="rounded-3xl bg-slate-50 p-6 space-y-4 border border-slate-100">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <History className="w-4 h-4 text-[#2563EB]" />
                    <h3 className="text-sm font-display font-extrabold text-slate-950">
                      Recent Report Lookups ({savedReportHistory.length})
                    </h3>
                  </div>
                  <button
                    onClick={() => setSavedReportHistory(INITIAL_SAVED_REPORT_HISTORY)}
                    title="Reset saved history"
                    className="text-[11px] font-bold text-slate-400 hover:text-slate-700 flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset</span>
                  </button>
                </div>

                <p className="text-xs text-slate-500">
                  Saved in <code className="font-mono-data">localStorage</code>. Tap any
                  previous report to revisit immediately without re-uploading:
                </p>

                <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
                  {savedReportHistory.map((item) => {
                    const isCurrent = activeSavedReportId === item.id;
                    return (
                      <div
                        key={item.id}
                        onClick={() => handleRevisitSavedReport(item)}
                        className={`group p-3.5 rounded-2xl transition-all cursor-pointer flex items-start justify-between gap-3 ${
                          isCurrent
                            ? 'bg-slate-950 text-white shadow-md'
                            : 'bg-white hover:bg-blue-50/70 text-slate-900'
                        }`}
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                                isCurrent
                                  ? 'bg-white/15 text-[#6EE7B7]'
                                  : 'bg-blue-50 text-[#2563EB]'
                              }`}
                            >
                              {item.sourceLabel}
                            </span>
                            <span
                              className={`text-[10px] flex items-center gap-1 ${
                                isCurrent ? 'text-slate-300' : 'text-slate-400'
                              }`}
                            >
                              <Clock className="w-2.5 h-2.5" />
                              {item.timestamp}
                            </span>
                          </div>
                          <div className="text-xs sm:text-sm font-bold truncate">
                            {item.title}
                          </div>
                          <p
                            className={`text-[11px] line-clamp-1 ${
                              isCurrent ? 'text-slate-300' : 'text-slate-500'
                            }`}
                          >
                            {item.result.headlineSummary}
                          </p>
                        </div>

                        {savedReportHistory.length > 1 && (
                          <button
                            onClick={(e) => handleDeleteSavedReport(item.id, e)}
                            title="Remove from history"
                            className={`p-1.5 rounded-lg opacity-70 hover:opacity-100 cursor-pointer shrink-0 ${
                              isCurrent
                                ? 'hover:bg-white/15 text-slate-300'
                                : 'hover:bg-slate-100 text-slate-400'
                            }`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Column: 3 Calm, Reassuring Cards */}
            <div className="lg:col-span-8 space-y-6">
              {/* Card 1: The Good News First */}
              <div className="rounded-3xl bg-gradient-to-br from-blue-50/80 via-white to-emerald-50/60 border border-blue-100 p-7 sm:p-9 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="px-3.5 py-1.5 rounded-full bg-emerald-100 text-emerald-900 text-xs font-extrabold">
                    1. THE GOOD NEWS IN YOUR REPORT
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() =>
                        toggleReadAloud(
                          `${reportResult.headlineSummary}. ${reportResult.calmNarrativeOverview}`
                        )
                      }
                      className="px-4 py-2 rounded-full bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-2 cursor-pointer shadow-sm"
                    >
                      {isSpeaking ? (
                        <VolumeX className="w-4 h-4" />
                      ) : (
                        <Volume2 className="w-4 h-4" />
                      )}
                      <span>{isSpeaking ? 'Stop Reading' : 'Read Out Loud to Me'}</span>
                    </button>

                    <button
                      onClick={() => handleCopySummary(reportResult.headlineSummary)}
                      className="px-3.5 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      {copiedSummary ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedSummary ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                </div>

                <h3 className="text-2xl sm:text-3xl font-display font-extrabold text-slate-950 leading-snug">
                  {reportResult.headlineSummary}
                </h3>

                <p className="text-base sm:text-lg text-slate-700 leading-relaxed">
                  {reportResult.calmNarrativeOverview}
                </p>
              </div>

              {/* Card 2 & Card 3 Side by Side */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="rounded-3xl bg-slate-50 p-6 sm:p-7 space-y-3">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#2563EB]">
                    2. TREATMENT MADE FOR YOU
                  </span>
                  {reportResult.biomarkerAndGenomicInsights[0] && (
                    <>
                      <h4 className="text-xl font-display font-bold text-slate-950">
                        {
                          reportResult.biomarkerAndGenomicInsights[0]
                            .matchedTargetedOrImmunotherapyOptions
                        }
                      </h4>
                      <p className="text-sm text-slate-600 leading-relaxed">
                        {reportResult.biomarkerAndGenomicInsights[0].plainExplanation}
                      </p>
                    </>
                  )}
                  <div className="pt-2 text-xs font-bold text-emerald-700">
                    ✓{' '}
                    {
                      reportResult.anatomicalAndStageBreakdown
                        .whatTheStageMeansForTreatment
                    }
                  </div>
                </div>

                <div className="rounded-3xl bg-slate-50 p-6 sm:p-7 space-y-3">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-purple-700">
                    3. TWO QUESTIONS FOR YOUR DOCTOR
                  </span>
                  <div className="space-y-3 pt-1">
                    {reportResult.questionsForOncologist.slice(0, 2).map((q, idx) => {
                      const isChecked = !!checkedQuestions[idx];
                      return (
                        <button
                          key={idx}
                          onClick={() =>
                            setCheckedQuestions((prev) => ({
                              ...prev,
                              [idx]: !prev[idx],
                            }))
                          }
                          className="w-full text-left p-3.5 rounded-2xl bg-white hover:bg-blue-50/40 transition-colors cursor-pointer flex items-start gap-3"
                        >
                          <CheckCircle2
                            className={`w-5 h-5 shrink-0 mt-0.5 ${
                              isChecked ? 'text-[#2563EB]' : 'text-slate-300'
                            }`}
                          />
                          <span className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">
                            “{q.question}”
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Word-by-Word Jargon Helper */}
              {simplicityLevel >= 2 && (
                <div className="rounded-3xl bg-slate-50 p-6 space-y-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Medical Words Translated
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {reportResult.lineByLineTranslations.slice(0, 2).map((line, i) => (
                      <div key={i} className="bg-white rounded-2xl p-4 space-y-1">
                        <div className="text-xs text-slate-400 font-mono-data">
                          “{line.originalMedicalPhrase}”
                        </div>
                        <div className="text-sm font-bold text-slate-900">
                          → {line.plainEnglishMeaning}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </main>
      )}

      {/* ===================================================================== */}
      {/* PAGE 3: CALM & BREATHE (Dedicated Emotional & Mental Health Sanctuary)*/}
      {/* ===================================================================== */}
      {currentPage === 'calm' && (
        <main className="flex-1 max-w-[1240px] w-full mx-auto px-6 lg:px-16 py-10 space-y-8">
          <div className="border-b border-slate-100 pb-6">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#E11D48]">
              <Heart className="w-4 h-4 fill-[#E11D48]" />
              <span>DEDICATED MENTAL HEALTH SANCTUARY PAGE</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-display font-extrabold text-slate-950 mt-1">
              Calm & Breathe Sanctuary
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              A quiet space away from medical numbers to steady your breathing and ease
              anxiety.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left Side: Interactive Guided Breathing Circle */}
            <div className="lg:col-span-5 rounded-3xl bg-gradient-to-b from-blue-50/70 to-emerald-50/70 p-8 text-center space-y-6 flex flex-col items-center justify-center min-h-[400px]">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#2563EB]">
                <Wind className="w-4 h-4" />
                <span>Guided 4-Second Calm Breathing</span>
              </div>

              <div className="relative flex items-center justify-center my-4">
                <div
                  className={`w-44 h-44 rounded-full bg-gradient-to-tr from-[#2563EB]/20 via-[#8CE0F5]/40 to-[#6EE7B7]/40 flex items-center justify-center transition-all duration-[3500ms] ease-in-out ${
                    breathPhase === 'Breathe In Gently...'
                      ? 'scale-115'
                      : breathPhase === 'Hold Softly...'
                      ? 'scale-110'
                      : 'scale-90'
                  }`}
                >
                  <div className="w-32 h-32 rounded-full bg-white shadow-lg flex items-center justify-center px-4">
                    <span className="text-sm font-display font-extrabold text-slate-900">
                      {breathPhase}
                    </span>
                  </div>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-slate-600 max-w-xs leading-relaxed">
                Follow the circle as it expands and softens. Three slow breaths lower
                cortisol and steady your heart rate.
              </p>

              <button
                onClick={() => setIsBreathingActive(!isBreathingActive)}
                className="px-5 py-2 rounded-full bg-white text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer shadow-2xs"
              >
                {isBreathingActive ? 'Pause Animation' : 'Resume Breathing Circle'}
              </button>
            </div>

            {/* Right Side: Emotional Relief Cards */}
            <div className="lg:col-span-7 space-y-5">
              <div>
                <h2 className="text-2xl font-display font-extrabold text-slate-950">
                  How are you feeling right now?
                </h2>
                <p className="text-sm text-slate-500 mt-0.5">
                  Tap what matches your heart today for a calm reminder.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {MENTAL_HEALTH_CARDS.map((card) => {
                  const isSelected = selectedMentalCardId === card.id;
                  return (
                    <button
                      key={card.id}
                      onClick={() => setSelectedMentalCardId(card.id)}
                      className={`p-4 rounded-2xl text-left text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center justify-between gap-2 ${
                        isSelected
                          ? 'bg-slate-950 text-white shadow-md'
                          : 'bg-slate-50 hover:bg-slate-100 text-slate-800'
                      }`}
                    >
                      <span>{card.feelingLabel}</span>
                      <Heart
                        className={`w-4 h-4 shrink-0 ${
                          isSelected
                            ? 'text-[#FF5E4D] fill-[#FF5E4D]'
                            : 'text-slate-300'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              <div className="rounded-3xl bg-slate-50 p-7 sm:p-8 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#E11D48]">
                    A Gentle Reminder For You
                  </span>
                  <button
                    onClick={() =>
                      toggleReadAloud(
                        `${activeMentalCard.shortTitle}. ${activeMentalCard.comfortMessage}`
                      )
                    }
                    className="px-4 py-1.5 rounded-full bg-white text-xs font-bold text-[#2563EB] flex items-center gap-1.5 cursor-pointer shadow-2xs"
                  >
                    {isSpeaking ? (
                      <VolumeX className="w-3.5 h-3.5" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5" />
                    )}
                    <span>{isSpeaking ? 'Stop Voice' : 'Read Softly'}</span>
                  </button>
                </div>

                <h3 className="text-xl sm:text-2xl font-display font-extrabold text-slate-950 leading-snug">
                  “{activeMentalCard.shortTitle}”
                </h3>

                <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
                  {activeMentalCard.comfortMessage}
                </p>

                <div className="p-4 rounded-2xl bg-white text-xs sm:text-sm font-semibold text-emerald-800">
                  One small step right now: {activeMentalCard.gentleAction}
                </div>
              </div>
            </div>
          </div>
        </main>
      )}

      {/* ===================================================================== */}
      {/* PAGE 4: TREATMENT MATCH / DIAGNOSIS (Standalone Page + LocalStorage)  */}
      {/* ===================================================================== */}
      {currentPage === 'diagnosis' && (
        <main className="flex-1 max-w-[1320px] w-full mx-auto px-6 lg:px-16 py-10 space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-6">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-emerald-600">
                <Activity className="w-4 h-4" />
                <span>DEDICATED DIAGNOSIS & TREATMENT MATCHER PAGE</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-display font-extrabold text-slate-950 mt-1">
                Gentle Diagnosis & Treatment Match
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                Every diagnostic lookup is saved in your browser so you can revisit
                previous analyses with one click.
              </p>
            </div>

            <button
              onClick={() => navigateToPage('diagnosis-ai-working')}
              className="px-5 py-2.5 rounded-full bg-slate-950 hover:bg-[#2563EB] text-white text-xs font-bold transition-colors cursor-pointer flex items-center gap-2"
            >
              <Bot className="w-4 h-4 text-[#6EE7B7]" />
              <span>Switch to Full LLM Diagnosis AI Working →</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: Preset Cases + Custom Input + LocalStorage Diagnostic History */}
            <div className="lg:col-span-4 space-y-6">
              <div className="space-y-4 bg-slate-50 p-6 rounded-3xl">
                <h2 className="text-lg font-display font-bold text-slate-950">
                  Select or Enter Symptoms & Markers
                </h2>

                <div className="space-y-2">
                  {[
                    {
                      c: SAMPLE_DIAGNOSTIC_CASES[2],
                      label: 'Never-Smoker Lung (ALK+)',
                    },
                    {
                      c: SAMPLE_DIAGNOSTIC_CASES[0],
                      label: 'Pancreatic BRCA2 Match',
                    },
                    {
                      c: SAMPLE_DIAGNOSTIC_CASES[1],
                      label: 'Acute Leukemia (FLT3+)',
                    },
                  ].map(({ c, label }) => {
                    const isSelected = selectedCaseId === c.id;
                    return (
                      <button
                        key={c.id}
                        onClick={() => handleSelectDiagnosticCase(c)}
                        className={`w-full text-left px-4 py-3.5 rounded-2xl text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center justify-between ${
                          isSelected
                            ? 'bg-slate-950 text-white shadow-md'
                            : 'bg-white hover:bg-blue-50 text-slate-800'
                        }`}
                      >
                        <span>{label}</span>
                        <ArrowRight className="w-4 h-4 shrink-0" />
                      </button>
                    );
                  })}
                </div>

                <button
                  onClick={() =>
                    setShowCustomDiagnosisInput(!showCustomDiagnosisInput)
                  }
                  className="text-xs font-bold text-[#2563EB] hover:underline cursor-pointer pt-1 block"
                >
                  {showCustomDiagnosisInput
                    ? 'Hide custom symptom box'
                    : '+ Enter your own symptoms or lab markers'}
                </button>

                {showCustomDiagnosisInput && (
                  <div className="space-y-3 pt-1">
                    <textarea
                      rows={3}
                      value={presentingSymptoms}
                      onChange={(e) => {
                        setPresentingSymptoms(e.target.value);
                        setSelectedCaseId('');
                      }}
                      placeholder="Type symptoms, scan findings, or gene markers..."
                      className="w-full rounded-2xl bg-white border border-slate-200 p-3 text-xs"
                    />
                    <input
                      type="text"
                      value={genomicProfile}
                      onChange={(e) => {
                        setGenomicProfile(e.target.value);
                        setSelectedCaseId('');
                      }}
                      placeholder="Genomic / Biomarker profile (e.g., EGFR, BRCA2, ALK)..."
                      className="w-full rounded-2xl bg-white border border-slate-200 p-3 text-xs"
                    />
                    <button
                      onClick={handleRunDiagnosis}
                      disabled={isDiagnosing}
                      className="w-full py-3 rounded-full bg-[#2563EB] text-white text-xs font-bold cursor-pointer"
                    >
                      {isDiagnosing
                        ? 'Finding & Saving Match...'
                        : 'Find & Save My Treatment Match'}
                    </button>
                  </div>
                )}
              </div>

              {/* =============================================================== */}
              {/* LOCAL STORAGE PANEL: RECENT DIAGNOSTIC HISTORY                  */}
              {/* =============================================================== */}
              <div className="rounded-3xl bg-slate-50 p-6 space-y-4 border border-slate-100">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <History className="w-4 h-4 text-emerald-600" />
                    <h3 className="text-sm font-display font-extrabold text-slate-950">
                      Recent Diagnostic History ({savedDiagnosisHistory.length})
                    </h3>
                  </div>
                  <button
                    onClick={() =>
                      setSavedDiagnosisHistory(INITIAL_SAVED_DIAGNOSIS_HISTORY)
                    }
                    title="Reset saved diagnostic history"
                    className="text-[11px] font-bold text-slate-400 hover:text-slate-700 flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset</span>
                  </button>
                </div>

                <p className="text-xs text-slate-500">
                  Saved in <code className="font-mono-data">localStorage</code>. Tap any
                  previous diagnosis to revisit immediately:
                </p>

                <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
                  {savedDiagnosisHistory.map((item) => {
                    const isCurrent = activeSavedDiagnosisId === item.id;
                    return (
                      <div
                        key={item.id}
                        onClick={() => handleRevisitSavedDiagnosis(item)}
                        className={`group p-3.5 rounded-2xl transition-all cursor-pointer flex items-start justify-between gap-3 ${
                          isCurrent
                            ? 'bg-slate-950 text-white shadow-md'
                            : 'bg-white hover:bg-emerald-50/70 text-slate-900'
                        }`}
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full truncate max-w-[160px] ${
                                isCurrent
                                  ? 'bg-white/15 text-[#6EE7B7]'
                                  : 'bg-emerald-50 text-emerald-700'
                              }`}
                            >
                              {item.markersSummary}
                            </span>
                            <span
                              className={`text-[10px] flex items-center gap-1 shrink-0 ${
                                isCurrent ? 'text-slate-300' : 'text-slate-400'
                              }`}
                            >
                              <Clock className="w-2.5 h-2.5" />
                              {item.timestamp}
                            </span>
                          </div>
                          <div className="text-xs sm:text-sm font-bold truncate">
                            {item.title}
                          </div>
                          <p
                            className={`text-[11px] line-clamp-1 ${
                              isCurrent ? 'text-slate-300' : 'text-slate-500'
                            }`}
                          >
                            {
                              item.result.precisionMedicationProtocols[0]
                                ?.regimenNameAndTrialBenchmark
                            }
                          </p>
                        </div>

                        {savedDiagnosisHistory.length > 1 && (
                          <button
                            onClick={(e) => handleDeleteSavedDiagnosis(item.id, e)}
                            title="Remove from history"
                            className={`p-1.5 rounded-lg opacity-70 hover:opacity-100 cursor-pointer shrink-0 ${
                              isCurrent
                                ? 'hover:bg-white/15 text-slate-300'
                                : 'hover:bg-slate-100 text-slate-400'
                            }`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Column: Encouraging Diagnosis & Matched Regimen */}
            <div className="lg:col-span-8 space-y-6">
              <div className="rounded-3xl bg-slate-950 text-white p-7 sm:p-8 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#6EE7B7]">
                    {diagnosisResult.primaryDiagnosis.diagnosticConfidenceScore}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() =>
                        toggleReadAloud(
                          `${diagnosisResult.primaryDiagnosis.diseaseEntity}. ${diagnosisResult.primaryDiagnosis.pathophysiologicalSynthesis}`
                        )
                      }
                      className="px-3.5 py-1 rounded-full bg-white/15 hover:bg-white/25 text-xs font-bold text-white cursor-pointer flex items-center gap-1.5"
                    >
                      {isSpeaking ? (
                        <VolumeX className="w-3.5 h-3.5" />
                      ) : (
                        <Volume2 className="w-3.5 h-3.5" />
                      )}
                      <span>{isSpeaking ? 'Stop Voice' : 'Read Aloud'}</span>
                    </button>
                    <button
                      onClick={() => setShowDoctorNotes(!showDoctorNotes)}
                      className="px-3.5 py-1 rounded-full bg-white/15 hover:bg-white/25 text-xs font-bold text-white cursor-pointer"
                    >
                      {showDoctorNotes ? 'Hide Doctor Details' : 'Show Doctor Details'}
                    </button>
                  </div>
                </div>

                <h3 className="text-2xl sm:text-3xl font-display font-extrabold leading-snug">
                  {diagnosisResult.primaryDiagnosis.diseaseEntity}
                </h3>

                <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
                  {diagnosisResult.primaryDiagnosis.pathophysiologicalSynthesis}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {diagnosisResult.precisionMedicationProtocols[0] && (
                  <div className="rounded-3xl bg-slate-50 p-6 space-y-2.5">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-[#2563EB]">
                      1. MATCHED TREATMENT PLAN
                    </span>
                    <h4 className="text-lg font-display font-bold text-slate-950">
                      {
                        diagnosisResult.precisionMedicationProtocols[0]
                          .regimenNameAndTrialBenchmark
                      }
                    </h4>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {
                        diagnosisResult.precisionMedicationProtocols[0]
                          .expectedClinicalOutcomes
                      }
                    </p>
                    {showDoctorNotes && (
                      <div className="p-3 rounded-xl bg-white text-xs font-mono-data text-slate-700 mt-2">
                        Dosing:{' '}
                        {
                          diagnosisResult.precisionMedicationProtocols[0]
                            .agentsAndDosingSchedule
                        }
                      </div>
                    )}
                  </div>
                )}

                {diagnosisResult.immediateDiagnosticAndStabilizationSteps[0] && (
                  <div className="rounded-3xl bg-slate-50 p-6 space-y-2.5">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
                      2. YOUR FIRST CALM STEP
                    </span>
                    <h4 className="text-lg font-display font-bold text-slate-950">
                      {
                        diagnosisResult.immediateDiagnosticAndStabilizationSteps[0]
                          .stepTitle
                      }
                    </h4>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {
                        diagnosisResult.immediateDiagnosticAndStabilizationSteps[0]
                          .clinicalRationale
                      }
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </main>
      )}

      {/* ===================================================================== */}
      {/* PAGE 5: DAILY CARE HELPER (Standalone Page)                           */}
      {/* ===================================================================== */}
      {currentPage === 'daily-care' && (
        <main className="flex-1 max-w-[1240px] w-full mx-auto px-6 lg:px-16 py-10 space-y-8">
          <div className="border-b border-slate-100 pb-6">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-purple-600">
              <ShieldCheck className="w-4 h-4" />
              <span>DEDICATED DAILY CARE & SAFETY PAGE</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-display font-extrabold text-slate-950 mt-1">
              Safe Meds, Side-Effect Relief & $0 Copay Help
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Instant checks for food & medicine safety, gentle at-home symptom care,
              and financial copay grants.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 p-1.5 bg-slate-100 rounded-2xl w-fit">
            {[
              { id: 'safety' as const, label: 'Can I Take This Together?' },
              { id: 'symptom' as const, label: 'Ease a Side Effect Today' },
              { id: 'copay' as const, label: '$0 Copay & Financial Help' },
            ].map((m) => (
              <button
                key={m.id}
                onClick={() => setDailyCareMode(m.id)}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  dailyCareMode === m.id
                    ? 'bg-white text-slate-950 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {dailyCareMode === 'safety' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-5 space-y-4 bg-slate-50 p-6 rounded-3xl">
                <div className="text-xs font-bold text-slate-500">
                  1. Pick your cancer medicine:
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {ONCOLOGY_DRUG_LIST.slice(0, 4).map((drug) => (
                    <button
                      key={drug}
                      onClick={() =>
                        handlePickInteractionPair(drug, selectedCoMedOrGene)
                      }
                      className={`p-3 rounded-xl text-left text-xs font-bold cursor-pointer truncate ${
                        selectedOncologyDrug === drug
                          ? 'bg-[#2563EB] text-white'
                          : 'bg-white hover:bg-blue-50 text-slate-800'
                      }`}
                    >
                      {drug}
                    </button>
                  ))}
                </div>

                <div className="text-xs font-bold text-slate-500 pt-2">
                  2. Pick a food, pain reliever, or gene:
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    'Acetaminophen (Tylenol)',
                    'Grapefruit / Seville Orange',
                    'St. John’s Wort / Rifampin',
                    'DPYD c.2846A>T Gene Variant',
                  ].map((co) => (
                    <button
                      key={co}
                      onClick={() =>
                        handlePickInteractionPair(selectedOncologyDrug, co)
                      }
                      className={`p-3 rounded-xl text-left text-xs font-bold cursor-pointer truncate ${
                        selectedCoMedOrGene === co
                          ? 'bg-slate-950 text-white'
                          : 'bg-white hover:bg-blue-50 text-slate-800'
                      }`}
                    >
                      {co}
                    </button>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-7">
                <div
                  className={`rounded-3xl p-7 sm:p-8 space-y-4 ${
                    interactionResult.safetyTier.includes('CONTRAINDICATED')
                      ? 'bg-rose-50'
                      : interactionResult.safetyTier.includes('ADJUSTMENT')
                      ? 'bg-amber-50'
                      : 'bg-emerald-50'
                  }`}
                >
                  <span
                    className={`inline-block px-4 py-1.5 rounded-full text-xs font-extrabold uppercase ${
                      interactionResult.safetyTier.includes('CONTRAINDICATED')
                        ? 'bg-rose-600 text-white'
                        : interactionResult.safetyTier.includes('ADJUSTMENT')
                        ? 'bg-amber-500 text-white'
                        : 'bg-emerald-600 text-white'
                    }`}
                  >
                    {interactionResult.safetyTier}
                  </span>

                  <h3 className="text-xl sm:text-2xl font-display font-extrabold text-slate-950">
                    {interactionResult.oneLineSummary}
                  </h3>

                  <div className="p-4 rounded-2xl bg-white text-sm font-semibold text-slate-800">
                    What to do: {interactionResult.exactClinicalAction}
                  </div>

                  <div className="text-xs font-bold text-emerald-800">
                    Safe choice: {interactionResult.safeAlternative}
                  </div>
                </div>
              </div>
            </div>
          )}

          {dailyCareMode === 'symptom' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-4 space-y-2.5">
                {SYMPTOM_TRIAGE_ITEMS.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => setSelectedSymptomId(item.id)}
                    className={`w-full text-left p-4 rounded-2xl text-xs sm:text-sm font-bold cursor-pointer flex items-center justify-between ${
                      selectedSymptomId === item.id
                        ? 'bg-slate-950 text-white'
                        : 'bg-slate-50 hover:bg-slate-100 text-slate-900'
                    }`}
                  >
                    <span>{item.title}</span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </button>
                ))}
              </div>

              <div className="lg:col-span-8 rounded-3xl bg-slate-50 p-7 sm:p-8 space-y-4">
                <span className="px-3.5 py-1 rounded-full bg-blue-100 text-[#2563EB] text-xs font-bold">
                  {activeSymptom.levels[1].urgencyBadge}
                </span>
                <h3 className="text-xl sm:text-2xl font-display font-extrabold text-slate-950">
                  {activeSymptom.levels[1].headlineAction}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  <div className="bg-white rounded-2xl p-4 space-y-1">
                    <div className="text-[10px] font-bold uppercase text-slate-400">
                      Comfort at Home
                    </div>
                    <p className="text-xs sm:text-sm font-semibold text-slate-800">
                      {activeSymptom.levels[1].atHomeProtocol}
                    </p>
                  </div>
                  <div className="bg-white rounded-2xl p-4 space-y-1">
                    <div className="text-[10px] font-bold uppercase text-[#2563EB]">
                      Helpful Medicine
                    </div>
                    <p className="text-xs sm:text-sm font-bold text-[#2563EB]">
                      {activeSymptom.levels[1].clinicalReliefMed}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {dailyCareMode === 'copay' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {TRIAL_AND_GRANT_MATCHES.map((grant) => (
                <div
                  key={grant.id}
                  className="rounded-3xl bg-slate-50 p-6 space-y-2.5"
                >
                  <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-900 text-xs font-extrabold">
                    {grant.estimatedPatientCopay}
                  </span>
                  <h4 className="text-lg font-display font-bold text-slate-950 pt-1">
                    {grant.financialGrantProgram}
                  </h4>
                  <p className="text-xs text-slate-600">
                    For patients with{' '}
                    <span className="font-bold text-slate-900">
                      {grant.biomarkerTag}
                    </span>{' '}
                    markers.
                  </p>
                </div>
              ))}
            </div>
          )}
        </main>
      )}

      {/* ===================================================================== */}
      {/* PAGE 6: DIAGNOSIS AI WORKING (LLM-Style Oncology Engine + Datasets)   */}
      {/* ===================================================================== */}
      {currentPage === 'diagnosis-ai-working' && (
        <main className="flex-1 max-w-[1400px] w-full mx-auto px-6 lg:px-16 py-8 space-y-8">
          {/* Header with Corpus Telemetry Badges */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-6">
            <div>
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-[#2563EB]">
                <Bot className="w-4 h-4" />
                <span>LLM-STYLE ONCOLOGY DIAGNOSTIC & PHARMACOTHERAPY ENGINE</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-display font-extrabold text-slate-950 mt-1">
                Diagnosis AI Working
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Directly fed with the complete World Oncology Corpus (WHO 5th Ed. Blue
                Books, ICD-11, TCGA/COSMIC, OncoKB/ESCAT, and NCCN/ESMO/CPIC).
              </p>
            </div>

            {/* Active Dataset Corpus Counters */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="px-3.5 py-2 rounded-2xl bg-slate-950 text-white text-xs font-bold flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                <span>1,140+ WHO / ICD-11 Histologies</span>
              </div>
              <div className="px-3.5 py-2 rounded-2xl bg-blue-50 text-[#2563EB] text-xs font-bold">
                28.4M+ COSMIC / TCGA Variants
              </div>
              <div className="px-3.5 py-2 rounded-2xl bg-emerald-50 text-emerald-800 text-xs font-bold">
                890+ NCCN / ESMO / CPIC Protocols
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* LEFT / MAIN COLUMN (7 Cols): LLM-Style Diagnostic Conversation & Prompt Bar */}
            <div className="lg:col-span-7 flex flex-col rounded-3xl bg-slate-50 border border-slate-200/80 overflow-hidden">
              {/* Top Bar of LLM Workspace */}
              <div className="bg-white px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-[#2563EB] text-white flex items-center justify-center">
                    <Bot className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs sm:text-sm font-display font-extrabold text-slate-950">
                      Cura Oncology Diagnosis LLM (v4-Corpus-Grounded)
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Zero-disclaimer clinical synthesis · Live Google Search biomedical
                      grounding
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => {
                    const starter = STARTER_LLM_DIAGNOSIS_PROMPTS[0];
                    setLlmMessages([
                      {
                        id: `reset-u-${Date.now()}`,
                        role: 'user',
                        timestamp: formatTimeNow(),
                        content: starter.fullPrompt,
                      },
                      {
                        id: `reset-a-${Date.now() + 1}`,
                        role: 'assistant',
                        timestamp: formatTimeNow(),
                        content: starter.instantResponse,
                        datasetBadges: starter.datasetBadges,
                        structuredMetrics: starter.structuredMetrics,
                      },
                    ]);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-600 cursor-pointer flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Thread</span>
                </button>
              </div>

              {/* 1-Click Instant Clinical Prompt Starters */}
              <div className="px-6 py-3.5 bg-slate-100/70 border-b border-slate-200/60 space-y-2">
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  1-Click Clinical Diagnostic Prompt Starters (0ms Instant Corpus
                  Synthesis):
                </div>
                <div className="flex flex-wrap gap-2">
                  {STARTER_LLM_DIAGNOSIS_PROMPTS.map((starter) => (
                    <button
                      key={starter.id}
                      onClick={() => handleSelectStarterLLMPrompt(starter)}
                      className="px-3 py-1.5 rounded-xl bg-white hover:bg-[#2563EB] hover:text-white text-slate-800 text-xs font-bold transition-colors cursor-pointer shadow-2xs text-left"
                    >
                      {starter.shortLabel}
                    </button>
                  ))}
                </div>
              </div>

              {/* LLM Message Stream */}
              <div className="p-6 space-y-6 max-h-[560px] overflow-y-auto">
                {llmMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      msg.role === 'user' ? 'items-end' : 'items-start'
                    }`}
                  >
                    {msg.role === 'user' ? (
                      <div className="max-w-xl rounded-3xl rounded-tr-sm bg-slate-950 text-white px-5 py-4 space-y-1.5 shadow-sm">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-[#6EE7B7]">
                          Clinical Case Input · {msg.timestamp}
                        </div>
                        <p className="text-xs sm:text-sm leading-relaxed">
                          {msg.content}
                        </p>
                      </div>
                    ) : (
                      <div className="w-full rounded-3xl bg-white border border-slate-200/80 p-6 space-y-4 shadow-sm">
                        {/* Dataset Badges + Voice Read Button */}
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {msg.datasetBadges?.map((b, i) => (
                              <span
                                key={i}
                                className="px-2.5 py-1 rounded-full bg-blue-50 text-[#2563EB] text-[11px] font-extrabold"
                              >
                                {b}
                              </span>
                            ))}
                          </div>
                          <button
                            onClick={() => toggleReadAloud(msg.content)}
                            className="px-3 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                          >
                            {isSpeaking ? (
                              <VolumeX className="w-3 h-3" />
                            ) : (
                              <Volume2 className="w-3 h-3" />
                            )}
                            <span>{isSpeaking ? 'Stop' : 'Read Aloud'}</span>
                          </button>
                        </div>

                        {/* Structured Metrics Grid if present */}
                        {msg.structuredMetrics && msg.structuredMetrics.length > 0 && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 bg-slate-50 p-3.5 rounded-2xl">
                            {msg.structuredMetrics.map((m, idx) => (
                              <div
                                key={idx}
                                className="bg-white rounded-xl p-3 space-y-0.5"
                              >
                                <div className="text-[10px] font-bold uppercase text-slate-400">
                                  {m.label}
                                </div>
                                <div className="text-xs font-extrabold text-slate-950">
                                  {m.value}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Formatted Clinical Response */}
                        <div className="text-xs sm:text-sm text-slate-800 leading-relaxed whitespace-pre-line font-sans">
                          {msg.content}
                        </div>

                        {/* Grounding Sources if present */}
                        {msg.sources && msg.sources.length > 0 && (
                          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2">
                            <span className="text-[11px] font-bold text-slate-400">
                              Live Biomedical Citations:
                            </span>
                            {msg.sources.slice(0, 4).map((s, idx) => (
                              <a
                                key={idx}
                                href={s.uri}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-blue-50 text-[11px] font-semibold text-[#2563EB] flex items-center gap-1"
                              >
                                <span className="truncate max-w-[180px]">
                                  {s.title}
                                </span>
                                <ExternalLink className="w-3 h-3 shrink-0" />
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}

                {isLlmThinking && (
                  <div className="rounded-3xl bg-white border border-slate-200 p-5 flex items-center gap-3 text-xs sm:text-sm font-bold text-[#2563EB]">
                    <Sparkles className="w-4 h-4 animate-spin" />
                    <span>
                      Synthesizing diagnosis & pharmacotherapy across WHO/ICD-11,
                      COSMIC, OncoKB, and CPIC datasets...
                    </span>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              {/* LLM Prompt Input Form */}
              <form
                onSubmit={handleSubmitCustomLLMPrompt}
                className="p-4 bg-white border-t border-slate-200 flex items-center gap-3"
              >
                <input
                  type="text"
                  value={llmInputPrompt}
                  onChange={(e) => setLlmInputPrompt(e.target.value)}
                  placeholder="Ask Diagnosis AI anything (e.g., symptoms, biopsy markers, EGFR/ALK/BRCA2 regimens, CPIC dosing)..."
                  className="flex-1 rounded-2xl bg-slate-50 border border-slate-200 px-4 py-3.5 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#2563EB]"
                />
                <button
                  type="submit"
                  disabled={isLlmThinking}
                  className="px-6 py-3.5 rounded-2xl bg-[#2563EB] hover:bg-blue-700 text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer flex items-center gap-2 shrink-0"
                >
                  <Send className="w-4 h-4" />
                  <span>Run Diagnosis AI</span>
                </button>
              </form>
            </div>

            {/* RIGHT COLUMN (5 Cols): 100% Loaded World Oncology Dataset Inspector */}
            <div className="lg:col-span-5 space-y-5 bg-slate-50 p-6 rounded-3xl border border-slate-200/80">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-emerald-700">
                  <Database className="w-4 h-4" />
                  <span>100% INTEGRATED WORLD ONCOLOGY DATASETS</span>
                </div>
                <h2 className="text-xl font-display font-extrabold text-slate-950">
                  Inspect Active AI Knowledge Corpus
                </h2>
                <p className="text-xs text-slate-500">
                  Browse the exact oncology monographs, FDA/EMA drugs, and genomic
                  hallmarks fed into the Diagnosis AI—or click any item to load it into
                  the LLM chat.
                </p>
              </div>

              {/* Dataset Sub-Tabs */}
              <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-200/70 rounded-2xl">
                {[
                  {
                    id: 'monographs' as const,
                    label: `WHO Monographs (${GLOBAL_ONCOLOGY_KNOWLEDGE_BASE.length})`,
                  },
                  {
                    id: 'drugs' as const,
                    label: `Pharmacotherapy (${PAN_CANCER_PHARMACOTHERAPY_INDEX.length})`,
                  },
                  {
                    id: 'genomics' as const,
                    label: `Genomic Hallmarks (${PAN_CANCER_GENOMIC_HALLMARKS.length})`,
                  },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveDatasetTab(tab.id)}
                    className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      activeDatasetTab === tab.id
                        ? 'bg-white text-slate-950 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-950'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Instant Dataset Filter Bar */}
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={datasetSearchQuery}
                  onChange={(e) => setDatasetSearchQuery(e.target.value)}
                  placeholder="Filter by cancer type, ICD-11 code, gene (EGFR, BRCA2, ALK), or drug..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[#2563EB]"
                />
              </div>

              {/* TAB 1: WHO / ICD-11 Organ-System Monographs */}
              {activeDatasetTab === 'monographs' && (
                <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
                  {filteredMonographs.map((entity) => {
                    const isSelected = selectedDatasetEntity.id === entity.id;
                    return (
                      <div
                        key={entity.id}
                        className={`p-4 rounded-2xl transition-all space-y-2.5 border ${
                          isSelected
                            ? 'bg-slate-950 text-white border-slate-950'
                            : 'bg-white text-slate-900 border-slate-100 hover:border-blue-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full ${
                              isSelected
                                ? 'bg-white/15 text-[#6EE7B7]'
                                : 'bg-blue-50 text-[#2563EB]'
                            }`}
                          >
                            {entity.system} · ICD-11: {entity.icd11Code}
                          </span>
                          <button
                            onClick={() => handleLoadEntityIntoLLM(entity)}
                            className={`px-3 py-1 rounded-full text-[11px] font-extrabold cursor-pointer flex items-center gap-1 ${
                              isSelected
                                ? 'bg-[#2563EB] text-white'
                                : 'bg-slate-900 text-white hover:bg-[#2563EB]'
                            }`}
                          >
                            <span>Send to LLM</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        </div>

                        <div className="text-sm font-display font-extrabold">
                          {entity.name}
                        </div>

                        <p
                          className={`text-xs leading-relaxed ${
                            isSelected ? 'text-slate-300' : 'text-slate-500'
                          }`}
                        >
                          {entity.histology}
                        </p>

                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {entity.driverMutations.slice(0, 3).map((d, i) => (
                            <span
                              key={i}
                              className={`text-[10px] font-mono-data px-2 py-0.5 rounded-md ${
                                isSelected
                                  ? 'bg-white/10 text-slate-200'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {d.gene}: {d.variant}
                            </span>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* TAB 2: Pan-Cancer Pharmacotherapy & CPIC Index */}
              {activeDatasetTab === 'drugs' && (
                <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
                  {filteredDrugs.map((drug, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-2xl bg-white border border-slate-100 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 text-[10px] font-bold">
                          {drug.drugClass}
                        </span>
                        <button
                          onClick={() => {
                            const userMsg: LLMChatMessage = {
                              id: `u-drug-${Date.now()}`,
                              role: 'user',
                              timestamp: formatTimeNow(),
                              content: `Provide complete dosing, mechanism, CPIC pharmacogenomics, and resistance management for ${drug.agentName}.`,
                            };
                            const aiMsg: LLMChatMessage = {
                              id: `a-drug-${Date.now() + 1}`,
                              role: 'assistant',
                              timestamp: formatTimeNow(),
                              datasetBadges: [
                                drug.drugClass,
                                `Targets: ${drug.molecularTargets.join(', ')}`,
                              ],
                              structuredMetrics: [
                                { label: 'Agent', value: drug.agentName },
                                { label: 'Standard Dosing', value: drug.standardDosing },
                              ],
                              content: `### ${drug.agentName}\n- **Mechanism of Action:** ${drug.mechanismOfAction}\n- **Approved Indications:** ${drug.approvedOncologyIndications.join('; ')}\n- **Standard Dosing:** ${drug.standardDosing}\n- **Pharmacogenomics & Metabolism:** ${drug.pharmacogenomicsAndMetabolism}\n- **Critical Toxicities:** ${drug.blackBoxOrCriticalToxicities.join('; ')}\n- **Resistance Pathways:** ${drug.resistanceMechanisms}`,
                            };
                            setLlmMessages((prev) => [...prev, userMsg, aiMsg]);
                          }}
                          className="px-3 py-1 rounded-full bg-slate-900 hover:bg-[#2563EB] text-white text-[11px] font-bold cursor-pointer"
                        >
                          Send to LLM →
                        </button>
                      </div>
                      <div className="text-sm font-display font-extrabold text-slate-950">
                        {drug.agentName}
                      </div>
                      <div className="text-xs text-slate-600">
                        <span className="font-bold text-slate-900">Dosing:</span>{' '}
                        {drug.standardDosing}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        <span className="font-bold text-slate-700">PGx / CYP:</span>{' '}
                        {drug.pharmacogenomicsAndMetabolism}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* TAB 3: TCGA / COSMIC Pan-Cancer Genomic Hallmarks */}
              {activeDatasetTab === 'genomics' && (
                <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
                  {filteredGenomics.map((gene, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-2xl bg-white border border-slate-100 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-800 text-[10px] font-bold">
                          {gene.chromosomeLocation} · {gene.functionalCategory}
                        </span>
                        <button
                          onClick={() => {
                            const userMsg: LLMChatMessage = {
                              id: `u-gene-${Date.now()}`,
                              role: 'user',
                              timestamp: formatTimeNow(),
                              content: `Explain the pan-cancer clinical actionability, canonical variants, and targeted agents for ${gene.geneOrSignature}.`,
                            };
                            const aiMsg: LLMChatMessage = {
                              id: `a-gene-${Date.now() + 1}`,
                              role: 'assistant',
                              timestamp: formatTimeNow(),
                              datasetBadges: [
                                gene.chromosomeLocation,
                                gene.functionalCategory,
                              ],
                              content: `### ${gene.geneOrSignature} (${gene.chromosomeLocation})\n- **Pan-Cancer Prevalence:** ${gene.panCancerPrevalence}\n- **Canonical Variants:** ${gene.canonicalVariants.join(', ')}\n- **Matched Targeted / Synthetic Lethality Agents:** ${gene.syntheticLethalityOrTargetedAgents.join(', ')}\n- **Clinical Resistance Pathways:** ${gene.clinicalResistancePathways}`,
                            };
                            setLlmMessages((prev) => [...prev, userMsg, aiMsg]);
                          }}
                          className="px-3 py-1 rounded-full bg-slate-900 hover:bg-[#2563EB] text-white text-[11px] font-bold cursor-pointer"
                        >
                          Send to LLM →
                        </button>
                      </div>
                      <div className="text-sm font-display font-extrabold text-slate-950">
                        {gene.geneOrSignature}
                      </div>
                      <div className="text-xs text-slate-600">
                        <span className="font-bold text-slate-900">
                          Matched Therapies:
                        </span>{' '}
                        {gene.syntheticLethalityOrTargetedAgents.join(', ')}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Integrated Global Registries Footer Box */}
              <div className="p-4 rounded-2xl bg-white border border-slate-100 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
                  <Layers className="w-3.5 h-3.5 text-[#2563EB]" />
                  <span>Connected Global Oncology Registries</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {GLOBAL_ONCOLOGY_CORPUS_STATS.integratedRegistries.map((reg, i) => (
                    <span
                      key={i}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 text-[11px] font-bold text-slate-700"
                    >
                      {reg.acronym}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </main>
      )}

      {/* Quiet, Gentle Multi-Page Footer */}
      <footer className="mt-auto border-t border-slate-100 bg-white px-6 lg:px-16 py-6 text-xs text-slate-400 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigateToPage('home')}
            className="font-display font-extrabold text-sm text-slate-900 cursor-pointer"
          >
            cura<span className="text-[#2563EB]">.</span>
          </button>
          <span>·</span>
          <span>Designed with love for cancer patients & caregivers</span>
        </div>
        <div className="flex flex-wrap items-center gap-5 font-semibold text-slate-500">
          <button
            onClick={() => navigateToPage('home')}
            className="hover:text-[#2563EB] cursor-pointer"
          >
            Home
          </button>
          <button
            onClick={() => navigateToPage('report')}
            className="hover:text-[#2563EB] cursor-pointer"
          >
            Understand Report
          </button>
          <button
            onClick={() => navigateToPage('calm')}
            className="hover:text-[#2563EB] cursor-pointer"
          >
            Calm & Breathe
          </button>
          <button
            onClick={() => navigateToPage('diagnosis')}
            className="hover:text-[#2563EB] cursor-pointer"
          >
            Treatment Match
          </button>
          <button
            onClick={() => navigateToPage('daily-care')}
            className="hover:text-[#2563EB] cursor-pointer"
          >
            Daily Care Helper
          </button>
          <button
            onClick={() => navigateToPage('diagnosis-ai-working')}
            className="hover:text-[#2563EB] cursor-pointer font-bold text-[#2563EB]"
          >
            Diagnosis AI Working
          </button>
        </div>
      </footer>
    </div>
  );
}
