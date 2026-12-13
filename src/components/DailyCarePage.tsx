import React, { useState, useEffect } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Check,
  ExternalLink,
  Search,
  ShieldCheck,
  UserCheck,
  Utensils,
} from 'lucide-react';
import {
  ONCOLOGY_DRUG_LIST,
  CO_MED_OR_GENE_LIST,
  LookupInstantInteraction,
  DrugInteractionResult,
  SYMPTOM_TRIAGE_ITEMS,
  CYCLE_ENERGY_PHASES,
  TRIAL_AND_GRANT_MATCHES,
  ONCOLOGY_NUTRITION_REMEDIES,
  SUPPORTED_LANGUAGES,
  SupportedLanguageCode,
  PatientProfileData,
  PRESET_PATIENT_PROFILES,
} from '../data/patientCareSuiteData.ts';

interface LiveClinicalTrialItem {
  nctId: string;
  title: string;
  status: string;
  phase: string;
  interventions: string;
  briefSummary: string;
  locations: string;
  url: string;
}

type DailyCareSubTab = 'profile' | 'safety' | 'cycle' | 'symptoms' | 'trials';

interface DailyCarePageProps {
  patientProfile: PatientProfileData;
  onUpdatePatientProfile: (next: PatientProfileData) => void;
  onNavigateHome: () => void;
  initialSubTab?: DailyCareSubTab;
}

