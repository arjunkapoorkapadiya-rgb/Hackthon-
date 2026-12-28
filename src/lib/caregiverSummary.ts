/**
 * Caregiver Handoff Summary Formatter.
 * Builds a calm, concise plain-text update for family/caregivers from local
 * profile context, WinterCare logs, care-team instructions, and open questions.
 */

import { CareTeamInstructionNote, WinterSymptomLogEntry } from '../data/winterCareData.ts';
import { PatientProfileData } from '../data/patientCareSuiteData.ts';

export interface CaregiverHandoffInput {
  profile: PatientProfileData;
  nextAppointmentDate?: string;
  recentUpdateNote?: string;
  winterLogs: WinterSymptomLogEntry[];
  careTeamNotes: CareTeamInstructionNote[];
  openQuestions?: string[];
  includeDiagnosisDetails: boolean;
}

export function buildCaregiverHandoffMessage(input: CaregiverHandoffInput): string {
  const {
    profile,
    nextAppointmentDate,
    recentUpdateNote,
    winterLogs,
    careTeamNotes,
    openQuestions = [],
    includeDiagnosisDetails,
  } = input;

  const lines: string[] = [
    'CURA — Caregiver Update Summary',
    `Date: ${new Date().toISOString().slice(0, 10)}`,
    '',
  ];

  if (includeDiagnosisDetails) {
    lines.push('CARE CONTEXT (Patient-Entered):');
    if (profile.cancerType) lines.push(`• Focus: ${profile.cancerType}`);
    if (profile.currentPrimaryMedication) {
      lines.push(`• Current therapy: ${profile.currentPrimaryMedication}`);
    }
    if (profile.coMedicationOrPGxGene) {
      lines.push(`• Also tracking: ${profile.coMedicationOrPGxGene}`);
    }
    lines.push('');
  }

  if (nextAppointmentDate?.trim()) {
    lines.push(`NEXT APPOINTMENT: ${nextAppointmentDate.trim()}`, '');
  }

  if (recentUpdateNote?.trim()) {
    lines.push('HOW THINGS ARE GOING:', recentUpdateNote.trim(), '');
  }

  const recentLogs = winterLogs.slice(0, 5);
  if (recentLogs.length > 0) {
    lines.push('RECENT SYMPTOM OBSERVATIONS (Last Logged):');
    for (const log of recentLogs) {
      lines.push(
        `• ${log.recordedAt.slice(0, 10)} — ${log.symptomType} (${log.severity})${
          log.duration ? `, ${log.duration}` : ''
        }`
      );
    }
    lines.push('');
  }

  if (careTeamNotes.length > 0) {
    lines.push('CARE-TEAM INSTRUCTIONS (Patient-Entered):');
    for (const note of careTeamNotes.slice(0, 5)) {
      lines.push(`• [${note.clinicianOrTeam || 'Care Team'}] ${note.instructionText}`);
    }
    lines.push('');
  }

  const cleanQuestions = openQuestions.map((q) => q.trim()).filter(Boolean).slice(0, 6);
  if (cleanQuestions.length > 0) {
    lines.push('OPEN QUESTIONS FOR THE NEXT VISIT:');
    for (const q of cleanQuestions) {
      lines.push(`• ${q}`);
    }
    lines.push('');
  }

  lines.push(
    'Note: Shared voluntarily for family/caregiver coordination. Not an official medical record or clinical advice.'
  );

  return lines.join('\n').trim();
}
