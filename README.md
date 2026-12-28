# CURA

Oncology report translation, evidence linking, report-to-report comparison, winter supportive care tracking, ClinicalTrials.gov v2 search, and appointment preparation web application.

## Scope, Safety & Disclaimers

- **Educational tool only.** CURA helps patients and caregivers understand clinical terminology, organize observations, and prepare questions for qualified oncology clinicians.
- **Not a medical device.** CURA does not diagnose cancer, stage disease, prescribe or adjust medication doses, confirm clinical trial eligibility, predict survival, or replace clinical care.
- **Not HIPAA-compliant EHR software.** Do not enter unnecessary identifying information (names, dates of birth, MRNs, or addresses).
- **Drug & food interaction checker disclaimer:** AI-assisted educational screening only — **not** a verified drug-interaction database. Always confirm prescriptions, supplements, and foods with an oncology pharmacist.
- **Tumor Lab disclaimer:** Conceptual educational radiobiology simulation (spherical reaction-diffusion, Linear-Quadratic, OER, and LKB NTCP math) — not for clinical treatment planning or dose prescription.

## Architecture & Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS 4, Recharts, Lucide icons, Motion.
- **Backend:** Express (`server.ts`) serving both Vite middleware (in development) / static `dist/` (in production) and hardened `/api/*` endpoints.
- **AI Gateway:** Server-side `@google/genai` SDK using `GEMINI_API_KEY` (never exposed to browser bundles).
- **Clinical Trials Integration:** Server-side ClinicalTrials.gov API v2 client (`src/lib/clinicalTrials.ts`) with validation, bounded TTL/LRU caching, timeout handling, pagination, and strict NCT ID verification.
- **Clinical Reference Registry:** Provenance-tracked public oncology and radiobiology sources (`src/data/clinicalReferences.ts`).

## API Endpoints

| Method | Path | Purpose | Rate Limiter |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Runtime health check (non-secret status only) | General |
| `POST` | `/api/analyze-report-v2` | 4-stage evidence-linked report analysis pipeline | AI limiter |
| `POST` | `/api/analyze-report` | Legacy report analysis endpoint (hardened) | AI limiter |
| `POST` | `/api/compare-reports` | Baseline vs. follow-up report comparison | AI limiter |
| `POST` | `/api/diagnose-case` | Educational oncology case reference Q&A (non-prescriptive) | AI limiter |
| `POST` | `/api/query-global-corpus` | Grounded oncology literature lookup with HTTPS URL filtering | AI limiter |
| `POST` | `/api/check-interaction` | Educational drug/supplement/food caution lookup | AI limiter |
| `POST` | `/api/stream-diagnosis-llm` | Streaming structured educational explanation | AI limiter |
| `POST` | `/api/analyze-biomarker-trend` | Educational biomarker trend summary | AI limiter |
| `POST` | `/api/match-live-trials` | Official ClinicalTrials.gov API v2 search proxy | General |
| `POST` | `/api/translate-cards` | Plain-language translation of structured report cards | AI limiter |
| `POST` | `/api/translate-finding` | Plain-language translation of a single finding | AI limiter |

## 4-Stage Evidence-Linked Report Pipeline

Implemented in `src/lib/reportIntelligence.ts` and `server.ts`:

1. **Input validation & upload hygiene:** Magic-byte verification (`PDF`, `JPEG`, `PNG`, printable UTF-8 text), rejection of executables/archives/null bytes, duplicate paragraph detection, and prompt-injection pattern screening.
2. **Untrusted data isolation:** Extracted document text is neutralized and wrapped inside `<untrusted_document_data>` delimiters before reaching the model, paired with `MEDICAL_SAFETY_SYSTEM_POLICY`.
3. **Structured extraction & grounding:** Findings link back to verbatim passages and separate explicit negatives from missing/not-tested data.
4. **Deterministic verification audit:** Checks numerical values, units, negations, uncertainty qualifiers, contradictions, duplicate/repeated content, prompt-injection indicators, and insufficient-evidence abstention recommendations.

## Security, Privacy & Local Storage

- **Explicit AI consent:** Users must opt in via the consent checkbox before report text is sent to the server for third-party AI processing.
- **Opt-in, minimized browser history:** History saving is off by default (`cura_evidence_history_opt_in_v1`), omits raw extracted report text, applies 7-day retention pruning, and handles storage quota/access errors with clear user notices.
- **Clear-all controls:** Users can remove saved evidence history, WinterCare logs (`cura_wintercare_logs_opt_in_v1`), and patient-entered care-team notes (`cura_wintercare_instructions_opt_in_v1`) from local storage.
- **HTTP & API hardening:** `x-powered-by` disabled, `Cross-Origin-Resource-Policy: same-origin`, configurable `ALLOWED_ORIGINS` CORS enforcement, configurable `TRUST_PROXY`, bounded TTL per-IP rate limiting using `req.ip` (separate tighter AI limiter), safe HTTPS URL checks on grounding links, and structured JSON errors for invalid JSON / oversized payloads.