export default function DailyCarePage({
  patientProfile,
  onUpdatePatientProfile,
  onNavigateHome,
  initialSubTab = 'profile',
}: DailyCarePageProps) {
  const [subTab, setSubTab] = useState<DailyCareSubTab>(initialSubTab);

  // Patient Profile draft state
  const [profileDraft, setProfileDraft] = useState<PatientProfileData>(patientProfile);
  const [profileSavedToast, setProfileSavedToast] = useState(false);

  // Drug & Food Interaction state
  const [selectedDrug, setSelectedDrug] = useState<string>(
    patientProfile.currentPrimaryMedication || ONCOLOGY_DRUG_LIST[0]
  );
  const [selectedCoMed, setSelectedCoMed] = useState<string>(
    patientProfile.coMedicationOrPGxGene || CO_MED_OR_GENE_LIST[0]
  );
  const [interactionResult, setInteractionResult] = useState<DrugInteractionResult>(() =>
    LookupInstantInteraction(
      patientProfile.currentPrimaryMedication || ONCOLOGY_DRUG_LIST[0],
      patientProfile.coMedicationOrPGxGene || CO_MED_OR_GENE_LIST[0]
    )
  );
  const [isCheckingInteraction, setIsCheckingInteraction] = useState(false);
  const [interactionError, setInteractionError] = useState<string | null>(null);

  // 21-Day Cycle Planner state
  const [selectedCyclePhaseId, setSelectedCyclePhaseId] = useState<string>(
    CYCLE_ENERGY_PHASES[0].id
  );
  const [completedCaregiverTasks, setCompletedCaregiverTasks] = useState<Record<string, boolean>>(
    {}
  );

  // Symptom Triage & Nutrition state
  const [selectedSymptomId, setSelectedSymptomId] = useState<string>(SYMPTOM_TRIAGE_ITEMS[0].id);
  const [symptomLevel, setSymptomLevel] = useState<1 | 2 | 3>(1);
  const [selectedNutritionId, setSelectedNutritionId] = useState<string>(
    ONCOLOGY_NUTRITION_REMEDIES[0].id
  );

  // Live ClinicalTrials.gov state
  const [trialQuery, setTrialQuery] = useState<string>(
    `${patientProfile.keyBiomarkerOrGene.split('(')[0].trim()} ${patientProfile.cancerType.split('(')[0].trim()}`.trim()
  );
  const [trialLocation, setTrialLocation] = useState<string>(patientProfile.cityOrLocation || '');
  const [liveTrials, setLiveTrials] = useState<LiveClinicalTrialItem[]>([]);
  const [isSearchingTrials, setIsSearchingTrials] = useState(false);
  const [trialError, setTrialError] = useState<string | null>(null);

  // Sync local states when patientProfile changes externally
  useEffect(() => {
    setProfileDraft(patientProfile);
    if (patientProfile.currentPrimaryMedication) {
      setSelectedDrug(patientProfile.currentPrimaryMedication);
    }
    if (patientProfile.coMedicationOrPGxGene) {
      setSelectedCoMed(patientProfile.coMedicationOrPGxGene);
    }
    setInteractionResult(
      LookupInstantInteraction(
        patientProfile.currentPrimaryMedication || ONCOLOGY_DRUG_LIST[0],
        patientProfile.coMedicationOrPGxGene || CO_MED_OR_GENE_LIST[0]
      )
    );
    setTrialQuery(
      `${patientProfile.keyBiomarkerOrGene.split('(')[0].trim()} ${patientProfile.cancerType.split('(')[0].trim()}`.trim()
    );
    setTrialLocation(patientProfile.cityOrLocation || '');
  }, [patientProfile]);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdatePatientProfile(profileDraft);
    setProfileSavedToast(true);
    window.setTimeout(() => setProfileSavedToast(false), 2600);
  };

  const handleApplyPresetProfile = (profile: PatientProfileData) => {
    setProfileDraft(profile);
    onUpdatePatientProfile(profile);
    setProfileSavedToast(true);
    window.setTimeout(() => setProfileSavedToast(false), 2600);
  };

  const handleSelectDrugOrCoMed = (drug: string, coMed: string) => {
    setSelectedDrug(drug);
    setSelectedCoMed(coMed);
    setInteractionError(null);
    setInteractionResult(LookupInstantInteraction(drug, coMed));
  };

  const handleLiveInteractionCheck = async () => {
    setIsCheckingInteraction(true);
    setInteractionError(null);
    try {
      const res = await fetch('/api/check-interaction', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          primaryOncologyDrug: selectedDrug,
          coMedicationOrFood: selectedCoMed,
          pharmacogenomicGene: patientProfile.keyBiomarkerOrGene,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Live interaction check failed.');
      setInteractionResult(data as DrugInteractionResult);
    } catch (err: unknown) {
      setInteractionError(
        err instanceof Error
          ? err.message
          : 'Live AI interaction lookup unavailable; showing curated reference entry.'
      );
    } finally {
      setIsCheckingInteraction(false);
    }
  };

  const handleSearchLiveTrials = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trialQuery.trim()) return;
    setIsSearchingTrials(true);
    setTrialError(null);
    try {
      const res = await fetch('/api/match-live-trials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conditionOrBiomarker: trialQuery.trim(),
          location: trialLocation.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not reach ClinicalTrials.gov.');
      setLiveTrials(Array.isArray(data.trials) ? data.trials : []);
    } catch (err: unknown) {
      setTrialError(
        err instanceof Error ? err.message : 'Unable to query ClinicalTrials.gov right now.'
      );
    } finally {
      setIsSearchingTrials(false);
    }
  };

  const activeCyclePhase =
    CYCLE_ENERGY_PHASES.find((p) => p.id === selectedCyclePhaseId) || CYCLE_ENERGY_PHASES[0];
  const activeSymptom =
    SYMPTOM_TRIAGE_ITEMS.find((s) => s.id === selectedSymptomId) || SYMPTOM_TRIAGE_ITEMS[0];
  const activeSymptomGuidance = activeSymptom.levels[symptomLevel];
  const activeNutrition =
    ONCOLOGY_NUTRITION_REMEDIES.find((n) => n.id === selectedNutritionId) ||
    ONCOLOGY_NUTRITION_REMEDIES[0];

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
          <h1 className="text-3xl font-extrabold text-[#111318] tracking-tight">Daily Care</h1>
          <p className="text-sm text-[#4D5361]">
            Profile, drug safety, cycle planner, symptom comfort, and live clinical trials.
          </p>
        </div>

        <div className="text-xs font-mono-data text-[#4D5361]">
          Profile: <strong className="text-[#0F5132]">{patientProfile.patientName}</strong>
        </div>
      </section>

      {/* Sub-Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Daily Care sections"
        className="flex items-center gap-2 overflow-x-auto pb-1 border-b border-slate-200"
      >
        {(
          [
            { id: 'profile', label: 'Patient Profile', icon: UserCheck },
            { id: 'safety', label: 'Drug & Food Safety', icon: ShieldCheck },
            { id: 'cycle', label: '21-Day Cycle Planner', icon: Calendar },
            { id: 'symptoms', label: 'Symptoms & Kitchen Remedies', icon: Utensils },
            { id: 'trials', label: 'Live ClinicalTrials.gov', icon: Search },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSubTab(tab.id)}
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

      {/* TAB 1: PATIENT PROFILE */}
      {subTab === 'profile' && (
        <section className="max-w-3xl">
          <form
            onSubmit={handleSaveProfile}
            className="cura-card p-6 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#DCDAD0]">
              <div>
                <h2 className="text-lg font-extrabold text-[#111318]">
                  Patient Profile
                </h2>
                <p className="text-xs text-[#4D5361]">
                  Saved locally in your browser to pre-fill tools across the app.
                </p>
              </div>
              <div className="flex items-center gap-2.5">
                {profileSavedToast && (
                  <span className="text-xs font-bold text-[#0F5132] flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    Saved
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => handleApplyPresetProfile(PRESET_PATIENT_PROFILES[0].profile)}
                  className="px-3 py-1.5 rounded-lg border border-[#CFCCC0] hover:border-[#111318] bg-[#F4F3EE] text-xs font-bold text-[#111318] cursor-pointer"
                >
                  Load Sample Profile
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label htmlFor="prof-name" className="block text-xs font-semibold text-slate-700">
                  Name / Initials
                </label>
                <input
                  id="prof-name"
                  type="text"
                  value={profileDraft.patientName}
                  onChange={(e) =>
                    setProfileDraft((p) => ({ ...p, patientName: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-300 bg-[#FAF9F6] px-3 py-2 text-xs text-slate-900 focus:bg-white focus:border-[#0F5132] focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="prof-age" className="block text-xs font-semibold text-slate-700">
                  Age &amp; Context
                </label>
                <input
                  id="prof-age"
                  type="text"
                  value={profileDraft.ageAndSex}
                  onChange={(e) => setProfileDraft((p) => ({ ...p, ageAndSex: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 bg-[#FAF9F6] px-3 py-2 text-xs text-slate-900 focus:bg-white focus:border-[#0F5132] focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="prof-cancer" className="block text-xs font-semibold text-slate-700">
                  Cancer Type
                </label>
                <input
                  id="prof-cancer"
                  type="text"
                  value={profileDraft.cancerType}
                  onChange={(e) => setProfileDraft((p) => ({ ...p, cancerType: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 bg-[#FAF9F6] px-3 py-2 text-xs text-slate-900 focus:bg-white focus:border-[#0F5132] focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="prof-stage" className="block text-xs font-semibold text-slate-700">
                  Staging
                </label>
                <input
                  id="prof-stage"
                  type="text"
                  value={profileDraft.staging}
                  onChange={(e) => setProfileDraft((p) => ({ ...p, staging: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 bg-[#FAF9F6] px-3 py-2 text-xs text-slate-900 focus:bg-white focus:border-[#0F5132] focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="prof-marker" className="block text-xs font-semibold text-slate-700">
                  Key Biomarker or Gene
                </label>
                <input
                  id="prof-marker"
                  type="text"
                  value={profileDraft.keyBiomarkerOrGene}
                  onChange={(e) =>
                    setProfileDraft((p) => ({ ...p, keyBiomarkerOrGene: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-300 bg-[#FAF9F6] px-3 py-2 text-xs font-mono-data text-slate-900 focus:bg-white focus:border-[#0F5132] focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="prof-lang" className="block text-xs font-semibold text-slate-700">
                  Preferred Language
                </label>
                <select
                  id="prof-lang"
                  value={profileDraft.preferredLanguage}
                  onChange={(e) =>
                    setProfileDraft((p) => ({
                      ...p,
                      preferredLanguage: e.target.value as SupportedLanguageCode,
                    }))
                  }
                  className="w-full rounded-lg border border-slate-300 bg-[#FAF9F6] px-3 py-2 text-xs text-slate-900 focus:bg-white focus:border-[#0F5132] focus:outline-none"
                >
                  {SUPPORTED_LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label htmlFor="prof-med" className="block text-xs font-semibold text-slate-700">
                  Primary Oncology Therapy
                </label>
                <select
                  id="prof-med"
                  value={profileDraft.currentPrimaryMedication}
                  onChange={(e) =>
                    setProfileDraft((p) => ({ ...p, currentPrimaryMedication: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-300 bg-[#FAF9F6] px-3 py-2 text-xs text-slate-900 focus:bg-white focus:border-[#0F5132] focus:outline-none"
                >
                  {ONCOLOGY_DRUG_LIST.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label htmlFor="prof-city" className="block text-xs font-semibold text-slate-700">
                  City / Region (for Trial Search)
                </label>
                <input
                  id="prof-city"
                  type="text"
                  value={profileDraft.cityOrLocation}
                  onChange={(e) =>
                    setProfileDraft((p) => ({ ...p, cityOrLocation: e.target.value }))
                  }
                  className="w-full rounded-lg border border-slate-300 bg-[#FAF9F6] px-3 py-2 text-xs text-slate-900 focus:bg-white focus:border-[#0F5132] focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="prof-notes" className="block text-xs font-semibold text-slate-700">
                Clinical Context Summary
              </label>
              <textarea
                id="prof-notes"
                rows={3}
                value={profileDraft.clinicalSummaryNotes}
                onChange={(e) =>
                  setProfileDraft((p) => ({ ...p, clinicalSummaryNotes: e.target.value }))
                }
                className="w-full rounded-lg border border-slate-300 bg-[#FAF9F6] p-3 text-xs text-slate-900 focus:bg-white focus:border-[#0F5132] focus:outline-none"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="px-5 py-2.5 rounded-lg bg-[#0F5132] hover:bg-[#0B3D26] text-white text-xs font-bold cursor-pointer"
              >
                Save &amp; Sync Across Workspaces
              </button>
            </div>
          </form>
        </section>
      )}

      {/* TAB 2: DRUG, FOOD & PGX INTERACTION CHECKER */}
      {subTab === 'safety' && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
            <h2 className="text-base font-display font-bold text-slate-950">
              Medication, Supplement &amp; PGx Reference Checker
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Check known CYP450, food, or pharmacogenomic interactions to bring to your oncology
              pharmacist. Never stop or change prescribed medicines without clinician review.
            </p>

            <div className="space-y-1.5">
              <label htmlFor="safety-drug" className="block text-xs font-semibold text-slate-700">
                Oncology Medication
              </label>
              <select
                id="safety-drug"
                value={selectedDrug}
                onChange={(e) => handleSelectDrugOrCoMed(e.target.value, selectedCoMed)}
                className="w-full rounded-lg border border-slate-300 bg-[#FAF9F6] px-3 py-2 text-xs font-semibold text-slate-900 focus:bg-white focus:border-[#0F5132] focus:outline-none"
              >
                {ONCOLOGY_DRUG_LIST.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="safety-comed" className="block text-xs font-semibold text-slate-700">
                Co-Medication, Food, Supplement, or Gene Variant
              </label>
              <select
                id="safety-comed"
                value={selectedCoMed}
                onChange={(e) => handleSelectDrugOrCoMed(selectedDrug, e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-[#FAF9F6] px-3 py-2 text-xs font-semibold text-slate-900 focus:bg-white focus:border-[#0F5132] focus:outline-none"
              >
                {CO_MED_OR_GENE_LIST.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {interactionError && (
              <p role="alert" className="text-xs text-rose-700">
                {interactionError}
              </p>
            )}

            <button
              type="button"
              disabled={isCheckingInteraction}
              onClick={handleLiveInteractionCheck}
              className="w-full px-4 py-2.5 rounded-lg bg-[#0F5132] hover:bg-[#0B3D26] disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {isCheckingInteraction ? 'Checking Pharmacology…' : 'Check Interaction'}
              </span>
            </button>
          </div>

          <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <span className="text-xs font-mono-data text-slate-500">
                {selectedDrug} + {selectedCoMed}
              </span>
              <span
                className={`text-xs font-mono-data font-bold ${
                  interactionResult.safetyTier.includes('SAFE')
                    ? 'text-[#0F5132]'
                    : interactionResult.safetyTier.includes('ADJUSTMENT')
                    ? 'text-amber-700'
                    : 'text-rose-700'
                }`}
              >
                {interactionResult.safetyTier.includes('SAFE')
                  ? '● '
                  : interactionResult.safetyTier.includes('ADJUSTMENT')
                  ? '▲ '
                  : '✕ '}
                {interactionResult.safetyTier}
              </span>
            </div>

            <h3 className="text-xl font-display font-extrabold text-slate-950 leading-snug">
              {interactionResult.oneLineSummary}
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="rounded-xl bg-[#FAF9F6] border border-slate-200 p-4 space-y-1">
                <p className="font-bold uppercase tracking-wider text-[10px] text-slate-500">
                  Pharmacologic Mechanism
                </p>
                <p className="text-slate-800 leading-relaxed">
                  {interactionResult.metabolicMechanism}
                </p>
              </div>
              <div className="rounded-xl bg-amber-50/70 border border-amber-200 p-4 space-y-1">
                <p className="font-bold uppercase tracking-wider text-[10px] text-amber-900">
                  What to Confirm with Your Pharmacist
                </p>
                <p className="text-amber-950 leading-relaxed">
                  {interactionResult.exactClinicalAction}
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-emerald-50/60 border border-emerald-200 p-4 text-xs space-y-1">
              <p className="font-bold uppercase tracking-wider text-[10px] text-[#0F5132]">
                Lower-Interaction Alternatives to Ask About
              </p>
              <p className="text-slate-800 leading-relaxed">{interactionResult.safeAlternative}</p>
            </div>
          </div>
        </section>
      )}

      {/* TAB 3: 21-DAY CYCLE PLANNER */}
      {subTab === 'cycle' && (
        <section className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {CYCLE_ENERGY_PHASES.map((phase) => {
              const active = phase.id === activeCyclePhase.id;
              return (
                <button
                  key={phase.id}
                  type="button"
                  onClick={() => setSelectedCyclePhaseId(phase.id)}
                  className={`text-left rounded-xl border p-4 space-y-2 cursor-pointer transition-colors ${
                    active
                      ? 'bg-white border-[#0F5132] ring-1 ring-[#0F5132]/20'
                      : 'bg-[#FAF9F6] border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-mono-data">
                    <span className="font-bold text-[#0F5132]">{phase.dayRange}</span>
                    <span className="text-slate-500">Energy ~{phase.energyPercent}%</span>
                  </div>
                  <p className="text-sm font-display font-bold text-slate-950">
                    {phase.phaseTitle}
                  </p>
                  <p className="text-[11px] text-slate-600">{phase.immuneStatus}</p>
                </button>
              );
            })}
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 space-y-4">
              <div className="space-y-1">
                <p className="text-xs font-mono-data font-bold text-[#0F5132]">
                  {activeCyclePhase.dayRange} · {activeCyclePhase.immuneStatus}
                </p>
                <h2 className="text-2xl font-display font-extrabold text-slate-950">
                  {activeCyclePhase.phaseTitle}
                </h2>
              </div>

              <p className="text-sm text-slate-700 leading-relaxed">
                {activeCyclePhase.patientTip}
              </p>

              <div className="rounded-xl bg-[#FAF9F6] border border-slate-200 p-4 space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#0F766E]">
                  Hydration &amp; Nutrition Focus
                </p>
                <p className="text-xs sm:text-sm text-slate-800">
                  {activeCyclePhase.nutritionFocus}
                </p>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-xl bg-[#FAF9F6] border border-slate-200 p-5 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Caregiver &amp; Home Checklist
              </h3>
              <div className="space-y-2">
                {activeCyclePhase.caregiverTasks.map((task, idx) => {
                  const key = `${activeCyclePhase.id}-${idx}`;
                  const checked = Boolean(completedCaregiverTasks[key]);
                  return (
                    <label
                      key={key}
                      className="flex items-start gap-2.5 p-2.5 rounded-lg bg-white border border-slate-200 text-xs text-slate-800 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) =>
                          setCompletedCaregiverTasks((prev) => ({
                            ...prev,
                            [key]: e.target.checked,
                          }))
                        }
                        className="mt-0.5 accent-[#0F5132] cursor-pointer"
                      />
                      <span className={checked ? 'line-through text-slate-400' : ''}>{task}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* TAB 4: SYMPTOM TRIAGE & NUTRITION */}
      {subTab === 'symptoms' && (
        <section className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
              <h2 className="text-base font-display font-bold text-slate-950">
                Symptom Awareness &amp; When to Call Triage
              </h2>
              <div className="space-y-2">
                {SYMPTOM_TRIAGE_ITEMS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelectedSymptomId(item.id);
                      setSymptomLevel(1);
                    }}
                    className={`w-full text-left rounded-xl border p-3 text-xs cursor-pointer transition-colors ${
                      item.id === activeSymptom.id
                        ? 'bg-emerald-50/70 border-[#0F5132] text-[#0F5132]'
                        : 'bg-[#FAF9F6] border-slate-200 text-slate-800 hover:border-slate-300'
                    }`}
                  >
                    <p className="font-bold">{item.title}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">{item.commonRegimens}</p>
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-lg font-display font-bold text-slate-950">
                  {activeSymptom.title}
                </h3>
                <div className="flex items-center gap-1.5" role="group" aria-label="Symptom severity">
                  {([1, 2, 3] as const).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setSymptomLevel(lvl)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                        symptomLevel === lvl
                          ? lvl === 3
                            ? 'bg-rose-700 text-white border-rose-700'
                            : 'bg-[#0F5132] text-white border-[#0F5132]'
                          : 'bg-[#FAF9F6] text-slate-700 border-slate-200'
                      }`}
                    >
                      {lvl === 1 ? 'Mild (1)' : lvl === 2 ? 'Moderate (2)' : 'Severe (3)'}
                    </button>
                  ))}
                </div>
              </div>

              <div
                className={`rounded-xl p-4 border space-y-2 ${
                  activeSymptomGuidance.urgencyTone === 'rose'
                    ? 'bg-rose-50 border-rose-300 text-rose-950'
                    : activeSymptomGuidance.urgencyTone === 'amber'
                    ? 'bg-amber-50 border-amber-300 text-amber-950'
                    : 'bg-emerald-50/70 border-emerald-200 text-slate-900'
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-mono-data font-bold uppercase">
                  <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{activeSymptomGuidance.urgencyBadge}</span>
                </div>
                <p className="text-sm font-bold leading-snug">
                  {activeSymptomGuidance.headlineAction}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl bg-[#FAF9F6] border border-slate-200 p-4 space-y-1">
                  <p className="font-bold uppercase tracking-wider text-[10px] text-slate-500">
                    Practical Home Steps
                  </p>
                  <p className="text-slate-700 leading-relaxed">
                    {activeSymptomGuidance.atHomeProtocol}
                  </p>
                </div>
                <div className="rounded-xl bg-[#FAF9F6] border border-slate-200 p-4 space-y-1">
                  <p className="font-bold uppercase tracking-wider text-[10px] text-[#0F766E]">
                    Clinical Support to Ask Team About
                  </p>
                  <p className="text-slate-700 leading-relaxed">
                    {activeSymptomGuidance.clinicalReliefMed}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Kitchen & Nutrition Remedies */}
          <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-display font-bold text-slate-950">
                Oncology Nutrition &amp; Kitchen Remedies
              </h2>
              <div className="flex flex-wrap gap-2">
                {ONCOLOGY_NUTRITION_REMEDIES.map((rem) => (
                  <button
                    key={rem.id}
                    type="button"
                    onClick={() => setSelectedNutritionId(rem.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                      rem.id === activeNutrition.id
                        ? 'bg-[#0F5132] text-white border-[#0F5132]'
                        : 'bg-[#FAF9F6] text-slate-700 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {rem.struggleTitle.split('(')[0].trim()}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="rounded-xl bg-[#FAF9F6] border border-slate-200 p-4 space-y-2">
                <p className="font-bold text-[#0F5132] uppercase tracking-wider text-[10px]">
                  Quick Kitchen Adjustments
                </p>
                <ul className="space-y-1.5 text-slate-700">
                  {activeNutrition.instantKitchenFixes.map((f, i) => (
                    <li key={i}>• {f}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl bg-emerald-50/50 border border-emerald-200 p-4 space-y-2">
                <p className="font-bold text-[#0F5132] uppercase tracking-wider text-[10px]">
                  Gentle Foods to Try
                </p>
                <ul className="space-y-1.5 text-slate-800">
                  {activeNutrition.bestCalmingFoods.map((f, i) => (
                    <li key={i}>• {f}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl bg-amber-50/50 border border-amber-200 p-4 space-y-2">
                <p className="font-bold text-amber-900 uppercase tracking-wider text-[10px]">
                  Foods to Pause Temporarily
                </p>
                <ul className="space-y-1.5 text-amber-950">
                  {activeNutrition.foodsToPause.map((f, i) => (
                    <li key={i}>• {f}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* TAB 5: LIVE CLINICALTRIALS.GOV SEARCH */}
      {subTab === 'trials' && (
        <section className="space-y-6">
          <form
            onSubmit={handleSearchLiveTrials}
            className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4"
          >
            <div className="space-y-1">
              <h2 className="text-base font-display font-bold text-slate-950">
                Search Recruiting Studies on ClinicalTrials.gov (Live API v2)
              </h2>
              <p className="text-xs text-slate-600">
                Pre-filled from your Patient Profile. Queries actively recruiting trials directly
                from the official U.S. National Library of Medicine registry.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-6 space-y-1">
                <label htmlFor="trial-query" className="block text-xs font-semibold text-slate-700">
                  Condition or Biomarker
                </label>
                <input
                  id="trial-query"
                  type="text"
                  value={trialQuery}
                  onChange={(e) => setTrialQuery(e.target.value)}
                  placeholder="e.g., EGFR lung adenocarcinoma, BRCA2 pancreatic, HER2-low breast"
                  className="w-full rounded-lg border border-slate-300 bg-[#FAF9F6] px-3.5 py-2 text-xs text-slate-900 focus:bg-white focus:border-[#0F5132] focus:outline-none"
                />
              </div>
              <div className="md:col-span-4 space-y-1">
                <label htmlFor="trial-loc" className="block text-xs font-semibold text-slate-700">
                  City / Country (Optional)
                </label>
                <input
                  id="trial-loc"
                  type="text"
                  value={trialLocation}
                  onChange={(e) => setTrialLocation(e.target.value)}
                  placeholder="e.g., Boston, Houston, London"
                  className="w-full rounded-lg border border-slate-300 bg-[#FAF9F6] px-3.5 py-2 text-xs text-slate-900 focus:bg-white focus:border-[#0F5132] focus:outline-none"
                />
              </div>
              <div className="md:col-span-2 flex items-end">
                <button
                  type="submit"
                  disabled={isSearchingTrials}
                  className="w-full px-4 py-2 rounded-lg bg-[#0F5132] hover:bg-[#0B3D26] disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                >
                  {isSearchingTrials ? 'Searching…' : 'Search Live'}
                </button>
              </div>
            </div>

            {trialError && (
              <p role="alert" className="text-xs text-rose-700">
                {trialError}
              </p>
            )}
          </form>

          {liveTrials.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-display font-bold text-slate-950">
                Live Recruiting Results ({liveTrials.length})
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {liveTrials.map((trial) => (
                  <article
                    key={trial.nctId}
                    className="rounded-xl bg-white border border-slate-200 p-5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs font-mono-data">
                      <span className="font-bold text-[#0F5132]">{trial.nctId}</span>
                      <span className="text-slate-500">
                        {trial.phase} · {trial.status}
                      </span>
                    </div>
                    <h4 className="text-sm font-display font-bold text-slate-950 leading-snug">
                      {trial.title}
                    </h4>
                    <p className="text-xs text-slate-600 leading-relaxed">{trial.briefSummary}</p>
                    <p className="text-[11px] text-slate-500">
                      <strong>Interventions:</strong> {trial.interventions}
                    </p>
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                      <span className="text-[11px] text-slate-500 truncate">{trial.locations}</span>
                      <a
                        href={trial.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-bold text-[#0F5132] hover:underline flex items-center gap-1 shrink-0"
                      >
                        <span>View Study</span>
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}

          {/* Reference Financial Aid & Biomarker Trial Directory */}
          <div className="space-y-3">
            <h3 className="text-sm font-display font-bold text-slate-950">
              Curated Biomarker Trial Benchmarks &amp; Copay Foundation Resources
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {TRIAL_AND_GRANT_MATCHES.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl bg-[#FAF9F6] border border-slate-200 p-5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-mono-data">
                    <span className="font-bold text-[#0F5132]">{item.biomarkerTag}</span>
                    <span className="text-slate-500">{item.trialIdentifier}</span>
                  </div>
                  <h4 className="text-sm font-display font-bold text-slate-950">
                    {item.trialTitle}
                  </h4>
                  <p className="text-xs text-slate-600">{item.mechanismSummary}</p>
                  <div className="pt-2 border-t border-slate-200/70 text-xs text-slate-700 space-y-0.5">
                    <p>
                      <strong>Foundation Resource:</strong> {item.financialGrantProgram}
                    </p>
                    <p className="text-[#0F766E]">{item.estimatedPatientCopay}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
