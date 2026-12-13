# CURA

Oncology report translation, evidence linking, and appointment preparation web application.

## Scope & Safety

CURA is an educational tool designed to help patients and caregivers understand clinical terminology and prepare questions for their oncology team. It does not diagnose cancer, prescribe or modify treatments, or replace qualified clinical care. It is not a HIPAA-certified EHR or an FDA/CE-cleared medical device.

## Core Modules

- **Report Translator (`src/components/EvidenceReportWorkspace.tsx`)**: Upload or paste de-identified pathology, biopsy, molecular, radiology, or lab reports. Extracts structured findings linked to verbatim source passages, separates explicit negatives from missing data, and audits numbers, units, negations, and qualifiers server-side (`src/lib/reportIntelligence.ts`).
- **Calm & Breathe (`src/components/CalmBreathePage.tsx`)**: Guided 4-second box breathing and Web Audio ambient soundscapes.
- **Treatment Context (`src/components/TreatmentContextPage.tsx`)**: Biomarker and staging pathway reference lookups.
- **Daily Care (`src/components/DailyCarePage.tsx`)**: Local patient profile, drug/food interaction checks, treatment cycle tracking, symptom guidance, and live ClinicalTrials.gov v2 search.
- **Tumor Lab (`src/components/TumorLabView.tsx`)**: Interactive spherical reaction-diffusion and Linear-Quadratic / LKB radiobiology fractionation simulator (`src/data/tumorLabEngine.ts`).
- **Clinical Q&A (`src/components/DiagnosisAIWorkingPage.tsx`)**: Structured oncology Q&A, biomarker trend visualization, and reference library.

## Local Development

```bash
npm install
npm run dev
```

Set `GEMINI_API_KEY` in `.env` for live report processing and Q&A endpoints (see `.env.example`).

## Scripts

- `npm run dev` — Start Express and Vite development server on port 3000
- `npm test` — Run unit, verification fidelity, radiobiology physics, and API integration tests (`tests/evaluation.test.ts`)
- `npm run lint` — TypeScript type check (`tsc --noEmit`)
- `npm run build` — Production client bundle
