import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import {
  ArrowLeft,
  Database,
  ExternalLink,
  FileText,
  MessageSquareText,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  TrendingDown,
} from 'lucide-react';
import {
  GLOBAL_ONCOLOGY_KNOWLEDGE_BASE,
  PAN_CANCER_PHARMACOTHERAPY_INDEX,
  PAN_CANCER_GENOMIC_HALLMARKS,
  GLOBAL_ONCOLOGY_CORPUS_STATS,
} from '../data/oncologyKnowledgeBase.ts';
import {
  PRESET_BIOMARKER_TRENDS,
  BiomarkerTrendAnalysis,
  BiomarkerDataPoint,
  PatientProfileData,
} from '../data/patientCareSuiteData.ts';
import {
  LLMChatMessage,
  STARTER_LLM_DIAGNOSIS_PROMPTS,
  StarterLLMPrompt,
} from '../data/llmDiagnosisPresets.ts';
import StructuredAIOutput from './StructuredAIOutput.tsx';

const STORAGE_KEY_LLM_CHAT = 'cura_llm_diagnosis_chat_v1';

interface BiomarkerHoverTooltipProps {
  active?: boolean;
  payload?: Array<{
    value: number;
    payload: BiomarkerDataPoint;
  }>;
  unit: string;
  baselineValue: number;
  normalUpperLimit?: number;
  normalReference: string;
}

function BiomarkerHoverTooltip({
  active,
  payload,
  unit,
  baselineValue,
  normalUpperLimit,
  normalReference,
}: BiomarkerHoverTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0].payload;
  const val = point.value;
  const pctChange =
    baselineValue > 0 ? Math.round(((val - baselineValue) / baselineValue) * 100) : 0;
  const isNormal = typeof normalUpperLimit === 'number' ? val <= normalUpperLimit : false;

  return (
    <div className="rounded-xl bg-slate-950 text-white p-4 shadow-xl border border-slate-800 max-w-xs space-y-2">
      <div className="flex items-center justify-between gap-3">
        <span className="text-[11px] font-mono-data font-bold uppercase tracking-wider text-emerald-300">
          {point.dateLabel}
        </span>
        <span
          className={`text-[10px] font-mono-data font-bold ${
            pctChange <= 0 ? 'text-emerald-300' : 'text-amber-300'
          }`}
        >
          {pctChange === 0
            ? 'Baseline (0%)'
            : pctChange > 0
            ? `+${pctChange}% vs Baseline`
            : `${pctChange}% vs Baseline`}
        </span>
      </div>

      <div className="flex items-baseline gap-2">
        <span className="text-2xl font-display font-extrabold text-white">{val}</span>
        <span className="text-xs font-semibold text-slate-300">{unit}</span>
        {typeof normalUpperLimit === 'number' && (
          <span
            className={`ml-auto text-[10px] font-mono-data font-bold ${
              isNormal ? 'text-emerald-300' : 'text-slate-300'
            }`}
          >
            {isNormal ? '✓ Within Ref' : `Ref: ${normalReference}`}
          </span>
        )}
      </div>

      {point.clinicalEventNote && (
        <p className="text-xs text-slate-300 leading-relaxed border-t border-slate-800 pt-2">
          {point.clinicalEventNote}
        </p>
      )}
    </div>
  );
}

interface DiagnosisAIWorkingPageProps {
  patientProfile: PatientProfileData;
  onNavigateHome: () => void;
  incomingBridgePayload?: {
    id: number;
    promptSummary: string;
    instantSynthesis: string;
    biomarkerTrajectory: BiomarkerTrendAnalysis;
  } | null;
  clearTrigger?: number;
}

