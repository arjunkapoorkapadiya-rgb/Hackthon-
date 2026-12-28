import React, { useMemo, useRef, useState, useEffect } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  ClipboardPlus,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  Mail,
  Mic,
  MicOff,
  Plus,
  Printer,
  Search,
  ShieldCheck,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { QuickToolId } from './LandingHomePage.tsx';
import OncologyTimelinePanel from './OncologyTimelinePanel.tsx';
import {
  CO_MED_OR_GENE_LIST,
  LookupInstantInteraction,
  ONCOLOGY_DRUG_LIST,
  PatientProfileData,
  SUPPORTED_LANGUAGES,
  SupportedLanguageCode,
} from '../data/patientCareSuiteData.ts';
import {
  CareTeamInstructionNote,
  WINTER_SYMPTOM_TYPES,
  WINTERCARE_STORAGE_KEY_INSTRUCTIONS,
  WINTERCARE_STORAGE_KEY_LOGS,
  WinterSymptomLogEntry,
  WinterSymptomSeverity,
} from '../data/winterCareData.ts';
import {
  PII_CATEGORY_LABELS,
  PiiCategory,
  scanAndRedactPII,
} from '../lib/deidentify.ts';
import { buildCaregiverHandoffMessage } from '../lib/caregiverSummary.ts';
import {
  evaluateSelectedRedFlags,
  RED_FLAG_TRIAGE_ITEMS,
} from '../data/redFlagTriageData.ts';
import {
  SUPPORT_CATEGORY_LABELS,
  SUPPORT_RESOURCES,
  SupportResourceCategory,
} from '../data/supportResourcesData.ts';
import type { DrugReferenceResponse } from '../lib/openFda.ts';
import type { PubMedSearchResponse } from '../lib/pubmed.ts';

interface StandaloneQuickToolPageProps {
  toolId: QuickToolId;
  patientProfile: PatientProfileData;
  onNavigateHome: () => void;
}

const TOOL_HEADER_META: Record<
  QuickToolId,
  { eyebrow: string; title: string; subtitle: string }
> = {
  brief: {
    eyebrow: '1-Page Brief',
    title: 'Printable Appointment Brief',
    subtitle: 'Build a clean, scannable one-page sheet for your next oncology visit and print or save as PDF.',
  },
  'visit-prep': {
    eyebrow: 'Visit Prep',
    title: 'Question Builder & Live Visit Notes',
    subtitle: 'Pick your visit type, check off questions to ask, and capture answers by typing or voice dictation.',
  },
  openfda: {
    eyebrow: 'OpenFDA & RxNorm',
    title: 'Official Drug Label Lookup',
    subtitle: 'Query live U.S. FDA structured product labels and NLM RxNorm codes alongside pharmacology references.',
  },
  audio: {
    eyebrow: 'Audio & Multilingual',
    title: 'Plain-Language Read-Aloud & Translation',
    subtitle: 'Translate medical text into another language and listen at a calm, adjustable pace right in your browser.',
  },
  deid: {
    eyebrow: 'Privacy Helper',
    title: 'On-Device De-Identification Scrubber',
    subtitle: 'Detect and redact names, dates of birth, MRNs, SSNs, phone numbers, emails, and addresses locally before sharing.',
  },
  caregiver: {
    eyebrow: 'Caregiver Handoff',
    title: 'Calm Family & Caregiver Update',
    subtitle: 'Put together a short, respectful status update without having to repeat details across multiple texts.',
  },
  'red-flags': {
    eyebrow: 'Safety Checklist',
    title: 'Red-Flag Symptom Triage',
    subtitle: 'Deterministic checklist aligned with public oncology safety guidance—zero AI guessing.',
  },
  timeline: {
    eyebrow: 'Timeline',
    title: 'Visual Oncology Timeline',
    subtitle: 'View saved reports, symptom observations, and care-team notes lined up in chronological order.',
  },
  pubmed: {
    eyebrow: 'Literature Search',
    title: 'Live PubMed & NCI Evidence Search',
    subtitle: 'Search real peer-reviewed records directly from NCBI PubMed E-utilities with direct PMID and DOI links.',
  },
  aid: {
    eyebrow: 'Support Navigator',
    title: 'Aid, Grants & Winter Support',
    subtitle: 'Verified public financial assistance, transportation, winter heating aid, counseling, and patient guidelines.',
  },
};

const VISIT_TYPE_QUESTIONS: Record<string, { label: string; questions: string[] }> = {
  diagnosis: {
    label: 'Biopsy / New Diagnosis',
    questions: [
      'Can you walk me through the exact tumor type, grade, and stage on my pathology report?',
      'Which biomarker or genetic tests are complete, and are any confirmatory tests still pending?',
      'What are my standard treatment options and what is the goal of each one?',
      'How soon do we need to decide on the first step of treatment?',
      'Would getting a second opinion change or delay our timeline?',
    ],
  },
  scan: {
    label: 'Scan / Lab Follow-Up',
    questions: [
      'How does this scan compare to my previous baseline imaging?',
      'Are any small findings expected or benign, and what warrants closer follow-up?',
      'How do these lab trends affect our current treatment schedule or dose?',
      'When will my next scan or blood check be scheduled?',
    ],
  },
  cycle: {
    label: 'Active Treatment / Cycle',
    questions: [
      'Which side effects from this cycle are expected vs. reasons to call the triage line today?',
      'Should I adjust anything for cold sensitivity, fatigue, nausea, or hydration this cycle?',
      'Are there any vaccines, OTC medicines, or supplements I should pause right now?',
      'Who do I call after hours or on weekends if I develop a fever of 100.4°F or higher?',
    ],
  },
  trial: {
    label: 'Clinical Trials / Second Opinion',
    questions: [
      'Are there any recruiting clinical trials matched to my cancer type and biomarkers?',
      'How would a trial compare with current standard-of-care treatment?',
      'What extra visits, travel, or costs should I ask the trial coordinator about?',
      'Which records or pathology slides do I need for a second opinion?',
    ],
  },
};

function readLocalArray<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

export default function StandaloneQuickToolPage({
  toolId,
  patientProfile,
  onNavigateHome,
}: StandaloneQuickToolPageProps) {
  const meta = TOOL_HEADER_META[toolId];

  // Reset scroll whenever switching tools
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [toolId]);

  return (
    <main
      id="main-content"
      className="flex-1 max-w-[1180px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6"
    >
      <header className="space-y-2 border-b border-[#DCDAD0] pb-5 print:hidden">
        <button
          type="button"
          onClick={onNavigateHome}
          className="text-xs font-semibold text-[#4D5361] hover:text-[#0F5132] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Home</span>
        </button>
        <p className="font-mono-data text-[11px] font-semibold uppercase tracking-[0.12em] text-[#0F5132]">
          {meta.eyebrow}
        </p>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111318] tracking-tight">
          {meta.title}
        </h1>
        <p className="text-sm text-[#4D5361] max-w-2xl">{meta.subtitle}</p>
      </header>

      {toolId === 'brief' && <AppointmentBriefTool patientProfile={patientProfile} />}
      {toolId === 'visit-prep' && <VisitPrepTool />}
      {toolId === 'openfda' && <OpenFdaTool patientProfile={patientProfile} />}
      {toolId === 'audio' && <AudioMultilingualTool patientProfile={patientProfile} />}
      {toolId === 'deid' && <DeIdScrubberTool />}
      {toolId === 'caregiver' && <CaregiverHandoffTool patientProfile={patientProfile} />}
      {toolId === 'red-flags' && <RedFlagsTool />}
      {toolId === 'timeline' && <TimelineTool patientProfile={patientProfile} />}
      {toolId === 'pubmed' && <PubMedSearchTool patientProfile={patientProfile} />}
      {toolId === 'aid' && <AidSupportTool />}
    </main>
  );
}