## Core Modules

- **Report Translator & Comparison (`src/components/EvidenceReportWorkspace.tsx`, `src/components/ReportComparisonPanel.tsx`):** Evidence-linked report analysis, consent gating, safety banners, opt-in 7-day minimized history, and Baseline vs. Follow-Up comparison.
- **Daily Care & WinterCare (`src/components/DailyCarePage.tsx`, `src/data/winterCareData.ts`):**
  - **WinterCare sub-tab:** Official public winter-oncology guidance linked to `CLINICAL_REFERENCES` (oxaliplatin cold sensitivity, peripheral neuropathy winter safety, escalation guardrails), opt-in local symptom logging, copyable appointment summary, and a clearly separated **My Care-Team Instructions** section for patient-entered notes.
  - **Live ClinicalTrials.gov v2:** Search with biomarker, status, and phase filters, `eligibilityCriteriaSnippet`, `lastUpdated`, total count, cache indicator, pagination (`pageToken`), and explicit *"potentially relevant study — not confirmed eligibility"* wording. No fabricated fallback NCT records.
  - **Drug & Food Safety:** Non-prescriptive pharmacist-review screening.
- **Tumor Lab (`src/components/TumorLabView.tsx`, `src/data/tumorLabEngine.ts`):** Validated conceptual radiobiology simulator with strict numeric/`NaN`/bounds guards and explicit educational assumptions referencing Alper & Howard-Flanders (1956) and Lyman (1985).
- **Treatment Context (`src/components/TreatmentContextPage.tsx`):** Biomarker and staging pathway reference lookups.
- **Clinical Q&A (`src/components/DiagnosisAIWorkingPage.tsx`):** Structured oncology Q&A, biomarker trend charts, and reference library.
- **Calm & Breathe (`src/components/CalmBreathePage.tsx`):** Guided breathing and ambient Web Audio soundscapes.

## Synthetic Evaluation Benchmark

```bash
npm run eval
```

Runs `evaluation/runEvaluation.ts` against **26 fictional synthetic oncology cases** (`evaluation/syntheticOncologyDataset.ts`) and writes `evaluation/latest-report.json`. Metrics cover:

- `exact_quotation`
- `numerical_extraction`
- `unit_preservation`
- `negation_preservation`
- `missing_data_handling`
- `uncertainty_preservation`
- `contradiction_detection`
- `unsupported_claim_guardrail`
- `abstention_handling`

> **Important:** This benchmark is an offline, deterministic **software verification harness** using fictional data. It is **not** clinical validation, does not measure live LLM performance on real patient charts, and must not be cited as evidence of medical accuracy.

## Local Setup & Environment Variables

```bash
npm install
cp .env.example .env
npm run dev
```

See `.env.example` for all supported variables:

- `GEMINI_API_KEY` — Required for live AI endpoints (server-side only; never commit real keys).
- `APP_URL` — Optional public app URL for deployment metadata.
- `TRUST_PROXY` — Reverse-proxy hop count (`false`, `1`, `2`, etc.) for accurate rate limiting.
- `ALLOWED_ORIGINS` — Optional comma-separated list of permitted browser origins for CORS on `/api/*`.
- `RATE_LIMIT_MAX_PER_MIN` — General per-IP rate limit (default `45`).
- `AI_RATE_LIMIT_MAX_PER_MIN` — AI endpoint per-IP rate limit (default `15`).
- `CLINICAL_TRIALS_TIMEOUT_MS` — Timeout for ClinicalTrials.gov v2 requests in ms (default `10000`).

## Scripts

- `npm run dev` — Start Express + Vite dev server on port 3000
- `npm run start` — Start server via `tsx server.ts`
- `npm run build` — Build production client bundle with Vite
- `npm run lint` — TypeScript check (`tsc --noEmit`)
- `npm test` — Run unit, security, adversarial, mocked ClinicalTrials.gov v2, WinterCare, Tumor Lab, and evaluation tests (`tests/evaluation.test.ts`)
- `npm run eval` — Run the 26-case synthetic oncology evaluation benchmark

## CI/CD

GitHub Actions (`.github/workflows/ci.yml`) runs on every `push` to `main` and every pull request without requiring secrets: `npm ci`, `.env.example` presence check, `npm run lint`, `npm test`, `npm run eval`, and `npm run build`.

## Known Limitations

- In-memory rate limiting resets on restart and is per-process; multi-instance production deployments should use a shared store (e.g., Redis).
- Browser-local storage is device-specific and unencrypted; it is intended for optional short-term personal notes, not longitudinal clinical records.
- Live AI endpoints require a valid `GEMINI_API_KEY` configured in the server environment.
- Offline tests verify deterministic guardrails and mocked API contracts; live LLM responses still require human clinical review before any patient-facing deployment.
