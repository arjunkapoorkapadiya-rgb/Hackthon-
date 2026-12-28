/**
 * Unified Care Notebook Persistence Layer.
 * - When a verified user is signed in with Google: syncs securely to Firestore
 *   under /users/{uid}/... respecting strict owner rules & quota limits.
 * - When signed out: stays 100% opt-in in browser localStorage (zero forced login!).
 */

import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  limit,
  serverTimestamp,
} from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from './firebase.ts';

export type MedicationKind = 'oral' | 'infusion' | 'supportive' | 'supplement';

export interface MedicationRecord {
  id: string;
  name: string;
  kind: MedicationKind;
  scheduleText: string;
  reminderTime: string;
  notes: string;
  active: boolean;
  lastTakenDate: string;
}

export interface LabValueRecord {
  id: string;
  marker: string;
  value: number;
  unit: string;
  refMin?: number;
  refMax?: number;
  recordedDate: string;
  notes: string;
}

export type AppointmentKind = 'oncology' | 'infusion' | 'scan' | 'lab' | 'support';

export interface AppointmentRecord {
  id: string;
  title: string;
  kind: AppointmentKind;
  dateIso: string;
  timeText: string;
  location: string;
  notes: string;
  completed: boolean;
}

export type JournalMood = 'steady' | 'tired' | 'anxious' | 'hopeful' | 'low';

export interface JournalRecord {
  id: string;
  entryDate: string;
  mood: JournalMood;
  energy: number;
  sleep: number;
  note: string;
}

export interface WalletCardRecord {
  patientLabel: string;
  diagnosisContext: string;
  activeMeds: string;
  allergies: string;
  clinicName: string;
  clinicPhone: string;
  emergencyContact: string;
}

export interface SharedBriefRecord {
  id: string;
  title: string;
  summaryText: string;
  activeMedsText: string;
  keyFindingsText: string;
  questionsText: string;
  expiresAtIso: string;
}

export const CARE_LOCAL_KEYS = {
  meds: 'cura_medications_v1',
  labs: 'cura_lab_values_v1',
  appointments: 'cura_appointments_v1',
  journal: 'cura_journal_entries_v1',
  wallet: 'cura_wallet_card_v1',
};

export function makeSafeId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 14)
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  return `${prefix}-${rand}`;
}

export function makeUnguessableBriefId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    return `brf-${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}`;
  }
  return `brf-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

function activeUid(): string | null {
  const u = auth.currentUser;
  if (u && u.emailVerified) return u.uid;
  return null;
}

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors gracefully
  }
}

function clampStr(v: unknown, max: number): string {
  return typeof v === 'string' ? v.trim().slice(0, max) : '';
}

// --- Medications ---
export async function listMedications(): Promise<MedicationRecord[]> {
  const uid = activeUid();
  if (!uid) return readLocal<MedicationRecord[]>(CARE_LOCAL_KEYS.meds, []);
  const colPath = `users/${uid}/medications`;
  try {
    const q = query(collection(db, colPath), where('ownerId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name || ''),
        kind: (data.kind as MedicationKind) || 'oral',
        scheduleText: String(data.scheduleText || ''),
        reminderTime: String(data.reminderTime || ''),
        notes: String(data.notes || ''),
        active: Boolean(data.active),
        lastTakenDate: String(data.lastTakenDate || ''),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, colPath);
  }
}

export async function saveMedication(item: MedicationRecord): Promise<void> {
  const clean: MedicationRecord = {
    id: item.id || makeSafeId('med'),
    name: clampStr(item.name, 120),
    kind: item.kind,
    scheduleText: clampStr(item.scheduleText, 120),
    reminderTime: clampStr(item.reminderTime, 16),
    notes: clampStr(item.notes, 300),
    active: Boolean(item.active),
    lastTakenDate: clampStr(item.lastTakenDate, 16),
  };
  const uid = activeUid();
  if (!uid) {
    const cur = readLocal<MedicationRecord[]>(CARE_LOCAL_KEYS.meds, []);
    const next = [clean, ...cur.filter((m) => m.id !== clean.id)].slice(0, 50);
    writeLocal(CARE_LOCAL_KEYS.meds, next);
    return;
  }
  const docPath = `users/${uid}/medications/${clean.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'medications', clean.id), {
      ownerId: uid,
      name: clean.name,
      kind: clean.kind,
      scheduleText: clean.scheduleText,
      reminderTime: clean.reminderTime,
      notes: clean.notes,
      active: clean.active,
      lastTakenDate: clean.lastTakenDate,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, docPath);
  }
}

