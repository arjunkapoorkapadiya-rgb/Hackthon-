/**
 * Side-Effect Pattern Radar.
 * Pure observational aggregator linking patient-logged WinterCare symptom
 * severity to recorded cycle days. Explicitly observational — NEVER claims
 * medical causation or predicts side effects.
 */

import type { WinterSymptomLogEntry } from '../data/winterCareData.ts';

export interface CyclePatternPoint {
  cycleDayBucket: string;
  count: number;
  avgSeverity: number; // 1 = mild, 2 = moderate, 3 = severe
  topSymptom: string;
}

function sevScore(s: WinterSymptomLogEntry['severity']): number {
  if (s === 'severe') return 3;
  if (s === 'moderate') return 2;
  return 1;
}

export function buildSideEffectPatternRadar(logs: WinterSymptomLogEntry[]): {
  points: CyclePatternPoint[];
  peakBucket: CyclePatternPoint | null;
  observationNote: string;
} {
  if (logs.length === 0) {
    return {
      points: [],
      peakBucket: null,
      observationNote:
        'Log symptoms with a cycle day inside WinterCare to see observed recurring windows here.',
    };
  }

  const map = new Map<string, { scores: number[]; symptoms: Map<string, number> }>();
  for (const log of logs) {
    const raw = (log.cycleDay || '').trim();
    const numMatch = raw.match(/\d+/);
    const key = numMatch ? `Day ${numMatch[0]}` : 'Unassigned';
    if (!map.has(key)) {
      map.set(key, { scores: [], symptoms: new Map() });
    }
    const bucket = map.get(key)!;
    bucket.scores.push(sevScore(log.severity));
    bucket.symptoms.set(log.symptomType, (bucket.symptoms.get(log.symptomType) || 0) + 1);
  }

  const points: CyclePatternPoint[] = Array.from(map.entries())
    .map(([bucket, data]) => {
      const avg = data.scores.reduce((a, b) => a + b, 0) / data.scores.length;
      let topSymptom = '';
      let topCount = -1;
      for (const [sym, c] of data.symptoms.entries()) {
        if (c > topCount) {
          topCount = c;
          topSymptom = sym;
        }
      }
      return {
        cycleDayBucket: bucket,
        count: data.scores.length,
        avgSeverity: Number(avg.toFixed(2)),
        topSymptom,
      };
    })
    .sort((a, b) => {
      const na = a.cycleDayBucket === 'Unassigned' ? 999 : Number(a.cycleDayBucket.replace(/\D/g, ''));
      const nb = b.cycleDayBucket === 'Unassigned' ? 999 : Number(b.cycleDayBucket.replace(/\D/g, ''));
      return na - nb;
    });

  const ranked = points.filter((p) => p.cycleDayBucket !== 'Unassigned');
  const peakBucket =
    ranked.length > 0
      ? ranked.reduce((best, cur) =>
          cur.avgSeverity > best.avgSeverity || (cur.avgSeverity === best.avgSeverity && cur.count > best.count)
            ? cur
            : best
        )
      : null;

  const observationNote = peakBucket
    ? `Observed pattern across ${logs.length} logged entr${logs.length === 1 ? 'y' : 'ies'}: highest logged intensity appeared around ${peakBucket.cycleDayBucket} (avg ${peakBucket.avgSeverity}/3). Observation only — does not establish causation.`
    : `Showing ${logs.length} logged entr${logs.length === 1 ? 'y' : 'ies'}. Add a cycle day (e.g., Day 2) to visualize recurring windows.`;

  return { points, peakBucket, observationNote };
}
