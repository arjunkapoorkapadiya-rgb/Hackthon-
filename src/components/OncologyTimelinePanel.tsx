import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Calendar, FileText, Snowflake, ClipboardCheck } from 'lucide-react';
import type { WinterSymptomLogEntry, CareTeamInstructionNote } from '../data/winterCareData.ts';

interface SavedTimelineReport {
  id: string;
  savedAt: string;
  title: string;
  documentCategory: string;
}

interface OncologyTimelinePanelProps {
  winterLogs: WinterSymptomLogEntry[];
  careTeamNotes: CareTeamInstructionNote[];
  savedReports: SavedTimelineReport[];
  treatmentContext: string;
}

type TimelineEventKind = 'report' | 'symptom' | 'care_note';

interface TimelineEvent {
  id: string;
  dateKey: string;
  kind: TimelineEventKind;
  title: string;
  detail: string;
  severityScore?: number;
}

function severityToNumber(sev: WinterSymptomLogEntry['severity']): number {
  if (sev === 'severe') return 3;
  if (sev === 'moderate') return 2;
  return 1;
}

export default function OncologyTimelinePanel({
  winterLogs,
  careTeamNotes,
  savedReports,
  treatmentContext,
}: OncologyTimelinePanelProps) {
  const events = useMemo<TimelineEvent[]>(() => {
    const items: TimelineEvent[] = [];

    for (const r of savedReports) {
      items.push({
        id: `rep-${r.id}`,
        dateKey: r.savedAt.slice(0, 10),
        kind: 'report',
        title: r.title,
        detail: `${r.documentCategory} (opt-in local snapshot)`,
      });
    }

    for (const log of winterLogs) {
      items.push({
        id: `sym-${log.id}`,
        dateKey: log.recordedAt.slice(0, 10),
        kind: 'symptom',
        title: log.symptomType,
        detail: `Severity: ${log.severity}${log.cycleDay ? ` · Cycle day ${log.cycleDay}` : ''}${
          log.duration ? ` · ${log.duration}` : ''
        }`,
        severityScore: severityToNumber(log.severity),
      });
    }

    for (const note of careTeamNotes) {
      items.push({
        id: `note-${note.id}`,
        dateKey: note.addedAt.slice(0, 10),
        kind: 'care_note',
        title: `${note.clinicianOrTeam || 'Care Team'} instruction`,
        detail: note.instructionText,
      });
    }

    return items.sort((a, b) => b.dateKey.localeCompare(a.dateKey));
  }, [savedReports, winterLogs, careTeamNotes]);

  const symptomChartData = useMemo(() => {
    return winterLogs
      .slice()
      .sort((a, b) => a.recordedAt.localeCompare(b.recordedAt))
      .slice(-12)
      .map((log) => ({
        date: log.recordedAt.slice(5, 10),
        severity: severityToNumber(log.severity),
        label: log.symptomType,
      }));
  }, [winterLogs]);

  return (
    <div className="space-y-5">
      <div className="border border-[#CFCCC0] bg-white p-5">
        <p className="font-mono text-[10px] uppercase tracking-widest text-[#0F5132]">
          Visual Oncology Timeline
        </p>
        <h3 className="mt-1 font-serif text-2xl text-[#111318]">
          Reports, Symptoms &amp; Visit Notes in One View
        </h3>
        <p className="mt-1 text-xs text-[#4A4F5A]">
          Current focus: <span className="font-medium text-[#111318]">{treatmentContext || 'Not set'}</span> · Only items you explicitly save locally appear here.
        </p>
      </div>

      {symptomChartData.length > 0 && (
        <div className="border border-[#CFCCC0] bg-white p-5">
          <div className="mb-3 flex items-center justify-between">
            <h4 className="font-mono text-[10px] uppercase tracking-widest text-[#0F766E]">
              Logged Symptom Intensity (1 = Mild, 2 = Moderate, 3 = Severe)
            </h4>
            <span className="text-[11px] text-[#5F646F]">
              Last {symptomChartData.length} entries
            </span>
          </div>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={symptomChartData} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E2D9" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#4A4F5A' }} />
                <YAxis domain={[0, 3]} ticks={[1, 2, 3]} tick={{ fontSize: 11, fill: '#4A4F5A' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 0,
                    border: '1px solid #111318',
                    fontSize: '12px',
                    backgroundColor: '#FFFFFF',
                  }}
                />
                <Bar dataKey="severity" fill="#0F766E" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <div className="border border-[#CFCCC0] bg-white p-5">
        {events.length === 0 ? (
          <div className="py-8 text-center">
            <Calendar className="mx-auto h-6 w-6 text-[#9DA2AD]" />
            <p className="mt-2 text-sm font-medium text-[#111318]">Your timeline is clear</p>
            <p className="mx-auto mt-1 max-w-md text-xs text-[#4A4F5A]">
              Log a winter symptom or care-team note in WinterCare, or opt in to save a decoded report inside Decode Report — events will line up here chronologically.
            </p>
          </div>
        ) : (
          <ol className="relative space-y-4 border-l border-[#CFCCC0] pl-5">
            {events.map((evt) => {
              const Icon =
                evt.kind === 'report'
                  ? FileText
                  : evt.kind === 'symptom'
                  ? Snowflake
                  : ClipboardCheck;
              const badgeClass =
                evt.kind === 'report'
                  ? 'border-[#0F5132] bg-[#0F5132]/10 text-[#0F5132]'
                  : evt.kind === 'symptom'
                  ? 'border-[#0F766E] bg-[#0F766E]/10 text-[#0F766E]'
                  : 'border-[#111318] bg-[#F4F3EE] text-[#111318]';

              return (
                <li key={evt.id} className="relative">
                  <span
                    className={`absolute -left-[29px] top-1 flex h-4 w-4 items-center justify-center rounded-full border ${badgeClass}`}
                  >
                    <Icon className="h-2.5 w-2.5" />
                  </span>
                  <div className="border border-[#E5E2D9] bg-[#F4F3EE]/40 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-[10px] uppercase tracking-wider text-[#4A4F5A]">
                        {evt.dateKey}
                      </span>
                      <span className="font-mono text-[10px] uppercase tracking-wider text-[#0F5132]">
                        {evt.kind === 'report'
                          ? 'Report'
                          : evt.kind === 'symptom'
                          ? 'Symptom'
                          : 'Care-Team Note'}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-medium text-[#111318]">{evt.title}</p>
                    <p className="mt-0.5 text-xs text-[#4A4F5A]">{evt.detail}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </div>
  );
}