export async function markMedicationTaken(id: string, dateIso: string): Promise<void> {
  const cleanDate = clampStr(dateIso, 16);
  const uid = activeUid();
  if (!uid) {
    const cur = readLocal<MedicationRecord[]>(CARE_LOCAL_KEYS.meds, []);
    writeLocal(
      CARE_LOCAL_KEYS.meds,
      cur.map((m) => (m.id === id ? { ...m, lastTakenDate: cleanDate } : m))
    );
    return;
  }
  const docPath = `users/${uid}/medications/${id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'medications', id), {
      lastTakenDate: cleanDate,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, docPath);
  }
}

export async function removeMedication(id: string): Promise<void> {
  const uid = activeUid();
  if (!uid) {
    const cur = readLocal<MedicationRecord[]>(CARE_LOCAL_KEYS.meds, []);
    writeLocal(CARE_LOCAL_KEYS.meds, cur.filter((m) => m.id !== id));
    return;
  }
  const docPath = `users/${uid}/medications/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'medications', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, docPath);
  }
}

// --- Lab Values ---
export async function listLabValues(): Promise<LabValueRecord[]> {
  const uid = activeUid();
  if (!uid) return readLocal<LabValueRecord[]>(CARE_LOCAL_KEYS.labs, []);
  const colPath = `users/${uid}/labValues`;
  try {
    const q = query(collection(db, colPath), where('ownerId', '==', uid), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        marker: String(data.marker || ''),
        value: Number(data.value || 0),
        unit: String(data.unit || ''),
        refMin: typeof data.refMin === 'number' ? data.refMin : undefined,
        refMax: typeof data.refMax === 'number' ? data.refMax : undefined,
        recordedDate: String(data.recordedDate || ''),
        notes: String(data.notes || ''),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, colPath);
  }
}

export async function saveLabValue(entry: LabValueRecord): Promise<void> {
  const clean: LabValueRecord = {
    id: entry.id || makeSafeId('lab'),
    marker: clampStr(entry.marker, 40),
    value: Number.isFinite(entry.value) ? entry.value : 0,
    unit: clampStr(entry.unit, 32),
    refMin: typeof entry.refMin === 'number' && Number.isFinite(entry.refMin) ? entry.refMin : undefined,
    refMax: typeof entry.refMax === 'number' && Number.isFinite(entry.refMax) ? entry.refMax : undefined,
    recordedDate: clampStr(entry.recordedDate, 16),
    notes: clampStr(entry.notes, 240),
  };
  const uid = activeUid();
  if (!uid) {
    const cur = readLocal<LabValueRecord[]>(CARE_LOCAL_KEYS.labs, []);
    writeLocal(CARE_LOCAL_KEYS.labs, [clean, ...cur.filter((l) => l.id !== clean.id)].slice(0, 100));
    return;
  }
  const docPath = `users/${uid}/labValues/${clean.id}`;
  const payload: Record<string, unknown> = {
    ownerId: uid,
    marker: clean.marker,
    value: clean.value,
    unit: clean.unit,
    recordedDate: clean.recordedDate,
    notes: clean.notes,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (clean.refMin !== undefined) payload.refMin = clean.refMin;
  if (clean.refMax !== undefined) payload.refMax = clean.refMax;
  try {
    await setDoc(doc(db, 'users', uid, 'labValues', clean.id), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, docPath);
  }
}

export async function removeLabValue(id: string): Promise<void> {
  const uid = activeUid();
  if (!uid) {
    const cur = readLocal<LabValueRecord[]>(CARE_LOCAL_KEYS.labs, []);
    writeLocal(CARE_LOCAL_KEYS.labs, cur.filter((l) => l.id !== id));
    return;
  }
  const docPath = `users/${uid}/labValues/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'labValues', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, docPath);
  }
}

// --- Appointments ---
export async function listAppointments(): Promise<AppointmentRecord[]> {
  const uid = activeUid();
  if (!uid) return readLocal<AppointmentRecord[]>(CARE_LOCAL_KEYS.appointments, []);
  const colPath = `users/${uid}/appointments`;
  try {
    const q = query(collection(db, colPath), where('ownerId', '==', uid), limit(60));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        title: String(data.title || ''),
        kind: (data.kind as AppointmentKind) || 'oncology',
        dateIso: String(data.dateIso || ''),
        timeText: String(data.timeText || ''),
        location: String(data.location || ''),
        notes: String(data.notes || ''),
        completed: Boolean(data.completed),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, colPath);
  }
}

export async function saveAppointment(appt: AppointmentRecord): Promise<void> {
  const clean: AppointmentRecord = {
    id: appt.id || makeSafeId('apt'),
    title: clampStr(appt.title, 140),
    kind: appt.kind,
    dateIso: clampStr(appt.dateIso, 16),
    timeText: clampStr(appt.timeText, 16),
    location: clampStr(appt.location, 160),
    notes: clampStr(appt.notes, 300),
    completed: Boolean(appt.completed),
  };
  const uid = activeUid();
  if (!uid) {
    const cur = readLocal<AppointmentRecord[]>(CARE_LOCAL_KEYS.appointments, []);
    writeLocal(
      CARE_LOCAL_KEYS.appointments,
      [clean, ...cur.filter((a) => a.id !== clean.id)].slice(0, 60)
    );
    return;
  }
  const docPath = `users/${uid}/appointments/${clean.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'appointments', clean.id), {
      ownerId: uid,
      title: clean.title,
      kind: clean.kind,
      dateIso: clean.dateIso,
      timeText: clean.timeText,
      location: clean.location,
      notes: clean.notes,
      completed: clean.completed,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, docPath);
  }
}

