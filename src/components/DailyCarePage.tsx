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

import {
  Snowflake,
  ClipboardPlus,
  Copy,
  Trash2,
  Clock,
  HeartHandshake,
  Mail,
  Loader2,
} from 'lucide-react';
import {
  WINTERCARE_GUIDANCE_ITEMS,
  WINTER_SYMPTOM_TYPES,
  WinterSymptomSeverity,
  WinterSymptomLogEntry,
  CareTeamInstructionNote,
  WINTERCARE_STORAGE_KEY_LOGS,
  WINTERCARE_STORAGE_KEY_INSTRUCTIONS,
  buildShareableWinterCareSummary,
} from '../data/winterCareData.ts';
import {
  ALLOWED_TRIAL_STATUSES,
  ALLOWED_TRIAL_PHASES,
  LiveClinicalTrialItem,
} from '../lib/clinicalTrials.ts';
import {
  RED_FLAG_TRIAGE_ITEMS,
  evaluateSelectedRedFlags,
} from '../data/redFlagTriageData.ts';
import {
  SUPPORT_RESOURCES,
  SUPPORT_CATEGORY_LABELS,
  SupportResourceCategory,
} from '../data/supportResourcesData.ts';
import { buildCaregiverHandoffMessage } from '../lib/caregiverSummary.ts';
import type { DrugReferenceResponse } from '../lib/openFda.ts';
import OncologyTimelinePanel from './OncologyTimelinePanel.tsx';

