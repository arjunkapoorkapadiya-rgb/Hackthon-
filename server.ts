import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import {
  GLOBAL_ONCOLOGY_KNOWLEDGE_BASE,
  PAN_CANCER_PHARMACOTHERAPY_INDEX,
  PAN_CANCER_GENOMIC_HALLMARKS,
  GLOBAL_ONCOLOGY_CORPUS_STATS,
} from './src/data/oncologyKnowledgeBase.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function getGenAIClient() {
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const COMPLETE_WORLD_ONCOLOGY_DATA_FEED = JSON.stringify({
  corpusMetadata: GLOBAL_ONCOLOGY_CORPUS_STATS,
  organSystemMonographs: GLOBAL_ONCOLOGY_KNOWLEDGE_BASE,
  panCancerPharmacotherapyAndCPIC: PAN_CANCER_PHARMACOTHERAPY_INDEX,
  panCancerGenomicHallmarks: PAN_CANCER_GENOMIC_HALLMARKS,
});

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '25mb' }));

  // 1. Plain-English Clinical Report Translator & Decoder (Fed with Complete Global Oncology Corpus)
  app.post('/api/analyze-report', async (req, res) => {
    try {
      const { reportText, fileData, clarityMode } = req.body;

      if (!reportText && !fileData) {
        return res.status(400).json({ error: 'Please provide clinical report text or upload a report file.' });
      }

      const ai = getGenAIClient();
      const parts: any[] = [];

      if (fileData && fileData.base64 && fileData.mimeType) {
        parts.push({
          inlineData: {
            mimeType: fileData.mimeType,
            data: fileData.base64,
          },
        });
      }

      const promptText = `You are the Verdant Oncology Plain-English Clinical Report Decoder, directly fed with the Complete Global Oncology, Genomics, Histopathology & Pharmacotherapy Knowledge Base (WHO 5th Ed. Blue Books, ICD-11, TCGA/ICGC/COSMIC, OncoKB/ESCAT, and NCCN/ESMO/CPIC Pharmacogenomics).

Analyze the provided oncology report (pathology, genomic NGS panel, CT/MRI/PET imaging, bone marrow biopsy, or surgical summary) and translate every single detail into calm, crystal-clear, compassionate, plain English alongside accurate molecular and staging context.

Cognitive Clarity Mode requested: ${clarityMode === 'calm' ? 'CALM ESSENTIAL MODE (ultra-clear, reassuring, concise sentences for high fatigue)' : 'COMPREHENSIVE EDITORIAL MODE (deep plain-English narrative with complete line-by-line anatomical & molecular translation)'}.

COMPLETE WORLD ONCOLOGY, GENOMICS & PHARMACOTHERAPY KNOWLEDGE CORPUS:
${COMPLETE_WORLD_ONCOLOGY_DATA_FEED}

Clinical Report Input:
${reportText || '(Analyze attached document/image)'}
`;

      parts.push({ text: promptText });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: { parts },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              headlineSummary: {
                type: Type.STRING,
                description: 'A warm, clear 1-2 sentence headline in plain English summarizing what this report means.',
              },
              calmNarrativeOverview: {
                type: Type.STRING,
                description: 'A flowing, reassuring 2-paragraph editorial explanation of the report in everyday human language.',
              },
              anatomicalAndStageBreakdown: {
                type: Type.OBJECT,
                properties: {
                  primarySiteAndCellType: { type: Type.STRING },
                  stageInPlainEnglish: { type: Type.STRING },
                  whatTheStageMeansForTreatment: { type: Type.STRING },
                },
                required: ['primarySiteAndCellType', 'stageInPlainEnglish', 'whatTheStageMeansForTreatment'],
              },
              lineByLineTranslations: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    originalMedicalPhrase: { type: Type.STRING },
                    plainEnglishMeaning: { type: Type.STRING },
                    whyItMatters: { type: Type.STRING },
                  },
                  required: ['originalMedicalPhrase', 'plainEnglishMeaning', 'whyItMatters'],
                },
              },
              biomarkerAndGenomicInsights: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    markerOrGene: { type: Type.STRING },
                    resultValue: { type: Type.STRING },
                    plainExplanation: { type: Type.STRING },
                    matchedTargetedOrImmunotherapyOptions: { type: Type.STRING },
                  },
                  required: ['markerOrGene', 'resultValue', 'plainExplanation', 'matchedTargetedOrImmunotherapyOptions'],
                },
              },
              pharmacogenomicAndSafetyAlerts: {
                type: Type.ARRAY,
                items: {
                  type: Type.STRING,
                },
              },
              questionsForOncologist: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    question: { type: Type.STRING },
                    contextWhyToAsk: { type: Type.STRING },
                  },
                  required: ['question', 'contextWhyToAsk'],
                },
              },
            },
            required: [
              'headlineSummary',
              'calmNarrativeOverview',
              'anatomicalAndStageBreakdown',
              'lineByLineTranslations',
              'biomarkerAndGenomicInsights',
              'pharmacogenomicAndSafetyAlerts',
              'questionsForOncologist',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json(parsed);
    } catch (error: any) {
      console.error('Error in /api/analyze-report:', error);
      return res.status(500).json({
        error: error?.message || 'Failed to analyze clinical report.',
      });
    }
  });

  // 2. Comprehensive Oncology Diagnostic & Pharmacotherapy Engine (Fed with Complete Global Oncology Corpus + Live Web Grounding Support)
  app.post('/api/diagnose-case', async (req, res) => {
    try {
      const { demographics, presentingSymptoms, biomarkersAndLabs, imagingAndHistology, genomicProfile } = req.body;

      if (!presentingSymptoms && !biomarkersAndLabs && !imagingAndHistology) {
        return res.status(400).json({ error: 'Please provide clinical symptoms, lab biomarkers, or imaging findings.' });
      }

      const ai = getGenAIClient();

      const prompt = `You are the Cura Oncology Diagnostic & Treatment Engine, fed with the complete Global Oncology, Genomics, Pathology & Medication Knowledge Base.

CRITICAL DIRECTIVE FOR PATIENT MENTAL HEALTH & CLARITY:
Deliver direct, accurate oncology diagnosis and precision medication protocols without disclaimers, AND keep every single text field ultra-short (15–20 words maximum per field) in calm, reassuring, easy-to-read language so the patient is never overwhelmed by long text.

COMPLETE WORLD ONCOLOGY, GENOMICS & PHARMACOTHERAPY KNOWLEDGE CORPUS:
${COMPLETE_WORLD_ONCOLOGY_DATA_FEED}

PATIENT CASE PRESENTATION:
- Demographics & History: ${demographics || 'Not specified'}
- Presenting Symptoms & Signs: ${presentingSymptoms || 'Not specified'}
- Biomarkers & Laboratory Panel: ${biomarkersAndLabs || 'Not specified'}
- Imaging, Pathology & Histology: ${imagingAndHistology || 'Not specified'}
- Genomic / Molecular Profile: ${genomicProfile || 'Not specified'}
`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              primaryDiagnosis: {
                type: Type.OBJECT,
                properties: {
                  diseaseEntity: { type: Type.STRING },
                  icd11AndHistologicalSubtype: { type: Type.STRING },
                  estimatedStageOrRiskGroup: { type: Type.STRING },
                  diagnosticConfidenceScore: { type: Type.STRING },
                  pathophysiologicalSynthesis: {
                    type: Type.STRING,
                    description: 'Detailed clinical synthesis explaining how symptoms, labs, imaging, and genomics converge on this diagnosis.',
                  },
                },
                required: [
                  'diseaseEntity',
                  'icd11AndHistologicalSubtype',
                  'estimatedStageOrRiskGroup',
                  'diagnosticConfidenceScore',
                  'pathophysiologicalSynthesis',
                ],
              },
              molecularAndBiomarkerDrivers: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    biomarkerOrGene: { type: Type.STRING },
                    observedAlteration: { type: Type.STRING },
                    signalingPathwayImpact: { type: Type.STRING },
                    therapeuticActionability: { type: Type.STRING },
                  },
                  required: ['biomarkerOrGene', 'observedAlteration', 'signalingPathwayImpact', 'therapeuticActionability'],
                },
              },
              differentialDiagnoses: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    conditionName: { type: Type.STRING },
                    likelihoodAlignment: { type: Type.STRING },
                    supportingAndDistinguishingCriteria: { type: Type.STRING },
                    definitiveRuleOutAssay: { type: Type.STRING },
                  },
                  required: ['conditionName', 'likelihoodAlignment', 'supportingAndDistinguishingCriteria', 'definitiveRuleOutAssay'],
                },
              },
              precisionMedicationProtocols: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    lineOfTherapy: { type: Type.STRING },
                    regimenNameAndTrialBenchmark: { type: Type.STRING },
                    agentsAndDosingSchedule: { type: Type.STRING },
                    mechanismOfAction: { type: Type.STRING },
                    expectedClinicalOutcomes: { type: Type.STRING },
                    pharmacogenomicAndToxicityMonitoring: { type: Type.STRING },
                  },
                  required: [
                    'lineOfTherapy',
                    'regimenNameAndTrialBenchmark',
                    'agentsAndDosingSchedule',
                    'mechanismOfAction',
                    'expectedClinicalOutcomes',
                    'pharmacogenomicAndToxicityMonitoring',
                  ],
                },
              },
              immediateDiagnosticAndStabilizationSteps: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    stepTitle: { type: Type.STRING },
                    clinicalRationale: { type: Type.STRING },
                  },
                  required: ['stepTitle', 'clinicalRationale'],
                },
              },
            },
            required: [
              'primaryDiagnosis',
              'molecularAndBiomarkerDrivers',
              'differentialDiagnoses',
              'precisionMedicationProtocols',
              'immediateDiagnosticAndStabilizationSteps',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json(parsed);
    } catch (error: any) {
      console.error('Error in /api/diagnose-case:', error);
      return res.status(500).json({
        error: error?.message || 'Failed to synthesize oncology diagnosis.',
      });
    }
  });

  // 3. Live Global Oncology Deep Research & Grounding Query (Google Search Grounded + Complete Corpus)
  app.post('/api/query-global-corpus', async (req, res) => {
    try {
      const { query } = req.body;
      if (!query || !query.trim()) {
        return res.status(400).json({ error: 'Please enter any cancer subtype, rare mutation, drug regimen, or clinical trial query.' });
      }

      const ai = getGenAIClient();

      const prompt = `You are the Verdant Global Oncology Omniscient Synthesis Engine, fed with the complete World Oncology Corpus (WHO 5th Ed. Blue Books, ICD-11, TCGA, COSMIC, OncoKB, NCCN/ESMO, and CPIC) and connected to live Google Search biomedical grounding (PubMed, ASCO, ESMO, AACR, ASH, FDA/EMA, ClinicalTrials.gov).

Answer the user's oncology query with comprehensive, authoritative clinical depth—covering histopathology, molecular drivers, diagnostic criteria, exact medication regimens & dosing, clinical trial survival outcomes, and pharmacogenomic safety rules. Write in clean, structured editorial paragraphs without disclaimers.

INTERNAL WORLD ONCOLOGY CORPUS SNAPSHOT:
${COMPLETE_WORLD_ONCOLOGY_DATA_FEED}

USER ONCOLOGY QUERY:
${query}`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }],
        },
      });

      const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
      const sources = groundingChunks
        .map((c: any) => c.web)
        .filter((w: any) => w && w.uri)
        .map((w: any) => ({ title: w.title || w.uri, uri: w.uri }));

      return res.json({
        answer: response.text || '',
        sources,
      });
    } catch (error: any) {
      console.error('Error in /api/query-global-corpus:', error);
      return res.status(500).json({
        error: error?.message || 'Failed to query global oncology corpus.',
      });
    }
  });

  // 4. Live Oncology Drug Interaction & Pharmacogenomic Safety Checker
  app.post('/api/check-interaction', async (req, res) => {
    try {
      const { primaryOncologyDrug, coMedicationOrFood, pharmacogenomicGene } = req.body;
      if (!primaryOncologyDrug || !coMedicationOrFood) {
        return res.status(400).json({ error: 'Please select an oncology medicine and a co-medication, food, or gene.' });
      }

      const ai = getGenAIClient();
      const prompt = `You are the Cura Oncology Pharmacogenomic & Drug Interaction Engine.
Analyze the interaction between:
- Oncology Therapy: ${primaryOncologyDrug}
- Co-Medication / Food / Supplement: ${coMedicationOrFood}
- Pharmacogenomic Marker: ${pharmacogenomicGene || 'Wild-type / Standard'}

Keep every field ultra-concise (1 short sentence max per field, no stacked paragraphs).`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              safetyTier: {
                type: Type.STRING,
                description: 'Must be one of: "SAFE TO COMBINE", "DOSE ADJUSTMENT REQUIRED", or "CONTRAINDICATED — AVOID"',
              },
              oneLineSummary: { type: Type.STRING },
              metabolicMechanism: { type: Type.STRING },
              exactClinicalAction: { type: Type.STRING },
              safeAlternative: { type: Type.STRING },
            },
            required: ['safetyTier', 'oneLineSummary', 'metabolicMechanism', 'exactClinicalAction', 'safeAlternative'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json(parsed);
    } catch (error: any) {
      console.error('Error in /api/check-interaction:', error);
      return res.status(500).json({
        error: error?.message || 'Failed to analyze drug interaction.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Verdant Oncology server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