export async function toggleAppointmentCompleted(id: string, completed: boolean): Promise<void> {
  const uid = activeUid();
  if (!uid) {
    const cur = readLocal<AppointmentRecord[]>(CARE_LOCAL_KEYS.appointments, []);
    writeLocal(
      CARE_LOCAL_KEYS.appointments,
      cur.map((a) => (a.id === id ? { ...a, completed } : a))
    );
    return;
  }
  const docPath = `users/${uid}/appointments/${id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'appointments', id), {
      completed,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, docPath);
  }
}

export async function removeAppointment(id: string): Promise<void> {
  const uid = activeUid();
  if (!uid) {
    const cur = readLocal<AppointmentRecord[]>(CARE_LOCAL_KEYS.appointments, []);
    writeLocal(CARE_LOCAL_KEYS.appointments, cur.filter((a) => a.id !== id));
    return;
  }
  const docPath = `users/${uid}/appointments/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'appointments', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, docPath);
  }
}

// --- Journal ---
export async function listJournalEntries(): Promise<JournalRecord[]> {
  const uid = activeUid();
  if (!uid) return readLocal<JournalRecord[]>(CARE_LOCAL_KEYS.journal, []);
  const colPath = `users/${uid}/journalEntries`;
  try {
    const q = query(collection(db, colPath), where('ownerId', '==', uid), limit(60));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        entryDate: String(data.entryDate || ''),
        mood: (data.mood as JournalMood) || 'steady',
        energy: Number(data.energy || 3),
        sleep: Number(data.sleep || 3),
        note: String(data.note || ''),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, colPath);
  }
}

export async function saveJournalEntry(entry: JournalRecord): Promise<void> {
  const clean: JournalRecord = {
    id: entry.id || makeSafeId('jrn'),
    entryDate: clampStr(entry.entryDate, 16),
    mood: entry.mood,
    energy: Math.min(5, Math.max(1, Math.round(entry.energy))),
    sleep: Math.min(5, Math.max(1, Math.round(entry.sleep))),
    note: clampStr(entry.note, 500),
  };
  const uid = activeUid();
  if (!uid) {
    const cur = readLocal<JournalRecord[]>(CARE_LOCAL_KEYS.journal, []);
    writeLocal(CARE_LOCAL_KEYS.journal, [clean, ...cur.filter((j) => j.id !== clean.id)].slice(0, 60));
    return;
  }
  const docPath = `users/${uid}/journalEntries/${clean.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'journalEntries', clean.id), {
      ownerId: uid,
      entryDate: clean.entryDate,
      mood: clean.mood,
      energy: clean.energy,
      sleep: clean.sleep,
      note: clean.note,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, docPath);
  }
}

export async function removeJournalEntry(id: string): Promise<void> {
  const uid = activeUid();
  if (!uid) {
    const cur = readLocal<JournalRecord[]>(CARE_LOCAL_KEYS.journal, []);
    writeLocal(CARE_LOCAL_KEYS.journal, cur.filter((j) => j.id !== id));
    return;
  }
  const docPath = `users/${uid}/journalEntries/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'journalEntries', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, docPath);
  }
}