type DailyCareSubTab =
  | 'profile'
  | 'safety'
  | 'cycle'
  | 'symptoms'
  | 'wintercare'
  | 'timeline'
  | 'support'
  | 'trials';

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

  // Live ClinicalTrials.gov v2 state
  const [trialQuery, setTrialQuery] = useState<string>(
    patientProfile.cancerType.split('(')[0].trim()
  );
  const [trialBiomarker, setTrialBiomarker] = useState<string>(
    patientProfile.keyBiomarkerOrGene.split('(')[0].trim()
  );
  const [trialLocation, setTrialLocation] = useState<string>(patientProfile.cityOrLocation || '');
  const [trialStatus, setTrialStatus] = useState<string>('RECRUITING');
  const [trialPhase, setTrialPhase] = useState<string>('ALL');
  const [liveTrials, setLiveTrials] = useState<LiveClinicalTrialItem[]>([]);
  const [trialTotalCount, setTrialTotalCount] = useState<number | null>(null);
  const [trialNextPageToken, setTrialNextPageToken] = useState<string | null>(null);
  const [trialDisclaimer, setTrialDisclaimer] = useState<string | null>(null);
  const [trialCached, setTrialCached] = useState<boolean>(false);
  const [isSearchingTrials, setIsSearchingTrials] = useState(false);
  const [trialError, setTrialError] = useState<string | null>(null);

  // CURA WinterCare state (opt-in local persistence, default OFF for privacy)
  const [winterOptInSave, setWinterOptInSave] = useState<boolean>(false);
  const [winterLogs, setWinterLogs] = useState<WinterSymptomLogEntry[]>(() => {
    try {
      const raw = localStorage.getItem(WINTERCARE_STORAGE_KEY_LOGS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });
  const [careTeamNotes, setCareTeamNotes] = useState<CareTeamInstructionNote[]>(() => {
    try {
      const raw = localStorage.getItem(WINTERCARE_STORAGE_KEY_INSTRUCTIONS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });
  const [winterSymptomType, setWinterSymptomType] = useState<string>(WINTER_SYMPTOM_TYPES[0]);
  const [winterSeverity, setWinterSeverity] = useState<WinterSymptomSeverity>('mild');
  const [winterRecordedAt, setWinterRecordedAt] = useState<string>(() =>
    new Date().toISOString().slice(0, 16)
  );
  const [winterDuration, setWinterDuration] = useState<string>('');
  const [winterCycleDay, setWinterCycleDay] = useState<string>('');
  const [winterColdExposure, setWinterColdExposure] = useState<string>('');
  const [winterNotes, setWinterNotes] = useState<string>('');
  const [careTeamClinician, setCareTeamClinician] = useState<string>('Oncology Team');
  const [careTeamInstructionInput, setCareTeamInstructionInput] = useState<string>('');
  const [winterCopiedToast, setWinterCopiedToast] = useState<boolean>(false);

  // OpenFDA / RxNorm live label reference state (#3)
  const [fdaRef, setFdaRef] = useState<DrugReferenceResponse | null>(null);
  const [isLoadingFda, setIsLoadingFda] = useState(false);
  const [fdaError, setFdaError] = useState<string | null>(null);

  // Red-Flag deterministic triage checklist state (#7)
  const [selectedRedFlagIds, setSelectedRedFlagIds] = useState<string[]>([]);
  const redFlagEval = evaluateSelectedRedFlags(selectedRedFlagIds);

  // Caregiver Handoff (#6) & Financial/Winter Support Navigator (#10) state
  const [nextApptDate, setNextApptDate] = useState('');
  const [caregiverNote, setCaregiverNote] = useState('');
  const [includeDxInHandoff, setIncludeDxInHandoff] = useState(false);
  const [handoffCopied, setHandoffCopied] = useState(false);
  const [supportCategory, setSupportCategory] = useState<SupportResourceCategory | 'all'>('all');

  const handleLookupOpenFda = async () => {
    setIsLoadingFda(true);
    setFdaError(null);
    setFdaRef(null);
    try {
      const resp = await fetch('/api/drug-reference', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ drugName: selectedDrug, coMedName: selectedCoMed }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data?.error || 'Could not reach OpenFDA / RxNorm right now.');
      }
      setFdaRef(data as DrugReferenceResponse);
    } catch (err) {
      setFdaError(err instanceof Error ? err.message : 'Official drug label lookup failed.');
    } finally {
      setIsLoadingFda(false);
    }
  };

  const toggleRedFlagId = (id: string) => {
    setSelectedRedFlagIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const savedTimelineReports = (() => {
    try {
      const raw = localStorage.getItem('cura_evidence_report_history_v2');
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter((item) => item && typeof item.id === 'string' && typeof item.savedAt === 'string')
        .map((item) => ({
          id: String(item.id),
          savedAt: String(item.savedAt),
          title: String(item.title || 'Saved Report'),
          documentCategory: String(item.documentCategory || 'Oncology Report'),
        }));
    } catch {
      return [];
    }
  })();

  const caregiverMessage = buildCaregiverHandoffMessage({
    profile: patientProfile,
    nextAppointmentDate: nextApptDate,
    recentUpdateNote: caregiverNote,
    winterLogs,
    careTeamNotes,
    includeDiagnosisDetails: includeDxInHandoff,
  });

  const handleCopyCaregiverMessage = async () => {
    try {
      await navigator.clipboard.writeText(caregiverMessage);
      setHandoffCopied(true);
      window.setTimeout(() => setHandoffCopied(false), 2000);
    } catch {
      setHandoffCopied(false);
    }
  };

  const filteredSupportResources =
    supportCategory === 'all'
      ? SUPPORT_RESOURCES
      : SUPPORT_RESOURCES.filter((r) => r.category === supportCategory);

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

  const executeTrialSearch = async (pageToken?: string) => {
    if (!trialQuery.trim() && !trialBiomarker.trim()) return;
    setIsSearchingTrials(true);
    setTrialError(null);
    try {
      const res = await fetch('/api/match-live-trials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conditionOrBiomarker: trialQuery.trim(),
          biomarker: trialBiomarker.trim(),
          location: trialLocation.trim(),
          status: trialStatus,
          phase: trialPhase === 'ALL' ? '' : trialPhase,
          pageSize: 6,
          pageToken: pageToken || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not reach ClinicalTrials.gov.');
      const incoming = Array.isArray(data.trials) ? data.trials : [];
      setLiveTrials((prev) => (pageToken ? [...prev, ...incoming] : incoming));
      setTrialTotalCount(typeof data.totalCount === 'number' ? data.totalCount : incoming.length);
      setTrialNextPageToken(typeof data.nextPageToken === 'string' ? data.nextPageToken : null);
      setTrialDisclaimer(typeof data.eligibilityDisclaimer === 'string' ? data.eligibilityDisclaimer : null);
      setTrialCached(Boolean(data.cached));
    } catch (err: unknown) {
      setTrialError(
        err instanceof Error ? err.message : 'Unable to query ClinicalTrials.gov right now.'
      );
    } finally {
      setIsSearchingTrials(false);
    }
  };

  const handleSearchLiveTrials = async (e: React.FormEvent) => {
    e.preventDefault();
    await executeTrialSearch(undefined);
  };

  const handleAddWinterLog = (e: React.FormEvent) => {
    e.preventDefault();
    const entry: WinterSymptomLogEntry = {
      id: `wc-${Date.now()}`,
      recordedAt: winterRecordedAt || new Date().toISOString().slice(0, 16),
      symptomType: winterSymptomType,
      severity: winterSeverity,
      duration: winterDuration.trim(),
      cycleDay: winterCycleDay.trim(),
      possibleColdExposure: winterColdExposure.trim(),
      notes: winterNotes.trim(),
      entryOrigin: 'patient_reported_observation',
    };
    setWinterLogs((prev) => {
      const next = [entry, ...prev].slice(0, 50);
      if (winterOptInSave) {
        try {
          localStorage.setItem(WINTERCARE_STORAGE_KEY_LOGS, JSON.stringify(next));
        } catch {
          // ignore storage errors
        }
      }
      return next;
    });
    setWinterDuration('');
    setWinterColdExposure('');
    setWinterNotes('');
  };

  const handleAddCareTeamNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!careTeamInstructionInput.trim()) return;
    const note: CareTeamInstructionNote = {
      id: `cti-${Date.now()}`,
      addedAt: new Date().toISOString(),
      clinicianOrTeam: careTeamClinician.trim() || 'Oncology Team',
      instructionText: careTeamInstructionInput.trim(),
      entryOrigin: 'patient_entered_care_team_instruction',
    };
    setCareTeamNotes((prev) => {
      const next = [note, ...prev].slice(0, 20);
      if (winterOptInSave) {
        try {
          localStorage.setItem(WINTERCARE_STORAGE_KEY_INSTRUCTIONS, JSON.stringify(next));
        } catch {
          // ignore
        }
      }
      return next;
    });
    setCareTeamInstructionInput('');
  };

  const handleClearWinterData = () => {
    setWinterLogs([]);
    setCareTeamNotes([]);
    try {
      localStorage.removeItem(WINTERCARE_STORAGE_KEY_LOGS);
      localStorage.removeItem(WINTERCARE_STORAGE_KEY_INSTRUCTIONS);
    } catch {
      // ignore
    }
  };

  const handleCopyWinterSummary = async () => {
    const summary = buildShareableWinterCareSummary({
      logs: winterLogs,
      careTeamInstructions: careTeamNotes,
      cancerType: patientProfile.cancerType,
      currentMedication: patientProfile.currentPrimaryMedication,
    });
    try {
      await navigator.clipboard.writeText(summary);
      setWinterCopiedToast(true);
      window.setTimeout(() => setWinterCopiedToast(false), 2400);
    } catch {
      // clipboard unavailable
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
            { id: 'wintercare', label: 'WinterCare', icon: Snowflake },
            { id: 'timeline', label: 'Timeline', icon: Clock },
            { id: 'support', label: 'Caregiver & Aid', icon: HeartHandshake },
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
              Educational reference lookup for CYP450, food, or pharmacogenomic pathways to review
              with your oncology pharmacist. <strong>Not a verified drug-interaction database</strong> — never
              start, stop, or adjust medicines without clinician review.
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
                  interactionResult.safetyTier.includes('SAFE') ||
                  interactionResult.safetyTier.includes('NO MAJOR')
                    ? 'text-[#0F5132]'
                    : interactionResult.safetyTier.includes('ADJUSTMENT') ||
                      interactionResult.safetyTier.includes('POTENTIAL')
                    ? 'text-amber-700'
                    : 'text-rose-700'
                }`}
              >
                {interactionResult.safetyTier.includes('SAFE') ||
                interactionResult.safetyTier.includes('NO MAJOR')
                  ? '● '
                  : interactionResult.safetyTier.includes('ADJUSTMENT') ||
                    interactionResult.safetyTier.includes('POTENTIAL')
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

            {/* Official OpenFDA Drug Label & NLM RxNorm Lookup (#3) */}
            <div className="rounded-xl border border-[#111318]/20 bg-[#FAF9F6] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#0F5132]">
                    Official Government Label Source
                  </p>
                  <p className="text-xs text-slate-700">
                    Pull live FDA structured product label excerpts &amp; NLM RxNorm code for{' '}
                    <strong>{selectedDrug.split('(')[0].trim()}</strong>.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleLookupOpenFda}
                  disabled={isLoadingFda}
                  className="px-3.5 py-2 rounded-lg bg-[#0F5132] hover:bg-[#0B3D26] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {isLoadingFda ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Search className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>{isLoadingFda ? 'Checking FDA…' : 'Verify via OpenFDA / RxNorm'}</span>
                </button>
              </div>

              {fdaError && (
                <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                  {fdaError}
                </p>
              )}

              {fdaRef && (
                <div className="space-y-3 text-xs pt-2 border-t border-slate-200">
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
                    <span>
                      Query: <strong className="text-slate-900">{fdaRef.queryDrug}</strong>
                    </span>
                    {fdaRef.rxCui && (
                      <span className="font-mono-data text-[#0F5132] font-bold">
                        RxCUI: {fdaRef.rxCui}
                      </span>
                    )}
                    {fdaRef.cached && <span className="uppercase font-mono-data">Cached</span>}
                  </div>

                  {fdaRef.labels.length === 0 ? (
                    <p className="text-slate-600">
                      No matching FDA structured label was returned for that exact name. Confirm spelling or consult your oncology pharmacist directly.
                    </p>
                  ) : (
                    fdaRef.labels.map((label, idx) => (
                      <div
                        key={`${label.setId || label.brandName}-${idx}`}
                        className="rounded-lg bg-white border border-slate-200 p-3.5 space-y-2"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="font-bold text-slate-950">
                              {label.brandName} ({label.genericName})
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {label.manufacturer} · Effective: {label.effectiveTime}
                            </p>
                          </div>
                          <a
                            href={label.fdaLabelUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0F766E] underline underline-offset-2"
                          >
                            Full Label
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>

                        {label.coMedMentionFound !== null && (
                          <div
                            className={`rounded-md px-2.5 py-1.5 text-[11px] border ${
                              label.coMedMentionFound
                                ? 'bg-amber-50 border-amber-300 text-amber-950'
                                : 'bg-slate-50 border-slate-200 text-slate-700'
                            }`}
                          >
                            {label.coMedMentionFound
                              ? `Label mentions “${fdaRef.queryCoMed}”: ${label.coMedMatchContext}`
                              : `No literal mention of “${fdaRef.queryCoMed}” in retrieved label snippet — does NOT guarantee safety; confirm with a pharmacist.`}
                          </div>
                        )}

                        {label.boxedWarningSnippet && (
                          <p className="text-[11px] text-rose-900 bg-rose-50 border border-rose-200 rounded p-2">
                            <strong>Boxed Warning Excerpt:</strong> {label.boxedWarningSnippet}
                          </p>
                        )}
                        {label.drugInteractionsSnippet && (
                          <p className="text-[11px] text-slate-700 leading-relaxed">
                            <strong>FDA Interactions Excerpt:</strong> {label.drugInteractionsSnippet}
                          </p>
                        )}
                      </div>
                    ))
                  )}
                  <p className="text-[11px] text-slate-500">{fdaRef.disclaimer}</p>
                </div>
              )}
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
          {/* Deterministic Red-Flag Symptom Triage Card (#7) */}
          <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#0F5132]">
                  Rule-Based Public Safety Checklist (No AI Guessing)
                </p>
                <h2 className="text-base font-display font-bold text-slate-950">
                  Red-Flag Symptom Triage: Call Clinic vs. Go to ER
                </h2>
              </div>
              {selectedRedFlagIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedRedFlagIds([])}
                  className="text-xs font-semibold text-slate-600 hover:text-slate-950 underline cursor-pointer"
                >
                  Clear checks
                </button>
              )}
            </div>

            <div
              className={`rounded-xl border p-3.5 text-xs ${
                redFlagEval.highestTier === 'emergency_er'
                  ? 'bg-rose-50 border-rose-300 text-rose-950'
                  : redFlagEval.highestTier === 'call_oncology_same_day'
                  ? 'bg-amber-50 border-amber-300 text-amber-950'
                  : redFlagEval.highestTier === 'monitor_and_log'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                  : 'bg-[#FAF9F6] border-slate-200 text-slate-700'
              }`}
              role="status"
            >
              <p className="font-bold text-sm">{redFlagEval.headline}</p>
              <p className="mt-0.5 leading-relaxed">{redFlagEval.guidance}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {RED_FLAG_TRIAGE_ITEMS.map((item) => {
                const checked = selectedRedFlagIds.includes(item.id);
                const tierBadge =
                  item.tier === 'emergency_er'
                    ? 'bg-rose-100 text-rose-900'
                    : item.tier === 'call_oncology_same_day'
                    ? 'bg-amber-100 text-amber-900'
                    : 'bg-slate-100 text-slate-700';
                const tierLabel =
                  item.tier === 'emergency_er'
                    ? 'ER / Emergency'
                    : item.tier === 'call_oncology_same_day'
                    ? 'Call Team Today'
                    : 'Monitor & Log';
                return (
                  <label
                    key={item.id}
                    className={`rounded-xl border p-3 text-xs cursor-pointer flex items-start gap-2.5 transition-colors ${
                      checked
                        ? 'border-[#0F5132] bg-[#FAF9F6]'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleRedFlagId(item.id)}
                      className="mt-0.5 accent-[#0F5132] cursor-pointer"
                    />
                    <div className="space-y-1 flex-1">
                      <span className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${tierBadge}`}>
                        {tierLabel}
                      </span>
                      <p className="font-semibold text-slate-950">{item.symptom}</p>
                      <p className="text-[11px] text-slate-600">{item.actionStep}</p>
                      <a
                        href={item.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#0F766E] underline"
                      >
                        {item.sourceLabel}
                        <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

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

      {/* TAB 5: CURA WINTERCARE — TREATMENT-AWARE WINTER ONCOLOGY SAFETY & SYMPTOM LOG */}
      {subTab === 'wintercare' && (
        <section className="space-y-6">
          <div className="rounded-xl bg-amber-50/80 border border-amber-200 p-4 text-xs text-amber-950 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
            <p>
              <strong>Educational Support Only:</strong> WinterCare provides general safety education from
              public oncology authorities alongside your own notes. It never diagnoses nerve damage,
              alters medication doses, or replaces contacting your oncology triage line.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {WINTERCARE_GUIDANCE_ITEMS.map((item) => (
              <article
                key={item.id}
                className="rounded-2xl bg-white border border-slate-200 p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="space-y-1">
                    <span className="text-[10px] font-mono-data font-bold uppercase tracking-wider text-[#0F5132]">
                      Official Public Guidance
                    </span>
                    <h2 className="text-base font-display font-bold text-slate-950 leading-snug">
                      {item.title}
                    </h2>
                    <p className="text-[11px] text-slate-500">{item.treatmentContext}</p>
                  </div>
                  <ul className="space-y-1.5 text-xs text-slate-700 leading-relaxed">
                    {item.keyPoints.map((pt, idx) => (
                      <li key={idx}>• {pt}</li>
                    ))}
                  </ul>
                  <p className="text-[11px] text-slate-500 border-t border-slate-100 pt-2">
                    <strong>Limit:</strong> {item.whatThisDoesNotDo}
                  </p>
                </div>

                <div className="pt-2 border-t border-slate-200/80 text-[11px] space-y-1">
                  <p className="font-semibold text-slate-800">{item.source.organization}</p>
                  <p className="text-slate-500">
                    {item.source.publicationDate} · Checked {item.source.lastReviewedDate}
                  </p>
                  <a
                    href={item.source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-bold text-[#0F5132] hover:underline inline-flex items-center gap-1"
                  >
                    <span>Read Official Source</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                </div>
              </article>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Structured Winter Symptom Logger */}
            <form
              onSubmit={handleAddWinterLog}
              className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-display font-bold text-slate-950">
                    Structured Winter Symptom Log
                  </h2>
                  <p className="text-xs text-slate-500">
                    Record observations to share with your care team (does not assert medical causation).
                  </p>
                </div>
                <label className="flex items-center gap-1.5 text-[11px] text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={winterOptInSave}
                    onChange={(e) => setWinterOptInSave(e.target.checked)}
                    className="accent-[#0F5132] cursor-pointer"
                  />
                  <span>Save in browser</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="space-y-1 sm:col-span-2">
                  <label htmlFor="wc-type" className="block font-semibold text-slate-700">
                    Symptom Observation
                  </label>
                  <select
                    id="wc-type"
                    value={winterSymptomType}
                    onChange={(e) => setWinterSymptomType(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-[#FAF9F6] px-3 py-2 text-xs text-slate-900 focus:bg-white focus:border-[#0F5132] focus:outline-none"
                  >
                    {WINTER_SYMPTOM_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor="wc-sev" className="block font-semibold text-slate-700">
                    Severity
                  </label>
                  <select
                    id="wc-sev"
                    value={winterSeverity}
                    onChange={(e) => setWinterSeverity(e.target.value as WinterSymptomSeverity)}
                    className="w-full rounded-lg border border-slate-300 bg-[#FAF9F6] px-3 py-2 text-xs text-slate-900 focus:bg-white focus:border-[#0F5132] focus:outline-none"
                  >
                    <option value="mild">Mild</option>
                    <option value="moderate">Moderate</option>
                    <option value="severe">Severe (contact care team)</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor="wc-time" className="block font-semibold text-slate-700">
                    Date &amp; Time
                  </label>
                  <input
                    id="wc-time"
                    type="datetime-local"
                    value={winterRecordedAt}
                    onChange={(e) => setWinterRecordedAt(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-[#FAF9F6] px-3 py-2 text-xs text-slate-900 focus:bg-white focus:border-[#0F5132] focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="wc-dur" className="block font-semibold text-slate-700">
                    Duration
                  </label>
                  <input
                    id="wc-dur"
                    type="text"
                    value={winterDuration}
                    onChange={(e) => setWinterDuration(e.target.value)}
                    placeholder="e.g., 20 minutes"
                    className="w-full rounded-lg border border-slate-300 bg-[#FAF9F6] px-3 py-2 text-xs text-slate-900 focus:bg-white focus:border-[#0F5132] focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="wc-cycle" className="block font-semibold text-slate-700">
                    Cycle Day
                  </label>
                  <input
                    id="wc-cycle"
                    type="text"
                    value={winterCycleDay}
                    onChange={(e) => setWinterCycleDay(e.target.value)}
                    placeholder="e.g., Day 2 post-infusion"
                    className="w-full rounded-lg border border-slate-300 bg-[#FAF9F6] px-3 py-2 text-xs text-slate-900 focus:bg-white focus:border-[#0F5132] focus:outline-none"
                  />
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <label htmlFor="wc-exp" className="block font-semibold text-slate-700">
                    Possible Cold Exposure (Optional)
                  </label>
                  <input
                    id="wc-exp"
                    type="text"
                    value={winterColdExposure}
                    onChange={(e) => setWinterColdExposure(e.target.value)}
                    placeholder="e.g., Touched refrigerator handle, cold outdoor breeze"
                    className="w-full rounded-lg border border-slate-300 bg-[#FAF9F6] px-3 py-2 text-xs text-slate-900 focus:bg-white focus:border-[#0F5132] focus:outline-none"
                  />
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <label htmlFor="wc-notes" className="block font-semibold text-slate-700">
                    Additional Notes
                  </label>
                  <textarea
                    id="wc-notes"
                    rows={2}
                    value={winterNotes}
                    onChange={(e) => setWinterNotes(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-[#FAF9F6] p-2.5 text-xs text-slate-900 focus:bg-white focus:border-[#0F5132] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyWinterSummary}
                    className="px-3 py-2 rounded-lg border border-slate-300 bg-[#FAF9F6] hover:bg-slate-100 text-xs font-bold text-slate-800 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{winterCopiedToast ? 'Summary Copied' : 'Copy Summary for Team'}</span>
                  </button>
                  {(winterLogs.length > 0 || careTeamNotes.length > 0) && (
                    <button
                      type="button"
                      onClick={handleClearWinterData}
                      className="px-3 py-2 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Clear</span>
                    </button>
                  )}
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#0F5132] hover:bg-[#0B3D26] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <ClipboardPlus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Log Observation</span>
                </button>
              </div>

              {winterLogs.length > 0 && (
                <div className="space-y-2 pt-3 border-t border-slate-200 max-h-56 overflow-y-auto">
                  {winterLogs.map((log) => (
                    <div
                      key={log.id}
                      className="p-3 rounded-xl bg-[#FAF9F6] border border-slate-200 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-900">{log.symptomType}</span>
                        <span
                          className={`text-[10px] font-mono-data font-bold uppercase ${
                            log.severity === 'severe'
                              ? 'text-rose-700'
                              : log.severity === 'moderate'
                              ? 'text-amber-700'
                              : 'text-[#0F5132]'
                          }`}
                        >
                          {log.severity}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        {log.recordedAt.replace('T', ' ').slice(0, 16)}
                        {log.duration ? ` · ${log.duration}` : ''}
                        {log.cycleDay ? ` · ${log.cycleDay}` : ''}
                      </p>
                      {log.possibleColdExposure && (
                        <p className="text-[11px] text-slate-700">
                          <strong>Possible exposure:</strong> {log.possibleColdExposure}
                        </p>
                      )}
                      {log.notes && <p className="text-[11px] text-slate-600">{log.notes}</p>}
                    </div>
                  ))}
                </div>
              )}
            </form>

            {/* Distinctly Labeled Patient-Entered Care-Team Instructions */}
            <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
              <div className="space-y-1">
                <span className="text-[10px] font-mono-data font-bold uppercase tracking-wider text-[#0F766E]">
                  Patient-Entered (Separate From AI &amp; Guidelines)
                </span>
                <h2 className="text-base font-display font-bold text-slate-950">
                  My Care-Team Instructions
                </h2>
                <p className="text-xs text-slate-500">
                  Keep exact instructions given by your own oncologist or chemotherapy nurse separate
                  from general educational reading.
                </p>
              </div>

              <form onSubmit={handleAddCareTeamNote} className="space-y-3 text-xs">
                <input
                  type="text"
                  value={careTeamClinician}
                  onChange={(e) => setCareTeamClinician(e.target.value)}
                  placeholder="Clinician / clinic name"
                  className="w-full rounded-lg border border-slate-300 bg-[#FAF9F6] px-3 py-2 text-xs text-slate-900 focus:bg-white focus:border-[#0F5132] focus:outline-none"
                />
                <textarea
                  rows={3}
                  value={careTeamInstructionInput}
                  onChange={(e) => setCareTeamInstructionInput(e.target.value)}
                  placeholder="Enter exact instruction from your care team..."
                  className="w-full rounded-lg border border-slate-300 bg-[#FAF9F6] p-2.5 text-xs text-slate-900 focus:bg-white focus:border-[#0F5132] focus:outline-none"
                />
                <button
                  type="submit"
                  className="w-full px-4 py-2 rounded-lg border border-[#0F5132] text-[#0F5132] hover:bg-emerald-50 text-xs font-bold cursor-pointer"
                >
                  Add Care-Team Note
                </button>
              </form>

              <div className="space-y-2 pt-2 border-t border-slate-100">
                {careTeamNotes.length === 0 ? (
                  <p className="text-[11px] text-slate-500">
                    No care-team instructions added yet.
                  </p>
                ) : (
                  careTeamNotes.map((note) => (
                    <div
                      key={note.id}
                      className="p-3 rounded-xl bg-emerald-50/50 border border-emerald-200 text-xs space-y-1"
                    >
                      <p className="font-bold text-[#0F5132]">{note.clinicianOrTeam}</p>
                      <p className="text-slate-800">{note.instructionText}</p>
                      <p className="text-[10px] text-slate-500">
                        Patient-entered · {note.addedAt.slice(0, 10)}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* TAB 6: LIVE CLINICALTRIALS.GOV SEARCH */}
      {subTab === 'trials' && (
        <section className="space-y-6">
          <form
            onSubmit={handleSearchLiveTrials}
            className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4"
          >
            <div className="space-y-1">
              <h2 className="text-base font-display font-bold text-slate-950">
                Search Studies on ClinicalTrials.gov (Live API v2)
              </h2>
              <p className="text-xs text-slate-600">
                Queries the official U.S. National Library of Medicine registry directly. Matches
                are potentially relevant studies only — never confirmed eligibility.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-4 space-y-1">
                <label htmlFor="trial-query" className="block text-xs font-semibold text-slate-700">
                  Condition
                </label>
                <input
                  id="trial-query"
                  type="text"
                  value={trialQuery}
                  onChange={(e) => setTrialQuery(e.target.value)}
                  placeholder="e.g., non-small cell lung cancer"
                  className="w-full rounded-lg border border-slate-300 bg-[#FAF9F6] px-3.5 py-2 text-xs text-slate-900 focus:bg-white focus:border-[#0F5132] focus:outline-none"
                />
              </div>
              <div className="md:col-span-2 space-y-1">
                <label htmlFor="trial-biomarker" className="block text-xs font-semibold text-slate-700">
                  Biomarker
                </label>
                <input
                  id="trial-biomarker"
                  type="text"
                  value={trialBiomarker}
                  onChange={(e) => setTrialBiomarker(e.target.value)}
                  placeholder="e.g., EGFR, BRCA2"
                  className="w-full rounded-lg border border-slate-300 bg-[#FAF9F6] px-3 py-2 text-xs font-mono-data text-slate-900 focus:bg-white focus:border-[#0F5132] focus:outline-none"
                />
              </div>
              <div className="md:col-span-2 space-y-1">
                <label htmlFor="trial-status" className="block text-xs font-semibold text-slate-700">
                  Status
                </label>
                <select
                  id="trial-status"
                  value={trialStatus}
                  onChange={(e) => setTrialStatus(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-[#FAF9F6] px-2.5 py-2 text-xs text-slate-900 focus:bg-white focus:border-[#0F5132] focus:outline-none"
                >
                  {ALLOWED_TRIAL_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s.replace(/_/g, ' ')}
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-2 space-y-1">
                <label htmlFor="trial-phase" className="block text-xs font-semibold text-slate-700">
                  Phase
                </label>
                <select
                  id="trial-phase"
                  value={trialPhase}
                  onChange={(e) => setTrialPhase(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-[#FAF9F6] px-2.5 py-2 text-xs text-slate-900 focus:bg-white focus:border-[#0F5132] focus:outline-none"
                >
                  <option value="ALL">All Phases</option>
                  {ALLOWED_TRIAL_PHASES.map((p) => (
                    <option key={p} value={p}>
                      {p.replace(/_/g, ' ')}
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-2 space-y-1">
                <label htmlFor="trial-loc" className="block text-xs font-semibold text-slate-700">
                  City / Country
                </label>
                <input
                  id="trial-loc"
                  type="text"
                  value={trialLocation}
                  onChange={(e) => setTrialLocation(e.target.value)}
                  placeholder="Optional"
                  className="w-full rounded-lg border border-slate-300 bg-[#FAF9F6] px-3 py-2 text-xs text-slate-900 focus:bg-white focus:border-[#0F5132] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-[11px] text-slate-500">
                {trialDisclaimer || 'Live results include official NCT IDs, eligibility excerpts, and last-updated dates.'}
              </p>
              <button
                type="submit"
                disabled={isSearchingTrials}
                className="px-5 py-2 rounded-lg bg-[#0F5132] hover:bg-[#0B3D26] disabled:opacity-50 text-white text-xs font-bold cursor-pointer shrink-0"
              >
                {isSearchingTrials ? 'Searching…' : 'Search Live'}
              </button>
            </div>

            {trialError && (
              <p role="alert" className="text-xs text-rose-700">
                {trialError}
              </p>
            )}
          </form>

          {liveTrials.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-display font-bold text-slate-950">
                  Potentially Relevant Studies ({liveTrials.length}
                  {trialTotalCount !== null ? ` of ${trialTotalCount}` : ''})
                  {trialCached ? ' · Cached' : ''}
                </h3>
                <span className="text-[11px] font-mono-data text-amber-800">
                  Not confirmed eligibility
                </span>
              </div>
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
                    <p className="text-[11px] text-slate-600 bg-[#FAF9F6] border border-slate-200/80 rounded-lg p-2.5">
                      <strong>Eligibility Excerpt:</strong> {trial.eligibilityCriteriaSnippet}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      <strong>Interventions:</strong> {trial.interventions} · <strong>Updated:</strong> {trial.lastUpdated}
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
              {trialNextPageToken && (
                <div className="flex justify-center pt-2">
                  <button
                    type="button"
                    disabled={isSearchingTrials}
                    onClick={() => executeTrialSearch(trialNextPageToken)}
                    className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:border-[#0F5132] text-xs font-bold text-slate-800 cursor-pointer disabled:opacity-50"
                  >
                    {isSearchingTrials ? 'Loading…' : 'Load Next Page'}
                  </button>
                </div>
              )}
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

      {/* TAB: VISUAL ONCOLOGY TIMELINE (#8) */}
      {subTab === 'timeline' && (
        <section>
          <OncologyTimelinePanel
            winterLogs={winterLogs}
            careTeamNotes={careTeamNotes}
            savedReports={savedTimelineReports}
            treatmentContext={`${patientProfile.cancerType} · ${patientProfile.currentPrimaryMedication}`}
          />
        </section>
      )}

      {/* TAB: CAREGIVER HANDOFF (#6) & FINANCIAL / WINTER SUPPORT NAVIGATOR (#10) */}
      {subTab === 'support' && (
        <section className="space-y-6">
          {/* Caregiver Handoff Summary */}
          <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#0F5132]">
                Caregiver Handoff Summary
              </p>
              <h2 className="text-lg font-display font-bold text-slate-950">
                Share a Calm Update Without Repeating Everything
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <label className="space-y-1 block">
                <span className="font-semibold text-slate-700">Next appointment date (optional)</span>
                <input
                  type="text"
                  value={nextApptDate}
                  onChange={(e) => setNextApptDate(e.target.value)}
                  placeholder="e.g., Jan 12, 2027 at 10:30 AM"
                  className="w-full rounded-lg border border-slate-300 bg-[#FAF9F6] px-3 py-2 text-slate-900 focus:border-[#0F5132] focus:bg-white focus:outline-none"
                />
              </label>
              <label className="flex items-center gap-2 pt-5 cursor-pointer text-slate-700">
                <input
                  type="checkbox"
                  checked={includeDxInHandoff}
                  onChange={(e) => setIncludeDxInHandoff(e.target.checked)}
                  className="accent-[#0F5132] cursor-pointer"
                />
                <span>Include cancer focus &amp; active therapy from local profile</span>
              </label>
            </div>

            <label className="block space-y-1 text-xs">
              <span className="font-semibold text-slate-700">Personal note for family / caregivers</span>
              <textarea
                rows={2}
                value={caregiverNote}
                onChange={(e) => setCaregiverNote(e.target.value)}
                placeholder="e.g., Energy was steady today; resting this afternoon and would appreciate help with dinner Friday."
                className="w-full rounded-lg border border-slate-300 bg-[#FAF9F6] px-3 py-2 text-slate-900 focus:border-[#0F5132] focus:bg-white focus:outline-none"
              />
            </label>

            <pre className="whitespace-pre-wrap rounded-xl bg-[#FAF9F6] border border-slate-200 p-4 text-xs font-mono-data text-slate-800 max-h-56 overflow-y-auto">
              {caregiverMessage}
            </pre>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyCaregiverMessage}
                className="px-4 py-2 rounded-lg bg-[#0F5132] hover:bg-[#0B3D26] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                {handoffCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{handoffCopied ? 'Copied Update' : 'Copy Update'}</span>
              </button>
              <a
                href={`mailto:?subject=${encodeURIComponent('Care Update')}&body=${encodeURIComponent(caregiverMessage)}`}
                className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold flex items-center gap-1.5"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Open in Email App</span>
              </a>
            </div>
          </div>

          {/* Financial Toxicity & Winter Support Navigator */}
          <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#0F766E]">
                  Verified Public Assistance Directory
                </p>
                <h2 className="text-lg font-display font-bold text-slate-950">
                  Financial Toxicity &amp; Winter Support Navigator
                </h2>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(['all', 'copay_financial', 'transportation', 'winter_utility', 'counseling_navigation', 'education_second_opinion'] as const).map(
                  (cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSupportCategory(cat)}
                      className={`px-2.5 py-1 rounded-md border text-[11px] font-semibold cursor-pointer ${
                        supportCategory === cat
                          ? 'bg-[#0F5132] border-[#0F5132] text-white'
                          : 'bg-[#FAF9F6] border-slate-200 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      {SUPPORT_CATEGORY_LABELS[cat]}
                    </button>
                  )
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredSupportResources.map((res) => (
                <div
                  key={res.id}
                  className="rounded-xl border border-slate-200 bg-[#FAF9F6] p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider text-[#0F766E]">
                      <span>{res.categoryLabel}</span>
                      <span className="text-slate-500">{res.region}</span>
                    </div>
                    <h3 className="text-sm font-display font-bold text-slate-950">{res.name}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{res.summary}</p>
                    <p className="text-[11px] text-slate-700">
                      <strong>What to ask for:</strong> {res.whatToAskFor}
                    </p>
                  </div>
                  <a
                    href={res.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F5132] underline underline-offset-2"
                  >
                    Visit {res.verifiedDomain}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-slate-500">
              Funding windows and eligibility vary by program and location. Confirm current availability directly on each organization’s official website or with your clinic’s oncology social worker.
            </p>
          </div>
        </section>
      )}
    </main>
  );
}
