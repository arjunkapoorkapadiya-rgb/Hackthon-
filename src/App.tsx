import React, { useState, useRef, useEffect } from 'react';
import {
  SAMPLE_CLINICAL_REPORTS,
  SAMPLE_DIAGNOSTIC_CASES,
  SampleClinicalReport,
  SampleDiagnosticCase,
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
  Upload,
  Volume2,
  VolumeX,
  ArrowRight,
  Sparkles,
  Check,
  Copy,
  Heart,
  FileText,
  Activity,
  ShieldCheck,
  CheckCircle2,
  Wind,
} from 'lucide-react';

type GentleTab = 'report' | 'calm' | 'diagnosis' | 'daily-care';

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
    gentleAction: 'Put the phone down for 15 minutes, drink a warm glass of water, and take 3 slow breaths with the circle on the left.',
  },
  {
    id: 'night-fear',
    feelingLabel: 'Feeling scared or awake at 2 AM',
    shortTitle: 'Everything looks heavier in the middle of the night.',
    comfortMessage:
      'You are not alone right now. Your body is working hard for you, and your care team has a clear step-by-step plan waiting for you in the morning.',
    gentleAction: 'Tap "Read to Me Softly" above, close your eyes, and let your shoulders drop away from your ears.',
  },
  {
    id: 'chemo-fatigue',
    feelingLabel: 'Feeling exhausted or guilty for resting',
    shortTitle: 'Resting is not falling behind—resting is how your body heals.',
    comfortMessage:
      'Fatigue during treatment is a sign that your healthy cells are repairing and rebuilding. Give yourself full permission to do nothing today.',
    gentleAction: 'Ask a loved one to handle one small chore today so you can take a guilt-free nap.',
  },
  {
    id: 'caregiver-heart',
    feelingLabel: 'I am a caregiver feeling overwhelmed',
    shortTitle: 'Your love and presence already mean more than perfection.',
    comfortMessage:
      'You do not need to memorize every medical word to be an extraordinary caregiver. Just sitting beside them and taking one step at a time is enough.',
    gentleAction: 'Use the 2-question checklist in the Report tab so you don’t have to hold everything in your head.',
  },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<GentleTab>('report');

  // Interactive Hero Slider: 1 = Ultra-Gentle (Fewest Words), 2 = Balanced, 3 = Doctor View
  const [simplicityLevel, setSimplicityLevel] = useState<number>(1);
  const [showDoctorNotes, setShowDoctorNotes] = useState<boolean>(false);

  // Interactive Breathing Sanctuary State
  const [isBreathingActive, setIsBreathingActive] = useState<boolean>(true);
  const [breathPhase, setBreathPhase] = useState<'Breathe In Gently...' | 'Hold Softly...' | 'Let Go Slowly...'>('Breathe In Gently...');
  const [selectedMentalCardId, setSelectedMentalCardId] = useState<string>(MENTAL_HEALTH_CARDS[0].id);

  const workspaceRef = useRef<HTMLDivElement>(null);

  // Voice Reading & Clipboard Feedback
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [checkedQuestions, setCheckedQuestions] = useState<Record<number, boolean>>({ 0: true });

  // =========================================================================
  // TAB 1: GENTLE REPORT TRANSLATOR STATE
  // =========================================================================
  const [selectedSampleReportId, setSelectedSampleReportId] = useState<string>(SAMPLE_CLINICAL_REPORTS[0].id);
  const [reportText, setReportText] = useState<string>(SAMPLE_CLINICAL_REPORTS[0].rawReportText);
  const [uploadedFile, setUploadedFile] = useState<{ name: string; mimeType: string; base64: string } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isAnalyzingReport, setIsAnalyzingReport] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);
  const [reportResult, setReportResult] = useState<ReportAnalysisResult>(
    PRESET_REPORT_ANALYSES[SAMPLE_CLINICAL_REPORTS[0].id]
  );
  const [showPasteBox, setShowPasteBox] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // =========================================================================
  // TAB 3: CALM DIAGNOSIS & TREATMENT MATCHER STATE
  // =========================================================================
  const [selectedCaseId, setSelectedCaseId] = useState<string>(SAMPLE_DIAGNOSTIC_CASES[0].id);
  const [presentingSymptoms, setPresentingSymptoms] = useState<string>(SAMPLE_DIAGNOSTIC_CASES[0].presentingSymptoms);
  const [biomarkersAndLabs, setBiomarkersAndLabs] = useState<string>(SAMPLE_DIAGNOSTIC_CASES[0].biomarkersAndLabs);
  const [genomicProfile, setGenomicProfile] = useState<string>(SAMPLE_DIAGNOSTIC_CASES[0].genomicProfile);
  const [isDiagnosing, setIsDiagnosing] = useState(false);
  const [diagnosisResult, setDiagnosisResult] = useState<DiagnosisSynthesisResult>(
    PRESET_DIAGNOSIS_SYNTHESES[SAMPLE_DIAGNOSTIC_CASES[0].id]
  );
  const [showCustomDiagnosisInput, setShowCustomDiagnosisInput] = useState<boolean>(false);

  // =========================================================================
  // TAB 4: SAFE MEDS, SYMPTOM RELIEF & $0 COPAY HELPER STATE
  // =========================================================================
  const [dailyCareMode, setDailyCareMode] = useState<'safety' | 'symptom' | 'copay'>('safety');
  const [selectedOncologyDrug, setSelectedOncologyDrug] = useState<string>(ONCOLOGY_DRUG_LIST[0]);
  const [selectedCoMedOrGene, setSelectedCoMedOrGene] = useState<string>(CO_MED_OR_GENE_LIST[6]);
  const [interactionResult, setInteractionResult] = useState<DrugInteractionResult>(
    LookupInstantInteraction(ONCOLOGY_DRUG_LIST[0], CO_MED_OR_GENE_LIST[6])
  );
  const [selectedSymptomId, setSelectedSymptomId] = useState<string>(SYMPTOM_TRIAGE_ITEMS[3].id);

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

  const scrollToWorkspace = (targetTab?: GentleTab) => {
    if (targetTab) {
      setActiveTab(targetTab);
    }
    setTimeout(() => {
      workspaceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 40);
  };

  const toggleReadAloud = (textToSpeak: string) => {
    if (!('speechSynthesis' in window)) return;
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    utterance.rate = 0.9;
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

  const handleSelectSampleReport = (sample: SampleClinicalReport) => {
    setSelectedSampleReportId(sample.id);
    setReportText(sample.rawReportText);
    setUploadedFile(null);
    setReportError(null);
    if (PRESET_REPORT_ANALYSES[sample.id]) {
      setReportResult(PRESET_REPORT_ANALYSES[sample.id]);
    }
  };

  const handleFileProcess = (file: File) => {
    setReportError(null);
    setSelectedSampleReportId('');
    if (file.type === 'text/plain' || file.name.endsWith('.txt') || file.name.endsWith('.md')) {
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
    } catch (err: any) {
      setReportError(err.message || 'Please try again in a moment.');
    } finally {
      setIsAnalyzingReport(false);
    }
  };

  const handleSelectDiagnosticCase = (c: SampleDiagnosticCase) => {
    setSelectedCaseId(c.id);
    setPresentingSymptoms(c.presentingSymptoms);
    setBiomarkersAndLabs(c.biomarkersAndLabs);
    setGenomicProfile(c.genomicProfile);
    if (PRESET_DIAGNOSIS_SYNTHESES[c.id]) {
      setDiagnosisResult(PRESET_DIAGNOSIS_SYNTHESES[c.id]);
    }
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
      }
    } finally {
      setIsDiagnosing(false);
    }
  };

  const handlePickInteractionPair = (drug: string, coMed: string) => {
    setSelectedOncologyDrug(drug);
    setSelectedCoMedOrGene(coMed);
    setInteractionResult(LookupInstantInteraction(drug, coMed));
  };

  const activeMentalCard =
    MENTAL_HEALTH_CARDS.find((c) => c.id === selectedMentalCardId) || MENTAL_HEALTH_CARDS[0];

  const activeSymptom =
    SYMPTOM_TRIAGE_ITEMS.find((s) => s.id === selectedSymptomId) || SYMPTOM_TRIAGE_ITEMS[3];

  return (
    <div className="min-h-screen bg-white text-[#111827] flex flex-col overflow-x-hidden">
      {/* ===================================================================== */}
      {/* TOP BAR CONTRACT: 3 Clean Zones, Calm & Uncluttered                   */}
      {/* ===================================================================== */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-100 px-6 lg:px-16 py-4 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="text-2xl font-display font-extrabold tracking-tight text-slate-950 whitespace-nowrap shrink-0"
        >
          cura<span className="text-[#2563EB]">.</span>
        </a>

        {/* Zone 2: 4 Simple, Comforting Links */}
        <nav className="hidden md:flex items-center gap-8 text-sm font-semibold text-slate-600">
          <button
            onClick={() => scrollToWorkspace('report')}
            className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'report' ? 'text-slate-950 underline underline-offset-8 decoration-[#2563EB] decoration-2' : 'hover:text-slate-950'
            }`}
          >
            Understand Report
          </button>
          <button
            onClick={() => scrollToWorkspace('calm')}
            className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'calm' ? 'text-slate-950 underline underline-offset-8 decoration-[#2563EB] decoration-2' : 'hover:text-slate-950'
            }`}
          >
            Calm & Breathe
          </button>
          <button
            onClick={() => scrollToWorkspace('diagnosis')}
            className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'diagnosis' ? 'text-slate-950 underline underline-offset-8 decoration-[#2563EB] decoration-2' : 'hover:text-slate-950'
            }`}
          >
            Treatment Match
          </button>
          <button
            onClick={() => scrollToWorkspace('daily-care')}
            className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'daily-care' ? 'text-slate-950 underline underline-offset-8 decoration-[#2563EB] decoration-2' : 'hover:text-slate-950'
            }`}
          >
            Daily Care Helper
          </button>
        </nav>

        {/* Zone 3: 1 Gentle Primary Button */}
        <div className="flex items-center shrink-0">
          <button
            onClick={() => scrollToWorkspace('calm')}
            className="px-5 py-2 text-xs font-bold text-slate-950 bg-white border-2 border-slate-900 rounded-full hover:bg-slate-950 hover:text-white transition-all cursor-pointer whitespace-nowrap shrink-0"
          >
            Take a Breath
          </button>
        </div>
      </header>

      {/* ===================================================================== */}
      {/* HERO SECTION: Warm, Gentle, Minimal Text, Moyo-Inspired Geometry      */}
      {/* ===================================================================== */}
      <section className="relative bg-white pt-10 pb-14 lg:pt-14 lg:pb-20 px-6 lg:px-16 max-w-[1360px] w-full mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Column: Reassuring Headline, 1 Short Sentence, 2 Simple Buttons */}
          <div className="lg:col-span-6 space-y-6 relative z-10">
            <p className="text-xs font-bold tracking-widest uppercase text-[#E11D48]">
              GENTLE CANCER COMPANION
            </p>

            {/* Headline with Sunset Coral-Orange Gradient Circle */}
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
              No scary medical jargon. No walls of text. Just calm, plain-English answers and gentle support for you and your family.
            </p>

            {/* Primary Actions */}
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                onClick={() => scrollToWorkspace('report')}
                className="px-8 py-4 rounded-full bg-[#18181B] text-white text-sm font-bold hover:bg-[#2563EB] transition-colors cursor-pointer shadow-lg shadow-slate-900/10 whitespace-nowrap shrink-0"
              >
                Translate My Report
              </button>

              <button
                onClick={() => scrollToWorkspace('calm')}
                className="px-6 py-4 rounded-full bg-blue-50 text-[#2563EB] text-sm font-bold hover:bg-blue-100 transition-colors cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <Heart className="w-4 h-4 fill-[#2563EB]" />
                <span>I Feel Overwhelmed</span>
              </button>
            </div>
          </div>

          {/* Right Column: Moyo-Inspired Diagonal Color Ribbons + Soothing Card & Slider */}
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
                  Good News First
                </span>
                <button
                  onClick={() => toggleReadAloud(reportResult.headlineSummary)}
                  className="px-3.5 py-1.5 rounded-full bg-blue-50 text-[#2563EB] text-xs font-bold hover:bg-blue-100 transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  {isSpeaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                  <span>{isSpeaking ? 'Stop Voice' : 'Read to Me'}</span>
                </button>
              </div>

              <p className="text-lg font-display font-bold text-slate-900 leading-snug">
                “{reportResult.headlineSummary}”
              </p>

              <div className="flex items-center justify-between pt-2">
                <div className="flex items-center gap-1.5">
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
                  {simplicityLevel === 1 ? 'Ultra-Gentle' : simplicityLevel === 2 ? 'Simple' : 'Full View'}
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

      {/* ===================================================================== */}
      {/* 4 SIMPLE, CALM SPACES: Spacious, Easy to Tap, Zero Overwhelm          */}
      {/* ===================================================================== */}
      <main
        ref={workspaceRef}
        className="flex-1 max-w-[1240px] w-full mx-auto px-6 lg:px-16 py-10 space-y-10"
      >
        {/* 4 Big Friendly Buttons */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[
            {
              id: 'report' as GentleTab,
              title: '1. Explain My Report',
              sub: '3 simple, hopeful takeaways',
              icon: FileText,
              color: 'text-[#2563EB]',
            },
            {
              id: 'calm' as GentleTab,
              title: '2. Calm & Breathe',
              sub: 'Ease anxiety & fear now',
              icon: Heart,
              color: 'text-[#E11D48]',
            },
            {
              id: 'diagnosis' as GentleTab,
              title: '3. Diagnosis & Pills',
              sub: 'Gentle treatment matcher',
              icon: Activity,
              color: 'text-emerald-600',
            },
            {
              id: 'daily-care' as GentleTab,
              title: '4. Safe Meds & Relief',
              sub: 'Food, symptoms & $0 copay',
              icon: ShieldCheck,
              color: 'text-purple-600',
            },
          ].map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`p-5 rounded-3xl text-left transition-all cursor-pointer flex items-center gap-4 ${
                  isActive
                    ? 'bg-slate-950 text-white shadow-xl shadow-slate-950/15'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-900'
                }`}
              >
                <div
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                    isActive ? 'bg-white/15 text-[#6EE7B7]' : `bg-white shadow-2xs ${item.color}`
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm sm:text-base font-display font-bold truncate">
                    {item.title}
                  </div>
                  <div className={`text-xs truncate ${isActive ? 'text-slate-300' : 'text-slate-500'}`}>
                    {item.sub}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* ===================================================================== */}
        {/* SPACE 1: EXPLAIN MY REPORT (Ultra-Simple, Reassuring, Big Typography) */}
        {/* ===================================================================== */}
        {activeTab === 'report' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Side: Simple Upload or 1-Click Sample */}
            <div className="lg:col-span-4 space-y-5 bg-slate-50 p-6 rounded-3xl">
              <div className="space-y-1">
                <h2 className="text-lg font-display font-bold text-slate-950">
                  Choose or Drop Your Report
                </h2>
                <p className="text-xs text-slate-500">
                  Tap an example below, or drop a photo/PDF of your report.
                </p>
              </div>

              {/* 3 Big Friendly Example Buttons */}
              <div className="space-y-2">
                {[
                  { sample: SAMPLE_CLINICAL_REPORTS[0], label: 'Lung Biopsy Example' },
                  { sample: SAMPLE_CLINICAL_REPORTS[1], label: 'Breast Biopsy Example' },
                  { sample: SAMPLE_CLINICAL_REPORTS[2], label: 'Colon Post-Surgery Example' },
                ].map(({ sample, label }) => {
                  const isSelected = selectedSampleReportId === sample.id && !uploadedFile;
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

              {/* Simple Drop Box */}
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
                  {uploadedFile ? `Loaded: ${uploadedFile.name}` : 'Upload Photo or PDF of Report'}
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Tap here to choose from your phone or computer
                </p>
              </div>

              {/* Optional Paste Text Toggle (Hidden by default so screen stays calm!) */}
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
                  <span>{isAnalyzingReport ? 'Translating Gently...' : 'Explain My Report Now'}</span>
                </button>
              )}

              {reportError && (
                <p className="text-xs text-rose-600 font-semibold">{reportError}</p>
              )}
            </div>

            {/* Right Side: Only 3 Calm, Spacious, Reassuring Cards! */}
            <div className="lg:col-span-8 space-y-6">
              {/* Card 1: The Reassuring Bottom Line + Read Aloud */}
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
                      {isSpeaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                      <span>{isSpeaking ? 'Stop Reading' : 'Read Out Loud to Me'}</span>
                    </button>

                    <button
                      onClick={() => handleCopySummary(reportResult.headlineSummary)}
                      className="px-3.5 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      {copiedSummary ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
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

              {/* Card 2 & Card 3 Side by Side: Simple Treatment Match + 2 Questions for Your Doctor */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Card 2: The Gentle Treatment Match */}
                <div className="rounded-3xl bg-slate-50 p-6 sm:p-7 space-y-3">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#2563EB]">
                    2. TREATMENT MADE FOR YOU
                  </span>
                  {reportResult.biomarkerAndGenomicInsights[0] && (
                    <>
                      <h4 className="text-xl font-display font-bold text-slate-950">
                        {reportResult.biomarkerAndGenomicInsights[0].matchedTargetedOrImmunotherapyOptions}
                      </h4>
                      <p className="text-sm text-slate-600 leading-relaxed">
                        {reportResult.biomarkerAndGenomicInsights[0].plainExplanation}
                      </p>
                    </>
                  )}
                  <div className="pt-2 text-xs font-bold text-emerald-700">
                    ✓ {reportResult.anatomicalAndStageBreakdown.whatTheStageMeansForTreatment}
                  </div>
                </div>

                {/* Card 3: 2 Simple Questions to Ask Your Doctor */}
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
                            setCheckedQuestions((prev) => ({ ...prev, [idx]: !prev[idx] }))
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

              {/* Optional Word-by-Word Jargon Helper (Only shown if slider is >= 2) */}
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
        )}

        {/* ===================================================================== */}
        {/* SPACE 2: CALM & BREATHE (Mental Health & Emotional Sanctuary)         */}
        {/* ===================================================================== */}
        {activeTab === 'calm' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left Side: Interactive Guided Breathing Circle */}
            <div className="lg:col-span-5 rounded-3xl bg-gradient-to-b from-blue-50/70 to-emerald-50/70 p-8 text-center space-y-6 flex flex-col items-center justify-center min-h-[380px]">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#2563EB]">
                <Wind className="w-4 h-4" />
                <span>Guided 4-Second Calm Breathing</span>
              </div>

              {/* Animated Breathing Circle */}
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
                Follow the circle as it expands and softens. Three slow breaths lower cortisol and steady your heart rate.
              </p>

              <button
                onClick={() => setIsBreathingActive(!isBreathingActive)}
                className="px-5 py-2 rounded-full bg-white text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer shadow-2xs"
              >
                {isBreathingActive ? 'Pause Animation' : 'Resume Breathing Circle'}
              </button>
            </div>

            {/* Right Side: "How are you feeling right now?" Emotional Relief Cards */}
            <div className="lg:col-span-7 space-y-5">
              <div>
                <h2 className="text-2xl font-display font-extrabold text-slate-950">
                  How are you feeling right now?
                </h2>
                <p className="text-sm text-slate-500 mt-0.5">
                  Tap what matches your heart today for a calm reminder.
                </p>
              </div>

              {/* 4 Feeling Buttons */}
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
                      <Heart className={`w-4 h-4 shrink-0 ${isSelected ? 'text-[#FF5E4D] fill-[#FF5E4D]' : 'text-slate-300'}`} />
                    </button>
                  );
                })}
              </div>

              {/* Active Comfort Card */}
              <div className="rounded-3xl bg-slate-50 p-7 sm:p-8 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#E11D48]">
                    A Gentle Reminder For You
                  </span>
                  <button
                    onClick={() =>
                      toggleReadAloud(`${activeMentalCard.shortTitle}. ${activeMentalCard.comfortMessage}`)
                    }
                    className="px-4 py-1.5 rounded-full bg-white text-xs font-bold text-[#2563EB] flex items-center gap-1.5 cursor-pointer shadow-2xs"
                  >
                    {isSpeaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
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
        )}

        {/* ===================================================================== */}
        {/* SPACE 3: CALM DIAGNOSIS & TREATMENT MATCHER                           */}
        {/* ===================================================================== */}
        {activeTab === 'diagnosis' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Side: 3 Simple Case Buttons + Optional Custom Input */}
            <div className="lg:col-span-4 space-y-4 bg-slate-50 p-6 rounded-3xl">
              <h2 className="text-lg font-display font-bold text-slate-950">
                Select or Enter Symptoms & Markers
              </h2>

              <div className="space-y-2">
                {[
                  { c: SAMPLE_DIAGNOSTIC_CASES[2], label: 'Never-Smoker Lung (ALK+)' },
                  { c: SAMPLE_DIAGNOSTIC_CASES[0], label: 'Pancreatic BRCA2 Match' },
                  { c: SAMPLE_DIAGNOSTIC_CASES[1], label: 'Acute Leukemia (FLT3+)' },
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
                onClick={() => setShowCustomDiagnosisInput(!showCustomDiagnosisInput)}
                className="text-xs font-bold text-[#2563EB] hover:underline cursor-pointer pt-1 block"
              >
                {showCustomDiagnosisInput ? 'Hide custom symptom box' : '+ Enter your own symptoms or lab markers'}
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
                  <button
                    onClick={handleRunDiagnosis}
                    disabled={isDiagnosing}
                    className="w-full py-3 rounded-full bg-[#2563EB] text-white text-xs font-bold cursor-pointer"
                  >
                    {isDiagnosing ? 'Finding Match...' : 'Find My Treatment Match'}
                  </button>
                </div>
              )}
            </div>

            {/* Right Side: 2 Simple, Encouraging Cards + Optional Doctor Details Toggle */}
            <div className="lg:col-span-8 space-y-6">
              {/* Main Encouraging Diagnosis & Hope Card */}
              <div className="rounded-3xl bg-slate-950 text-white p-7 sm:p-8 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#6EE7B7]">
                    {diagnosisResult.primaryDiagnosis.diagnosticConfidenceScore}
                  </span>
                  <button
                    onClick={() => setShowDoctorNotes(!showDoctorNotes)}
                    className="px-3.5 py-1 rounded-full bg-white/15 hover:bg-white/25 text-xs font-bold text-white cursor-pointer"
                  >
                    {showDoctorNotes ? 'Hide Doctor Details' : 'Show Doctor Details'}
                  </button>
                </div>

                <h3 className="text-2xl sm:text-3xl font-display font-extrabold leading-snug">
                  {diagnosisResult.primaryDiagnosis.diseaseEntity}
                </h3>

                <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
                  {diagnosisResult.primaryDiagnosis.pathophysiologicalSynthesis}
                </p>
              </div>

              {/* 2 Simple Cards: Matched Treatment + First Gentle Step */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {diagnosisResult.precisionMedicationProtocols[0] && (
                  <div className="rounded-3xl bg-slate-50 p-6 space-y-2.5">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-[#2563EB]">
                      1. MATCHED TREATMENT PLAN
                    </span>
                    <h4 className="text-lg font-display font-bold text-slate-950">
                      {diagnosisResult.precisionMedicationProtocols[0].regimenNameAndTrialBenchmark}
                    </h4>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {diagnosisResult.precisionMedicationProtocols[0].expectedClinicalOutcomes}
                    </p>
                    {showDoctorNotes && (
                      <div className="p-3 rounded-xl bg-white text-xs font-mono-data text-slate-700 mt-2">
                        Dosing: {diagnosisResult.precisionMedicationProtocols[0].agentsAndDosingSchedule}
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
                      {diagnosisResult.immediateDiagnosticAndStabilizationSteps[0].stepTitle}
                    </h4>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {diagnosisResult.immediateDiagnosticAndStabilizationSteps[0].clinicalRationale}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ===================================================================== */}
        {/* SPACE 4: SAFE MEDS, SYMPTOM RELIEF & $0 COPAY HELPER                  */}
        {/* ===================================================================== */}
        {activeTab === 'daily-care' && (
          <div className="space-y-6">
            {/* 3 Simple Sub-Pills */}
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

            {/* MODE A: SIMPLE FOOD & PILL SAFETY CHECKER */}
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
                        onClick={() => handlePickInteractionPair(drug, selectedCoMedOrGene)}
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
                        onClick={() => handlePickInteractionPair(selectedOncologyDrug, co)}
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

            {/* MODE B: GENTLE SIDE-EFFECT RELIEF */}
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

            {/* MODE C: $0 COPAY & FINANCIAL RELIEF GRANTS */}
            {dailyCareMode === 'copay' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {TRIAL_AND_GRANT_MATCHES.map((grant) => (
                  <div key={grant.id} className="rounded-3xl bg-slate-50 p-6 space-y-2.5">
                    <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-900 text-xs font-extrabold">
                      {grant.estimatedPatientCopay}
                    </span>
                    <h4 className="text-lg font-display font-bold text-slate-950 pt-1">
                      {grant.financialGrantProgram}
                    </h4>
                    <p className="text-xs text-slate-600">
                      For patients with <span className="font-bold text-slate-900">{grant.biomarkerTag}</span> markers.
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Quiet, Gentle Footer */}
      <footer className="mt-auto border-t border-slate-100 bg-white px-6 lg:px-16 py-6 text-xs text-slate-400 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <span className="font-display font-extrabold text-sm text-slate-900">
            cura<span className="text-[#2563EB]">.</span>
          </span>
          <span>·</span>
          <span>Designed with love for cancer patients & caregivers</span>
        </div>
        <div className="flex items-center gap-5 font-semibold text-slate-500">
          <button onClick={() => scrollToWorkspace('report')} className="hover:text-[#2563EB] cursor-pointer">
            Explain Report
          </button>
          <button onClick={() => scrollToWorkspace('calm')} className="hover:text-[#2563EB] cursor-pointer">
            Calm & Breathe
          </button>
          <button onClick={() => scrollToWorkspace('diagnosis')} className="hover:text-[#2563EB] cursor-pointer">
            Treatment Match
          </button>
          <button onClick={() => scrollToWorkspace('daily-care')} className="hover:text-[#2563EB] cursor-pointer">
            Daily Care
          </button>
        </div>
      </footer>
    </div>
  );
}