function formatTimeNow(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function DiagnosisAIWorkingPage({
  patientProfile,
  onNavigateHome,
  incomingBridgePayload = null,
  clearTrigger = 0,
}: DiagnosisAIWorkingPageProps) {
  const [activeSubTab, setActiveSubTab] = useState<'chat' | 'trends' | 'corpus'>('chat');

  // Streaming Reference LLM state
  const [llmMessages, setLlmMessages] = useState<LLMChatMessage[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_LLM_CHAT);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return [
      {
        id: 'welcome-llm-1',
        role: 'assistant',
        timestamp: 'Ready',
        content:
          'Summary:\n• Ask any oncology term, biomarker, or treatment question below.\n• Answers are organized into short, easy-to-scan sections with no clutter.',
      },
    ];
  });
  const [chatInput, setChatInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // Biomarker Trend state
  const [activeTrend, setActiveTrend] = useState<BiomarkerTrendAnalysis>(
    PRESET_BIOMARKER_TRENDS[0]
  );
  const [customMarkerName, setCustomMarkerName] = useState('CEA');
  const [customMarkerUnit, setCustomMarkerUnit] = useState('ng/mL');
  const [customVal1, setCustomVal1] = useState('42.8');
  const [customVal2, setCustomVal2] = useState('24.5');
  const [customVal3, setCustomVal3] = useState('8.9');
  const [customVal4, setCustomVal4] = useState('2.1');
  const [isAnalyzingTrend, setIsAnalyzingTrend] = useState(false);
  const [trendError, setTrendError] = useState<string | null>(null);

  // Corpus Inspector state
  const [corpusQuery, setCorpusQuery] = useState('');
  const [corpusTab, setCorpusTab] = useState<'monographs' | 'drugs' | 'genomics'>('monographs');

  // Persist chat locally
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_LLM_CHAT, JSON.stringify(llmMessages.slice(-24)));
    } catch {
      // ignore
    }
  }, [llmMessages]);

  // React to global clear all data
  useEffect(() => {
    if (clearTrigger > 0) {
      setLlmMessages([]);
      try {
        localStorage.removeItem(STORAGE_KEY_LLM_CHAT);
      } catch {
        // ignore
      }
    }
  }, [clearTrigger]);

  // Accept Tumor Lab bridge handoff
  const lastBridgeIdRef = useRef<number>(0);
  useEffect(() => {
    if (incomingBridgePayload && incomingBridgePayload.id !== lastBridgeIdRef.current) {
      lastBridgeIdRef.current = incomingBridgePayload.id;
      const now = formatTimeNow();
      setLlmMessages((prev) => [
        ...prev,
        {
          id: `user-tl-${Date.now()}`,
          role: 'user',
          timestamp: now,
          content: incomingBridgePayload.promptSummary,
        },
        {
          id: `asst-tl-${Date.now() + 1}`,
          role: 'assistant',
          timestamp: now,
          content: incomingBridgePayload.instantSynthesis,
          datasetBadges: [
            'Tumor Lab Spherical PDE Bridge',
            'LKB NTCP Dosimetry',
            'Actor-Critic Advisory Context',
          ],
        },
      ]);
      setActiveTrend(incomingBridgePayload.biomarkerTrajectory);
      setActiveSubTab('chat');
    }
  }, [incomingBridgePayload]);

  const handleRunStarterPrompt = (starter: StarterLLMPrompt) => {
    const now = formatTimeNow();
    setLlmMessages((prev) => [
      ...prev,
      {
        id: `user-${Date.now()}`,
        role: 'user',
        timestamp: now,
        content: starter.fullPrompt,
      },
      {
        id: `asst-${Date.now() + 1}`,
        role: 'assistant',
        timestamp: now,
        content: starter.instantResponse,
        datasetBadges: starter.datasetBadges,
        structuredMetrics: starter.structuredMetrics,
      },
    ]);
    window.setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
  };

  const handleSendStreamQuery = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed || isStreaming) return;

    const now = formatTimeNow();
    const userMsg: LLMChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      timestamp: now,
      content: trimmed,
    };
    const streamMsgId = `asst-stream-${Date.now() + 1}`;
    setLlmMessages((prev) => [
      ...prev,
      userMsg,
      {
        id: streamMsgId,
        role: 'assistant',
        timestamp: now,
        content: '',
        datasetBadges: ['Live SSE Stream', 'WHO / NCI / CPIC Reference'],
      },
    ]);
    setChatInput('');
    setIsStreaming(true);

    try {
      const res = await fetch('/api/stream-diagnosis-llm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: `Patient profile context (for educational framing): ${patientProfile.cancerType}, ${patientProfile.staging}, ${patientProfile.keyBiomarkerOrGene}.\n\nUser Question: ${trimmed}`,
        }),
      });

      if (!res.ok || !res.body) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson?.error || `Streaming request failed (${res.status}).`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() || '';

        for (const evt of events) {
          const line = evt.trim();
          if (!line.startsWith('data:')) continue;
          try {
            const payload = JSON.parse(line.slice(5).trim());
            if (payload.type === 'chunk' && payload.text) {
              setLlmMessages((prev) =>
                prev.map((m) =>
                  m.id === streamMsgId ? { ...m, content: m.content + payload.text } : m
                )
              );
            } else if (payload.type === 'done' && Array.isArray(payload.sources)) {
              setLlmMessages((prev) =>
                prev.map((m) => (m.id === streamMsgId ? { ...m, sources: payload.sources } : m))
              );
            } else if (payload.type === 'error') {
              throw new Error(payload.error || 'Streaming interrupted.');
            }
          } catch {
            // ignore partial JSON chunk
          }
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Network error';
      setLlmMessages((prev) =>
        prev.map((m) =>
          m.id === streamMsgId
            ? {
                ...m,
                content:
                  m.content ||
                  `Live streaming is currently unavailable (${msg}). You can still explore all synthetic case examples, Recharts biomarker trends, and the full Oncology Reference Corpus tabs.`,
              }
            : m
        )
      );
    } finally {
      setIsStreaming(false);
      window.setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
    }
  };

  const handleRunCustomTrend = async (e: React.FormEvent) => {
    e.preventDefault();
    setTrendError(null);
    const pts: BiomarkerDataPoint[] = [
      {
        dateLabel: 'Baseline',
        value: parseFloat(customVal1) || 0,
        clinicalEventNote: `Baseline ${customMarkerName} draw.`,
      },
      {
        dateLabel: 'Cycle 1',
        value: parseFloat(customVal2) || 0,
        clinicalEventNote: `Early cycle ${customMarkerName} check.`,
      },
      {
        dateLabel: 'Cycle 2',
        value: parseFloat(customVal3) || 0,
        clinicalEventNote: `Mid-course ${customMarkerName} check.`,
      },
      {
        dateLabel: 'Current',
        value: parseFloat(customVal4) || 0,
        clinicalEventNote: `Most recent ${customMarkerName} reading.`,
      },
    ];

    setIsAnalyzingTrend(true);
    try {
      const res = await fetch('/api/analyze-biomarker-trend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          markerName: customMarkerName,
          unit: customMarkerUnit,
          dataPoints: pts,
          clinicalContext: `${patientProfile.cancerType} (${patientProfile.staging})`,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not analyze custom biomarker series.');
      setActiveTrend({
        id: `custom-${Date.now()}`,
        markerName: `${customMarkerName} (Custom Series)`,
        unit: customMarkerUnit,
        normalReference: 'Review reference interval on your lab report',
        normalUpperLimit: Math.max(3, Math.round((parseFloat(customVal4) || 3) * 1.1)),
        dataPoints: pts,
        trendStatusBadge: data.trendStatusBadge || 'CUSTOM SERIES ANALYZED',
        trendTone: data.trendTone || 'emerald',
        calmPlainEnglishTakeaway: data.calmPlainEnglishTakeaway,
        clinicalInterpretation: data.clinicalInterpretation,
        recommendedNextStep: data.recommendedNextStep,
      });
    } catch (err: unknown) {
      // Fallback: still plot the user's custom points cleanly even if AI key is offline
      setActiveTrend({
        id: `custom-local-${Date.now()}`,
        markerName: `${customMarkerName} (Local Plotted Series)`,
        unit: customMarkerUnit,
        normalReference: 'Confirm reference interval on lab report',
        dataPoints: pts,
        trendStatusBadge: 'PLOTTED LOCALLY — REVIEW WITH ONCOLOGIST',
        trendTone: 'emerald',
        calmPlainEnglishTakeaway: `Plotted ${customMarkerName} from ${pts[0].value} to ${pts[3].value} ${customMarkerUnit}.`,
        clinicalInterpretation:
          'Serial lab trends are interpreted alongside scheduled imaging and clinical symptoms by your oncology care team.',
        recommendedNextStep: 'Bring this plotted trend to your next appointment.',
      });
      setTrendError(
        err instanceof Error
          ? `${err.message} Your values have still been plotted on the interactive chart.`
          : null
      );
    } finally {
      setIsAnalyzingTrend(false);
    }
  };

  const filteredMonographs = useMemo(() => {
    const q = corpusQuery.trim().toLowerCase();
    if (!q) return GLOBAL_ONCOLOGY_KNOWLEDGE_BASE;
    return GLOBAL_ONCOLOGY_KNOWLEDGE_BASE.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.system.toLowerCase().includes(q) ||
        m.icd11Code.toLowerCase().includes(q) ||
        m.histology.toLowerCase().includes(q)
    );
  }, [corpusQuery]);

  const filteredDrugs = useMemo(() => {
    const q = corpusQuery.trim().toLowerCase();
    if (!q) return PAN_CANCER_PHARMACOTHERAPY_INDEX;
    return PAN_CANCER_PHARMACOTHERAPY_INDEX.filter(
      (d) =>
        d.agentName.toLowerCase().includes(q) ||
        d.drugClass.toLowerCase().includes(q) ||
        d.molecularTargets.some((t) => t.toLowerCase().includes(q))
    );
  }, [corpusQuery]);

  const filteredGenomics = useMemo(() => {
    const q = corpusQuery.trim().toLowerCase();
    if (!q) return PAN_CANCER_GENOMIC_HALLMARKS;
    return PAN_CANCER_GENOMIC_HALLMARKS.filter(
      (g) =>
        g.geneOrSignature.toLowerCase().includes(q) ||
        g.functionalCategory.toLowerCase().includes(q) ||
        g.canonicalVariants.some((v) => v.toLowerCase().includes(q))
    );
  }, [corpusQuery]);

  const baselineVal = activeTrend.dataPoints[0]?.value ?? 0;

  return (
    <main
      id="main-content"
      className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-6 lg:px-12 py-8 space-y-6"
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
          <h1 className="text-3xl font-extrabold text-[#111318] tracking-tight">Diagnosis AI</h1>
          <p className="text-sm text-[#4D5361]">
            Structured oncology answers, lab trend charts, and reference lookup.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono-data text-[#4D5361]">
          <ShieldCheck className="w-4 h-4 text-[#0F5132]" aria-hidden="true" />
          <span>Educational guide only</span>
        </div>
      </section>

      {/* Sub-Tabs */}
      <div
        role="tablist"
        aria-label="Diagnosis AI Working sections"
        className="flex items-center gap-2 overflow-x-auto pb-1 border-b border-slate-200"
      >
        {(
          [
            { id: 'chat', label: 'Clinical Q&A', icon: MessageSquareText },
            { id: 'trends', label: 'Biomarker Trends', icon: TrendingDown },
            {
              id: 'corpus',
              label: `Reference Library (${GLOBAL_ONCOLOGY_KNOWLEDGE_BASE.length} Organ Systems)`,
              icon: Database,
            },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveSubTab(tab.id)}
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

      {activeSubTab === 'chat' && (
        <section className="max-w-4xl mx-auto space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => handleRunStarterPrompt(STARTER_LLM_DIAGNOSIS_PROMPTS[0])}
              className="px-3.5 py-2 rounded-lg bg-white border border-[#111318] hover:bg-[#FAF9F6] text-xs font-bold text-[#111318] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-[#0F5132]" aria-hidden="true" />
              <span>Try Sample Question</span>
            </button>
            <button
              type="button"
              onClick={() => setLlmMessages([])}
              className="text-xs font-semibold text-rose-700 hover:underline flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Clear chat</span>
            </button>
          </div>

          <div className="cura-card flex flex-col h-[620px] overflow-hidden">
            <div className="flex-1 overflow-y-auto p-6 space-y-5 bg-white">
              {llmMessages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center text-sm text-[#4D5361] space-y-2">
                  <MessageSquareText className="w-7 h-7 text-[#0F5132]" aria-hidden="true" />
                  <p>Ask a question below or click Try Sample Question.</p>
                </div>
              ) : (
                llmMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`rounded-2xl p-5 space-y-3 ${
                      msg.role === 'user'
                        ? 'bg-[#0F5132] text-white ml-10'
                        : 'bg-[#F4F3EE] border border-[#DCDAD0] text-[#111318] mr-4'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono-data opacity-75">
                      <span className="font-semibold">
                        {msg.role === 'user' ? 'You' : 'CURA'}
                      </span>
                      <span>{msg.timestamp}</span>
                    </div>

                    {msg.structuredMetrics && msg.structuredMetrics.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {msg.structuredMetrics.slice(0, 4).map((metric, idx) => (
                          <div
                            key={idx}
                            className="rounded-xl bg-white border border-[#DCDAD0] p-3 text-xs"
                          >
                            <p className="text-[10px] font-mono-data uppercase tracking-wider text-[#4D5361]">
                              {metric.label}
                            </p>
                            <p className="font-bold text-[#111318] mt-0.5">{metric.value}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    {msg.role === 'user' ? (
                      <p className="text-sm leading-relaxed">{msg.content}</p>
                    ) : (
                      <StructuredAIOutput content={msg.content} isStreaming={isStreaming} />
                    )}

                    {msg.sources && msg.sources.length > 0 && (
                      <div className="pt-3 border-t border-[#DCDAD0] flex flex-wrap gap-2">
                        {msg.sources.slice(0, 4).map((src, i) => (
                          <a
                            key={i}
                            href={src.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[11px] text-[#0F5132] hover:underline flex items-center gap-1 bg-white border border-[#CFCCC0] px-2.5 py-1 rounded-md"
                          >
                            <span className="truncate max-w-[200px]">{src.title}</span>
                            <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              )}
              <div ref={chatEndRef} />
            </div>

            <form
              onSubmit={handleSendStreamQuery}
              className="p-4 bg-[#FAF9F6] border-t border-[#DCDAD0] flex gap-2.5"
            >
              <label htmlFor="llm-chat-input" className="sr-only">
                Ask an oncology reference question
              </label>
              <input
                id="llm-chat-input"
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Ask about a biomarker, staging term, or medicine…"
                className="flex-1 rounded-xl border border-[#CFCCC0] bg-white px-4 py-2.5 text-sm text-[#111318] focus:border-[#0F5132] focus:outline-none"
              />
              <button
                type="submit"
                disabled={isStreaming || !chatInput.trim()}
                className="cura-btn-primary px-5 py-2.5 disabled:opacity-50 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isStreaming ? 'Writing…' : 'Ask'}</span>
              </button>
            </form>
          </div>
        </section>
      )}

      {/* TAB 2: INTERACTIVE BIOMARKER TREND ANALYZER (RECHARTS) */}
      {activeSubTab === 'trends' && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 rounded-2xl bg-white border border-slate-200 p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-mono-data font-bold uppercase text-[#0F5132]">
                  {activeTrend.trendStatusBadge}
                </p>
                <h2 className="text-xl font-display font-extrabold text-slate-950 mt-0.5">
                  {activeTrend.markerName}
                </h2>
              </div>
              <span className="text-xs font-mono-data text-slate-500">
                Reference: {activeTrend.normalReference}
              </span>
            </div>

            {/* Single Sample Reset */}
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setActiveTrend(PRESET_BIOMARKER_TRENDS[0])}
                className="px-3 py-1.5 rounded-lg text-xs font-bold border bg-[#F4F3EE] text-[#111318] border-[#CFCCC0] hover:border-[#111318] cursor-pointer"
              >
                Load Sample Trend
              </button>
              <span className="text-xs text-[#4D5361]">Hover points to inspect values</span>
            </div>

            {/* Interactive Recharts Line/Area Chart */}
            <div className="h-72 w-full rounded-xl bg-[#FAF9F6] border border-slate-200 p-3">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={activeTrend.dataPoints}
                  margin={{ top: 14, right: 16, left: 0, bottom: 4 }}
                >
                  <defs>
                    <linearGradient id="emeraldTrendFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0F5132" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#0F5132" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="dateLabel" tick={{ fontSize: 11, fill: '#475569' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                  <Tooltip
                    content={
                      <BiomarkerHoverTooltip
                        unit={activeTrend.unit}
                        baselineValue={baselineVal}
                        normalUpperLimit={activeTrend.normalUpperLimit}
                        normalReference={activeTrend.normalReference}
                      />
                    }
                  />
                  {typeof activeTrend.normalUpperLimit === 'number' && (
                    <ReferenceLine
                      y={activeTrend.normalUpperLimit}
                      stroke="#0F766E"
                      strokeDasharray="4 4"
                      label={{
                        value: `Ref Upper (${activeTrend.normalUpperLimit} ${activeTrend.unit})`,
                        position: 'insideTopRight',
                        fill: '#0F766E',
                        fontSize: 10,
                      }}
                    />
                  )}
                  <Area
                    type="monotone"
                    dataKey="value"
                    stroke="#0F5132"
                    strokeWidth={2.5}
                    fill="url(#emeraldTrendFill)"
                    activeDot={{ r: 6, fill: '#0F5132', stroke: '#FFFFFF', strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="rounded-xl bg-emerald-50/50 border border-emerald-200 p-4 space-y-1">
                <p className="font-bold uppercase tracking-wider text-[10px] text-[#0F5132]">
                  Plain-English Takeaway
                </p>
                <p className="text-slate-800 leading-relaxed">
                  {activeTrend.calmPlainEnglishTakeaway}
                </p>
              </div>
              <div className="rounded-xl bg-[#FAF9F6] border border-slate-200 p-4 space-y-1">
                <p className="font-bold uppercase tracking-wider text-[10px] text-slate-600">
                  Discussion Step for Oncologist
                </p>
                <p className="text-slate-700 leading-relaxed">{activeTrend.recommendedNextStep}</p>
              </div>
            </div>
          </div>

          {/* Custom Trend Form */}
          <form
            onSubmit={handleRunCustomTrend}
            className="lg:col-span-4 rounded-2xl bg-white border border-slate-200 p-6 space-y-4"
          >
            <h3 className="text-sm font-display font-bold text-slate-950">
              Plot Your Own Serial Lab Values
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="m-name" className="block text-xs font-semibold text-slate-700">
                  Marker Name
                </label>
                <input
                  id="m-name"
                  type="text"
                  value={customMarkerName}
                  onChange={(e) => setCustomMarkerName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-[#FAF9F6] px-3 py-1.5 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="m-unit" className="block text-xs font-semibold text-slate-700">
                  Unit
                </label>
                <input
                  id="m-unit"
                  type="text"
                  value={customMarkerUnit}
                  onChange={(e) => setCustomMarkerUnit(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-[#FAF9F6] px-3 py-1.5 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {[
                { id: 'v1', label: 'Baseline', val: customVal1, set: setCustomVal1 },
                { id: 'v2', label: 'Cycle 1', val: customVal2, set: setCustomVal2 },
                { id: 'v3', label: 'Cycle 2', val: customVal3, set: setCustomVal3 },
                { id: 'v4', label: 'Current', val: customVal4, set: setCustomVal4 },
              ].map((f) => (
                <div key={f.id} className="space-y-1">
                  <label htmlFor={f.id} className="block text-xs font-semibold text-slate-700">
                    {f.label}
                  </label>
                  <input
                    id={f.id}
                    type="number"
                    step="any"
                    value={f.val}
                    onChange={(e) => f.set(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-[#FAF9F6] px-3 py-1.5 text-xs font-mono-data"
                  />
                </div>
              ))}
            </div>

            {trendError && <p className="text-xs text-amber-800">{trendError}</p>}

            <button
              type="submit"
              disabled={isAnalyzingTrend}
              className="w-full px-4 py-2.5 rounded-lg bg-[#0F5132] hover:bg-[#0B3D26] disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <TrendingDown className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isAnalyzingTrend ? 'Analyzing Trend…' : 'Plot & Summarize Trend'}</span>
            </button>
          </form>
        </section>
      )}

      {/* TAB 3: GLOBAL ONCOLOGY CORPUS INSPECTOR */}
      {activeSubTab === 'corpus' && (
        <section className="space-y-5">
          <div className="rounded-2xl bg-white border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'monographs', label: `WHO Monographs (${filteredMonographs.length})` },
                  { id: 'drugs', label: `Pharmacotherapy (${filteredDrugs.length})` },
                  { id: 'genomics', label: `Genomic Hallmarks (${filteredGenomics.length})` },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setCorpusTab(t.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                    corpusTab === t.id
                      ? 'bg-[#0F5132] text-white border-[#0F5132]'
                      : 'bg-[#FAF9F6] text-slate-700 border-slate-200'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-72">
              <Search
                className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                value={corpusQuery}
                onChange={(e) => setCorpusQuery(e.target.value)}
                placeholder="Filter by gene, drug, organ, or ICD-11…"
                aria-label="Search oncology reference corpus"
                className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 bg-[#FAF9F6] text-xs focus:bg-white focus:border-[#0F5132] focus:outline-none"
              />
            </div>
          </div>

          {corpusTab === 'monographs' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredMonographs.map((m) => (
                <article
                  key={m.id}
                  className="rounded-xl bg-white border border-slate-200 p-5 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono-data">
                    <span className="font-bold text-[#0F5132]">{m.system}</span>
                    <span className="text-slate-500">{m.icd11Code}</span>
                  </div>
                  <h3 className="text-sm font-display font-bold text-slate-950">{m.name}</h3>
                  <p className="text-xs text-slate-600 line-clamp-2">{m.histology}</p>
                  <p className="text-[11px] font-mono-data text-[#0F766E] pt-2 border-t border-slate-100">
                    Key drivers: {m.driverMutations.map((d) => d.gene).slice(0, 4).join(', ')}
                  </p>
                </article>
              ))}
            </div>
          )}

          {corpusTab === 'drugs' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredDrugs.map((d, idx) => (
                <article
                  key={`${d.agentName}-${idx}`}
                  className="rounded-xl bg-white border border-slate-200 p-5 space-y-2"
                >
                  <span className="text-[11px] font-mono-data font-bold text-[#0F5132]">
                    {d.drugClass}
                  </span>
                  <h3 className="text-sm font-display font-bold text-slate-950">{d.agentName}</h3>
                  <p className="text-xs text-slate-600">
                    <strong>Targets:</strong> {d.molecularTargets.join(', ')}
                  </p>
                  <p className="text-xs text-slate-500">{d.mechanismOfAction}</p>
                </article>
              ))}
            </div>
          )}

          {corpusTab === 'genomics' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredGenomics.map((g, idx) => (
                <article
                  key={`${g.geneOrSignature}-${idx}`}
                  className="rounded-xl bg-white border border-slate-200 p-5 space-y-2"
                >
                  <span className="text-[11px] font-mono-data font-bold text-[#0F766E]">
                    {g.functionalCategory}
                  </span>
                  <h3 className="text-sm font-display font-bold text-slate-950">
                    {g.geneOrSignature}
                  </h3>
                  <p className="text-xs text-slate-600">
                    <strong>Canonical Variants:</strong> {g.canonicalVariants.join(', ')}
                  </p>
                  <p className="text-xs text-slate-500">
                    <strong>Targeted Agents:</strong>{' '}
                    {g.syntheticLethalityOrTargetedAgents.slice(0, 3).join(', ')}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </main>
  );
}
