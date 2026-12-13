import React, { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import {
  LKB_PARAMETERS,
  LKBOrganKey,
  TUMOR_LAB_SCENARIOS,
  TUMOR_LAB_PROVENANCE,
  TumorLabScenarioKey,
  TumorLabSimState,
  buildPatientProfileTwinConfig,
  createInitialTumorLabState,
  stepTumorLabSimulation,
  computeNeuralAdvisorRecommendation,
} from '../data/tumorLabEngine.ts';
import {
  PatientProfileData,
  BiomarkerTrendAnalysis,
} from '../data/patientCareSuiteData.ts';
import {
  Activity,
  MessageSquareText,
  RotateCcw,
  ShieldCheck,
  Zap,
  Eye,
  Microscope,
  Clock,
  ArrowRight,
  UserCheck,
  CheckCircle2,
  AlertTriangle,
  Layers,
  Play,
} from 'lucide-react';

interface TumorLabViewProps {
  patientProfile: PatientProfileData;
  onNavigateToProfile: () => void;
  onSendSimulationToDiagnosisAI: (
    promptSummary: string,
    instantSynthesis: string,
    biomarkerTrajectory: BiomarkerTrendAnalysis
  ) => void;
}

export default function TumorLabView({
  patientProfile,
  onNavigateToProfile,
  onSendSimulationToDiagnosisAI,
}: TumorLabViewProps) {
  const [selectedScenarioKey, setSelectedScenarioKey] =
    useState<TumorLabScenarioKey>('patient_profile_twin');

  const [simState, setSimState] = useState<TumorLabSimState>(() =>
    createInitialTumorLabState(buildPatientProfileTwinConfig(patientProfile))
  );

  const [selectedDoseGy, setSelectedDoseGy] = useState<number>(2.0);
  const [selectedRadialIndex, setSelectedRadialIndex] = useState<number>(12);
  const [chartTab, setChartTab] = useState<'trajectory' | 'radial' | 'provenance'>(
    'trajectory'
  );

  // Recompute Actor-Critic Neural Network recommendation (14-feature POMDP + gradient saliency)
  const neuralAdvisor = useMemo(
    () => computeNeuralAdvisorRecommendation(simState),
    [simState]
  );

  const organSpec =
    LKB_PARAMETERS[simState.config.organ] || LKB_PARAMETERS.generique_tardif;

  const handleSelectScenario = (key: TumorLabScenarioKey) => {
    setSelectedScenarioKey(key);
    const cfg =
      key === 'patient_profile_twin'
        ? buildPatientProfileTwinConfig(patientProfile)
        : TUMOR_LAB_SCENARIOS[key];
    const fresh = createInitialTumorLabState(cfg);
    setSimState(fresh);
    setSelectedDoseGy(cfg.organ === 'poumon' ? 1.8 : 2.0);
    setSelectedRadialIndex(12);
  };

  const handleSyncFromPatientProfile = () => {
    setSelectedScenarioKey('patient_profile_twin');
    const cfg = buildPatientProfileTwinConfig(patientProfile);
    setSimState(createInitialTumorLabState(cfg));
    setSelectedDoseGy(cfg.organ === 'poumon' ? 1.8 : 2.0);
  };

  const handleChangeOrgan = (organKey: LKBOrganKey) => {
    const updatedCfg = {
      ...simState.config,
      organ: organKey,
    };
    setSimState(createInitialTumorLabState(updatedCfg));
  };

  const handleStepAction = (
    actionType: 'wait' | 'irradiate' | 'biopsy' | 'po2_imaging' | 'antiangiogenic',
    customDose?: number
  ) => {
    setSimState((prev) =>
      stepTumorLabSimulation(prev, {
        type: actionType,
        doseGy: customDose ?? selectedDoseGy,
        intensity: 0.8,
      })
    );
  };

  const handleApplyNeuralAdvisorAction = () => {
    if (simState.done) return;
    setSelectedDoseGy(neuralAdvisor.recommendedDoseGy);
    setSimState((prev) =>
      stepTumorLabSimulation(prev, {
        type: neuralAdvisor.recommendedAction,
        doseGy: neuralAdvisor.recommendedDoseGy,
        intensity: neuralAdvisor.antiangiogenicIntensity,
      })
    );
  };

  // Run 1 clinical week of standard fractionation: 5 days x 2.0 Gy + 2 weekend rest days
  const handleRunStandardWeekSchedule = () => {
    setSimState((prev) => {
      let current = prev;
      const fractionDose = current.config.organ === 'poumon' ? 1.8 : 2.0;
      for (let d = 0; d < 5; d++) {
        if (current.done) break;
        if (current.doseBudgetRemainingGy >= fractionDose) {
          current = stepTumorLabSimulation(current, {
            type: 'irradiate',
            doseGy: fractionDose,
          });
        } else {
          current = stepTumorLabSimulation(current, { type: 'wait' });
        }
      }
      for (let r = 0; r < 2; r++) {
        if (current.done) break;
        current = stepTumorLabSimulation(current, { type: 'wait' });
      }
      return current;
    });
  };

  const handleBridgeToDiagnosisAI = () => {
    const initialDiam = Math.round(simState.config.initialRadiusUm * 2);
    const currentDiam = Math.round(simState.radiusUm * 2);
    const pctChange = Math.round(((currentDiam - initialDiam) / initialDiam) * 100);

    const promptSummary = `Analyze Tumor Lab radiobiology simulation for ${patientProfile.patientName} (${patientProfile.cancerType}, ${patientProfile.staging}): Day ${simState.day}, Diameter ${initialDiam} µm → ${currentDiam} µm (${pctChange}%), BED ${simState.bedGy} Gy, EQD2 ${simState.eqd2Gy} Gy, Healthy ${organSpec.labelEn} LKB NTCP ${simState.ntcpToxicityPct}%, Hypoxic Core ${(simState.hypoxicFraction * 100).toFixed(1)}%, Clonal Radioresistance ${simState.clonalResistancePct}%.`;

    const instantSynthesis = `Summary:
• Patient Profile: ${patientProfile.patientName} (${patientProfile.cancerType}, ${patientProfile.staging})
• Tumor Diameter (Day ${simState.day}): ${initialDiam} µm to ${currentDiam} µm (${pctChange <= 0 ? `${pctChange}% change` : `+${pctChange}% change`}) toward the 400 µm control threshold.

Key Radiobiology Metrics:
• Oxygenation: Mean oxygen ${simState.meanPo2MmHg} mmHg, hypoxic fraction ${(simState.hypoxicFraction * 100).toFixed(1)}%, necrotic core radius ${simState.necroticRadiusUm} µm.
• Resistance: ${simState.clonalResistancePct}% resistant subclones (effective alpha ${simState.effectiveAlphaLq} Gy^-1).
• Healthy Organ (${organSpec.labelEn}): BED ${simState.bedGy} Gy across ${simState.fractions.length} fractions, EQD2 ${simState.eqd2Gy} Gy, estimated LKB complication risk ${simState.ntcpToxicityPct}%.

Recommended Next Step:
• Suggested Action: ${neuralAdvisor.recommendedAction.toUpperCase()}${neuralAdvisor.recommendedAction === 'irradiate' ? ` (${neuralAdvisor.recommendedDoseGy} Gy)` : ''} (${neuralAdvisor.confidencePct}% confidence).
• Rationale: ${neuralAdvisor.plainEnglishExplanation}`;

    const sampledHistory =
      simState.history.length <= 6
        ? simState.history
        : simState.history.filter(
            (_, idx) =>
              idx === 0 ||
              idx === simState.history.length - 1 ||
              idx % Math.ceil(simState.history.length / 5) === 0
          );

    const biomarkerTrajectory: BiomarkerTrendAnalysis = {
      id: `tumor-lab-trend-${Date.now()}`,
      markerName: `Tumor Lab Simulated Marker & Diameter (${patientProfile.cancerType})`,
      unit: 'µm',
      normalReference: '< 400 µm Control Threshold',
      normalUpperLimit: 400,
      dataPoints: sampledHistory.map((h) => ({
        dateLabel: `Day ${h.day}`,
        value: h.trueDiameterUm,
        clinicalEventNote: `${h.actionLabel} · NTCP Toxicity: ${h.ntcpToxicityPct}% · Hypoxia: ${(h.hypoxicFraction * 100).toFixed(0)}%`,
      })),
      trendStatusBadge:
        currentDiam <= 400
          ? 'COMPLETE TUMOR CONTROL (< 400 µm)'
          : `${pctChange <= 0 ? `${Math.abs(pctChange)}% REDUCTION` : 'ACTIVE SIMULATION'} · NTCP ${simState.ntcpToxicityPct}%`,
      trendTone: currentDiam <= initialDiam ? 'emerald' : 'blue',
      calmPlainEnglishTakeaway:
        currentDiam <= initialDiam
          ? `Your simulated fractionated radiation plan reduced tumor diameter from ${initialDiam} µm to ${currentDiam} µm while keeping ${organSpec.labelEn} complication risk at ${simState.ntcpToxicityPct}%.`
          : `Your simulation is tracking how oxygen diffusion and fraction spacing affect tumor response over ${simState.day} days.`,
      clinicalInterpretation: `Mechanistic reaction-diffusion + Linear-Quadratic (OER-corrected) simulation over ${simState.fractions.length} fractions (EQD2 = ${simState.eqd2Gy} Gy, LKB NTCP = ${simState.ntcpToxicityPct}%).`,
      recommendedNextStep: neuralAdvisor.plainEnglishExplanation,
    };

    onSendSimulationToDiagnosisAI(
      promptSummary,
      instantSynthesis,
      biomarkerTrajectory
    );
  };

  const inspectedShell =
    simState.radialProfile[
      Math.min(selectedRadialIndex, simState.radialProfile.length - 1)
    ] || simState.radialProfile[0];

  const outerRadiusPx = Math.max(
    42,
    Math.min(132, Math.round((simState.radiusUm / 750) * 115))
  );
  const necroticRadiusPx =
    simState.radiusUm > 0
      ? Math.round((simState.necroticRadiusUm / simState.radiusUm) * outerRadiusPx)
      : 0;
  const hypoxicRingPx = Math.round(
    outerRadiusPx * Math.min(0.88, 0.35 + simState.hypoxicFraction * 0.5)
  );

  return (
    <main id="main-content" className="flex-1 max-w-[1360px] w-full mx-auto px-6 lg:px-12 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#DCDAD0] pb-6">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-mono-data font-semibold uppercase tracking-widest text-[#0F5132]">
            <Microscope className="w-4 h-4" />
            <span>Tumor Lab Simulator</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-display font-medium text-[#111318]">
            Fractionation &amp; Tumor Lab
          </h1>
          <p className="text-sm text-[#4B5563] max-w-2xl">
            See visually why gentle, spaced radiation doses shrink tumors while giving healthy organs time to recover.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleSyncFromPatientProfile}
            className="cura-btn-secondary px-4 py-2 text-xs flex items-center gap-1.5"
            title="Sync parameters from your Patient Profile"
          >
            <UserCheck className="w-3.5 h-3.5 text-[#0F5132]" />
            <span>Sync: {patientProfile.patientName}</span>
          </button>

          <button
            onClick={handleBridgeToDiagnosisAI}
            className="cura-btn-primary px-4 py-2 text-xs flex items-center gap-2"
          >
            <MessageSquareText className="w-4 h-4" />
            <span>Discuss in Clinical Q&amp;A</span>
          </button>
        </div>
      </div>

      {/* Mode Bar: Your Profile vs 1 Sample Case */}
      <div className="cura-card bg-[#FAF9F6] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => handleSelectScenario('patient_profile_twin')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer border ${
              selectedScenarioKey === 'patient_profile_twin'
                ? 'bg-[#0F5132] text-white border-[#0F5132]'
                : 'bg-white text-[#111318] border-[#DCDAD0] hover:border-[#0F5132]'
            }`}
          >
            Your Profile ({patientProfile.cancerType.split(' ')[0]})
          </button>
          <button
            onClick={() => handleSelectScenario('standard')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer border ${
              selectedScenarioKey !== 'patient_profile_twin'
                ? 'bg-[#0F5132] text-white border-[#0F5132]'
                : 'bg-white text-[#111318] border-[#DCDAD0] hover:border-[#0F5132]'
            }`}
          >
            Try Sample Case
          </button>
          <button
            onClick={onNavigateToProfile}
            className="text-xs font-semibold text-[#0F5132] hover:underline cursor-pointer flex items-center gap-1 ml-1"
          >
            <span>Edit Profile</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="font-semibold text-[#4B5563]">Organ:</span>
          <select
            value={simState.config.organ}
            onChange={(e) => handleChangeOrgan(e.target.value as LKBOrganKey)}
            className="rounded-lg bg-white border border-[#DCDAD0] px-3 py-1.5 text-xs font-semibold text-[#111318]"
          >
            {Object.values(LKB_PARAMETERS).map((org) => (
              <option key={org.key} value={org.key}>
                {org.labelEn} (TD50 = {org.td50Gy} Gy)
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* OUTCOME BANNER WHEN SIMULATION FINISHES OR REACHES MILESTONE */}
      {simState.done && (
        <div
          className={`rounded-3xl p-6 flex flex-wrap items-center justify-between gap-4 border ${
            simState.outcome === 'tumor_controlled'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
              : simState.outcome === 'toxicity_limit'
              ? 'bg-rose-50 border-rose-200 text-rose-950'
              : 'bg-amber-50 border-amber-200 text-amber-950'
          }`}
        >
          <div className="flex items-start gap-3 max-w-3xl">
            {simState.outcome === 'tumor_controlled' ? (
              <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-6 h-6 text-rose-600 shrink-0 mt-0.5" />
            )}
            <div className="space-y-1">
              <div className="text-xs font-extrabold uppercase tracking-wider">
                {simState.outcome === 'tumor_controlled'
                  ? 'CLINICAL VICTORY — TUMOR CONTROLLED SAFELY'
                  : simState.outcome === 'toxicity_limit'
                  ? 'HEALTHY ORGAN TOXICITY THRESHOLD REACHED (LKB TD50)'
                  : 'SIMULATION HORIZON COMPLETED'}
              </div>
              <p className="text-sm font-bold leading-relaxed">
                {simState.outcomeExplanation}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => handleSelectScenario(selectedScenarioKey)}
              className="px-4 py-2.5 rounded-full bg-slate-950 text-white text-xs font-bold cursor-pointer flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restart Scenario</span>
            </button>
          </div>
        </div>
      )}

      {/* MAIN 12-COLUMN WORKSPACE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT COLUMN (5 Cols): Live 2D Spheroid Microenvironment Cross-Section + Turn Controls */}
        <div className="lg:col-span-5 space-y-6">
          {/* Live Spherical Microenvironment Cross-Section Card */}
          <div className="rounded-3xl bg-slate-50 p-6 space-y-5 border border-slate-200/80">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#0F5132]">
                  LIVE SPHERICAL REACTION-DIFFUSION CROSS-SECTION
                </span>
                <h2 className="text-xl font-display font-extrabold text-slate-950">
                  Day {simState.day} / {simState.config.maxDays} · Ø{' '}
                  {Math.round(simState.radiusUm * 2)} µm
                </h2>
              </div>
              <button
                onClick={() => handleSelectScenario(selectedScenarioKey)}
                className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-xs font-bold text-slate-600 cursor-pointer flex items-center gap-1 border border-slate-200/70"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>

            {/* Concentric Spheroid Visualization SVG */}
            <div className="relative rounded-3xl bg-white border border-slate-100 p-6 flex flex-col items-center justify-center min-h-[290px]">
              <svg
                viewBox="0 0 320 270"
                className="w-full max-w-[310px] h-auto overflow-visible"
              >
                <defs>
                  <radialGradient id="prolifRimGrad" cx="50%" cy="50%" r="50%">
                    <stop offset="55%" stopColor="#3B82F6" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#0F5132" stopOpacity="0.82" />
                  </radialGradient>
                  <radialGradient id="hypoxicRingGrad" cx="50%" cy="50%" r="50%">
                    <stop offset="30%" stopColor="#F59E0B" stopOpacity="0.45" />
                    <stop offset="100%" stopColor="#D97706" stopOpacity="0.65" />
                  </radialGradient>
                </defs>

                {/* 400 um Clinical Control Goal Reference Ring */}
                <circle
                  cx="160"
                  cy="135"
                  r={Math.round((200 / 750) * 115)}
                  fill="none"
                  stroke="#10B981"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                />

                {/* Vascular Perfusion Halo (if vascular_human active) */}
                {simState.config.vascularEnabled && (
                  <circle
                    cx="160"
                    cy="135"
                    r={outerRadiusPx + 10}
                    fill="none"
                    stroke="#10B981"
                    strokeWidth={Math.max(1.5, simState.vascularActivity * 8)}
                    strokeDasharray="8 5"
                    opacity={0.75}
                  />
                )}

                {/* Outer Proliferating Normoxic Rim */}
                <circle
                  cx="160"
                  cy="135"
                  r={outerRadiusPx}
                  fill="url(#prolifRimGrad)"
                  stroke="#0B3D26"
                  strokeWidth="2.5"
                />

                {/* Middle Quiescent Hypoxic Ring (pO2 < 10 mmHg) */}
                {simState.hypoxicFraction > 0.03 && (
                  <circle
                    cx="160"
                    cy="135"
                    r={hypoxicRingPx}
                    fill="url(#hypoxicRingGrad)"
                    stroke="#D97706"
                    strokeWidth="1.5"
                  />
                )}

                {/* Inner Necrotic Core (O2 < 0.02 mM, Lactate > 8 mM) */}
                {necroticRadiusPx > 3 && (
                  <circle
                    cx="160"
                    cy="135"
                    r={necroticRadiusPx}
                    fill="#18181B"
                    stroke="#0F172A"
                    strokeWidth="1.5"
                  />
                )}

                {/* Inspected Radial Shell Highlight Ring */}
                <circle
                  cx="160"
                  cy="135"
                  r={Math.round(inspectedShell.normalizedRadius * outerRadiusPx)}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="2"
                  strokeDasharray="2 2"
                />
              </svg>

              {/* Legend Pills */}
              <div className="flex flex-wrap items-center justify-center gap-3 text-[11px] font-bold pt-2">
                <span className="flex items-center gap-1.5 text-slate-700">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#0F5132]" />
                  Oxic Proliferating Rim
                </span>
                <span className="flex items-center gap-1.5 text-slate-700">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                  Hypoxic Ring ({(simState.hypoxicFraction * 100).toFixed(0)}%)
                </span>
                <span className="flex items-center gap-1.5 text-slate-700">
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-900" />
                  Necrotic Core ({Math.round(simState.necroticRadiusUm)} µm)
                </span>
                <span className="flex items-center gap-1.5 text-emerald-700">
                  <span className="w-2.5 h-2.5 rounded-full border border-emerald-500" />
                  400 µm Control Goal
                </span>
              </div>
            </div>

            {/* Radial Shell Inspector Slider */}
            <div className="p-4 rounded-2xl bg-white border border-slate-100 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-700">
                  Inspect Radial Depth r = {inspectedShell.rUm} µm (
                  {Math.round(inspectedShell.normalizedRadius * 100)}% from center)
                </span>
                <span className="font-mono-data font-bold text-[#0F5132]">
                  Local OER: {inspectedShell.localOer}×
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={simState.radialProfile.length - 1}
                value={selectedRadialIndex}
                onChange={(e) => setSelectedRadialIndex(Number(e.target.value))}
                className="w-full accent-[#0F5132] cursor-pointer"
              />
              <div className="grid grid-cols-4 gap-2 pt-1 text-center">
                <div className="p-2 rounded-xl bg-slate-50">
                  <div className="text-[10px] font-bold text-slate-400">pO₂</div>
                  <div className="text-xs font-extrabold text-slate-900">
                    {inspectedShell.po2MmHg} mmHg
                  </div>
                </div>
                <div className="p-2 rounded-xl bg-slate-50">
                  <div className="text-[10px] font-bold text-slate-400">Glucose</div>
                  <div className="text-xs font-extrabold text-slate-900">
                    {inspectedShell.glucoseMm} mM
                  </div>
                </div>
                <div className="p-2 rounded-xl bg-slate-50">
                  <div className="text-[10px] font-bold text-slate-400">Lactate</div>
                  <div className="text-xs font-extrabold text-slate-900">
                    {inspectedShell.lactateMm} mM
                  </div>
                </div>
                <div className="p-2 rounded-xl bg-slate-50">
                  <div className="text-[10px] font-bold text-slate-400">pH_e</div>
                  <div className="text-xs font-extrabold text-slate-900">
                    {inspectedShell.ph}
                  </div>
                </div>
              </div>
            </div>

            {/* Key Biophysical Metrics Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <div className="p-3.5 rounded-2xl bg-white border border-slate-100">
                <div className="text-[10px] font-bold uppercase text-slate-400">
                  Viable Tumor Cells
                </div>
                <div className="text-base font-display font-extrabold text-slate-950 mt-0.5">
                  {simState.viableCellsCount.toLocaleString()}
                </div>
                <div className="text-[11px] text-slate-500">
                  Goal: ≤ 400 µm diameter
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-white border border-slate-100">
                <div className="text-[10px] font-bold uppercase text-slate-400">
                  LKB Organ Toxicity
                </div>
                <div
                  className={`text-base font-display font-extrabold mt-0.5 ${
                    simState.ntcpToxicityPct >= 15
                      ? 'text-rose-600'
                      : simState.ntcpToxicityPct >= 5
                      ? 'text-amber-600'
                      : 'text-emerald-700'
                  }`}
                >
                  {simState.ntcpToxicityPct}% NTCP
                </div>
                <div className="text-[11px] text-slate-500">
                  EQD2: {simState.eqd2Gy} / {organSpec.td50Gy} Gy
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-white border border-slate-100 col-span-2 sm:col-span-1">
                <div className="text-[10px] font-bold uppercase text-slate-400">
                  Dose Budget Left
                </div>
                <div className="text-base font-display font-extrabold text-slate-950 mt-0.5">
                  {simState.doseBudgetRemainingGy} Gy
                </div>
                <div className="text-[11px] text-slate-500">
                  BED: {simState.bedGy} Gy ({simState.fractions.length} fx)
                </div>
              </div>
            </div>
          </div>

          {/* TURN-BY-TURN CLINICAL ACTION CONSOLE */}
          <div className="rounded-3xl bg-slate-50 p-6 space-y-5 border border-slate-200/80">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-display font-extrabold text-slate-950">
                Clinical Action Console (Turn {simState.turn + 1})
              </h3>
              <span className="text-xs font-bold text-slate-500">
                Score: {simState.cumulativeClinicalScore} pts
              </span>
            </div>

            {/* Dose Per Fraction Slider */}
            <div className="p-4 rounded-2xl bg-white border border-slate-100 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-slate-700">
                  Radiation Fraction Dose (Linear-Quadratic + OER):
                </span>
                <span className="text-[#0F5132] font-mono-data text-sm">
                  {selectedDoseGy.toFixed(1)} Gy
                </span>
              </div>
              <input
                type="range"
                min={0.5}
                max={simState.config.doseMaxPerTurn}
                step={0.1}
                value={selectedDoseGy}
                onChange={(e) => setSelectedDoseGy(Number(e.target.value))}
                className="w-full accent-[#0F5132] cursor-pointer"
              />
              <div className="flex justify-between text-[11px] text-slate-400 font-semibold">
                <span>0.5 Gy (Ultra-Gentle)</span>
                <span>2.0 Gy (Standard Daily)</span>
                <span>5.0 Gy (SBRT Hypofraction)</span>
              </div>
            </div>

            {/* 5 Turn-by-Turn Action Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                onClick={() => handleStepAction('irradiate')}
                disabled={simState.done || simState.doseBudgetRemainingGy < 0.5}
                className="p-3.5 rounded-2xl bg-[#0F5132] hover:bg-[#0B3D26] disabled:opacity-40 text-white text-xs font-extrabold cursor-pointer flex items-center justify-between shadow-sm"
              >
                <span className="flex items-center gap-2">
                  <Zap className="w-4 h-4" />
                  <span>Irradiate ({selectedDoseGy.toFixed(1)} Gy)</span>
                </span>
                <span>+1d</span>
              </button>

              <button
                onClick={() => handleStepAction('wait')}
                disabled={simState.done}
                className="p-3.5 rounded-2xl bg-white hover:bg-emerald-50 disabled:opacity-40 text-slate-900 border border-slate-200 text-xs font-extrabold cursor-pointer flex items-center justify-between"
              >
                <span className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-emerald-600" />
                  <span>Rest 1 Day (Tissue Repair)</span>
                </span>
                <span>+1d</span>
              </button>

              <button
                onClick={() => handleStepAction('po2_imaging')}
                disabled={simState.done}
                className="p-3.5 rounded-2xl bg-white hover:bg-emerald-50 disabled:opacity-40 text-slate-900 border border-slate-200 text-xs font-bold cursor-pointer flex items-center justify-between"
              >
                <span className="flex items-center gap-2">
                  <Eye className="w-4 h-4 text-[#0F5132]" />
                  <span>pO₂ Hypoxia PET Scan</span>
                </span>
                <span>+0.5d</span>
              </button>

              <button
                onClick={() => handleStepAction('biopsy')}
                disabled={simState.done}
                className="p-3.5 rounded-2xl bg-white hover:bg-purple-50 disabled:opacity-40 text-slate-900 border border-slate-200 text-xs font-bold cursor-pointer flex items-center justify-between"
              >
                <span className="flex items-center gap-2">
                  <Microscope className="w-4 h-4 text-purple-600" />
                  <span>Resistance Biopsy</span>
                </span>
                <span>+1d</span>
              </button>

              {simState.config.vascularEnabled && (
                <button
                  onClick={() => handleStepAction('antiangiogenic')}
                  disabled={simState.done}
                  className="sm:col-span-2 p-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-xs font-extrabold cursor-pointer flex items-center justify-between"
                >
                  <span className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4" />
                    <span>
                      Administer Anti-Angiogenic Normalization (Prune Abnormal Vessels)
                    </span>
                  </span>
                  <span>+1d</span>
                </button>
              )}
            </div>

            {/* 1-Click Standard 5x2 Gy/Week Protocol Runner */}
            <button
              onClick={handleRunStandardWeekSchedule}
              disabled={simState.done}
              className="w-full py-3 px-4 rounded-2xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-xs font-bold cursor-pointer flex items-center justify-center gap-2"
            >
              <Play className="w-3.5 h-3.5 text-[#6EE7B7]" />
              <span>
                Simulate 1 Standard Clinical Week (5 ×{' '}
                {simState.config.organ === 'poumon' ? '1.8' : '2.0'} Gy + 2 Weekend Rest
                Days)
              </span>
            </button>
          </div>
        </div>

        {/* RIGHT COLUMN (7 Cols): Actor-Critic Neural Network Advisor + Recharts Analytics */}
        <div className="lg:col-span-7 space-y-6">
          {/* ACTOR-CRITIC NEURAL NETWORK ADVISOR (PolicyValueNet 14 -> 64 -> 64) */}
          <div className="rounded-3xl bg-slate-950 text-white p-6 sm:p-7 space-y-5 shadow-md">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-wider text-[#6EE7B7]">
                  <Activity className="w-3.5 h-3.5" />
                  <span>
                    POLICY ADVISOR · RADIOBIOLOGY MODEL
                  </span>
                </div>
                <h3 className="text-xl font-display font-extrabold">
                  Suggested Next Step:{' '}
                  <span className="text-[#8CE0F5]">
                    {neuralAdvisor.recommendedAction === 'irradiate'
                      ? `Irradiate ${neuralAdvisor.recommendedDoseGy} Gy`
                      : neuralAdvisor.recommendedAction === 'wait'
                      ? 'Wait 1 Day (Sublethal Tissue Repair)'
                      : neuralAdvisor.recommendedAction === 'po2_imaging'
                      ? 'Run pO₂ Hypoxia PET Scan'
                      : neuralAdvisor.recommendedAction === 'biopsy'
                      ? 'Run Clonal Resistance Biopsy'
                      : 'Anti-Angiogenic Vessel Normalization'}
                  </span>{' '}
                  ({neuralAdvisor.confidencePct}%)
                </h3>
              </div>

              <button
                onClick={handleApplyNeuralAdvisorAction}
                disabled={simState.done}
                className="px-5 py-2.5 rounded-full bg-[#0F5132] hover:bg-[#0B3D26] disabled:opacity-40 text-white text-xs font-extrabold cursor-pointer flex items-center gap-2 shadow-sm"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Apply Suggested Step</span>
              </button>
            </div>

            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              {neuralAdvisor.plainEnglishExplanation}
            </p>

            <div className="p-3.5 rounded-2xl bg-white/10 text-xs text-emerald-200 leading-relaxed">
              <span className="font-extrabold text-white">
                Radiobiology Mechanism:
              </span>{' '}
              {neuralAdvisor.radiobiologyRationale}
            </div>

            {/* Top 4 Input-Gradient Saliency Signals |dz_a* / dx_i| */}
            <div className="space-y-2">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                Exact Input-Gradient Saliency |∂z_a*/∂x_i| (Top Diagnostic Signals Driving
                This Decision):
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {neuralAdvisor.saliencySignals.map((sig, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-2xl bg-white/5 border border-white/10 space-y-1"
                  >
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-[#8CE0F5] truncate">
                        {idx + 1}. {sig.featureName}
                      </span>
                      <span className="font-mono-data text-[11px] text-[#6EE7B7]">
                        |∇| = {sig.gradientSaliency}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-300">
                      {sig.clinicalMeaning}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* INTERACTIVE RECHARTS ANALYTICS TABS */}
          <div className="rounded-3xl bg-slate-50 p-6 sm:p-7 space-y-5 border border-slate-200/80">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5 bg-slate-200/70 p-1 rounded-2xl">
                {[
                  {
                    id: 'trajectory' as const,
                    label: '1. Tumor Diameter & LKB Toxicity Curve',
                  },
                  {
                    id: 'radial' as const,
                    label: '2. Radial PDE Profile (O₂, Glucose, Lactate)',
                  },
                  {
                    id: 'provenance' as const,
                    label: '3. Scientific Provenance & Citations',
                  },
                ].map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setChartTab(t.id)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      chartTab === t.id
                        ? 'bg-white text-slate-950 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-950'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {chartTab === 'trajectory' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-base font-display font-extrabold text-slate-950">
                      Turn-by-Turn Tumor Diameter (µm) vs. Healthy-Organ Toxicity (NTCP %)
                    </h4>
                    <p className="text-xs text-slate-500">
                      Hover over any day to inspect exact tumor diameter, viable cell
                      count, BED/EQD2, and LKB complication probability.
                    </p>
                  </div>
                </div>

                <div className="w-full h-72 rounded-2xl bg-white p-4 border border-slate-100">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={simState.history}
                      margin={{ top: 12, right: 18, left: 4, bottom: 8 }}
                    >
                      <defs>
                        <linearGradient
                          id="tumorDiamGrad"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop offset="5%" stopColor="#0F5132" stopOpacity={0.26} />
                          <stop offset="95%" stopColor="#0F5132" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="#E2E8F0"
                        vertical={false}
                      />
                      <XAxis
                        dataKey="day"
                        tickFormatter={(d) => `Day ${d}`}
                        tick={{ fill: '#475569', fontSize: 11, fontWeight: 700 }}
                      />
                      <YAxis
                        yAxisId="left"
                        tick={{ fill: '#0F5132', fontSize: 11, fontWeight: 700 }}
                        unit=" µm"
                        width={68}
                      />
                      <YAxis
                        yAxisId="right"
                        orientation="right"
                        tick={{ fill: '#E11D48', fontSize: 11, fontWeight: 700 }}
                        unit="% Tox"
                        domain={[0, 55]}
                        width={64}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0F172A',
                          color: '#FFFFFF',
                          borderRadius: '16px',
                          border: 'none',
                          fontSize: '12px',
                        }}
                      />
                      <ReferenceLine
                        yAxisId="left"
                        y={simState.config.controlDiameterUm}
                        stroke="#10B981"
                        strokeDasharray="4 4"
                        strokeWidth={1.5}
                        label={{
                          value: '400 µm Clinical Control Goal',
                          position: 'insideTopRight',
                          fill: '#047857',
                          fontSize: 10,
                          fontWeight: 700,
                        }}
                      />
                      <Area
                        yAxisId="left"
                        type="monotone"
                        dataKey="trueDiameterUm"
                        name="Tumor Diameter (µm)"
                        stroke="#0F5132"
                        strokeWidth={3}
                        fill="url(#tumorDiamGrad)"
                        dot={{ r: 4, fill: '#0F5132' }}
                        activeDot={{ r: 7, fill: '#10B981' }}
                      />
                      <Line
                        yAxisId="right"
                        type="monotone"
                        dataKey="ntcpToxicityPct"
                        name="Healthy Organ NTCP (%)"
                        stroke="#E11D48"
                        strokeWidth={2.5}
                        dot={{ r: 3, fill: '#E11D48' }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>

                {/* Recent Fractionation Log */}
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {simState.history
                    .slice()
                    .reverse()
                    .slice(0, 6)
                    .map((h) => (
                      <div
                        key={h.turn}
                        className="p-3 rounded-2xl bg-white border border-slate-100 text-xs flex flex-wrap items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#0F5132] font-extrabold">
                            Day {h.day}
                          </span>
                          <span className="font-bold text-slate-900">
                            {h.actionLabel}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 font-mono-data text-[11px] text-slate-600">
                          <span>Ø {h.trueDiameterUm} µm</span>
                          <span>EQD2: {h.eqd2Gy} Gy</span>
                          <span
                            className={
                              h.ntcpToxicityPct >= 5
                                ? 'text-rose-600 font-bold'
                                : 'text-emerald-700 font-bold'
                            }
                          >
                            NTCP: {h.ntcpToxicityPct}%
                          </span>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {chartTab === 'radial' && (
              <div className="space-y-4">
                <div>
                  <h4 className="text-base font-display font-extrabold text-slate-950">
                    Radial Reaction-Diffusion Gradients from Core (r = 0) to Surface (r ={' '}
                    {simState.radiusUm} µm)
                  </h4>
                  <p className="text-xs text-slate-500">
                    Visualizes Fickian oxygen depletion (Grimes 2014) and Warburg lactate
                    accumulation (&gt;8 mM viability inhibition, Jiang 2005).
                  </p>
                </div>

                <div className="w-full h-72 rounded-2xl bg-white p-4 border border-slate-100">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={simState.radialProfile}
                      margin={{ top: 12, right: 18, left: 4, bottom: 8 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="#E2E8F0"
                        vertical={false}
                      />
                      <XAxis
                        dataKey="rUm"
                        tickFormatter={(r) => `${r} µm`}
                        tick={{ fill: '#475569', fontSize: 11, fontWeight: 700 }}
                      />
                      <YAxis
                        yAxisId="po2"
                        tick={{ fill: '#0F5132', fontSize: 11, fontWeight: 700 }}
                        unit=" mmHg"
                        width={68}
                      />
                      <YAxis
                        yAxisId="metab"
                        orientation="right"
                        tick={{ fill: '#D97706', fontSize: 11, fontWeight: 700 }}
                        unit=" mM"
                        width={56}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0F172A',
                          color: '#FFFFFF',
                          borderRadius: '16px',
                          border: 'none',
                          fontSize: '12px',
                        }}
                      />
                      <ReferenceLine
                        yAxisId="po2"
                        y={10}
                        stroke="#F59E0B"
                        strokeDasharray="4 4"
                        label={{
                          value: '10 mmHg Hypoxia Threshold',
                          position: 'insideTopLeft',
                          fill: '#B45309',
                          fontSize: 10,
                          fontWeight: 700,
                        }}
                      />
                      <Line
                        yAxisId="po2"
                        type="monotone"
                        dataKey="po2MmHg"
                        name="Oxygen pO₂ (mmHg)"
                        stroke="#0F5132"
                        strokeWidth={3}
                        dot={false}
                      />
                      <Line
                        yAxisId="metab"
                        type="monotone"
                        dataKey="lactateMm"
                        name="Lactate (mM)"
                        stroke="#E11D48"
                        strokeWidth={2.5}
                        dot={false}
                      />
                      <Line
                        yAxisId="metab"
                        type="monotone"
                        dataKey="glucoseMm"
                        name="Glucose (mM)"
                        stroke="#10B981"
                        strokeWidth={2.5}
                        dot={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {chartTab === 'provenance' && (
              <div className="space-y-3">
                <div className="text-xs text-slate-600">
                  Every biophysical constant in Cura Tumor Lab carries an explicit
                  traceability status (<span className="font-bold">MEASURED</span>,{' '}
                  <span className="font-bold">CALIBRATED</span>, or{' '}
                  <span className="font-bold">SCENARIO</span>) from peer-reviewed
                  radiobiology literature:
                </div>
                <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
                  {TUMOR_LAB_PROVENANCE.map((p, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-2xl bg-white border border-slate-100 space-y-1.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-display font-extrabold text-slate-950">
                          {p.parameter}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                            p.status === 'MEASURED'
                              ? 'bg-emerald-100 text-emerald-900'
                              : 'bg-emerald-100 text-[#0F5132]'
                          }`}
                        >
                          {p.status} · {p.valueLabel}
                        </span>
                      </div>
                      <div className="text-xs text-slate-600">{p.clinicalNote}</div>
                      <div className="text-[11px] font-mono-data text-slate-400">
                        Source: {p.source}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
