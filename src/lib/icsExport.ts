/**
 * Pure RFC 5545 .ics calendar export helper for oncology appointments.
 */

import type { AppointmentRecord } from './careStore.ts';

function escapeIcsText(raw: string): string {
  return raw
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

function toIcsDate(dateIso: string): string {
  return dateIso.replace(/[^0-9]/g, '').slice(0, 8);
}

export function buildAppointmentIcs(appt: AppointmentRecord): string {
  const dateCompact = toIcsDate(appt.dateIso) || new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const uid = `${appt.id}@cura.local`;
  const nowStamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

  // Parse optional HH:MM into timed 1-hour block; otherwise all-day event
  const timeMatch = /^(\d{1,2}):(\d{2})$/.exec(appt.timeText.trim());
  const dtLines = timeMatch
    ? (() => {
        const hh = String(Math.min(23, Number(timeMatch[1]))).padStart(2, '0');
        const mm = String(Math.min(59, Number(timeMatch[2]))).padStart(2, '0');
        const endHh = String((Math.min(23, Number(timeMatch[1])) + 1) % 24).padStart(2, '0');
        return [`DTSTART:${dateCompact}T${hh}${mm}00`, `DTEND:${dateCompact}T${endHh}${mm}00`];
      })()
    : [`DTSTART;VALUE=DATE:${dateCompact}`];

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//CURA//Oncology Appointment Hub//EN',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${nowStamp}`,
    ...dtLines,
    `SUMMARY:${escapeIcsText(appt.title)}`,
    appt.location ? `LOCATION:${escapeIcsText(appt.location)}` : null,
    appt.notes ? `DESCRIPTION:${escapeIcsText(appt.notes)}` : null,
    'END:VEVENT',
    'END:VCALENDAR',
  ]
    .filter(Boolean)
    .join('\r\n');
}
