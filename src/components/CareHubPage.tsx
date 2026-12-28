import React, { useEffect, useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceArea,
} from 'recharts';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowLeft,
  Calendar,
  Check,
  Copy,
  Download,
  LogIn,
  LogOut,
  Printer,
  RotateCw,
  Trash2,
} from 'lucide-react';
import { useAuth } from './AuthContext.tsx';
import {
  AppointmentKind,
  AppointmentRecord,
  JournalMood,
  JournalRecord,
  LabValueRecord,
  MedicationKind,
  MedicationRecord,
  WalletCardRecord,
  listAppointments,
  listJournalEntries,
  listLabValues,
  listMedications,
  loadWalletCard,
  makeSafeId,
  markMedicationTaken,
  publishSharedBrief,
  removeAppointment,
  removeJournalEntry,
  removeLabValue,
  removeMedication,
  saveAppointment,
  saveJournalEntry,
  saveLabValue,
  saveMedication,
  saveWalletCard,
  toggleAppointmentCompleted,
} from '../lib/careStore.ts';
import { buildAppointmentIcs } from '../lib/icsExport.ts';
import { buildSideEffectPatternRadar } from '../lib/patternRadar.ts';
import { evaluateWinterColdRisk } from '../data/coldRiskData.ts';
import { TERMINOLOGY_FLASHCARDS } from '../data/terminologyFlashcards.ts';
import { WINTERCARE_STORAGE_KEY_LOGS, WinterSymptomLogEntry } from '../data/winterCareData.ts';

export type CareHubTab =
  | 'meds'
  | 'radar'
  | 'labs'
  | 'cold'
  | 'appointments'
  | 'qr'
  | 'wallet'
  | 'flashcards'
  | 'journal';

interface CareHubPageProps {
  initialTab?: CareHubTab;
  onNavigateHome: () => void;
  defaultCancerContext?: string;
  defaultPrimaryMed?: string;
}

const HUB_TABS: { id: CareHubTab; label: string }[] = [
  { id: 'meds', label: 'Medications' },
  { id: 'labs', label: 'Lab Tracker' },
  { id: 'radar', label: 'Pattern Radar' },
  { id: 'cold', label: 'Cold Risk Check' },
  { id: 'appointments', label: 'Appointments' },
  { id: 'qr', label: 'Doctor QR Link' },
  { id: 'wallet', label: 'ICE Wallet Card' },
  { id: 'flashcards', label: 'Flashcards' },
  { id: 'journal', label: 'Calm Journal' },
];

const LAB_PRESETS: { marker: string; unit: string; refMin: number; refMax: number }[] = [
  { marker: 'WBC', unit: 'K/uL', refMin: 4.0, refMax: 11.0 },
  { marker: 'ANC', unit: 'K/uL', refMin: 1.5, refMax: 8.0 },
  { marker: 'Hemoglobin', unit: 'g/dL', refMin: 12.0, refMax: 16.0 },
  { marker: 'Platelets', unit: 'K/uL', refMin: 150, refMax: 450 },
  { marker: 'CEA', unit: 'ng/mL', refMin: 0, refMax: 5.0 },
  { marker: 'CA-125', unit: 'U/mL', refMin: 0, refMax: 35.0 },
];