/* -------------------------------------------------------------------------- */
/* 1. 1-PAGE APPOINTMENT BRIEF                                                */
/* -------------------------------------------------------------------------- */
function AppointmentBriefTool({ patientProfile }: { patientProfile: PatientProfileData }) {
  const savedReports = useMemo(
    () =>
      readLocalArray<{
        id: string;
        title?: string;
        documentCategory?: string;
        analysis?: {
          overviewPlainEnglish?: string;
          findings?: { fieldName: string; status: string; originalExtract: string }[];
          missingInformation?: { topic: string; statusNote: string }[];
          clinicianQuestions?: { question: string }[];
        };
      }>('cura_evidence_report_history_v2'),
    []
  );
  const latestReport = savedReports[0];
  const winterLogs = useMemo(
    () => readLocalArray<WinterSymptomLogEntry>(WINTERCARE_STORAGE_KEY_LOGS),
    []
  );

  const [title, setTitle] = useState(
    latestReport?.title || `${patientProfile.patientName || 'Patient'} — Oncology Visit Brief`
  );
  const [cancerContext, setCancerContext] = useState(patientProfile.cancerType || '');
  const [therapy, setTherapy] = useState(patientProfile.currentPrimaryMedication || '');
  const [overview, setOverview] = useState(
    latestReport?.analysis?.overviewPlainEnglish || patientProfile.clinicalSummaryNotes || ''
  );
  const [findingsText, setFindingsText] = useState(() => {
    const extracted = latestReport?.analysis?.findings
      ?.filter((f) => f.status !== 'not_found_in_report')
      .slice(0, 6)
      .map((f) => `${f.fieldName}: ${f.originalExtract}`);
    return extracted?.length ? extracted.join('\n') : '';
  });
  const [pendingText, setPendingText] = useState(() => {
    const missing = latestReport?.analysis?.missingInformation?.map(
      (m) => `${m.topic}: ${m.statusNote}`
    );
    return missing?.length ? missing.join('\n') : '';
  });
  const [questionsText, setQuestionsText] = useState(() => {
    const qs = latestReport?.analysis?.clinicianQuestions?.slice(0, 6).map((q) => q.question);
    return qs?.length
      ? qs.join('\n')
      : [
          'Which findings are most important for our next decision?',
          'Are any biomarker or imaging results still pending?',
          'What symptoms warrant calling your clinic right away?',
        ].join('\n');
  });
  const [includeLogs, setIncludeLogs] = useState(true);
  const [copied, setCopied] = useState(false);

  const findingsList = findingsText.split('\n').map((l) => l.trim()).filter(Boolean);
  const pendingList = pendingText.split('\n').map((l) => l.trim()).filter(Boolean);
  const questionsList = questionsText.split('\n').map((l) => l.trim()).filter(Boolean);

  const plainText = [
    'CURA — One-Page Oncology Appointment Brief',
    `Prepared: ${new Date().toISOString().slice(0, 10)}`,
    title,
    cancerContext ? `Focus: ${cancerContext}` : null,
    therapy ? `Therapy: ${therapy}` : null,
    '',
    overview ? `OVERVIEW:\n${overview}` : null,
    findingsList.length ? `\nKEY FINDINGS:\n${findingsList.map((f) => `• ${f}`).join('\n')}` : null,
    pendingList.length ? `\nPENDING / CONFIRM STATUS:\n${pendingList.map((p) => `• ${p}`).join('\n')}` : null,
    includeLogs && winterLogs.length
      ? `\nRECENT SYMPTOM OBSERVATIONS:\n${winterLogs
          .slice(0, 5)
          .map((l) => `• ${l.recordedAt.slice(0, 10)} — ${l.symptomType} (${l.severity})`)
          .join('\n')}`
      : null,
    questionsList.length
      ? `\nQUESTIONS FOR CARE TEAM:\n${questionsList.map((q, i) => `${i + 1}. ${q}`).join('\n')}`
      : null,
    '\nEducational visit-preparation aid only. Not an official medical record or clinical advice.',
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
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <section className="lg:col-span-5 cura-card-soft p-5 sm:p-6 space-y-4 print:hidden">
        <h2 className="text-sm font-extrabold text-[#111318]">Customize Brief Details</h2>
        <div className="space-y-3 text-xs">
          <label className="block space-y-1">
            <span className="font-semibold text-[#2A3247]">Brief Title</span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-lg border border-[#CFCCC0] bg-[#FAF9F6] px-3 py-2 text-[#111318] focus:border-[#0F5132] focus:bg-white focus:outline-none"
            />
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="font-semibold text-[#2A3247]">Cancer Focus</span>
              <input
                type="text"
                value={cancerContext}
                onChange={(e) => setCancerContext(e.target.value)}
                className="w-full rounded-lg border border-[#CFCCC0] bg-[#FAF9F6] px-3 py-2 text-[#111318] focus:border-[#0F5132] focus:bg-white focus:outline-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="font-semibold text-[#2A3247]">Active Therapy</span>
              <input
                type="text"
                value={therapy}
                onChange={(e) => setTherapy(e.target.value)}
                className="w-full rounded-lg border border-[#CFCCC0] bg-[#FAF9F6] px-3 py-2 text-[#111318] focus:border-[#0F5132] focus:bg-white focus:outline-none"
              />
            </label>
          </div>
          <label className="block space-y-1">
            <span className="font-semibold text-[#2A3247]">Overview Snapshot</span>
            <textarea
              rows={3}
              value={overview}
              onChange={(e) => setOverview(e.target.value)}
              placeholder="Short summary of why you're visiting..."
              className="w-full rounded-lg border border-[#CFCCC0] bg-[#FAF9F6] px-3 py-2 text-[#111318] focus:border-[#0F5132] focus:bg-white focus:outline-none"
            />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold text-[#2A3247]">Key Findings (one per line)</span>
            <textarea
              rows={3}
              value={findingsText}
              onChange={(e) => setFindingsText(e.target.value)}
              placeholder="e.g., HER2 2+ equivocal (FISH pending)"
              className="w-full rounded-lg border border-[#CFCCC0] bg-[#FAF9F6] px-3 py-2 text-[#111318] focus:border-[#0F5132] focus:bg-white focus:outline-none"
            />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold text-[#2A3247]">Pending / Items to Confirm (one per line)</span>
            <textarea
              rows={2}
              value={pendingText}
              onChange={(e) => setPendingText(e.target.value)}
              placeholder="e.g., Final pathology addendum"
              className="w-full rounded-lg border border-[#CFCCC0] bg-[#FAF9F6] px-3 py-2 text-[#111318] focus:border-[#0F5132] focus:bg-white focus:outline-none"
            />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold text-[#2A3247]">Questions to Ask (one per line)</span>
            <textarea
              rows={4}
              value={questionsText}
              onChange={(e) => setQuestionsText(e.target.value)}
              className="w-full rounded-lg border border-[#CFCCC0] bg-[#FAF9F6] px-3 py-2 text-[#111318] focus:border-[#0F5132] focus:bg-white focus:outline-none"
            />
          </label>
          {winterLogs.length > 0 && (
            <label className="flex items-center gap-2 text-[#2A3247] cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={includeLogs}
                onChange={(e) => setIncludeLogs(e.target.checked)}
                className="accent-[#0F5132]"
              />
              <span>Include {Math.min(winterLogs.length, 5)} recent local symptom logs</span>
            </label>
          )}
        </div>

        <div className="flex flex-wrap gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="cura-btn-primary px-4 py-2 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Print / Save PDF</span>
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="cura-btn-secondary px-4 py-2 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-[#0F5132]" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy Text'}</span>
          </button>
        </div>
      </section>

      <section className="lg:col-span-7 bg-white border border-[#111318] p-6 sm:p-8 space-y-5 print:border-0 print:p-0">
        <div className="flex items-start justify-between gap-4 border-b-2 border-[#111318] pb-3">
          <div>
            <p className="font-mono-data text-[10px] uppercase tracking-widest text-[#0F5132]">
              cura. — 1-Page Visit Brief
            </p>
            <h2 className="font-editorial text-2xl text-[#111318] mt-1">{title || 'Visit Brief'}</h2>
            {(cancerContext || therapy) && (
              <p className="text-xs text-[#4D5361] mt-0.5">
                {[cancerContext, therapy].filter(Boolean).join(' · ')}
              </p>
            )}
          </div>
          <span className="font-mono-data text-[11px] text-[#4D5361] shrink-0">
            {new Date().toISOString().slice(0, 10)}
          </span>
        </div>

        {overview && (
          <div className="space-y-1">
            <h3 className="font-mono-data text-[10px] uppercase tracking-widest text-[#0F5132]">
              Summary Snapshot
            </h3>
            <p className="text-sm text-[#111318] leading-relaxed">{overview}</p>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="border border-[#CFCCC0] p-3.5 space-y-2">
            <h3 className="font-mono-data text-[10px] uppercase tracking-widest text-[#111318]">
              Key Findings
            </h3>
            {findingsList.length === 0 ? (
              <p className="text-xs text-[#6B7280]">Add findings on the left to display here.</p>
            ) : (
              <ul className="space-y-1.5 text-xs text-[#111318]">
                {findingsList.map((item, i) => (
                  <li key={i}>• {item}</li>
                ))}
              </ul>
            )}
          </div>
          <div className="border border-[#CFCCC0] p-3.5 space-y-2">
            <h3 className="font-mono-data text-[10px] uppercase tracking-widest text-[#111318]">
              Pending / Confirm Status
            </h3>
            {pendingList.length === 0 ? (
              <p className="text-xs text-[#6B7280]">No pending items listed.</p>
            ) : (
              <ul className="space-y-1.5 text-xs text-[#111318]">
                {pendingList.map((item, i) => (
                  <li key={i}>— {item}</li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {includeLogs && winterLogs.length > 0 && (
          <div className="border border-[#CFCCC0] p-3.5 space-y-2">
            <h3 className="font-mono-data text-[10px] uppercase tracking-widest text-[#0F766E]">
              Recent Symptom Observations
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {winterLogs.slice(0, 4).map((log) => (
                <div key={log.id} className="flex justify-between gap-2 border-b border-[#EAE8E0] pb-1">
                  <span className="text-[#111318]">{log.symptomType}</span>
                  <span className="font-mono-data text-[10px] uppercase text-[#4D5361] shrink-0">
                    {log.recordedAt.slice(0, 10)} · {log.severity}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-2.5">
          <h3 className="font-mono-data text-[10px] uppercase tracking-widest text-[#0F5132]">
            Questions &amp; Clinician Notes
          </h3>
          {questionsList.length === 0 ? (
            <p className="text-xs text-[#6B7280]">No questions added yet.</p>
          ) : (
            <div className="space-y-2.5">
              {questionsList.map((q, i) => (
                <div key={i} className="border border-[#CFCCC0] p-3">
                  <p className="text-xs font-semibold text-[#111318]">
                    {i + 1}. {q}
                  </p>
                  <div className="mt-3 h-4 border-b border-dashed border-[#CFCCC0]" />
                </div>
              ))}
            </div>
          )}
        </div>

        <p className="border-t border-[#DCDAD0] pt-3 text-[11px] text-[#4D5361]">
          Educational visit-preparation sheet only. Always confirm findings and instructions against official clinical records.
        </p>
      </section>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. VISIT PREP & LIVE NOTES                                                 */
/* -------------------------------------------------------------------------- */
function VisitPrepTool() {
  const [visitType, setVisitType] = useState<string>('diagnosis');
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [customQuestions, setCustomQuestions] = useState<string[]>([]);
  const [newQuestion, setNewQuestion] = useState('');
  const [dictatingId, setDictatingId] = useState<string | null>(null);
  const [dictationNotice, setDictationNotice] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  useEffect(() => {
    return () => recognitionRef.current?.stop();
  }, []);

  const currentSet = VISIT_TYPE_QUESTIONS[visitType];
  const allQuestions = [
    ...currentSet.questions.map((text, idx) => ({ id: `${visitType}-${idx}`, text })),
    ...customQuestions.map((text, idx) => ({ id: `custom-${idx}`, text })),
  ];

  const toggleDictation = (qId: string) => {
    if (dictatingId === qId) {
      recognitionRef.current?.stop();
      setDictatingId(null);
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
      setDictationNotice('Voice dictation is not supported in this browser—please type your notes directly.');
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
          setNotes((prev) => ({
            ...prev,
            [qId]: prev[qId] ? `${prev[qId]} ${transcript}` : transcript,
          }));
        }
      };
      rec.onerror = () => {
        setDictationNotice('Could not access microphone. Check permissions or type notes directly.');
        setDictatingId(null);
      };
      rec.onend = () => setDictatingId(null);
      recognitionRef.current = rec;
      setDictationNotice(null);
      setDictatingId(qId);
      rec.start();
    } catch {
      setDictationNotice('Could not start voice dictation. Please type notes directly.');
      setDictatingId(null);
    }
  };

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newQuestion.trim();
    if (!cleaned) return;
    setCustomQuestions((prev) => [...prev, cleaned]);
    setNewQuestion('');
  };

  const handleCopySummary = async () => {
    const text = [
      `CURA — Visit Prep Notes (${currentSet.label})`,
      `Date: ${new Date().toISOString().slice(0, 10)}`,
      '',
      ...allQuestions.map(
        (q, i) =>
          `${checkedIds[q.id] ? '[x]' : '[ ]'} ${i + 1}. ${q.text}${
            notes[q.id]?.trim() ? `\n    Note: ${notes[q.id].trim()}` : ''
          }`
      ),
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#DCDAD0] pb-3 print:hidden">
        <div className="flex flex-wrap items-center gap-4">
          {Object.entries(VISIT_TYPE_QUESTIONS).map(([key, item]) => (
            <button
              key={key}
              type="button"
              onClick={() => setVisitType(key)}
              className={`text-xs font-bold pb-1.5 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                visitType === key
                  ? 'border-[#0F5132] text-[#0F5132]'
                  : 'border-transparent text-[#4D5361] hover:text-[#111318]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopySummary}
            className="cura-btn-secondary px-3.5 py-1.5 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-[#0F5132]" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy Notes'}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="cura-btn-primary px-3.5 py-1.5 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print</span>
          </button>
        </div>
      </div>

      {dictationNotice && (
        <p role="status" className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3.5 py-2">
          {dictationNotice}
        </p>
      )}

      <div className="space-y-3">
        {allQuestions.map((q, idx) => {
          const isChecked = Boolean(checkedIds[q.id]);
          const isDictating = dictatingId === q.id;
          return (
            <div key={q.id} className="cura-card-soft p-4 sm:p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <label className="flex items-start gap-3 cursor-pointer flex-1">
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={(e) =>
                      setCheckedIds((prev) => ({ ...prev, [q.id]: e.target.checked }))
                    }
                    className="mt-1 accent-[#0F5132] cursor-pointer"
                  />
                  <span className={`text-sm font-bold ${isChecked ? 'line-through text-[#6B7280]' : 'text-[#111318]'}`}>
                    {idx + 1}. {q.text}
                  </span>
                </label>
                <button
                  type="button"
                  onClick={() => toggleDictation(q.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border inline-flex items-center gap-1.5 shrink-0 cursor-pointer print:hidden ${
                    isDictating
                      ? 'bg-rose-700 text-white border-rose-700'
                      : 'bg-white text-[#111318] border-[#CFCCC0] hover:border-[#0F5132]'
                  }`}
                >
                  {isDictating ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                  <span>{isDictating ? 'Stop' : 'Dictate'}</span>
                </button>
              </div>
              <textarea
                rows={2}
                value={notes[q.id] || ''}
                onChange={(e) => setNotes((prev) => ({ ...prev, [q.id]: e.target.value }))}
                placeholder="Type or dictate what your care team shares during the visit..."
                className="w-full rounded-lg border border-[#CFCCC0] bg-[#FAF9F6] px-3 py-2 text-xs text-[#111318] focus:border-[#0F5132] focus:bg-white focus:outline-none"
              />
            </div>
          );
        })}
      </div>

      <form onSubmit={handleAddCustom} className="cura-card-soft p-4 flex flex-col sm:flex-row gap-2.5 print:hidden">
        <input
          type="text"
          value={newQuestion}
          onChange={(e) => setNewQuestion(e.target.value)}
          placeholder="Add your own question for this visit..."
          className="flex-1 rounded-lg border border-[#CFCCC0] bg-[#FAF9F6] px-3.5 py-2 text-xs text-[#111318] focus:border-[#0F5132] focus:bg-white focus:outline-none"
        />
        <button
          type="submit"
          className="cura-btn-primary px-4 py-2 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Question</span>
        </button>
      </form>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. OPENFDA & RXNORM LOOKUP                                                 */
/* -------------------------------------------------------------------------- */
function OpenFdaTool({ patientProfile }: { patientProfile: PatientProfileData }) {
  const [drugName, setDrugName] = useState(
    (patientProfile.currentPrimaryMedication || ONCOLOGY_DRUG_LIST[0]).split('(')[0].trim()
  );
  const [coMedName, setCoMedName] = useState('');
  const [selectedPairDrug, setSelectedPairDrug] = useState(
    patientProfile.currentPrimaryMedication || ONCOLOGY_DRUG_LIST[0]
  );
  const [selectedPairCoMed, setSelectedPairCoMed] = useState(
    patientProfile.coMedicationOrPGxGene || CO_MED_OR_GENE_LIST[0]
  );
  const [fdaRef, setFdaRef] = useState<DrugReferenceResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pairRef = useMemo(
    () => LookupInstantInteraction(selectedPairDrug, selectedPairCoMed),
    [selectedPairDrug, selectedPairCoMed]
  );

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanDrug = drugName.trim();
    if (cleanDrug.length < 2) {
      setError('Enter a medication name (at least 2 characters).');
      return;
    }
    setIsLoading(true);
    setError(null);
    setFdaRef(null);
    try {
      const resp = await fetch('/api/drug-reference', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ drugName: cleanDrug, coMedName: coMedName.trim() }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data?.error || 'Could not reach OpenFDA / RxNorm right now.');
      setFdaRef(data as DrugReferenceResponse);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Official drug label lookup failed.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <form onSubmit={handleLookup} className="lg:col-span-5 cura-card-soft p-6 space-y-4">
        <h2 className="text-base font-extrabold text-[#111318]">Live FDA Label Search</h2>
        <label className="block space-y-1 text-xs">
          <span className="font-semibold text-[#2A3247]">Oncology Medication</span>
          <input
            type="text"
            value={drugName}
            onChange={(e) => setDrugName(e.target.value)}
            placeholder="e.g., tamoxifen, osimertinib, oxaliplatin"
            className="w-full rounded-lg border border-[#CFCCC0] bg-[#FAF9F6] px-3 py-2 text-[#111318] focus:border-[#0F5132] focus:bg-white focus:outline-none"
          />
        </label>
        <label className="block space-y-1 text-xs">
          <span className="font-semibold text-[#2A3247]">Co-medication / Supplement to Check (optional)</span>
          <input
            type="text"
            value={coMedName}
            onChange={(e) => setCoMedName(e.target.value)}
            placeholder="e.g., grapefruit, fluoxetine, warfarin"
            className="w-full rounded-lg border border-[#CFCCC0] bg-[#FAF9F6] px-3 py-2 text-[#111318] focus:border-[#0F5132] focus:bg-white focus:outline-none"
          />
        </label>
        <button
          type="submit"
          disabled={isLoading}
          className="cura-btn-primary w-full px-4 py-2.5 text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
        >
          {isLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
          <span>{isLoading ? 'Querying OpenFDA & RxNorm…' : 'Lookup Official Label'}</span>
        </button>

        <div className="pt-4 border-t border-[#DCDAD0] space-y-3">
          <p className="font-mono-data text-[10px] font-semibold uppercase tracking-wider text-[#0F766E]">
            Quick Curated Pharmacology Pair
          </p>
          <select
            aria-label="Select curated oncology drug"
            value={selectedPairDrug}
            onChange={(e) => {
              setSelectedPairDrug(e.target.value);
              setDrugName(e.target.value.split('(')[0].trim());
            }}
            className="w-full rounded-lg border border-[#CFCCC0] bg-[#FAF9F6] px-3 py-2 text-xs text-[#111318]"
          >
            {ONCOLOGY_DRUG_LIST.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
          <select
            aria-label="Select curated co-medication or gene"
            value={selectedPairCoMed}
            onChange={(e) => {
              setSelectedPairCoMed(e.target.value);
              setCoMedName(e.target.value.split('(')[0].trim());
            }}
            className="w-full rounded-lg border border-[#CFCCC0] bg-[#FAF9F6] px-3 py-2 text-xs text-[#111318]"
          >
            {CO_MED_OR_GENE_LIST.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <div className="rounded-lg border border-[#DCDAD0] bg-[#FAF9F6] p-3 text-xs space-y-1">
            <p className="font-bold text-[#111318]">{pairRef.safetyTier}</p>
            <p className="text-[#4D5361]">{pairRef.oneLineSummary}</p>
          </div>
        </div>
      </form>

      <section className="lg:col-span-7 cura-card-soft p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-[#DCDAD0] pb-3">
          <h2 className="text-base font-extrabold text-[#111318]">Official Label Results</h2>
          <span className="font-mono-data text-[10px] uppercase tracking-wider text-[#4D5361]">
            api.fda.gov · rxnav.nlm.nih.gov
          </span>
        </div>

        {error && (
          <p role="alert" className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-3">
            {error}
          </p>
        )}

        {!fdaRef && !isLoading && !error && (
          <div className="py-10 text-center space-y-2 text-xs text-[#4D5361]">
            <ShieldCheck className="w-7 h-7 text-[#0F5132]/60 mx-auto" />
            <p className="font-semibold text-[#111318]">Enter a medication and click Lookup Official Label</p>
            <p>Retrieves live FDA boxed warnings, interaction excerpts, and NLM RxNorm identifiers.</p>
          </div>
        )}

        {isLoading && (
          <div className="py-10 flex items-center justify-center gap-2 text-sm text-[#4D5361]">
            <Loader2 className="w-4 h-4 animate-spin text-[#0F5132]" />
            <span>Contacting official FDA &amp; NLM registries…</span>
          </div>
        )}

        {fdaRef && (
          <div className="space-y-4 text-xs">
            <div className="flex flex-wrap items-center gap-3 text-[#4D5361]">
              <span>Drug: <strong className="text-[#111318]">{fdaRef.queryDrug}</strong></span>
              {fdaRef.rxCui && (
                <span className="font-mono-data font-bold text-[#0F5132]">RxCUI: {fdaRef.rxCui}</span>
              )}
              {fdaRef.cached && <span className="font-mono-data uppercase">Cached</span>}
            </div>
            {fdaRef.labels.length === 0 ? (
              <p className="text-[#4D5361]">
                No matching FDA label was returned for that exact name. Confirm spelling or ask your oncology pharmacist.
              </p>
            ) : (
              fdaRef.labels.map((label, idx) => (
                <article key={`${label.setId || label.brandName}-${idx}`} className="border border-[#CFCCC0] bg-[#FAF9F6] rounded-xl p-4 space-y-2.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-sm text-[#111318]">
                        {label.brandName} ({label.genericName})
                      </h3>
                      <p className="text-[11px] text-[#4D5361]">
                        {label.manufacturer} · Effective {label.effectiveTime}
                      </p>
                    </div>
                    <a
                      href={label.fdaLabelUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-bold text-[#0F766E] underline"
                    >
                      <span>Full Label</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                  {label.coMedMentionFound !== null && (
                    <p className={`rounded-lg px-3 py-2 border text-[11px] ${
                      label.coMedMentionFound
                        ? 'bg-amber-50 border-amber-300 text-amber-950'
                        : 'bg-white border-[#DCDAD0] text-[#4D5361]'
                    }`}>
                      {label.coMedMentionFound
                        ? `Label mentions “${fdaRef.queryCoMed}”: ${label.coMedMatchContext}`
                        : `No literal mention of “${fdaRef.queryCoMed}” in retrieved label snippet. Absence of mention does not guarantee safety.`}
                    </p>
                  )}
                  {label.boxedWarningSnippet && (
                    <p className="rounded-lg bg-rose-50 border border-rose-200 p-2.5 text-[11px] text-rose-900">
                      <strong>Boxed Warning:</strong> {label.boxedWarningSnippet}
                    </p>
                  )}
                  {label.drugInteractionsSnippet && (
                    <p className="text-[11px] text-[#2A3247] leading-relaxed">
                      <strong>Interactions Excerpt:</strong> {label.drugInteractionsSnippet}
                    </p>
                  )}
                </article>
              ))
            )}
            <p className="text-[11px] text-[#4D5361] border-t border-[#DCDAD0] pt-3">{fdaRef.disclaimer}</p>
          </div>
        )}
      </section>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. PLAIN-LANGUAGE AUDIO & MULTILINGUAL                                     */
/* -------------------------------------------------------------------------- */
function AudioMultilingualTool({ patientProfile }: { patientProfile: PatientProfileData }) {
  const [sourceText, setSourceText] = useState(
    'Your biopsy shows ER-positive and PR-positive breast tissue with an equivocal HER2 2+ result. A confirmatory FISH test is pending to clarify whether HER2-targeted therapy would be helpful. Please review the final result with your oncologist.'
  );
  const [targetLang, setTargetLang] = useState<SupportedLanguageCode>(
    patientProfile.preferredLanguage || 'en'
  );
  const [rate, setRate] = useState<number>(0.92);
  const [translated, setTranslated] = useState<string | null>(null);
  const [isTranslating, setIsTranslating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const activeText = translated || sourceText;

  const handleToggleSpeak = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setError('Read-aloud is not supported in this browser.');
      return;
    }
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    if (!activeText.trim()) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(activeText);
    utterance.rate = rate;
    utterance.lang = targetLang;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleTranslate = async () => {
    if (targetLang === 'en') {
      setTranslated(null);
      return;
    }
    const langObj = SUPPORTED_LANGUAGES.find((l) => l.code === targetLang);
    if (!langObj || !sourceText.trim()) return;
    setIsTranslating(true);
    setError(null);
    try {
      const res = await fetch('/api/translate-cards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetLanguageLabel: langObj.label,
          cardsPayload: {
            headlineSummary: 'Plain-Language Summary',
            calmNarrativeOverview: sourceText.trim(),
            treatmentMatchTitle: '',
            treatmentMatchExplanation: '',
            stageReassurance: '',
            question1: '',
            question2: '',
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Translation unavailable right now.');
      setTranslated(data.calmNarrativeOverview || sourceText);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to translate right now.');
    } finally {
      setIsTranslating(false);
    }
  };

  return (
    <div className="cura-card-soft p-6 space-y-5 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#DCDAD0] pb-4">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="flex items-center gap-2">
            <span className="font-semibold text-[#2A3247]">Language</span>
            <select
              value={targetLang}
              onChange={(e) => {
                setTargetLang(e.target.value as SupportedLanguageCode);
                setTranslated(null);
              }}
              className="rounded-lg border border-[#CFCCC0] bg-[#FAF9F6] px-3 py-1.5 text-[#111318]"
            >
              {SUPPORTED_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>{l.label}</option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2">
            <span className="font-semibold text-[#2A3247]">Pace</span>
            <select
              value={rate}
              onChange={(e) => setRate(Number(e.target.value))}
              className="rounded-lg border border-[#CFCCC0] bg-[#FAF9F6] px-3 py-1.5 text-[#111318]"
            >
              <option value={0.78}>Gentle (0.78×)</option>
              <option value={0.92}>Calm (0.92×)</option>
              <option value={1.0}>Standard (1.0×)</option>
            </select>
          </label>
        </div>

        <div className="flex items-center gap-2">
          {targetLang !== 'en' && (
            <button
              type="button"
              onClick={handleTranslate}
              disabled={isTranslating}
              className="cura-btn-secondary px-4 py-2 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {isTranslating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{isTranslating ? 'Translating…' : 'Translate Text'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleToggleSpeak}
            className="cura-btn-primary px-4 py-2 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            {speaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            <span>{speaking ? 'Stop Reading' : 'Read Aloud'}</span>
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-3">
          {error}
        </p>
      )}

      <label className="block space-y-1.5 text-xs">
        <span className="font-semibold text-[#2A3247]">Text to Listen To or Translate</span>
        <textarea
          rows={5}
          value={sourceText}
          onChange={(e) => {
            setSourceText(e.target.value);
            setTranslated(null);
          }}
          className="w-full rounded-xl border border-[#CFCCC0] bg-[#FAF9F6] p-3.5 text-sm leading-relaxed text-[#111318] focus:border-[#0F5132] focus:bg-white focus:outline-none"
        />
      </label>

      {translated && (
        <div className="rounded-xl border border-[#0F5132]/30 bg-[#DFF2E8]/40 p-4 space-y-1.5">
          <p className="font-mono-data text-[10px] font-semibold uppercase tracking-wider text-[#0F5132]">
            Translated Preview ({SUPPORTED_LANGUAGES.find((l) => l.code === targetLang)?.label})
          </p>
          <p className="text-sm leading-relaxed text-[#111318]">{translated}</p>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. ON-DEVICE DE-ID SCRUBBER                                                */
/* -------------------------------------------------------------------------- */
function DeIdScrubberTool() {
  const [rawText, setRawText] = useState('');
  const [copied, setCopied] = useState(false);

  const scan = useMemo(() => scanAndRedactPII(rawText), [rawText]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(scan.redactedText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([scan.redactedText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cura-deidentified-${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="cura-card-soft p-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-[#111318]">Original Text (Stays in Browser)</h2>
            {rawText && (
              <button
                type="button"
                onClick={() => setRawText('')}
                className="text-xs font-semibold text-[#4D5361] hover:text-rose-700 cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
          <textarea
            rows={10}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder="Paste a report excerpt containing names, DOB, MRN, phone, email, or address to test local scrubbing..."
            className="w-full rounded-xl border border-[#CFCCC0] bg-[#FAF9F6] p-3.5 text-xs font-mono-data leading-relaxed text-[#111318] focus:border-[#0F5132] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="cura-card-soft p-5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold text-[#111318]">Redacted Output</h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!rawText.trim()}
                onClick={handleCopy}
                className="cura-btn-secondary px-3 py-1.5 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-[#0F5132]" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
              <button
                type="button"
                disabled={!rawText.trim()}
                onClick={handleDownload}
                className="cura-btn-primary px-3 py-1.5 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download .txt</span>
              </button>
            </div>
          </div>
          <pre className="min-h-[212px] max-h-[320px] overflow-y-auto whitespace-pre-wrap rounded-xl border border-[#DCDAD0] bg-[#FAF9F6] p-3.5 text-xs font-mono-data leading-relaxed text-[#111318]">
            {rawText.trim() ? scan.redactedText : 'Redacted text will appear here automatically as you type or paste.'}
          </pre>
        </div>
      </div>

      <div className="cura-card-soft p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div>
          {rawText.trim().length === 0 ? (
            <p className="text-[#4D5361]">Runs 100% locally in your browser—nothing is sent to any server.</p>
          ) : scan.totalMatches > 0 ? (
            <p className="font-semibold text-amber-900">
              Detected and scrubbed {scan.totalMatches} possible identifier{scan.totalMatches === 1 ? '' : 's'}:{' '}
              {(Object.entries(scan.countsByCategory) as [PiiCategory, number][])
                .filter(([, count]) => count > 0)
                .map(([cat, count]) => `${PII_CATEGORY_LABELS[cat]} (${count})`)
                .join(' · ')}
            </p>
          ) : (
            <p className="font-semibold text-[#0F5132]">
              No common names, DOBs, MRNs, SSNs, phone numbers, emails, or street addresses detected.
            </p>
          )}
        </div>
        <span className="text-[11px] text-[#4D5361]">Privacy helper only—always review manually before sharing.</span>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 6. CAREGIVER HANDOFF SUMMARY                                               */
/* -------------------------------------------------------------------------- */
function CaregiverHandoffTool({ patientProfile }: { patientProfile: PatientProfileData }) {
  const [nextApptDate, setNextApptDate] = useState('');
  const [note, setNote] = useState('');
  const [includeDx, setIncludeDx] = useState(false);
  const [copied, setCopied] = useState(false);

  const winterLogs = useMemo(
    () => readLocalArray<WinterSymptomLogEntry>(WINTERCARE_STORAGE_KEY_LOGS),
    []
  );
  const careTeamNotes = useMemo(
    () => readLocalArray<CareTeamInstructionNote>(WINTERCARE_STORAGE_KEY_INSTRUCTIONS),
    []
  );

  const message = useMemo(
    () =>
      buildCaregiverHandoffMessage({
        profile: patientProfile,
        nextAppointmentDate: nextApptDate,
        recentUpdateNote: note,
        winterLogs,
        careTeamNotes,
        includeDiagnosisDetails: includeDx,
      }),
    [patientProfile, nextApptDate, note, winterLogs, careTeamNotes, includeDx]
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="cura-card-soft p-6 space-y-5 max-w-4xl">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
        <label className="space-y-1 block">
          <span className="font-semibold text-[#2A3247]">Next appointment date (optional)</span>
          <input
            type="text"
            value={nextApptDate}
            onChange={(e) => setNextApptDate(e.target.value)}
            placeholder="e.g., Jan 12, 2027 at 10:30 AM"
            className="w-full rounded-lg border border-[#CFCCC0] bg-[#FAF9F6] px-3 py-2 text-[#111318] focus:border-[#0F5132] focus:bg-white focus:outline-none"
          />
        </label>
        <label className="flex items-center gap-2 pt-5 cursor-pointer text-[#2A3247]">
          <input
            type="checkbox"
            checked={includeDx}
            onChange={(e) => setIncludeDx(e.target.checked)}
            className="accent-[#0F5132] cursor-pointer"
          />
          <span>Include cancer focus &amp; active therapy from local profile</span>
        </label>
      </div>

      <label className="block space-y-1 text-xs">
        <span className="font-semibold text-[#2A3247]">Personal note for family / caregivers</span>
        <textarea
          rows={3}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="e.g., Energy was steady today; resting this afternoon and would appreciate help with dinner Friday."
          className="w-full rounded-lg border border-[#CFCCC0] bg-[#FAF9F6] px-3 py-2 text-[#111318] focus:border-[#0F5132] focus:bg-white focus:outline-none"
        />
      </label>

      <pre className="whitespace-pre-wrap rounded-xl border border-[#DCDAD0] bg-[#FAF9F6] p-4 text-xs font-mono-data leading-relaxed text-[#111318]">
        {message}
      </pre>

      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={handleCopy}
          className="cura-btn-primary px-4 py-2 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? 'Copied Update' : 'Copy Update'}</span>
        </button>
        <a
          href={`mailto:?subject=${encodeURIComponent('Care Update')}&body=${encodeURIComponent(message)}`}
          className="cura-btn-secondary px-4 py-2 text-xs font-bold inline-flex items-center gap-1.5"
        >
          <Mail className="w-3.5 h-3.5" />
          <span>Open in Email App</span>
        </a>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 7. RED-FLAG SYMPTOM TRIAGE                                                 */
/* -------------------------------------------------------------------------- */
function RedFlagsTool() {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const evaluation = evaluateSelectedRedFlags(selectedIds);

  const toggleId = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div className="space-y-5">
      <div
        role="status"
        className={`rounded-xl border p-5 space-y-1.5 ${
          evaluation.highestTier === 'emergency_er'
            ? 'bg-rose-50 border-rose-300 text-rose-950'
            : evaluation.highestTier === 'call_oncology_same_day'
            ? 'bg-amber-50 border-amber-300 text-amber-950'
            : evaluation.highestTier === 'monitor_and_log'
            ? 'bg-[#DFF2E8]/60 border-[#0F5132]/30 text-[#111318]'
            : 'bg-white border-[#CFCCC0] text-[#111318]'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-bold text-base">{evaluation.headline}</p>
            <p className="text-sm leading-relaxed mt-1">{evaluation.guidance}</p>
          </div>
          {selectedIds.length > 0 && (
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="text-xs font-bold underline shrink-0 cursor-pointer"
            >
              Clear checks
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {RED_FLAG_TRIAGE_ITEMS.map((item) => {
          const checked = selectedIds.includes(item.id);
          const tierColor =
            item.tier === 'emergency_er'
              ? 'text-rose-800'
              : item.tier === 'call_oncology_same_day'
              ? 'text-amber-800'
              : 'text-[#0F5132]';
          const tierLabel =
            item.tier === 'emergency_er'
              ? 'ER / Emergency'
              : item.tier === 'call_oncology_same_day'
              ? 'Call Team Today'
              : 'Monitor & Log';
          return (
            <label
              key={item.id}
              className={`rounded-xl border p-4 cursor-pointer flex items-start gap-3 transition-colors ${
                checked ? 'bg-white border-[#0F5132]' : 'bg-white border-[#DCDAD0] hover:border-[#CFCCC0]'
              }`}
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => toggleId(item.id)}
                className="mt-1 accent-[#0F5132] cursor-pointer"
              />
              <div className="space-y-1 text-xs flex-1">
                <span className={`font-mono-data text-[10px] font-bold uppercase tracking-wider ${tierColor}`}>
                  {tierLabel}
                </span>
                <p className="font-bold text-sm text-[#111318]">{item.symptom}</p>
                <p className="text-[#4D5361] leading-relaxed">{item.actionStep}</p>
                <a
                  href={item.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0F766E] underline"
                >
                  <span>{item.sourceLabel}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </label>
          );
        })}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 8. VISUAL ONCOLOGY TIMELINE                                                */
/* -------------------------------------------------------------------------- */
function TimelineTool({ patientProfile }: { patientProfile: PatientProfileData }) {
  const [winterLogs, setWinterLogs] = useState<WinterSymptomLogEntry[]>(() =>
    readLocalArray<WinterSymptomLogEntry>(WINTERCARE_STORAGE_KEY_LOGS)
  );
  const [careTeamNotes, setCareTeamNotes] = useState<CareTeamInstructionNote[]>(() =>
    readLocalArray<CareTeamInstructionNote>(WINTERCARE_STORAGE_KEY_INSTRUCTIONS)
  );
  const savedReports = useMemo(
    () =>
      readLocalArray<{ id: string; savedAt: string; title?: string; documentCategory?: string }>(
        'cura_evidence_report_history_v2'
      )
        .filter((i) => typeof i.id === 'string' && typeof i.savedAt === 'string')
        .map((i) => ({
          id: i.id,
          savedAt: i.savedAt,
          title: i.title || 'Saved Report',
          documentCategory: i.documentCategory || 'Oncology Report',
        })),
    []
  );

  const [symptomType, setSymptomType] = useState<string>(WINTER_SYMPTOM_TYPES[0]);
  const [severity, setSeverity] = useState<WinterSymptomSeverity>('mild');
  const [cycleDay, setCycleDay] = useState('');

  const handleQuickLog = (e: React.FormEvent) => {
    e.preventDefault();
    const entry: WinterSymptomLogEntry = {
      id: `tl-${Date.now()}`,
      recordedAt: new Date().toISOString().slice(0, 16),
      symptomType,
      severity,
      duration: '',
      cycleDay: cycleDay.trim(),
      possibleColdExposure: '',
      notes: '',
      entryOrigin: 'patient_reported_observation',
    };
    const next = [entry, ...winterLogs].slice(0, 50);
    setWinterLogs(next);
    try {
      localStorage.setItem(WINTERCARE_STORAGE_KEY_LOGS, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
    setCycleDay('');
  };

  return (
    <div className="space-y-5">
      <form
        onSubmit={handleQuickLog}
        className="cura-card-soft p-4 flex flex-wrap items-end gap-3 text-xs"
      >
        <label className="space-y-1 flex-1 min-w-[200px]">
          <span className="font-semibold text-[#2A3247]">Quick-Add Observation</span>
          <select
            value={symptomType}
            onChange={(e) => setSymptomType(e.target.value)}
            className="w-full rounded-lg border border-[#CFCCC0] bg-[#FAF9F6] px-3 py-2 text-[#111318]"
          >
            {WINTER_SYMPTOM_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </label>
        <label className="space-y-1 w-36">
          <span className="font-semibold text-[#2A3247]">Severity</span>
          <select
            value={severity}
            onChange={(e) => setSeverity(e.target.value as WinterSymptomSeverity)}
            className="w-full rounded-lg border border-[#CFCCC0] bg-[#FAF9F6] px-3 py-2 text-[#111318]"
          >
            <option value="mild">Mild</option>
            <option value="moderate">Moderate</option>
            <option value="severe">Severe</option>
          </select>
        </label>
        <label className="space-y-1 w-40">
          <span className="font-semibold text-[#2A3247]">Cycle Day (optional)</span>
          <input
            type="text"
            value={cycleDay}
            onChange={(e) => setCycleDay(e.target.value)}
            placeholder="e.g., Day 3"
            className="w-full rounded-lg border border-[#CFCCC0] bg-[#FAF9F6] px-3 py-2 text-[#111318]"
          />
        </label>
        <button
          type="submit"
          className="cura-btn-primary px-4 py-2 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ClipboardPlus className="w-3.5 h-3.5" />
          <span>Add to Timeline</span>
        </button>
        {(winterLogs.length > 0 || careTeamNotes.length > 0) && (
          <button
            type="button"
            onClick={() => {
              setWinterLogs([]);
              setCareTeamNotes([]);
              try {
                localStorage.removeItem(WINTERCARE_STORAGE_KEY_LOGS);
                localStorage.removeItem(WINTERCARE_STORAGE_KEY_INSTRUCTIONS);
              } catch {
                // ignore
              }
            }}
            className="px-3 py-2 text-xs font-semibold text-rose-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear Logs</span>
          </button>
        )}
      </form>

      <OncologyTimelinePanel
        winterLogs={winterLogs}
        careTeamNotes={careTeamNotes}
        savedReports={savedReports}
        treatmentContext={`${patientProfile.cancerType} · ${patientProfile.currentPrimaryMedication}`}
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 9. PUBMED & NCI LITERATURE SEARCH                                          */
/* -------------------------------------------------------------------------- */
const PUBMED_SUGGESTIONS = [
  'HER2 2+ equivocal breast cancer',
  'oxaliplatin cold neuropathy',
  'EGFR exon 19 deletion osimertinib',
  'triple negative breast cancer immunotherapy',
];

function PubMedSearchTool({ patientProfile }: { patientProfile: PatientProfileData }) {
  const defaultTopic =
    patientProfile.keyBiomarkerOrGene?.split('(')[0].trim() || PUBMED_SUGGESTIONS[0];
  const [query, setQuery] = useState(defaultTopic);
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
        body: JSON.stringify({ query: clean, maxResults: 8 }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data?.error || 'Could not reach PubMed right now.');
      setResult(data as PubMedSearchResponse);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load PubMed evidence.');
      setResult(null);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void runSearch(query);
        }}
        className="cura-card-soft p-5 space-y-3"
      >
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search biomarker, drug, or diagnosis on PubMed..."
            className="flex-1 rounded-lg border border-[#CFCCC0] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#111318] focus:border-[#0F5132] focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={isLoading}
            className="cura-btn-primary px-5 py-2.5 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            {isLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
            <span>Search PubMed</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#4D5361]">
          <span className="font-semibold">Try:</span>
          {PUBMED_SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => {
                setQuery(s);
                void runSearch(s);
              }}
              className="text-[#0F5132] hover:underline cursor-pointer"
            >
              {s}
            </button>
          ))}
          <a
            href="https://www.cancer.gov/publications/dictionaries/cancer-terms"
            target="_blank"
            rel="noopener noreferrer"
            className="ml-auto inline-flex items-center gap-1 font-semibold text-[#0F766E] underline"
          >
            <span>NCI Dictionary</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </form>

      {error && (
        <p role="alert" className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-3">
          {error}
        </p>
      )}

      {isLoading && (
        <div className="py-10 flex items-center justify-center gap-2 text-sm text-[#4D5361]">
          <Loader2 className="w-4 h-4 animate-spin text-[#0F5132]" />
          <span>Querying NCBI PubMed live index…</span>
        </div>
      )}

      {!isLoading && result && (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-[#4D5361]">
            <span>
              {result.totalCount.toLocaleString()} indexed records · showing {result.articles.length}
            </span>
            {result.cached && (
              <span className="font-mono-data uppercase text-[#0F766E]">Cached</span>
            )}
          </div>
          {result.articles.length === 0 ? (
            <div className="cura-card-soft p-6 text-sm text-[#4D5361]">
              No indexed PubMed entries matched that phrase. Try a shorter biomarker or drug term.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {result.articles.map((article) => (
                <article key={article.pmid} className="cura-card-soft p-5 space-y-2">
                  <div className="flex items-start gap-2">
                    <BookOpen className="w-4 h-4 text-[#0F5132] shrink-0 mt-0.5" />
                    <h3 className="text-sm font-bold text-[#111318] leading-snug">{article.title}</h3>
                  </div>
                  <p className="text-xs text-[#4D5361]">
                    {article.journal} · {article.pubDate}
                  </p>
                  {article.authors.length > 0 && (
                    <p className="text-[11px] text-[#6B7280]">{article.authors.join(', ')}</p>
                  )}
                  <div className="pt-2 flex flex-wrap gap-3 text-xs">
                    <a
                      href={article.pubmedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-bold text-[#0F5132] underline"
                    >
                      <span>PMID {article.pmid}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    {article.doiUrl && article.doi && (
                      <a
                        href={article.doiUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[#0F766E] underline"
                      >
                        <span>DOI: {article.doi}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
          <p className="text-[11px] text-[#4D5361] border-t border-[#DCDAD0] pt-3">{result.disclaimer}</p>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 10. FINANCIAL TOXICITY & WINTER SUPPORT NAVIGATOR                          */
/* -------------------------------------------------------------------------- */
function AidSupportTool() {
  const [category, setCategory] = useState<SupportResourceCategory | 'all'>('all');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return SUPPORT_RESOURCES.filter((res) => {
      if (category !== 'all' && res.category !== category) return false;
      if (!q) return true;
      return (
        res.name.toLowerCase().includes(q) ||
        res.summary.toLowerCase().includes(q) ||
        res.whatToAskFor.toLowerCase().includes(q)
      );
    });
  }, [category, search]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#DCDAD0] pb-3">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {(
            [
              'all',
              'copay_financial',
              'transportation',
              'winter_utility',
              'counseling_navigation',
              'education_second_opinion',
            ] as const
          ).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`text-xs font-bold pb-1.5 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                category === cat
                  ? 'border-[#0F5132] text-[#0F5132]'
                  : 'border-transparent text-[#4D5361] hover:text-[#111318]'
              }`}
            >
              {SUPPORT_CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter programs..."
          className="rounded-lg border border-[#CFCCC0] bg-white px-3 py-1.5 text-xs text-[#111318] md:w-52 focus:border-[#0F5132] focus:outline-none"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((res) => (
          <article
            key={res.id}
            className="cura-card-soft p-5 flex flex-col justify-between gap-4"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 font-mono-data text-[10px] font-semibold uppercase tracking-wider text-[#0F766E]">
                <span>{res.categoryLabel}</span>
                <span className="text-[#6B7280]">{res.region}</span>
              </div>
              <h2 className="text-sm font-extrabold text-[#111318]">{res.name}</h2>
              <p className="text-xs text-[#4D5361] leading-relaxed">{res.summary}</p>
              <p className="text-[11px] text-[#2A3247]">
                <strong>What to ask for:</strong> {res.whatToAskFor}
              </p>
            </div>
            <a
              href={res.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F5132] hover:underline"
            >
              <span>Visit {res.verifiedDomain}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </article>
        ))}
      </div>

      <p className="text-[11px] text-[#4D5361]">
        Funding windows and eligibility vary by program and location. Confirm current availability directly on each organization’s official website or with your oncology social worker.
      </p>
    </div>
  );
}