// --- Wallet Card ---
const EMPTY_WALLET: WalletCardRecord = {
  patientLabel: '',
  diagnosisContext: '',
  activeMeds: '',
  allergies: '',
  clinicName: '',
  clinicPhone: '',
  emergencyContact: '',
};

export async function loadWalletCard(): Promise<WalletCardRecord> {
  const uid = activeUid();
  if (!uid) return readLocal<WalletCardRecord>(CARE_LOCAL_KEYS.wallet, EMPTY_WALLET);
  const docPath = `users/${uid}/walletCard/current`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'walletCard', 'current'));
    if (!snap.exists()) return EMPTY_WALLET;
    const data = snap.data();
    return {
      patientLabel: String(data.patientLabel || ''),
      diagnosisContext: String(data.diagnosisContext || ''),
      activeMeds: String(data.activeMeds || ''),
      allergies: String(data.allergies || ''),
      clinicName: String(data.clinicName || ''),
      clinicPhone: String(data.clinicPhone || ''),
      emergencyContact: String(data.emergencyContact || ''),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, docPath);
  }
}

export async function saveWalletCard(card: WalletCardRecord): Promise<void> {
  const clean: WalletCardRecord = {
    patientLabel: clampStr(card.patientLabel, 100),
    diagnosisContext: clampStr(card.diagnosisContext, 180),
    activeMeds: clampStr(card.activeMeds, 300),
    allergies: clampStr(card.allergies, 200),
    clinicName: clampStr(card.clinicName, 140),
    clinicPhone: clampStr(card.clinicPhone, 40),
    emergencyContact: clampStr(card.emergencyContact, 160),
  };
  const uid = activeUid();
  if (!uid) {
    writeLocal(CARE_LOCAL_KEYS.wallet, clean);
    return;
  }
  const docPath = `users/${uid}/walletCard/current`;
  try {
    await setDoc(doc(db, 'users', uid, 'walletCard', 'current'), {
      ownerId: uid,
      ...clean,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, docPath);
  }
}

// --- Shareable Read-Only Doctor Brief Snapshot (QR Link) ---
export async function publishSharedBrief(
  draft: Omit<SharedBriefRecord, 'id' | 'expiresAtIso'>
): Promise<SharedBriefRecord> {
  const uid = activeUid();
  if (!uid) {
    throw new Error('Sign in with Google to create a cloud QR share link.');
  }
  const id = makeUnguessableBriefId();
  const expiresAtIso = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  const clean: SharedBriefRecord = {
    id,
    title: clampStr(draft.title || 'Oncology Visit Brief', 140),
    summaryText: clampStr(draft.summaryText, 1200),
    activeMedsText: clampStr(draft.activeMedsText, 500),
    keyFindingsText: clampStr(draft.keyFindingsText, 1600),
    questionsText: clampStr(draft.questionsText, 1200),
    expiresAtIso,
  };
  const docPath = `sharedBriefs/${id}`;
  try {
    await setDoc(doc(db, 'sharedBriefs', id), {
      ownerId: uid,
      title: clean.title,
      summaryText: clean.summaryText,
      activeMedsText: clean.activeMedsText,
      keyFindingsText: clean.keyFindingsText,
      questionsText: clean.questionsText,
      expiresAtIso: clean.expiresAtIso,
      createdAt: serverTimestamp(),
    });
    return clean;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, docPath);
  }
}

export async function fetchSharedBrief(briefId: string): Promise<SharedBriefRecord | null> {
  if (!/^[a-zA-Z0-9_\-]{8,128}$/.test(briefId)) return null;
  const docPath = `sharedBriefs/${briefId}`;
  try {
    const snap = await getDoc(doc(db, 'sharedBriefs', briefId));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      id: snap.id,
      title: String(data.title || ''),
      summaryText: String(data.summaryText || ''),
      activeMedsText: String(data.activeMedsText || ''),
      keyFindingsText: String(data.keyFindingsText || ''),
      questionsText: String(data.questionsText || ''),
      expiresAtIso: String(data.expiresAtIso || ''),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, docPath);
  }
}