export default function CareHubPage({
  initialTab = 'meds',
  onNavigateHome,
  defaultCancerContext = '',
  defaultPrimaryMed = '',
}: CareHubPageProps) {
  const { user, authReady, isSigningIn, authError, signIn, signOut } = useAuth();
  const [tab, setTab] = useState<CareHubTab>(initialTab);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  // Persistent care datasets
  const [meds, setMeds] = useState<MedicationRecord[]>([]);
  const [labs, setLabs] = useState<LabValueRecord[]>([]);
  const [appointments, setAppointments] = useState<AppointmentRecord[]>([]);
  const [journal, setJournal] = useState<JournalRecord[]>([]);
  const [wallet, setWallet] = useState<WalletCardRecord>({
    patientLabel: '',
    diagnosisContext: defaultCancerContext,
    activeMeds: defaultPrimaryMed,
    allergies: '',
    clinicName: '',
    clinicPhone: '',
    emergencyContact: '',
  });

  // Forms
  const [medName, setMedName] = useState('');
  const [medKind, setMedKind] = useState<MedicationKind>('oral');
  const [medSchedule, setMedSchedule] = useState('Once daily with meal');
  const [medTime, setMedTime] = useState('09:00');

  const [labMarker, setLabMarker] = useState('WBC');
  const [labValue, setLabValue] = useState('');
  const [labUnit, setLabUnit] = useState('K/uL');
  const [labRefMin, setLabRefMin] = useState('4.0');
  const [labRefMax, setLabRefMax] = useState('11.0');
  const [labDate, setLabDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [selectedChartMarker, setSelectedChartMarker] = useState('WBC');

  const [apptTitle, setApptTitle] = useState('');
  const [apptKind, setApptKind] = useState<AppointmentKind>('oncology');
  const [apptDate, setApptDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [apptTime, setApptTime] = useState('10:00');
  const [apptLocation, setApptLocation] = useState('');

  const [jMood, setJMood] = useState<JournalMood>('steady');
  const [jEnergy, setJEnergy] = useState(3);
  const [jSleep, setJSleep] = useState(3);
  const [jNote, setJNote] = useState('');

  // Cold risk check state
  const [coldTempC, setColdTempC] = useState('4');
  const [coldWindy, setColdWindy] = useState(true);
  const [coldOxali, setColdOxali] = useState(true);
  const [coldRecent, setColdRecent] = useState(true);
  const [coldNeuropathy, setColdNeuropathy] = useState(false);

  // Flashcards state
  const [flippedCardId, setFlippedCardId] = useState<string | null>(null);
  const [flashCategory, setFlashCategory] = useState<'All' | 'Pathology' | 'Biomarker' | 'Imaging' | 'Treatment'>('All');

  // Shareable QR brief state
  const [qrTitle, setQrTitle] = useState('Oncology Visit Summary');
  const [qrSummary, setQrSummary] = useState('');
  const [qrMeds, setQrMeds] = useState(defaultPrimaryMed);
  const [qrFindings, setQrFindings] = useState('');
  const [qrQuestions, setQrQuestions] = useState('');
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [qrPublishing, setQrPublishing] = useState(false);
  const [qrCopied, setQrCopied] = useState(false);

  const todayIso = new Date().toISOString().slice(0, 10);

  const loadAll = async () => {
    setErrorBanner(null);
    try {
      const [m, l, a, j, w] = await Promise.all([
        listMedications(),
        listLabValues(),
        listAppointments(),
        listJournalEntries(),
        loadWalletCard(),
      ]);
      setMeds(m);
      setLabs(l);
      setAppointments(a);
      setJournal(j);
      setWallet((prev) => ({
        ...prev,
        ...w,
        diagnosisContext: w.diagnosisContext || defaultCancerContext,
        activeMeds: w.activeMeds || defaultPrimaryMed,
      }));
    } catch {
      setErrorBanner('Unable to load saved notebook records right now.');
    }
  };

  useEffect(() => {
    if (!authReady) return;
    void loadAll();
  }, [authReady, user?.uid]);

  const showToast = (msg: string) => {
    setStatusMessage(msg);
    window.setTimeout(() => setStatusMessage(null), 2500);
  };

  // WinterCare logs for Side-Effect Pattern Radar
  const winterLogs = useMemo<WinterSymptomLogEntry[]>(() => {
    try {
      const raw = localStorage.getItem(WINTERCARE_STORAGE_KEY_LOGS);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, [tab]);

  const patternRadar = useMemo(() => buildSideEffectPatternRadar(winterLogs), [winterLogs]);

  const coldRisk = useMemo(
    () =>
      evaluateWinterColdRisk({
        tempCelsius: Number.parseFloat(coldTempC),
        windy: coldWindy,
        onOxaliplatinOrPlatinum: coldOxali,
        recentInfusionWithin5Days: coldRecent,
        hasExistingNeuropathy: coldNeuropathy,
      }),
    [coldTempC, coldWindy, coldOxali, coldRecent, coldNeuropathy]
  );

  const labSeries = useMemo(() => {
    return labs
      .filter((l) => l.marker.toLowerCase() === selectedChartMarker.toLowerCase())
      .slice()
      .sort((a, b) => a.recordedDate.localeCompare(b.recordedDate));
  }, [labs, selectedChartMarker]);

  const upcomingAppointments = useMemo(() => {
    return appointments
      .slice()
      .sort((a, b) => a.dateIso.localeCompare(b.dateIso));
  }, [appointments]);

  const nextCountdownDays = useMemo(() => {
    const next = upcomingAppointments.find((a) => !a.completed && a.dateIso >= todayIso);
    if (!next) return null;
    const diff = Math.ceil(
      (new Date(`${next.dateIso}T00:00:00`).getTime() - new Date(`${todayIso}T00:00:00`).getTime()) /
        (1000 * 60 * 60 * 24)
    );
    return { appt: next, days: Math.max(0, diff) };
  }, [upcomingAppointments, todayIso]);

  const filteredFlashcards =
    flashCategory === 'All'
      ? TERMINOLOGY_FLASHCARDS
      : TERMINOLOGY_FLASHCARDS.filter((c) => c.category === flashCategory);

  const handleAddMed = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!medName.trim()) return;
    setErrorBanner(null);
    const rec: MedicationRecord = {
      id: makeSafeId('med'),
      name: medName.trim(),
      kind: medKind,
      scheduleText: medSchedule.trim() || 'As directed by oncology team',
      reminderTime: medTime.trim(),
      notes: '',
      active: true,
      lastTakenDate: '',
    };
    try {
      await saveMedication(rec);
      setMeds((prev) => [rec, ...prev]);
      setMedName('');
      showToast(user ? 'Saved to your cloud notebook' : 'Saved locally in this browser');
    } catch {
      setErrorBanner('Could not save medication entry.');
    }
  };

  const handleToggleTakenToday = async (med: MedicationRecord) => {
    const nextDate = med.lastTakenDate === todayIso ? '' : todayIso;
    try {
      await markMedicationTaken(med.id, nextDate);
      setMeds((prev) => prev.map((m) => (m.id === med.id ? { ...m, lastTakenDate: nextDate } : m)));
    } catch {
      setErrorBanner('Could not update taken status.');
    }
  };

  const handleAddLab = async (e: React.FormEvent) => {
    e.preventDefault();
    const numVal = Number.parseFloat(labValue);
    if (!labMarker.trim() || !Number.isFinite(numVal)) return;
    const minVal = labRefMin.trim() ? Number.parseFloat(labRefMin) : undefined;
    const maxVal = labRefMax.trim() ? Number.parseFloat(labRefMax) : undefined;
    const rec: LabValueRecord = {
      id: makeSafeId('lab'),
      marker: labMarker.trim(),
      value: numVal,
      unit: labUnit.trim() || 'unit',
      refMin: minVal !== undefined && Number.isFinite(minVal) ? minVal : undefined,
      refMax: maxVal !== undefined && Number.isFinite(maxVal) ? maxVal : undefined,
      recordedDate: labDate,
      notes: '',
    };
    try {
      await saveLabValue(rec);
      setLabs((prev) => [rec, ...prev]);
      setSelectedChartMarker(rec.marker);
      setLabValue('');
      showToast('Lab value recorded');
    } catch {
      setErrorBanner('Could not save lab value.');
    }
  };

  const handleAddAppt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!apptTitle.trim()) return;
    const rec: AppointmentRecord = {
      id: makeSafeId('apt'),
      title: apptTitle.trim(),
      kind: apptKind,
      dateIso: apptDate,
      timeText: apptTime,
      location: apptLocation.trim(),
      notes: '',
      completed: false,
    };
    try {
      await saveAppointment(rec);
      setAppointments((prev) => [rec, ...prev]);
      setApptTitle('');
      setApptLocation('');
      showToast('Appointment added');
    } catch {
      setErrorBanner('Could not save appointment.');
    }
  };

  const handleDownloadIcs = (appt: AppointmentRecord) => {
    const ics = buildAppointmentIcs(appt);
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${appt.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) || 'visit'}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleAddJournal = async (e: React.FormEvent) => {
    e.preventDefault();
    const rec: JournalRecord = {
      id: makeSafeId('jrn'),
      entryDate: todayIso,
      mood: jMood,
      energy: jEnergy,
      sleep: jSleep,
      note: jNote.trim(),
    };
    try {
      await saveJournalEntry(rec);
      setJournal((prev) => [rec, ...prev]);
      setJNote('');
      showToast('Check-in saved');
    } catch {
      setErrorBanner('Could not save check-in.');
    }
  };

  const handleSaveWallet = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await saveWalletCard(wallet);
      showToast('ICE wallet card saved');
    } catch {
      setErrorBanner('Could not save wallet card.');
    }
  };

  const handlePublishQr = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qrSummary.trim()) {
      setErrorBanner('Add a short summary before generating a shareable QR link.');
      return;
    }
    setQrPublishing(true);
    setErrorBanner(null);
    try {
      const brief = await publishSharedBrief({
        title: qrTitle,
        summaryText: qrSummary,
        activeMedsText: qrMeds,
        keyFindingsText: qrFindings,
        questionsText: qrQuestions,
      });
      const shareUrl = `${window.location.origin}/?brief=${encodeURIComponent(brief.id)}`;
      setQrUrl(shareUrl);
      showToast('Shareable 7-day QR snapshot created');
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Unable to publish QR snapshot.');
    } finally {
      setQrPublishing(false);
    }
  };

  return (
    <main id="main-content" className="flex-1 max-w-[1120px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header + Google Sign-In Cloud Sync Bar */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#DCDAD0] pb-5">
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={onNavigateHome}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4D5361] hover:text-[#111318] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Home</span>
          </button>
          <h1 className="font-editorial text-3xl sm:text-4xl text-[#111318] tracking-tight">
            Care Notebook
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          {user ? (
            <>
              <span className="text-[#0F5132] font-semibold">
                Signed in · {user.displayName || user.email}
              </span>
              <button
                type="button"
                onClick={() => void signOut()}
                className="inline-flex items-center gap-1.5 text-[#4D5361] hover:text-[#111318] border-b border-transparent hover:border-[#111318] py-0.5 font-semibold cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign out
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => void signIn()}
              disabled={isSigningIn}
              className="cura-btn-secondary px-3.5 py-2 text-xs font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <LogIn className="w-3.5 h-3.5 text-[#0F5132]" />
              <span>{isSigningIn ? 'Signing in…' : 'Sign in with Google to Sync'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Borderless Editorial Tab Bar matching header design */}
      <nav
        aria-label="Care Notebook sections"
        className="flex items-center gap-x-5 overflow-x-auto border-b border-[#DCDAD0] pb-2.5"
      >
        {HUB_TABS.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`text-xs whitespace-nowrap shrink-0 pb-1 border-b-2 transition-colors cursor-pointer ${
                active
                  ? 'border-[#0F5132] text-[#0F5132] font-bold'
                  : 'border-transparent text-[#4D5361] hover:text-[#111318] font-semibold'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </nav>

      {(statusMessage || errorBanner || authError) && (
        <div
          role="status"
          className={`text-xs px-4 py-2.5 border ${
            errorBanner || authError
              ? 'border-amber-500/50 bg-amber-50 text-amber-950'
              : 'border-[#0F5132]/40 bg-[#DFF2E8]/60 text-[#0F5132]'
          }`}
        >
          {errorBanner || authError || statusMessage}
        </div>
      )}

      {/* 1. MEDICATION & INFUSION TRACKER */}
      {tab === 'meds' && (
        <section className="space-y-6">
          <form onSubmit={handleAddMed} className="cura-card-soft p-5 grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <label className="md:col-span-4 space-y-1 text-xs">
              <span className="font-semibold text-[#111318]">Medication or infusion name</span>
              <input
                type="text"
                value={medName}
                onChange={(e) => setMedName(e.target.value)}
                placeholder="e.g., Capecitabine or Ondansetron"
                className="w-full border border-[#CFCCC0] bg-[#FAF9F6] px-3 py-2 text-xs focus:border-[#0F5132] focus:outline-none"
              />
            </label>
            <label className="md:col-span-2 space-y-1 text-xs">
              <span className="font-semibold text-[#111318]">Type</span>
              <select
                value={medKind}
                onChange={(e) => setMedKind(e.target.value as MedicationKind)}
                className="w-full border border-[#CFCCC0] bg-[#FAF9F6] px-3 py-2 text-xs focus:border-[#0F5132] focus:outline-none"
              >
                <option value="oral">Oral</option>
                <option value="infusion">Infusion</option>
                <option value="supportive">Supportive</option>
                <option value="supplement">Supplement</option>
              </select>
            </label>
            <label className="md:col-span-3 space-y-1 text-xs">
              <span className="font-semibold text-[#111318]">Schedule note</span>
              <input
                type="text"
                value={medSchedule}
                onChange={(e) => setMedSchedule(e.target.value)}
                className="w-full border border-[#CFCCC0] bg-[#FAF9F6] px-3 py-2 text-xs focus:border-[#0F5132] focus:outline-none"
              />
            </label>
            <label className="md:col-span-1 space-y-1 text-xs">
              <span className="font-semibold text-[#111318]">Time</span>
              <input
                type="time"
                value={medTime}
                onChange={(e) => setMedTime(e.target.value)}
                className="w-full border border-[#CFCCC0] bg-[#FAF9F6] px-2 py-2 text-xs focus:border-[#0F5132] focus:outline-none"
              />
            </label>
            <button
              type="submit"
              className="md:col-span-2 cura-btn-primary px-4 py-2 text-xs font-bold cursor-pointer"
            >
              Add Item
            </button>
          </form>

          <div className="space-y-2.5">
            {meds.length === 0 ? (
              <p className="text-xs text-[#4D5361] py-6">
                No medications tracked yet. Add your daily pills, supportive meds, or infusion dates above (always confirm schedules with your oncology pharmacist).
              </p>
            ) : (
              meds.map((med) => {
                const takenToday = med.lastTakenDate === todayIso;
                return (
                  <div key={med.id} className="cura-card-soft p-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-[#111318]">{med.name}</p>
                      <p className="text-xs text-[#4D5361]">
                        {med.kind} · {med.scheduleText}
                        {med.reminderTime ? ` · ${med.reminderTime}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 text-xs">
                      <button
                        type="button"
                        onClick={() => void handleToggleTakenToday(med)}
                        className={`px-3 py-1.5 border font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                          takenToday
                            ? 'border-[#0F5132] bg-[#DFF2E8] text-[#0F5132]'
                            : 'border-[#CFCCC0] bg-white text-[#111318] hover:border-[#0F5132]'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{takenToday ? 'Taken today' : 'Mark taken'}</span>
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${med.name}`}
                        onClick={() => {
                          void removeMedication(med.id).then(() =>
                            setMeds((prev) => prev.filter((m) => m.id !== med.id))
                          );
                        }}
                        className="text-[#4D5361] hover:text-rose-700 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
          <p className="text-[11px] text-[#4D5361]">
            Educational reminder log only — never double up a missed oncology dose without calling your care team or pharmacist first.
          </p>
        </section>
      )}

      {/* 2. LAB VALUE TRACKER & REFERENCE RANGE SPARKLINES */}
      {tab === 'labs' && (
        <section className="space-y-6">
          <div className="flex flex-wrap items-center gap-4 text-xs border-b border-[#DCDAD0] pb-2">
            {LAB_PRESETS.map((p) => (
              <button
                key={p.marker}
                type="button"
                onClick={() => {
                  setLabMarker(p.marker);
                  setLabUnit(p.unit);
                  setLabRefMin(String(p.refMin));
                  setLabRefMax(String(p.refMax));
                  setSelectedChartMarker(p.marker);
                }}
                className={`cursor-pointer font-semibold pb-0.5 border-b ${
                  selectedChartMarker === p.marker
                    ? 'border-[#0F5132] text-[#0F5132]'
                    : 'border-transparent text-[#4D5361] hover:text-[#111318]'
                }`}
              >
                {p.marker}
              </button>
            ))}
          </div>

          <form onSubmit={handleAddLab} className="cura-card-soft p-5 grid grid-cols-2 md:grid-cols-12 gap-3 items-end">
            <label className="md:col-span-2 space-y-1 text-xs">
              <span className="font-semibold">Marker</span>
              <input value={labMarker} onChange={(e) => setLabMarker(e.target.value)} className="w-full border border-[#CFCCC0] bg-[#FAF9F6] px-2.5 py-2 text-xs" />
            </label>
            <label className="md:col-span-2 space-y-1 text-xs">
              <span className="font-semibold">Value</span>
              <input type="number" step="any" value={labValue} onChange={(e) => setLabValue(e.target.value)} placeholder="e.g., 5.2" className="w-full border border-[#CFCCC0] bg-[#FAF9F6] px-2.5 py-2 text-xs" />
            </label>
            <label className="md:col-span-2 space-y-1 text-xs">
              <span className="font-semibold">Unit</span>
              <input value={labUnit} onChange={(e) => setLabUnit(e.target.value)} className="w-full border border-[#CFCCC0] bg-[#FAF9F6] px-2.5 py-2 text-xs" />
            </label>
            <label className="md:col-span-1 space-y-1 text-xs">
              <span className="font-semibold">Low</span>
              <input type="number" step="any" value={labRefMin} onChange={(e) => setLabRefMin(e.target.value)} className="w-full border border-[#CFCCC0] bg-[#FAF9F6] px-2 py-2 text-xs" />
            </label>
            <label className="md:col-span-1 space-y-1 text-xs">
              <span className="font-semibold">High</span>
              <input type="number" step="any" value={labRefMax} onChange={(e) => setLabRefMax(e.target.value)} className="w-full border border-[#CFCCC0] bg-[#FAF9F6] px-2 py-2 text-xs" />
            </label>
            <label className="md:col-span-2 space-y-1 text-xs">
              <span className="font-semibold">Date</span>
              <input type="date" value={labDate} onChange={(e) => setLabDate(e.target.value)} className="w-full border border-[#CFCCC0] bg-[#FAF9F6] px-2.5 py-2 text-xs" />
            </label>
            <button type="submit" className="md:col-span-2 col-span-2 cura-btn-primary px-4 py-2 text-xs font-bold cursor-pointer">
              Log Lab
            </button>
          </form>

          {labSeries.length > 0 && (
            <div className="cura-card-soft p-5 space-y-2">
              <p className="font-mono-data text-[10px] uppercase tracking-widest text-[#0F766E]">
                {selectedChartMarker} Trend ({labSeries[0].unit}) · Shaded band = entered reference range
              </p>
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={labSeries} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E2D9" />
                    <XAxis dataKey="recordedDate" tick={{ fontSize: 11, fill: '#4D5361' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#4D5361' }} />
                    <Tooltip />
                    {labSeries[0].refMin !== undefined && labSeries[0].refMax !== undefined && (
                      <ReferenceArea
                        y1={labSeries[0].refMin}
                        y2={labSeries[0].refMax}
                        fill="#DFF2E8"
                        fillOpacity={0.6}
                      />
                    )}
                    <Line type="monotone" dataKey="value" stroke="#0F5132" strokeWidth={2.5} dot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          <div className="space-y-2">
            {labs.slice(0, 12).map((l) => (
              <div key={l.id} className="flex items-center justify-between border-b border-[#DCDAD0] py-2 text-xs">
                <span>
                  <strong className="text-[#111318]">{l.marker}</strong>: {l.value} {l.unit}
                  <span className="text-[#4D5361]"> · {l.recordedDate}</span>
                </span>
                <button
                  type="button"
                  onClick={() => void removeLabValue(l.id).then(() => setLabs((p) => p.filter((x) => x.id !== l.id)))}
                  className="text-[#4D5361] hover:text-rose-700 cursor-pointer"
                  aria-label="Delete lab entry"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-[#4D5361]">
            Lab reference ranges vary by laboratory and patient context. Always interpret trends with your oncology team.
          </p>
        </section>
      )}

      {/* 3. SIDE-EFFECT PATTERN RADAR */}
      {tab === 'radar' && (
        <section className="space-y-5">
          <div className="cura-card-soft p-5 space-y-2">
            <p className="font-mono-data text-[10px] uppercase tracking-widest text-[#0F5132]">
              Observational Pattern Summary
            </p>
            <p className="text-sm text-[#111318] leading-relaxed">{patternRadar.observationNote}</p>
          </div>
          {patternRadar.points.length > 0 && (
            <div className="cura-card-soft p-5">
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={patternRadar.points} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E2D9" />
                    <XAxis dataKey="cycleDayBucket" tick={{ fontSize: 11, fill: '#4D5361' }} />
                    <YAxis domain={[0, 3]} ticks={[1, 2, 3]} tick={{ fontSize: 11, fill: '#4D5361' }} />
                    <Tooltip />
                    <Bar dataKey="avgSeverity" fill="#0F766E" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </section>
      )}

      {/* 4. WINTER COLD-EXPOSURE RISK CHECK */}
      {tab === 'cold' && (
        <section className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
          <div className="md:col-span-5 cura-card-soft p-5 space-y-4 text-xs">
            <label className="block space-y-1">
              <span className="font-semibold text-[#111318]">Outdoor temperature (°C)</span>
              <input
                type="number"
                value={coldTempC}
                onChange={(e) => setColdTempC(e.target.value)}
                className="w-full border border-[#CFCCC0] bg-[#FAF9F6] px-3 py-2 text-xs"
              />
            </label>
            {[
              { checked: coldWindy, set: setColdWindy, label: 'Windy / wet / icy conditions' },
              { checked: coldOxali, set: setColdOxali, label: 'On oxaliplatin or platinum-based regimen' },
              { checked: coldRecent, set: setColdRecent, label: 'Infusion within the past 5 days' },
              { checked: coldNeuropathy, set: setColdNeuropathy, label: 'Existing hand/foot tingling or numbness' },
            ].map((row, idx) => (
              <label key={idx} className="flex items-center gap-2.5 cursor-pointer text-[#111318]">
                <input type="checkbox" checked={row.checked} onChange={(e) => row.set(e.target.checked)} className="accent-[#0F5132]" />
                <span>{row.label}</span>
              </label>
            ))}
          </div>

          <div className="md:col-span-7 cura-card-soft p-5 space-y-3">
            <p className="font-mono-data text-[10px] uppercase tracking-widest text-[#0F766E]">
              Precaution Level: {coldRisk.level}
            </p>
            <h2 className="font-editorial text-2xl text-[#111318]">{coldRisk.headline}</h2>
            <ul className="space-y-2 text-xs text-[#2A3247]">
              {coldRisk.checklist.map((item, idx) => (
                <li key={idx} className="flex gap-2">
                  <span className="text-[#0F5132]">•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <p className="border-t border-[#DCDAD0] pt-3 text-[11px] text-[#4D5361]">
              {coldRisk.disclaimer}
            </p>
          </div>
        </section>
      )}

      {/* 5. APPOINTMENT CALENDAR & COUNTDOWN HUB */}
      {tab === 'appointments' && (
        <section className="space-y-6">
          {nextCountdownDays && (
            <div className="cura-card-soft p-5 flex items-center justify-between gap-4">
              <div>
                <p className="font-mono-data text-[10px] uppercase tracking-widest text-[#0F5132]">
                  Next Scheduled Visit
                </p>
                <p className="font-editorial text-xl text-[#111318] mt-0.5">
                  {nextCountdownDays.appt.title}
                </p>
                <p className="text-xs text-[#4D5361]">
                  {nextCountdownDays.appt.dateIso} {nextCountdownDays.appt.timeText}
                  {nextCountdownDays.appt.location ? ` · ${nextCountdownDays.appt.location}` : ''}
                </p>
              </div>
              <div className="text-right font-mono-data">
                <p className="text-3xl font-bold text-[#0F5132]">
                  {nextCountdownDays.days === 0 ? 'Today' : `${nextCountdownDays.days}d`}
                </p>
              </div>
            </div>
          )}

          <form onSubmit={handleAddAppt} className="cura-card-soft p-5 grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <label className="md:col-span-3 space-y-1 text-xs">
              <span className="font-semibold">Title</span>
              <input value={apptTitle} onChange={(e) => setApptTitle(e.target.value)} placeholder="Cycle 4 Infusion" className="w-full border border-[#CFCCC0] bg-[#FAF9F6] px-2.5 py-2 text-xs" />
            </label>
            <label className="md:col-span-2 space-y-1 text-xs">
              <span className="font-semibold">Type</span>
              <select value={apptKind} onChange={(e) => setApptKind(e.target.value as AppointmentKind)} className="w-full border border-[#CFCCC0] bg-[#FAF9F6] px-2 py-2 text-xs">
                <option value="oncology">Oncology</option>
                <option value="infusion">Infusion</option>
                <option value="scan">Scan</option>
                <option value="lab">Lab</option>
                <option value="support">Support</option>
              </select>
            </label>
            <label className="md:col-span-2 space-y-1 text-xs">
              <span className="font-semibold">Date</span>
              <input type="date" value={apptDate} onChange={(e) => setApptDate(e.target.value)} className="w-full border border-[#CFCCC0] bg-[#FAF9F6] px-2 py-2 text-xs" />
            </label>
            <label className="md:col-span-1 space-y-1 text-xs">
              <span className="font-semibold">Time</span>
              <input type="time" value={apptTime} onChange={(e) => setApptTime(e.target.value)} className="w-full border border-[#CFCCC0] bg-[#FAF9F6] px-1.5 py-2 text-xs" />
            </label>
            <label className="md:col-span-2 space-y-1 text-xs">
              <span className="font-semibold">Location</span>
              <input value={apptLocation} onChange={(e) => setApptLocation(e.target.value)} placeholder="Clinic / Floor" className="w-full border border-[#CFCCC0] bg-[#FAF9F6] px-2.5 py-2 text-xs" />
            </label>
            <button type="submit" className="md:col-span-2 cura-btn-primary px-4 py-2 text-xs font-bold cursor-pointer">
              Add Visit
            </button>
          </form>

          <div className="space-y-2.5">
            {upcomingAppointments.map((a) => (
              <div key={a.id} className="cura-card-soft p-4 flex flex-wrap items-center justify-between gap-3">
                <div className={a.completed ? 'opacity-55 line-through' : ''}>
                  <p className="text-sm font-bold text-[#111318]">{a.title}</p>
                  <p className="text-xs text-[#4D5361]">
                    {a.dateIso} {a.timeText} · {a.kind}
                    {a.location ? ` · ${a.location}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-3 text-xs">
                  <button
                    type="button"
                    onClick={() => handleDownloadIcs(a)}
                    className="inline-flex items-center gap-1 text-[#0F766E] font-semibold hover:underline cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    .ics
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void toggleAppointmentCompleted(a.id, !a.completed).then(() =>
                        setAppointments((p) => p.map((x) => (x.id === a.id ? { ...x, completed: !a.completed } : x)))
                      )
                    }
                    className="text-[#0F5132] font-semibold hover:underline cursor-pointer"
                  >
                    {a.completed ? 'Reopen' : 'Done'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void removeAppointment(a.id).then(() => setAppointments((p) => p.filter((x) => x.id !== a.id)))
                    }
                    className="text-[#4D5361] hover:text-rose-700 cursor-pointer"
                    aria-label="Delete appointment"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 6. SHAREABLE READ-ONLY DOCTOR LINK / QR CARD */}
      {tab === 'qr' && (
        <section className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          <form onSubmit={handlePublishQr} className="md:col-span-7 cura-card-soft p-5 space-y-3 text-xs">
            <p className="text-[#4D5361]">
              Creates a non-listable 7-day read-only link your oncologist can scan with their phone camera. Avoid including unnecessary personal identifiers (names, DOB, MRN).
            </p>
            <label className="block space-y-1">
              <span className="font-semibold">Title</span>
              <input value={qrTitle} onChange={(e) => setQrTitle(e.target.value)} className="w-full border border-[#CFCCC0] bg-[#FAF9F6] px-3 py-2" />
            </label>
            <label className="block space-y-1">
              <span className="font-semibold">Summary</span>
              <textarea rows={2} value={qrSummary} onChange={(e) => setQrSummary(e.target.value)} placeholder="Brief visit goal or recent update..." className="w-full border border-[#CFCCC0] bg-[#FAF9F6] px-3 py-2" />
            </label>
            <label className="block space-y-1">
              <span className="font-semibold">Active medications (optional)</span>
              <input value={qrMeds} onChange={(e) => setQrMeds(e.target.value)} className="w-full border border-[#CFCCC0] bg-[#FAF9F6] px-3 py-2" />
            </label>
            <label className="block space-y-1">
              <span className="font-semibold">Key report findings (optional)</span>
              <textarea rows={2} value={qrFindings} onChange={(e) => setQrFindings(e.target.value)} className="w-full border border-[#CFCCC0] bg-[#FAF9F6] px-3 py-2" />
            </label>
            <label className="block space-y-1">
              <span className="font-semibold">Questions to discuss (optional)</span>
              <textarea rows={2} value={qrQuestions} onChange={(e) => setQrQuestions(e.target.value)} className="w-full border border-[#CFCCC0] bg-[#FAF9F6] px-3 py-2" />
            </label>
            <button
              type="submit"
              disabled={qrPublishing || !user}
              className="cura-btn-primary px-4 py-2 text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {user ? (qrPublishing ? 'Publishing…' : 'Generate Doctor QR Link') : 'Sign in with Google above to publish QR'}
            </button>
          </form>

          <div className="md:col-span-5 cura-card-soft p-6 flex flex-col items-center text-center space-y-4">
            {qrUrl ? (
              <>
                <div className="p-3 bg-white border border-[#111318]">
                  <QRCodeSVG value={qrUrl} size={172} />
                </div>
                <p className="font-mono-data text-[11px] break-all text-[#4D5361]">{qrUrl}</p>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard.writeText(qrUrl);
                    setQrCopied(true);
                    window.setTimeout(() => setQrCopied(false), 2000);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F5132] hover:underline cursor-pointer"
                >
                  {qrCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {qrCopied ? 'Copied Link' : 'Copy Share Link'}
                </button>
              </>
            ) : (
              <div className="py-10 space-y-2 text-xs text-[#4D5361]">
                <Calendar className="w-6 h-6 mx-auto text-[#CFCCC0]" />
                <p>Your scannable QR card will appear here after you generate a link.</p>
              </div>
            )}
          </div>
        </section>
      )}

      {/* 7. EMERGENCY ICE / ID WALLET CARD */}
      {tab === 'wallet' && (
        <section className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          <form onSubmit={handleSaveWallet} className="md:col-span-6 cura-card-soft p-5 space-y-3 text-xs print:hidden">
            {[
              { key: 'patientLabel', label: 'Name / Label', placeholder: 'e.g., A. Patel' },
              { key: 'diagnosisContext', label: 'Diagnosis / Treatment Context', placeholder: 'e.g., On FOLFOX chemotherapy' },
              { key: 'activeMeds', label: 'Key Active Medications', placeholder: 'Comma-separated list' },
              { key: 'allergies', label: 'Allergies', placeholder: 'e.g., None known / Penicillin' },
              { key: 'clinicName', label: 'Oncology Clinic', placeholder: 'Cancer center name' },
              { key: 'clinicPhone', label: '24/7 Oncology Triage Phone', placeholder: '(555) 123-4567' },
              { key: 'emergencyContact', label: 'Emergency Contact', placeholder: 'Name & phone number' },
            ].map((field) => (
              <label key={field.key} className="block space-y-1">
                <span className="font-semibold text-[#111318]">{field.label}</span>
                <input
                  value={wallet[field.key as keyof WalletCardRecord]}
                  onChange={(e) => setWallet((prev) => ({ ...prev, [field.key]: e.target.value }))}
                  placeholder={field.placeholder}
                  className="w-full border border-[#CFCCC0] bg-[#FAF9F6] px-3 py-2 text-xs"
                />
              </label>
            ))}
            <div className="flex items-center gap-3 pt-1">
              <button type="submit" className="cura-btn-primary px-4 py-2 text-xs font-bold cursor-pointer">
                Save Card
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F5132] hover:underline cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Print Card
              </button>
            </div>
          </form>

          <div className="md:col-span-6">
            <div className="cura-card p-6 bg-white space-y-3 text-xs max-w-md">
              <div className="border-b-2 border-[#111318] pb-2 flex items-center justify-between">
                <span className="font-mono-data text-[10px] uppercase tracking-widest text-[#0F5132] font-bold">
                  Emergency Oncology Card
                </span>
                <span className="font-mono-data text-[10px] text-[#4D5361]">ICE</span>
              </div>
              <p className="font-editorial text-xl text-[#111318]">
                {wallet.patientLabel || 'Your Name / Label'}
              </p>
              <div className="space-y-1.5 text-[#2A3247]">
                <p><strong>Context:</strong> {wallet.diagnosisContext || '—'}</p>
                <p><strong>Medications:</strong> {wallet.activeMeds || '—'}</p>
                <p><strong>Allergies:</strong> {wallet.allergies || '—'}</p>
                <p><strong>Clinic:</strong> {wallet.clinicName || '—'}</p>
                <p><strong>24/7 Line:</strong> {wallet.clinicPhone || '—'}</p>
                <p><strong>Emergency Contact:</strong> {wallet.emergencyContact || '—'}</p>
              </div>
              <p className="border-t border-[#DCDAD0] pt-2 text-[10px] text-[#4D5361]">
                Patient-entered pocket card — alert ER staff immediately if experiencing fever ≥100.4°F (38°C) during chemotherapy.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* 8. TERMINOLOGY FLASHCARDS (CAREGIVER MODE) */}
      {tab === 'flashcards' && (
        <section className="space-y-5">
          <div className="flex flex-wrap gap-5 border-b border-[#DCDAD0] pb-2 text-xs">
            {(['All', 'Pathology', 'Biomarker', 'Imaging', 'Treatment'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFlashCategory(cat)}
                className={`cursor-pointer font-semibold pb-0.5 border-b ${
                  flashCategory === cat
                    ? 'border-[#0F5132] text-[#0F5132]'
                    : 'border-transparent text-[#4D5361] hover:text-[#111318]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredFlashcards.map((card) => {
              const flipped = flippedCardId === card.id;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => setFlippedCardId(flipped ? null : card.id)}
                  className="cura-card-soft p-5 text-left flex flex-col justify-between min-h-[155px] hover:border-[#0F5132] transition-colors cursor-pointer"
                >
                  <div>
                    <div className="flex items-center justify-between text-[10px] font-mono-data uppercase tracking-wider text-[#0F766E]">
                      <span>{card.category}</span>
                      <RotateCw className="w-3 h-3" />
                    </div>
                    {!flipped ? (
                      <h3 className="mt-4 font-editorial text-xl text-[#111318]">{card.term}</h3>
                    ) : (
                      <div className="mt-2 space-y-2 text-xs text-[#2A3247] leading-relaxed">
                        <p>{card.shortDefinition}</p>
                        <p className="text-[#0F5132]">
                          <strong>Ask:</strong> {card.whatToAskDoctor}
                        </p>
                      </div>
                    )}
                  </div>
                  <p className="mt-3 text-[10px] font-mono-data text-[#4D5361]">
                    {flipped ? 'Tap to show term' : 'Tap to reveal plain English'}
                  </p>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* 9. WEEKLY CALM & CHECK-IN JOURNAL */}
      {tab === 'journal' && (
        <section className="space-y-6">
          <form onSubmit={handleAddJournal} className="cura-card-soft p-5 space-y-4 text-xs">
            <div className="flex flex-wrap items-center gap-4">
              <span className="font-semibold text-[#111318]">Mood today:</span>
              {(['steady', 'hopeful', 'tired', 'anxious', 'low'] as JournalMood[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setJMood(m)}
                  className={`capitalize pb-0.5 border-b-2 cursor-pointer font-semibold ${
                    jMood === m
                      ? 'border-[#0F5132] text-[#0F5132]'
                      : 'border-transparent text-[#4D5361] hover:text-[#111318]'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="space-y-1">
                <span className="font-semibold">Energy: {jEnergy}/5</span>
                <input type="range" min={1} max={5} value={jEnergy} onChange={(e) => setJEnergy(Number(e.target.value))} className="w-full accent-[#0F5132]" />
              </label>
              <label className="space-y-1">
                <span className="font-semibold">Sleep quality: {jSleep}/5</span>
                <input type="range" min={1} max={5} value={jSleep} onChange={(e) => setJSleep(Number(e.target.value))} className="w-full accent-[#0F766E]" />
              </label>
            </div>
            <textarea
              rows={2}
              value={jNote}
              onChange={(e) => setJNote(e.target.value)}
              placeholder="Optional short note for yourself or your next visit..."
              className="w-full border border-[#CFCCC0] bg-[#FAF9F6] px-3 py-2 text-xs"
            />
            <button type="submit" className="cura-btn-primary px-4 py-2 text-xs font-bold cursor-pointer">
              Save Check-In
            </button>
          </form>

          <div className="space-y-2.5">
            {journal.map((j) => (
              <div key={j.id} className="cura-card-soft p-4 flex items-start justify-between gap-3 text-xs">
                <div className="space-y-1">
                  <p className="font-mono-data text-[10px] uppercase tracking-wider text-[#0F766E]">
                    {j.entryDate} · {j.mood} · Energy {j.energy}/5 · Sleep {j.sleep}/5
                  </p>
                  {j.note && <p className="text-[#2A3247] leading-relaxed">{j.note}</p>}
                </div>
                <button
                  type="button"
                  onClick={() => void removeJournalEntry(j.id).then(() => setJournal((p) => p.filter((x) => x.id !== j.id)))}
                  className="text-[#4D5361] hover:text-rose-700 cursor-pointer"
                  aria-label="Delete check-in"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
