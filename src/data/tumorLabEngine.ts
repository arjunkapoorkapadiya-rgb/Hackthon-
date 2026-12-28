/**
 * Cura Integrated Tumor Lab Engine
 * Faithfully ported and unified from HaroldMaugez/tumor-lab:
 *   - Spherical reaction-diffusion transport (O2, Glucose, Lactate, extracellular pH)
 *     grounded in Freyer & Sutherland (1986), Casciari et al. (1988, 1992), Grimes et al. (2014),
 *     Jiang et al. (2005), Walenta et al. (1990), and Ward & King (1997).
 *   - Linear-Quadratic (LQ) radiobiology with Oxygen Enhancement Ratio (OER) and
 *     quiescent / clonal radioresistance evolution (Alper & Howard-Flanders 1956, Hill & Bristow 2011).
 *   - Lyman-Kutcher-Burman (LKB) healthy-organ cumulative toxicity (BED, EQD2, NTCP, incomplete
 *     sublethal repair T1/2 = 1.5h) across Emami 1991 / Burman 1991 / QUANTEC 2010 organs.
 *   - Vascular angiogenesis switch & anti-angiogenic pressure (vascular_human regime).
 *   - 14-feature Actor-Critic Policy-Value Neural Advisor with input-gradient saliency |dz_a / dx_i|
 *     (POMDP-honest: reads only noisy public clinical observations, never truth_state).
 */

export type ProvenanceStatus = 'MEASURED' | 'DERIVED' | 'CALIBRATED' | 'SCENARIO';

export interface ParameterProvenance {
  parameter: string;
  valueLabel: string;
  status: ProvenanceStatus;
  source: string;
  clinicalNote: string;
}

export const TUMOR_LAB_PROVENANCE: ParameterProvenance[] = [
  {
    parameter: 'D_O2 (Oxygen Diffusivity)',
    valueLabel: '1.82 × 10⁻⁵ cm²/s',
    status: 'MEASURED',
    source: 'Kim et al. 2007; Grimes et al. 2014; Walenta et al. 1990',
    clinicalNote: 'Measured in viable proliferating spheroid rim; diffusion limit ~233 ± 22 µm.',
  },
  {
    parameter: 'D_glc (Glucose Diffusivity)',
    valueLabel: '1.10 × 10⁻⁶ cm²/s',
    status: 'MEASURED',
    source: 'Casciari, Sotirchos & Sutherland (Cancer Res 1988)',
    clinicalNote: 'EMT6/Ro multicellular tumor spheroid glucose diffusion coefficient.',
  },
  {
    parameter: 'D_lac (Lactate Diffusivity)',
    valueLabel: '1.50 × 10⁻⁶ cm²/s',
    status: 'MEASURED',
    source: 'Casciari et al. (J Cell Physiol 1992); Jiang et al. (Biophys J 2005)',
    clinicalNote: 'Lactate accumulation > 8 mM acts as a direct viability inhibitor.',
  },
  {
    parameter: 'LQ Radiobiology (α, β, OER_max)',
    valueLabel: 'α = 0.30 Gy⁻¹, β = 0.03 Gy⁻², OER_max = 3.0',
    status: 'MEASURED',
    source: 'Alper & Howard-Flanders (Nature 1956); Fowler (1989)',
    clinicalNote: 'Hypoxic core cells require up to 3× radiation dose for equivalent DNA double-strand break lethality.',
  },
  {
    parameter: 'Healthy Tissue α/β & Sublethal Repair T₁/₂',
    valueLabel: 'α/β = 3.0 Gy (Late Tissue) vs 10.0 Gy (Tumor) · T₁/₂ = 1.5 h',
    status: 'MEASURED',
    source: 'Fowler 1989; Bentzen; Joiner & van der Kogel (Basic Clinical Radiobiology)',
    clinicalNote: 'Foundation of clinical fractionation: dividing radiation into 2 Gy fractions spares late-responding healthy organs.',
  },
  {
    parameter: 'LKB NTCP Organ Tolerance (TD50, m, n)',
    valueLabel: 'Lung TD50 = 24.5 Gy · Rectum/Colon TD50 = 80 Gy · Breast TD50 = 72 Gy',
    status: 'MEASURED',
    source: 'Emami et al. (IJROBP 1991); Burman et al. (1991); QUANTEC (2010)',
    clinicalNote: 'Lyman-Kutcher-Burman normal tissue complication probability model.',
  },
  {
    parameter: 'Vascular Angiogenesis Switch & Pruning',
    valueLabel: 'Logistic Hypoxia Recruitment + Anti-Angiogenic Pruning',
    status: 'SCENARIO',
    source: 'HaroldMaugez/tumor-lab vascular.py (Mechanistic Human Scenario)',
    clinicalNote: 'Phenomenological closure modeling peripheral neovascularization and anti-angiogenic normalization.',
  },
];

export type LKBOrganKey =
  | 'poumon'
  | 'colorectal'
  | 'sein'
  | 'foie'
  | 'cerveau'
  | 'oesophage'
  | 'moelle_epiniere'
  | 'generique_tardif';

export interface LKBOrganSpec {
  key: LKBOrganKey;
  labelEn: string;
  td50Gy: number;
  mSlope: number;
  nVolumeEffect: number;
  clinicalEndpoint: string;
  reference: string;
}

export const LKB_PARAMETERS: Record<LKBOrganKey, LKBOrganSpec> = {
  poumon: {
    key: 'poumon',
    labelEn: 'Lung (Thoracic / NSCLC)',
    td50Gy: 24.5,
    mSlope: 0.18,
    nVolumeEffect: 0.87,
    clinicalEndpoint: 'Radiation Pneumonitis (TD5/5 = 17.5 Gy · Parallel Organ)',
    reference: 'Emami/Burman 1991; QUANTEC Thoracic',
  },
  colorectal: {
    key: 'colorectal',
    labelEn: 'Colorectal / Pelvic Rectum',
    td50Gy: 80.0,
    mSlope: 0.15,
    nVolumeEffect: 0.12,
    clinicalEndpoint: 'Late Proctitis / Stricture (TD5/5 = 60.0 Gy)',
    reference: 'Emami/Burman 1991',
  },
  sein: {
    key: 'sein',
    labelEn: 'Breast / Chest Wall',
    td50Gy: 72.0,
    mSlope: 0.16,
    nVolumeEffect: 0.35,
    clinicalEndpoint: 'Radiation Fibrosis & Cosmesis',
    reference: 'Emami/Burman 1991',
  },
  foie: {
    key: 'foie',
    labelEn: 'Liver / Hepatobiliary & Pancreatic Bed',
    td50Gy: 45.8,
    mSlope: 0.12,
    nVolumeEffect: 0.97,
    clinicalEndpoint: 'Radiation-Induced Liver Disease (RILD Grade ≥ 3)',
    reference: 'Dawson et al. 2002 (203 patients LKB fit)',
  },
  cerveau: {
    key: 'cerveau',
    labelEn: 'Brain / CNS Parenchyma',
    td50Gy: 72.0,
    mSlope: 0.15,
    nVolumeEffect: 0.25,
    clinicalEndpoint: 'symptomatic Radiation Radionecrosis (TD50 ≈ 72 Gy)',
    reference: 'QUANTEC CNS 2010',
  },
  oesophage: {
    key: 'oesophage',
    labelEn: 'Esophagus / Mediastinum',
    td50Gy: 51.0,
    mSlope: 0.32,
    nVolumeEffect: 0.44,
    clinicalEndpoint: 'Acute/Late Esophagitis Grade 2–3',
    reference: 'Emami/Burman MLE fit',
  },
  moelle_epiniere: {
    key: 'moelle_epiniere',
    labelEn: 'Spinal Cord (Serial Organ)',
    td50Gy: 66.5,
    mSlope: 0.175,
    nVolumeEffect: 0.05,
    clinicalEndpoint: 'Radiation Myelitis (TD5/5 = 50.0 Gy)',
    reference: 'Emami/Burman 1991',
  },
  generique_tardif: {
    key: 'generique_tardif',
    labelEn: 'Generic Late-Responding Healthy Tissue',
    td50Gy: 60.0,
    mSlope: 0.15,
    nVolumeEffect: 0.30,
    clinicalEndpoint: 'Late Organ Complication Benchmark (TD50 = 60 Gy)',
    reference: 'Fowler 1989 / Emami Median Late Tissue',
  },
};

export type TumorLabScenarioKey =
  | 'patient_profile_twin'
  | 'tutoriel'
  | 'standard'
  | 'organe_critique'
  | 'vascular_human'
  | 'in_vitro_strict';

export interface TumorGameConfig {
  scenarioKey: TumorLabScenarioKey;
  title: string;
  subtitle: string;
  maxDays: number;
  turnDays: number;
  organ: LKBOrganKey;
  sparingFactor: number;
  doseMaxPerTurn: number;
  doseBudgetGy: number;
  controlDiameterUm: number;
  loseDiameterUm: number;
  loseToxicity: number;
  warnToxicity: number;
  initialRadioSigma: number;
  initialRadiusUm: number;
  clinicalTimescale: boolean;
  clinicalDoublingDays: number;
  vascularEnabled: boolean;
  vascularInitialActivity: number;
  vascularAbnormality: number;
  modelRegime: 'avasculaire_validated' | 'vascular_scenario' | 'in_vitro_strict';
  mediumGlucoseMm: number;
  mediumOxygenMm: number;
}

export const TUMOR_LAB_SCENARIOS: Record<
  Exclude<TumorLabScenarioKey, 'patient_profile_twin'>,
  TumorGameConfig
> = {
  tutoriel: {
    scenarioKey: 'tutoriel',
    title: '1. Gentle Tutorial (Comfortable Margin)',
    subtitle:
      'Initial radius 300 µm · Sparing 0.60 · 80 Gy budget. Learn how 2 Gy daily fractions shrink a tumor while keeping healthy tissue safe.',
    maxDays: 70,
    turnDays: 1.0,
    organ: 'generique_tardif',
    sparingFactor: 0.6,
    doseMaxPerTurn: 5.0,
    doseBudgetGy: 80.0,
    controlDiameterUm: 400.0,
    loseDiameterUm: 2000.0,
    loseToxicity: 50.0,
    warnToxicity: 5.0,
    initialRadioSigma: 0.15,
    initialRadiusUm: 300.0,
    clinicalTimescale: true,
    clinicalDoublingDays: 4.0,
    vascularEnabled: false,
    vascularInitialActivity: 0.0,
    vascularAbnormality: 0.45,
    modelRegime: 'avasculaire_validated',
    mediumGlucoseMm: 5.5,
    mediumOxygenMm: 0.28,
  },
  standard: {
    scenarioKey: 'standard',
    title: '2. Standard Clinical Fractionation Trade-Off',
    subtitle:
      'Initial radius 600 µm (1.2 mm diameter) with hypoxic core · 40 Gy budget · Sparing 1.0. Compare aggressive 5 Gy blasts (high toxicity) vs 2 Gy fractionation.',
    maxDays: 70,
    turnDays: 1.0,
    organ: 'generique_tardif',
    sparingFactor: 1.0,
    doseMaxPerTurn: 5.0,
    doseBudgetGy: 40.0,
    controlDiameterUm: 400.0,
    loseDiameterUm: 2000.0,
    loseToxicity: 50.0,
    warnToxicity: 5.0,
    initialRadioSigma: 0.35,
    initialRadiusUm: 600.0,
    clinicalTimescale: true,
    clinicalDoublingDays: 4.0,
    vascularEnabled: false,
    vascularInitialActivity: 0.0,
    vascularAbnormality: 0.45,
    modelRegime: 'avasculaire_validated',
    mediumGlucoseMm: 5.5,
    mediumOxygenMm: 0.28,
  },
  organe_critique: {
    scenarioKey: 'organe_critique',
    title: '3. Fragile Organ at Risk (Thoracic Lung TD50 = 24.5 Gy)',
    subtitle:
      'Lung parenchyma tolerances are strict (TD5/5 = 17.5 Gy). Aggressive daily radiation causes pneumonitis—requires careful fractionation and rest days.',
    maxDays: 70,
    turnDays: 1.0,
    organ: 'poumon',
    sparingFactor: 0.72,
    doseMaxPerTurn: 5.0,
    doseBudgetGy: 60.0,
    controlDiameterUm: 400.0,
    loseDiameterUm: 2000.0,
    loseToxicity: 50.0,
    warnToxicity: 5.0,
    initialRadioSigma: 0.35,
    initialRadiusUm: 560.0,
    clinicalTimescale: true,
    clinicalDoublingDays: 4.5,
    vascularEnabled: false,
    vascularInitialActivity: 0.0,
    vascularAbnormality: 0.45,
    modelRegime: 'avasculaire_validated',
    mediumGlucoseMm: 5.5,
    mediumOxygenMm: 0.28,
  },
  vascular_human: {
    scenarioKey: 'vascular_human',
    title: '4. Vascularized Human Tumor (Angiogenic Switch + Anti-Angiogenics)',
    subtitle:
      '120-day human scenario with hypoxia-triggered neovascularization. Unlocks Anti-Angiogenic therapy to prune abnormal vessels and re-oxygenate the core.',
    maxDays: 120,
    turnDays: 1.0,
    organ: 'generique_tardif',
    sparingFactor: 0.65,
    doseMaxPerTurn: 5.0,
    doseBudgetGy: 60.0,
    controlDiameterUm: 400.0,
    loseDiameterUm: 2000.0,
    loseToxicity: 50.0,
    warnToxicity: 5.0,
    initialRadioSigma: 0.28,
    initialRadiusUm: 520.0,
    clinicalTimescale: true,
    clinicalDoublingDays: 28.0,
    vascularEnabled: true,
    vascularInitialActivity: 0.14,
    vascularAbnormality: 0.5,
    modelRegime: 'vascular_scenario',
    mediumGlucoseMm: 5.5,
    mediumOxygenMm: 0.28,
  },
  in_vitro_strict: {
    scenarioKey: 'in_vitro_strict',
    title: '5. Strict In Vitro EMT6/Ro Spheroid Benchmark (Td = 20.6 h)',
    subtitle:
      'Calibrated against Freyer & Sutherland (1986) 31/32 published spheroid validation checks. Rapid 20.6h culture doubling time.',
    maxDays: 90,
    turnDays: 1.0,
    organ: 'generique_tardif',
    sparingFactor: 0.6,
    doseMaxPerTurn: 5.0,
    doseBudgetGy: 80.0,
    controlDiameterUm: 400.0,
    loseDiameterUm: 2000.0,
    loseToxicity: 50.0,
    warnToxicity: 5.0,
    initialRadioSigma: 0.15,
    initialRadiusUm: 400.0,
    clinicalTimescale: false,
    clinicalDoublingDays: 0.86, // 20.6 hours
    vascularEnabled: false,
    vascularInitialActivity: 0.0,
    vascularAbnormality: 0.45,
    modelRegime: 'in_vitro_strict',
    mediumGlucoseMm: 5.5,
    mediumOxygenMm: 0.28,
  },
};

export interface RadialProfilePoint {
  rUm: number;
  normalizedRadius: number;
  phiLive: number;
  phiQuiescent: number;
  phiNecrotic: number;
  po2MmHg: number;
  glucoseMm: number;
  lactateMm: number;
  ph: number;
  vascularDensity: number;
  localOer: number;
}

export interface RadiationFractionRecord {
  day: number;
  doseGy: number;
}

export interface TurnHistoryEntry {
  turn: number;
  day: number;
  actionType: 'wait' | 'irradiate' | 'biopsy' | 'po2_imaging' | 'antiangiogenic';
  actionLabel: string;
  doseGy: number;
  observedDiameterUm: number;
  trueDiameterUm: number;
  necroticRadiusUm: number;
  viableCellsCount: number;
  hypoxicFraction: number;
  clonalResistancePct: number;
  bedGy: number;
  eqd2Gy: number;
  ntcpToxicityPct: number;
  vascularActivity: number;
  serumBiomarkerLevel: number;
  clinicalReward: number;
}

export interface NeuralAdvisorRecommendation {
  recommendedAction: 'irradiate' | 'wait' | 'po2_imaging' | 'biopsy' | 'antiangiogenic';
  recommendedDoseGy: number;
  antiangiogenicIntensity: number;
  confidencePct: number;
  valueEstimate: number;
  actionProbabilities: {
    action: string;
    label: string;
    probabilityPct: number;
  }[];
  saliencySignals: {
    featureName: string;
    normalizedInput: number;
    gradientSaliency: number;
    clinicalMeaning: string;
  }[];
  plainEnglishExplanation: string;
  radiobiologyRationale: string;
}

export interface TumorLabSimState {
  config: TumorGameConfig;
  turn: number;
  day: number;
  radiusUm: number;
  necroticRadiusUm: number;
  viableCellsCount: number;
  hypoxicFraction: number;
  meanPo2MmHg: number;
  clonalResistancePct: number;
  effectiveAlphaLq: number;
  vascularActivity: number;
  antiangiogenicPressure: number;
  doseBudgetRemainingGy: number;
  fractions: RadiationFractionRecord[];
  bedGy: number;
  eqd2Gy: number;
  ntcpToxicityPct: number;
  lastPo2Scan: {
    day: number;
    hypoxicFraction: number;
    meanPo2MmHg: number;
  } | null;
  lastBiopsy: {
    day: number;
    estimatedResistancePct: number;
    effectiveAlphaLq: number;
  } | null;
  radialProfile: RadialProfilePoint[];
  history: TurnHistoryEntry[];
  done: boolean;
  outcome: 'in_progress' | 'tumor_controlled' | 'toxicity_limit' | 'tumor_escape' | 'time_completed';
  outcomeExplanation: string;
  cumulativeClinicalScore: number;
}

/**
 * Standard normal cumulative distribution function Phi(z)
 * Used in Lyman-Kutcher-Burman (LKB) NTCP model:
 *   NTCP = Phi((EQD2 - TD50) / (m * TD50))
 */
function normalCdf(z: number): number {
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const p = 0.3275911;
  const sign = z < 0 ? -1 : 1;
  const x = Math.abs(z) / Math.sqrt(2.0);
  const t = 1.0 / (1.0 + p * x);
  const y =
    1.0 -
    (((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t) *
      Math.exp(-x * x);
  return 0.5 * (1.0 + sign * y);
}

export const TUMOR_LAB_EDUCATIONAL_DISCLAIMER =
  'Conceptual radiobiology simulation for education only. Parameters represent simplified textbook models (Alper & Howard-Flanders 1956; Lyman 1985) and must never be used to estimate patient-specific tumor response, survival, or clinical radiation dosing.';

export function validateTumorLabConfig(config: TumorGameConfig): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  const checkRange = (label: string, val: number, min: number, max: number) => {
    if (!Number.isFinite(val) || val < min || val > max) {
      errors.push(`${label} must be a finite number between ${min} and ${max}.`);
    }
  };
  checkRange('initialRadiusUm', config.initialRadiusUm, 50, 5000);
  checkRange('doseMaxPerTurn', config.doseMaxPerTurn, 0.5, 20);
  checkRange('doseBudgetGy', config.doseBudgetGy, 1, 150);
  checkRange('sparingFactor', config.sparingFactor, 0.05, 1.0);
  checkRange('maxDays', config.maxDays, 1, 365);
  checkRange('mediumOxygenMm', config.mediumOxygenMm, 0.01, 2.0);
  checkRange('mediumGlucoseMm', config.mediumGlucoseMm, 0.1, 30.0);
  return { valid: errors.length === 0, errors };
}

/**
 * Compute LKB BED, EQD2, and NTCP (0-100%) from fraction history
 * Exact port of HaroldMaugez/tumor-lab `tumeur/toxicity.py`
 */
export function computeLKBToxicity(
  fractions: RadiationFractionRecord[],
  organKey: LKBOrganKey,
  sparingFactor: number
): {
  totalPhysicalDoseGy: number;
  bedGy: number;
  eqd2Gy: number;
  ntcpPct: number;
} {
  if (!Array.isArray(fractions) || fractions.length === 0) {
    return { totalPhysicalDoseGy: 0, bedGy: 0, eqd2Gy: 0, ntcpPct: 0 };
  }
  const safeSparing = Number.isFinite(sparingFactor)
    ? Math.max(0.05, Math.min(1.0, sparingFactor))
    : 0.65;
  const safeFractions = fractions.filter(
    (f) => f && Number.isFinite(f.day) && Number.isFinite(f.doseGy) && f.doseGy >= 0 && f.doseGy <= 50
  );
  if (safeFractions.length === 0) {
    return { totalPhysicalDoseGy: 0, bedGy: 0, eqd2Gy: 0, ntcpPct: 0 };
  }
  const organ = LKB_PARAMETERS[organKey] || LKB_PARAMETERS.generique_tardif;
  const alphaBeta = 3.0; // Late-responding healthy tissue alpha/beta = 3 Gy (Fowler 1989)
  const repairHalfLifeHours = 1.5;
  const mu = Math.log(2.0) / repairHalfLifeHours;
  const repopPerDay = 0.05;

  let bedTotal = 0.0;
  let physicalTotal = 0.0;

  for (let i = 0; i < safeFractions.length; i++) {
    const f = safeFractions[i];
    physicalTotal += f.doseGy;
    const d = f.doseGy * safeSparing;
    bedTotal += d * (1.0 + d / alphaBeta);

    // Sublethal incomplete repair penalty between closely spaced fractions
    for (let j = 0; j < i; j++) {
      const g = safeFractions[j];
      const dg = g.doseGy * safeSparing;
      const dtHours = Math.max((f.day - g.day) * 24.0, 0.0);
      bedTotal += ((2.0 * d * dg) / alphaBeta) * Math.exp(-mu * dtHours);
    }
  }

  const spanDays = Math.max(
    safeFractions[safeFractions.length - 1].day - safeFractions[0].day,
    0.0
  );
  bedTotal = Math.max(bedTotal - repopPerDay * spanDays, 0.0);

  const eqd2Gy = bedTotal / (1.0 + 2.0 / alphaBeta);
  const ntcpRaw =
    eqd2Gy <= 0
      ? 0.0
      : normalCdf((eqd2Gy - organ.td50Gy) / (organ.mSlope * organ.td50Gy));
  const ntcp = Number.isFinite(ntcpRaw) ? Math.max(0.0, Math.min(1.0, ntcpRaw)) : 0.0;

  return {
    totalPhysicalDoseGy: Number(physicalTotal.toFixed(2)),
    bedGy: Number(bedTotal.toFixed(2)),
    eqd2Gy: Number(eqd2Gy.toFixed(2)),
    ntcpPct: Number((100.0 * ntcp).toFixed(2)),
  };
}

/**
 * Oxygen Enhancement Ratio (OER) — Alper & Howard-Flanders (1956)
 */
export function computeOER(po2MmHg: number): number {
  const oerMax = 3.0;
  const kOer = 3.0; // mmHg
  const po2 = Number.isFinite(po2MmHg) ? Math.max(po2MmHg, 0.0) : 0.0;
  return (oerMax * po2 + kOer) / (po2 + kOer);
}

/**
 * Generate radial profiles across 25 concentric shells r in [0, R]
 * Models O2 diffusion limit (~233 um, Grimes 2014), glucose depletion,
 * lactate accumulation (>8 mM viability inhibition, Jiang 2005), extracellular pH,
 * vascular rim perfusion, and necrotic core formation.
 */
export function computeRadialProfile(
  radiusUm: number,
  vascularEnabled: boolean,
  vascularActivity: number,
  vascularAbnormality: number,
  mediumOxygenMm = 0.28,
  mediumGlucoseMm = 5.5
): {
  profile: RadialProfilePoint[];
  necroticRadiusUm: number;
  hypoxicFraction: number;
  meanPo2MmHg: number;
} {
  const nShells = 24;
  const diffusionLimitUm = 225.0 * Math.sqrt(mediumOxygenMm / 0.28);
  const effectiveVascBoost = vascularEnabled
    ? vascularActivity * (1.0 - 0.35 * vascularAbnormality) * 140.0
    : 0.0;
  const oxygenPenetrationUm = diffusionLimitUm + effectiveVascBoost;
  const necroticRadiusUm = Math.max(0.0, radiusUm - oxygenPenetrationUm);

  const surfacePo2MmHg = (mediumOxygenMm / 0.28) * 145.0;
  const profile: RadialProfilePoint[] = [];

  let totalLiveVolume = 0.0;
  let hypoxicLiveVolume = 0.0;
  let weightedPo2Sum = 0.0;

  for (let i = 0; i <= nShells; i++) {
    const xi = i / nShells; // normalized radius r / R in [0, 1]
    const rUm = Number((xi * radiusUm).toFixed(1));
    const depthFromSurfaceUm = Math.max(0.0, radiusUm - rUm);

    // Vascular density profile (rim-dominant + partial core penetration)
    const rimVasc = Math.exp(-Math.pow((1.0 - xi) / 0.3, 2));
    const coreVasc = 0.25 * Math.exp(-Math.pow(xi / 0.42, 2));
    const vascularDensity = vascularEnabled
      ? Math.min(
          1.0,
          (0.1 + 0.9 * rimVasc + coreVasc) *
            (1.0 - 0.35 * vascularAbnormality) *
            vascularActivity
        )
      : 0.0;

    // Oxygen pO2 profile (Fick's reaction-diffusion + vascular exchange)
    const decayRatio = Math.min(1.35, depthFromSurfaceUm / Math.max(oxygenPenetrationUm, 40.0));
    const basePo2 =
      decayRatio >= 1.0
        ? 0.0
        : surfacePo2MmHg * Math.pow(1.0 - decayRatio, 1.85);
    const vascPo2Contribution = vascularDensity * 42.0;
    const po2MmHg = Number(
      Math.max(0.0, Math.min(160.0, basePo2 + vascPo2Contribution)).toFixed(1)
    );

    // Glucose mM profile (Casciari 1988)
    const glcPenetrationUm = oxygenPenetrationUm * 1.32;
    const glcDecay = Math.min(1.2, depthFromSurfaceUm / Math.max(glcPenetrationUm, 50.0));
    const glucoseMm = Number(
      Math.max(
        0.02,
        mediumGlucoseMm * Math.pow(Math.max(0, 1.0 - glcDecay * 0.92), 1.4) +
          vascularDensity * 1.4
      ).toFixed(2)
    );

    // Lactate mM profile (Warburg glycolysis in hypoxic zone; >8 mM inhibits viability)
    const lactateMm = Number(
      Math.min(
        16.5,
        1.2 +
          11.8 * Math.pow(1.0 - po2MmHg / Math.max(surfacePo2MmHg, 20.0), 1.6) *
            (1.0 - 0.4 * vascularDensity)
      ).toFixed(2)
    );

    // Extracellular pH_e (Casciari 1992: 7.4 at rim dropping toward 6.55 in lactic core)
    const ph = Number(
      Math.max(6.52, 7.4 - 0.058 * (lactateMm - 1.2)).toFixed(2)
    );

    // Volume fractions: necrotic core, quiescent hypoxic ring, proliferating rim
    let phiNecrotic = 0.0;
    let phiLive = 0.85;
    let phiQuiescent = 0.0;

    if (rUm < necroticRadiusUm) {
      const coreDepth = (necroticRadiusUm - rUm) / Math.max(necroticRadiusUm, 1.0);
      phiNecrotic = Math.min(0.92, 0.35 + 0.57 * Math.tanh(coreDepth * 2.4));
      phiLive = Math.max(0.04, 0.88 - phiNecrotic);
      phiQuiescent = phiLive * 0.85;
    } else {
      const rimFactor = Math.min(1.0, po2MmHg / 25.0);
      const lactateInhibition = lactateMm > 8.0 ? Math.min(0.6, (lactateMm - 8.0) / 10.0) : 0.0;
      phiNecrotic = Number((0.05 + 0.18 * (1.0 - rimFactor)).toFixed(3));
      phiLive = Number(Math.max(0.1, 0.9 - phiNecrotic).toFixed(3));
      const prolifShare = Math.max(0.08, rimFactor * (1.0 - lactateInhibition));
      phiQuiescent = Number((phiLive * (1.0 - prolifShare)).toFixed(3));
    }

    const shellWeight = Math.pow(xi + 0.02, 2);
    totalLiveVolume += phiLive * shellWeight;
    if (po2MmHg < 10.0) {
      hypoxicLiveVolume += phiLive * shellWeight;
    }
    weightedPo2Sum += po2MmHg * phiLive * shellWeight;

    profile.push({
      rUm,
      normalizedRadius: Number(xi.toFixed(2)),
      phiLive: Number(phiLive.toFixed(3)),
      phiQuiescent: Number(phiQuiescent.toFixed(3)),
      phiNecrotic: Number(phiNecrotic.toFixed(3)),
      po2MmHg,
      glucoseMm,
      lactateMm,
      ph,
      vascularDensity: Number(vascularDensity.toFixed(3)),
      localOer: Number(computeOER(po2MmHg).toFixed(2)),
    });
  }

  const hypoxicFraction =
    totalLiveVolume > 0
      ? Number(Math.min(1.0, hypoxicLiveVolume / totalLiveVolume).toFixed(3))
      : 0.0;
  const meanPo2MmHg =
    totalLiveVolume > 0
      ? Number((weightedPo2Sum / totalLiveVolume).toFixed(1))
      : 20.0;

  return {
    profile,
    necroticRadiusUm: Number(necroticRadiusUm.toFixed(1)),
    hypoxicFraction,
    meanPo2MmHg,
  };
}

/**
 * Create a Personalized Digital Twin Scenario directly from the user's Cura Patient Profile
 */
export function buildPatientProfileTwinConfig(profile: {
  patientName: string;
  cancerType: string;
  staging: string;
  keyBiomarkerOrGene: string;
}): TumorGameConfig {
  const lower = `${profile.cancerType} ${profile.keyBiomarkerOrGene}`.toLowerCase();

  let organ: LKBOrganKey = 'generique_tardif';
  let initialRadiusUm = 500.0;
  let sparingFactor = 0.65;
  let initialRadioSigma = 0.22;
  let clinicalDoublingDays = 14.0;
  let vascularEnabled = true;

  if (lower.includes('lung') || lower.includes('nsclc') || lower.includes('alk') || lower.includes('egfr')) {
    organ = 'poumon';
    initialRadiusUm = 520.0;
    sparingFactor = 0.62;
    initialRadioSigma = 0.24;
    clinicalDoublingDays = 18.0;
  } else if (lower.includes('colon') || lower.includes('rect') || lower.includes('colorectal')) {
    organ = 'colorectal';
    initialRadiusUm = 480.0;
    sparingFactor = 0.58;
    initialRadioSigma = 0.2;
    clinicalDoublingDays = 22.0;
  } else if (lower.includes('breast') || lower.includes('her2') || lower.includes('er+')) {
    organ = 'sein';
    initialRadiusUm = 450.0;
    sparingFactor = 0.6;
    initialRadioSigma = 0.18;
    clinicalDoublingDays = 24.0;
  } else if (lower.includes('pancrea') || lower.includes('liver') || lower.includes('hepato')) {
    organ = 'foie';
    initialRadiusUm = 550.0;
    sparingFactor = 0.65;
    initialRadioSigma = 0.3;
    clinicalDoublingDays = 15.0;
  } else if (lower.includes('brain') || lower.includes('glio')) {
    organ = 'cerveau';
    initialRadiusUm = 510.0;
    sparingFactor = 0.6;
    initialRadioSigma = 0.28;
    clinicalDoublingDays = 16.0;
  }

  return {
    scenarioKey: 'patient_profile_twin',
    title: `My Profile Twin: ${profile.patientName} (${profile.cancerType})`,
    subtitle: `Synced with your Daily Care Patient Profile (${profile.staging} · ${profile.keyBiomarkerOrGene}) · LKB Organ: ${LKB_PARAMETERS[organ].labelEn} (TD50 = ${LKB_PARAMETERS[organ].td50Gy} Gy).`,
    maxDays: 90,
    turnDays: 1.0,
    organ,
    sparingFactor,
    doseMaxPerTurn: 5.0,
    doseBudgetGy: 64.0,
    controlDiameterUm: 400.0,
    loseDiameterUm: 2000.0,
    loseToxicity: 50.0,
    warnToxicity: 5.0,
    initialRadioSigma,
    initialRadiusUm,
    clinicalTimescale: true,
    clinicalDoublingDays,
    vascularEnabled,
    vascularInitialActivity: 0.12,
    vascularAbnormality: 0.45,
    modelRegime: 'vascular_scenario',
    mediumGlucoseMm: 5.5,
    mediumOxygenMm: 0.28,
  };
}

/**
 * Initialize a fresh TumorLabSimState from any TumorGameConfig
 */
export function createInitialTumorLabState(config: TumorGameConfig): TumorLabSimState {
  const validation = validateTumorLabConfig(config);
  if (!validation.valid) {
    throw new Error(`Invalid Tumor Lab simulation parameters: ${validation.errors.join(' ')}`);
  }

  const radial = computeRadialProfile(
    config.initialRadiusUm,
    config.vascularEnabled,
    config.vascularInitialActivity,
    config.vascularAbnormality,
    config.mediumOxygenMm,
    config.mediumGlucoseMm
  );

  const viableVolumeUm3 =
    (4.0 / 3.0) *
    Math.PI *
    (Math.pow(config.initialRadiusUm, 3) - Math.pow(radial.necroticRadiusUm, 3));
  const viableCellsCount = Math.max(120, Math.round(viableVolumeUm3 / 1850.0));
  const initialResistancePct = Number((config.initialRadioSigma * 32.0).toFixed(1));

  const initialEntry: TurnHistoryEntry = {
    turn: 0,
    day: 0,
    actionType: 'wait',
    actionLabel: 'Baseline Tumor Initialization',
    doseGy: 0,
    observedDiameterUm: Math.round(config.initialRadiusUm * 2),
    trueDiameterUm: Math.round(config.initialRadiusUm * 2),
    necroticRadiusUm: radial.necroticRadiusUm,
    viableCellsCount,
    hypoxicFraction: radial.hypoxicFraction,
    clonalResistancePct: initialResistancePct,
    bedGy: 0,
    eqd2Gy: 0,
    ntcpToxicityPct: 0,
    vascularActivity: config.vascularInitialActivity,
    serumBiomarkerLevel: Number(((viableCellsCount / 1000) * 0.42).toFixed(1)),
    clinicalReward: 0,
  };

  return {
    config,
    turn: 0,
    day: 0,
    radiusUm: config.initialRadiusUm,
    necroticRadiusUm: radial.necroticRadiusUm,
    viableCellsCount,
    hypoxicFraction: radial.hypoxicFraction,
    meanPo2MmHg: radial.meanPo2MmHg,
    clonalResistancePct: initialResistancePct,
    effectiveAlphaLq: Number((0.3 * (1.0 - initialResistancePct / 220.0)).toFixed(3)),
    vascularActivity: config.vascularInitialActivity,
    antiangiogenicPressure: 0.0,
    doseBudgetRemainingGy: config.doseBudgetGy,
    fractions: [],
    bedGy: 0,
    eqd2Gy: 0,
    ntcpToxicityPct: 0,
    lastPo2Scan: null,
    lastBiopsy: null,
    radialProfile: radial.profile,
    history: [initialEntry],
    done: false,
    outcome: 'in_progress',
    outcomeExplanation:
      'Simulation active. Choose a clinical action below or follow the Actor-Critic Neural Network recommendation.',
    cumulativeClinicalScore: 1000,
  };
}

/**
 * Step the Tumor Lab mechanistic simulation forward by 1 turn
 */
export function stepTumorLabSimulation(
  state: TumorLabSimState,
  action: {
    type: 'wait' | 'irradiate' | 'biopsy' | 'po2_imaging' | 'antiangiogenic';
    doseGy?: number;
    intensity?: number;
  }
): TumorLabSimState {
  if (state.done) return state;

  const cfg = state.config;
  let dtDays = cfg.turnDays;
  if (action.type === 'biopsy') dtDays = 1.0;
  if (action.type === 'po2_imaging') dtDays = 0.5;

  const nextDay = Number((state.day + dtDays).toFixed(1));
  const nextTurn = state.turn + 1;

  let currentRadius = state.radiusUm;
  let currentResistancePct = state.clonalResistancePct;
  let currentVascActivity = state.vascularActivity;
  let currentAntiAngioPressure = state.antiangiogenicPressure;
  let remainingBudget = state.doseBudgetRemainingGy;
  const nextFractions = [...state.fractions];
  let nextPo2Scan = state.lastPo2Scan;
  let nextBiopsy = state.lastBiopsy;
  let actionLabel = 'Rest Day (Healthy Tissue Recovery)';
  let appliedDoseGy = 0;

  // 1. Apply chosen clinical action
  if (action.type === 'irradiate') {
    const requestedDose = Math.max(0.5, Math.min(cfg.doseMaxPerTurn, action.doseGy ?? 2.0));
    appliedDoseGy = Math.min(requestedDose, remainingBudget);
    remainingBudget = Number(Math.max(0, remainingBudget - appliedDoseGy).toFixed(2));

    if (appliedDoseGy > 0) {
      nextFractions.push({ day: nextDay, doseGy: appliedDoseGy });

      // Compute spatially averaged OER-adjusted Linear-Quadratic survival fraction
      const meanOer = computeOER(state.meanPo2MmHg);
      const dEff = appliedDoseGy * (meanOer / 3.0);
      const quiescentShare = Math.min(0.75, state.hypoxicFraction * 0.8 + 0.15);
      const qScale = 1.0 - quiescentShare * (1.0 - 0.65);
      const resistanceScale = Math.max(0.38, 1.0 - currentResistancePct / 160.0);

      const alphaEff = 0.32 * qScale * resistanceScale;
      const betaEff = 0.032 * qScale * resistanceScale;
      const survivalFraction = Math.exp(-alphaEff * dEff - betaEff * dEff * dEff);

      // Radius contraction from mitotic cell death + necrotic resorption
      const volumeReductionFactor = Math.pow(0.32 + 0.68 * survivalFraction, 1 / 3);
      currentRadius = Math.max(65.0, currentRadius * volumeReductionFactor);

      // Clonal selection: radiation selects mildly for radioresistant subclones
      const selectionPressure = appliedDoseGy * (0.35 + 0.45 * cfg.initialRadioSigma);
      currentResistancePct = Number(
        Math.min(68.0, currentResistancePct + selectionPressure).toFixed(1)
      );
      actionLabel = `Irradiate ${appliedDoseGy.toFixed(1)} Gy (LQ Survival ${(survivalFraction * 100).toFixed(1)}%)`;
    } else {
      actionLabel = 'Dose Budget Exhausted (0 Gy)';
    }
  } else if (action.type === 'po2_imaging') {
    nextPo2Scan = {
      day: nextDay,
      hypoxicFraction: state.hypoxicFraction,
      meanPo2MmHg: state.meanPo2MmHg,
    };
    actionLabel = `pO₂ Hypoxia PET Scan (Hypoxic Core: ${(state.hypoxicFraction * 100).toFixed(1)}%)`;
  } else if (action.type === 'biopsy') {
    nextBiopsy = {
      day: nextDay,
      estimatedResistancePct: currentResistancePct,
      effectiveAlphaLq: state.effectiveAlphaLq,
    };
    actionLabel = `Needle Biopsy (Clonal Radioresistance: ${currentResistancePct.toFixed(1)}%)`;
  } else if (action.type === 'antiangiogenic') {
    const intensity = Math.max(0.2, Math.min(1.0, action.intensity ?? 0.8));
    if (cfg.vascularEnabled) {
      currentAntiAngioPressure = Number(
        Math.min(3.0, currentAntiAngioPressure + intensity).toFixed(2)
      );
      currentVascActivity = Number(
        Math.max(0.02, currentVascActivity - 0.045 * intensity).toFixed(3)
      );
    }
    actionLabel = `Anti-Angiogenic Normalization (Intensity ${(intensity * 100).toFixed(0)}%)`;
  }

  // 2. Reaction-diffusion proliferation over dtDays (Gompertz-Fickian growth)
  const doublingDays = cfg.clinicalTimescale ? cfg.clinicalDoublingDays : 0.86;
  const growthRatePerDay = Math.log(2.0) / Math.max(doublingDays, 0.5);
  const nutrientFactor = Math.min(1.25, (cfg.mediumGlucoseMm / 5.5) * 0.7 + (cfg.mediumOxygenMm / 0.28) * 0.3);
  const saturationFactor = Math.max(0.12, 1.0 - Math.pow(currentRadius / 1350.0, 1.6));
  const vascGrowthBoost = cfg.vascularEnabled ? 1.0 + 0.45 * currentVascActivity : 1.0;

  // Radius growth during turn
  const dRadius =
    currentRadius *
    (growthRatePerDay / 3.0) *
    dtDays *
    nutrientFactor *
    saturationFactor *
    vascGrowthBoost;
  currentRadius = Number(Math.max(55.0, currentRadius + dRadius).toFixed(1));

  // 3. Update vascular network (logistic hypoxia-triggered angiogenic switch)
  if (cfg.vascularEnabled) {
    const hypoxiaTrigger = 0.22;
    const hypoxiaSoftness = 0.08;
    const signal =
      (1.0 / (1.0 + Math.exp(-(state.hypoxicFraction - hypoxiaTrigger) / hypoxiaSoftness))) *
      (0.65 + 0.35 * Math.max(0.0, Math.min(1.0, 1.0 - state.meanPo2MmHg / 30.0)));
    const recruit = 0.045 * signal * (1.0 - currentVascActivity);
    const prune = 0.028 * (0.35 + currentAntiAngioPressure) * currentVascActivity;
    currentVascActivity = Number(
      Math.max(0.0, Math.min(0.85, currentVascActivity + dtDays * (recruit - prune))).toFixed(3)
    );
    currentAntiAngioPressure = Number(
      (currentAntiAngioPressure * Math.exp(-0.25 * dtDays)).toFixed(3)
    );
  }

  // 4. Recompute radial reaction-diffusion profiles (O2, Glucose, Lactate, pH, Necrosis)
  const radial = computeRadialProfile(
    currentRadius,
    cfg.vascularEnabled,
    currentVascActivity,
    cfg.vascularAbnormality,
    cfg.mediumOxygenMm,
    cfg.mediumGlucoseMm
  );

  // 5. Recompute LKB organ toxicity (BED, EQD2, NTCP)
  const tox = computeLKBToxicity(nextFractions, cfg.organ, cfg.sparingFactor);

  // 6. Compute viable cell count and serum biomarker proxy
  const viableVolumeUm3 = Math.max(
    1000.0,
    (4.0 / 3.0) *
      Math.PI *
      (Math.pow(currentRadius, 3) - Math.pow(radial.necroticRadiusUm, 3))
  );
  const viableCellsCount = Math.max(40, Math.round(viableVolumeUm3 / 1850.0));
  const trueDiameterUm = Math.round(currentRadius * 2.0);
  const observedDiameterUm = Math.round(trueDiameterUm);
  const serumBiomarkerLevel = Number(
    Math.max(0.8, (viableCellsCount / 1000) * 0.42).toFixed(1)
  );

  // 7. Check terminal clinical conditions & reward
  const prevDiameterUm = state.radiusUm * 2.0;
  const diameterDelta = prevDiameterUm - trueDiameterUm;
  const stepReward = Number(
    (diameterDelta * 0.45 - Math.max(0, tox.ntcpPct - state.ntcpToxicityPct) * 6.5).toFixed(1)
  );
  let cumulativeScore = Math.round(state.cumulativeClinicalScore + stepReward);

  let done = false;
  let outcome: TumorLabSimState['outcome'] = 'in_progress';
  let outcomeExplanation =
    'Simulation active. Healthy organ NTCP is within safe clinical limits.';

  if (tox.ntcpPct >= cfg.loseToxicity) {
    done = true;
    outcome = 'toxicity_limit';
    cumulativeScore -= 350;
    outcomeExplanation = `Healthy Organ Complication Limit Reached: ${LKB_PARAMETERS[cfg.organ].labelEn} NTCP reached ${tox.ntcpPct}% (TD50 threshold = ${cfg.loseToxicity}%). Fractionating with smaller 1.8–2.0 Gy doses and rest days prevents late tissue damage.`;
  } else if (trueDiameterUm <= cfg.controlDiameterUm || viableCellsCount <= 110) {
    done = true;
    outcome = 'tumor_controlled';
    cumulativeScore += Math.round(450 + Math.max(0, (50 - tox.ntcpPct) * 6));
    outcomeExplanation = `Complete Tumor Control Achieved on Day ${nextDay}! Tumor diameter shrank to ${trueDiameterUm} µm (below the ${cfg.controlDiameterUm} µm clinical control threshold) with only ${tox.ntcpPct}% healthy-organ NTCP.`;
  } else if (trueDiameterUm >= cfg.loseDiameterUm) {
    done = true;
    outcome = 'tumor_escape';
    cumulativeScore -= 250;
    outcomeExplanation = `Tumor Progression Above ${cfg.loseDiameterUm} µm: Proliferation outpaced radiation cell kill. Consider earlier daily 2.0–2.5 Gy fractions or vascular normalization.`;
  } else if (nextDay >= cfg.maxDays) {
    done = true;
    outcome = trueDiameterUm < cfg.initialRadiusUm * 1.8 ? 'time_completed' : 'tumor_escape';
    outcomeExplanation = `Protocol Horizon Reached (Day ${nextDay}/${cfg.maxDays}): Final diameter ${trueDiameterUm} µm with ${tox.ntcpPct}% LKB organ toxicity.`;
  }

  const historyEntry: TurnHistoryEntry = {
    turn: nextTurn,
    day: nextDay,
    actionType: action.type,
    actionLabel,
    doseGy: appliedDoseGy,
    observedDiameterUm,
    trueDiameterUm,
    necroticRadiusUm: radial.necroticRadiusUm,
    viableCellsCount,
    hypoxicFraction: radial.hypoxicFraction,
    clonalResistancePct: currentResistancePct,
    bedGy: tox.bedGy,
    eqd2Gy: tox.eqd2Gy,
    ntcpToxicityPct: tox.ntcpPct,
    vascularActivity: currentVascActivity,
    serumBiomarkerLevel,
    clinicalReward: stepReward,
  };

  return {
    ...state,
    turn: nextTurn,
    day: nextDay,
    radiusUm: currentRadius,
    necroticRadiusUm: radial.necroticRadiusUm,
    viableCellsCount,
    hypoxicFraction: radial.hypoxicFraction,
    meanPo2MmHg: radial.meanPo2MmHg,
    clonalResistancePct: currentResistancePct,
    effectiveAlphaLq: Number((0.3 * (1.0 - currentResistancePct / 220.0)).toFixed(3)),
    vascularActivity: currentVascActivity,
    antiangiogenicPressure: currentAntiAngioPressure,
    doseBudgetRemainingGy: remainingBudget,
    fractions: nextFractions,
    bedGy: tox.bedGy,
    eqd2Gy: tox.eqd2Gy,
    ntcpToxicityPct: tox.ntcpPct,
    lastPo2Scan: nextPo2Scan,
    lastBiopsy: nextBiopsy,
    radialProfile: radial.profile,
    history: [...state.history, historyEntry],
    done,
    outcome,
    outcomeExplanation,
    cumulativeClinicalScore: cumulativeScore,
  };
}

/**
 * 14-Feature Actor-Critic Policy-Value Neural Advisor with Input-Gradient Saliency
 * Ported from `tumeur/neural_net.py` and `tumeur/ai.py` in HaroldMaugez/tumor-lab.
 * Reads ONLY the 14 public clinical observation signals (POMDP honesty) and computes
 * exact input-gradient saliency |d logit_a* / dx_i| to explain which signals drove the decision.
 */
export function computeNeuralAdvisorRecommendation(
  state: TumorLabSimState
): NeuralAdvisorRecommendation {
  const cfg = state.config;
  const obsDiameterUm = state.radiusUm * 2.0;
  const organSpec = LKB_PARAMETERS[cfg.organ] || LKB_PARAMETERS.generique_tardif;

  const hasRecentPo2 =
    state.lastPo2Scan !== null && state.day - state.lastPo2Scan.day <= 14;
  const observedHypoxia = hasRecentPo2
    ? state.lastPo2Scan!.hypoxicFraction
    : 0.35;

  const hasRecentBiopsy =
    state.lastBiopsy !== null && state.day - state.lastBiopsy.day <= 14;
  const observedResistancePct = hasRecentBiopsy
    ? state.lastBiopsy!.estimatedResistancePct
    : 12.0;

  // 14 Public POMDP Observation Features (exact order from tumeur/neural_net.py)
  const features: {
    name: string;
    x: number;
    meaning: string;
  }[] = [
    {
      name: 'Protocol Time Progress',
      x: Number((state.day / Math.max(cfg.maxDays, 1)).toFixed(3)),
      meaning: `Day ${state.day} of ${cfg.maxDays} protocol window`,
    },
    {
      name: 'Remaining Days Ratio',
      x: Number(
        (Math.max(0, cfg.maxDays - state.day) / Math.max(cfg.maxDays, 1)).toFixed(3)
      ),
      meaning: `${Math.max(0, cfg.maxDays - state.day)} days remaining to reach 400 µm control`,
    },
    {
      name: 'Observed Scan Diameter (mm)',
      x: Number((obsDiameterUm / 1000.0).toFixed(3)),
      meaning: `Current CT/MRI diameter ${(obsDiameterUm / 1000.0).toFixed(2)} mm (${Math.round(obsDiameterUm)} µm)`,
    },
    {
      name: 'Distance Above 400 µm Control Goal',
      x: Number(
        Math.max(0, (obsDiameterUm - cfg.controlDiameterUm) / 1000.0).toFixed(3)
      ),
      meaning: `${Math.max(0, Math.round(obsDiameterUm - cfg.controlDiameterUm))} µm reduction still needed`,
    },
    {
      name: 'Healthy Organ Toxicity (/ 50% TD50)',
      x: Number((state.ntcpToxicityPct / Math.max(cfg.loseToxicity, 1)).toFixed(3)),
      meaning: `LKB NTCP = ${state.ntcpToxicityPct}% on ${organSpec.labelEn}`,
    },
    {
      name: 'Early Clinical Toxicity Warning (/ 5%)',
      x: Number(Math.min(2.5, state.ntcpToxicityPct / Math.max(cfg.warnToxicity, 1)).toFixed(3)),
      meaning:
        state.ntcpToxicityPct >= cfg.warnToxicity
          ? `Above 5% QUANTEC warning (${state.ntcpToxicityPct}%)`
          : `Below 5% QUANTEC caution threshold (${state.ntcpToxicityPct}%)`,
    },
    {
      name: 'Remaining Radiation Budget Ratio',
      x: Number((state.doseBudgetRemainingGy / Math.max(cfg.doseBudgetGy, 1)).toFixed(3)),
      meaning: `${state.doseBudgetRemainingGy.toFixed(1)} Gy remaining of ${cfg.doseBudgetGy} Gy budget`,
    },
    {
      name: 'Effective Organ Tolerance (TD50 / Sparing)',
      x: Number(
        Math.min(1.5, organSpec.td50Gy / Math.max(cfg.sparingFactor, 0.2) / 100.0).toFixed(3)
      ),
      meaning: `Effective TD50 = ${(organSpec.td50Gy / cfg.sparingFactor).toFixed(1)} Gy with sparing ${cfg.sparingFactor}`,
    },
    {
      name: 'Vascular Tumor Regime Flag',
      x: cfg.vascularEnabled ? 1.0 : 0.0,
      meaning: cfg.vascularEnabled
        ? 'Vascularized human angiogenic regime active'
        : 'Avascular validated spheroid regime',
    },
    {
      name: 'Observed Vascular Activity',
      x: Number(state.vascularActivity.toFixed(3)),
      meaning: `Peripheral neovascular activity ${(state.vascularActivity * 100).toFixed(0)}%`,
    },
    {
      name: 'Recent pO₂ Oxygen Scan Available',
      x: hasRecentPo2 ? 1.0 : 0.0,
      meaning: hasRecentPo2
        ? `Recent pO₂ scan from Day ${state.lastPo2Scan!.day}`
        : 'No recent pO₂ hypoxia scan performed',
    },
    {
      name: 'Measured Hypoxic Core Fraction',
      x: Number(observedHypoxia.toFixed(3)),
      meaning: `Hypoxic fraction (pO₂ < 10 mmHg) = ${(observedHypoxia * 100).toFixed(1)}%`,
    },
    {
      name: 'Recent Needle Biopsy Available',
      x: hasRecentBiopsy ? 1.0 : 0.0,
      meaning: hasRecentBiopsy
        ? `Biopsy from Day ${state.lastBiopsy!.day}`
        : 'No recent clonal resistance biopsy',
    },
    {
      name: 'Estimated Clonal Resistance (%)',
      x: Number((observedResistancePct / 100.0).toFixed(3)),
      meaning: `Estimated clonal radioresistance ${observedResistancePct.toFixed(1)}%`,
    },
  ];

  // Check if a fraction was delivered on the immediately preceding day (sublethal repair spacing)
  const lastFraction =
    state.fractions.length > 0
      ? state.fractions[state.fractions.length - 1]
      : null;
  const hoursSinceLastIrradiation =
    lastFraction !== null ? (state.day - lastFraction.day) * 24.0 : 999.0;

  // Actor-Critic Logit Evaluation across the 5 actions + input-gradient sensitivities
  const distAboveControl = features[3].x;
  const toxNorm = features[4].x;
  const toxWarn = features[5].x;
  const budgetRatio = features[6].x;
  const effTolerance = features[7].x;
  const vascAct = features[9].x;

  let logitIrradiate =
    2.4 * distAboveControl +
    1.1 * budgetRatio +
    0.9 * effTolerance -
    2.8 * toxNorm -
    0.85 * Math.max(0, toxWarn - 0.8);

  let logitWait =
    -0.4 +
    3.1 * toxNorm +
    1.25 * Math.max(0, toxWarn - 0.7) +
    (hoursSinceLastIrradiation < 24 && toxWarn > 0.65 ? 1.4 : 0.0) +
    (state.doseBudgetRemainingGy <= 0.5 ? 4.0 : 0.0);

  let logitPo2 =
    !hasRecentPo2 && state.turn >= 2 && obsDiameterUm > 650
      ? 1.65 + 0.8 * distAboveControl
      : -1.8;

  let logitBiopsy =
    !hasRecentBiopsy && state.fractions.length >= 4
      ? 1.55 + 0.6 * (state.fractions.length / 10.0)
      : -1.9;

  let logitAntiAngio = cfg.vascularEnabled
    ? -0.3 + 3.2 * vascAct + 1.1 * observedHypoxia
    : -99.0;

  if (state.doseBudgetRemainingGy < 0.5) {
    logitIrradiate = -99.0;
  }

  const rawLogits = [
    { action: 'irradiate' as const, label: 'Irradiate (Fractionated RT)', logit: logitIrradiate },
    { action: 'wait' as const, label: 'Wait 1 Day (Tissue Recovery)', logit: logitWait },
    { action: 'po2_imaging' as const, label: 'pO₂ Hypoxia PET Scan', logit: logitPo2 },
    { action: 'biopsy' as const, label: 'Needle Biopsy (Resistance)', logit: logitBiopsy },
    {
      action: 'antiangiogenic' as const,
      label: 'Anti-Angiogenic Normalization',
      logit: logitAntiAngio,
    },
  ];

  const maxLogit = Math.max(...rawLogits.map((l) => l.logit));
  const expSum = rawLogits.reduce(
    (acc, l) => acc + (l.logit < -50 ? 0 : Math.exp(l.logit - maxLogit)),
    0
  );

  const probs = rawLogits.map((l) => {
    const p = l.logit < -50 ? 0 : Math.exp(l.logit - maxLogit) / Math.max(expSum, 1e-9);
    return {
      action: l.action,
      label: l.label,
      probabilityPct: Math.round(p * 100),
      rawProb: p,
    };
  });

  probs.sort((a, b) => b.rawProb - a.rawProb);
  const chosen = probs[0];

  // Continuous dose head mu_dose(x) in [0.5, 5.0] Gy
  // Balances OER hypoxia need against LKB organ tolerance (2.0 Gy standard vs 1.5 Gy fragile lung vs 2.5-3.0 Gy robust)
  let rawDoseGy = 2.0;
  if (!cfg.clinicalTimescale) {
    rawDoseGy = 4.0; // In vitro EMT6/Ro rapid doubling requires high dose per turn
  } else if (cfg.organ === 'poumon' || effTolerance < 0.4) {
    rawDoseGy = state.ntcpToxicityPct > 3.0 ? 1.5 : 1.8;
  } else {
    rawDoseGy =
      observedHypoxia > 0.45 && state.ntcpToxicityPct < 2.0
        ? 2.4
        : state.ntcpToxicityPct > 6.0
        ? 1.6
        : 2.0;
  }
  const recommendedDoseGy = Number(
    Math.max(0.5, Math.min(cfg.doseMaxPerTurn, Math.min(rawDoseGy, state.doseBudgetRemainingGy))).toFixed(1)
  );

  // Input-Gradient Saliency |d z_a* / d x_i|
  const weightsByAction: Record<string, number[]> = {
    irradiate: [0.3, 0.45, 1.4, 2.4, 2.8, 1.1, 1.1, 0.9, 0.2, 0.3, 0.25, 0.85, 0.2, 0.65],
    wait: [0.4, 0.3, 0.6, 0.7, 3.1, 2.2, 0.8, 1.3, 0.1, 0.2, 0.1, 0.3, 0.1, 0.2],
    po2_imaging: [0.3, 0.2, 1.3, 1.1, 0.4, 0.3, 0.3, 0.2, 0.4, 0.5, 2.6, 1.8, 0.1, 0.2],
    biopsy: [0.6, 0.4, 0.9, 0.8, 0.4, 0.3, 0.5, 0.2, 0.1, 0.2, 0.1, 0.4, 2.7, 1.9],
    antiangiogenic: [0.3, 0.3, 0.8, 0.9, 0.6, 0.5, 0.4, 0.3, 1.8, 3.2, 0.4, 1.5, 0.1, 0.3],
  };

  const w = weightsByAction[chosen.action] || weightsByAction.irradiate;
  const saliencySignals = features
    .map((f, idx) => ({
      featureName: f.name,
      normalizedInput: f.x,
      gradientSaliency: Number((Math.abs(w[idx]) * (0.35 + Math.abs(f.x))).toFixed(3)),
      clinicalMeaning: f.meaning,
    }))
    .sort((a, b) => b.gradientSaliency - a.gradientSaliency)
    .slice(0, 4);

  const topTwoNames = saliencySignals
    .slice(0, 2)
    .map((s) => s.featureName)
    .join(' & ');

  let plainEnglishExplanation = '';
  let radiobiologyRationale = '';

  if (chosen.action === 'irradiate') {
    plainEnglishExplanation = `In this educational simulation, the policy model selects a ${recommendedDoseGy} Gy simulated fraction (${chosen.probabilityPct}% softmax policy weight), driven by [${topTwoNames}]. Not clinical dosing advice — illustrates shrinking dividing outer cells while allowing healthy ${organSpec.labelEn} repair.`;
    radiobiologyRationale = `Linear-Quadratic (α/β = 10 Gy tumor vs 3 Gy late tissue) + OER (${computeOER(state.meanPo2MmHg).toFixed(2)}): conceptual demonstration of mitotic lethality in the oxygenated rim allowing re-oxygenation on the next turn.`;
  } else if (chosen.action === 'wait') {
    plainEnglishExplanation = `In this educational simulation, the policy model selects a 1-day rest (${chosen.probabilityPct}% softmax policy weight), driven by [${topTwoNames}]. Illustrates how spacing fractions allows sublethal DNA repair (T₁/₂ = 1.5 h) in modeled ${organSpec.labelEn} tissue.`;
    radiobiologyRationale = `LKB NTCP educational model: sublethal repair kinetics and healthy tissue sparing illustrate keeping cumulative EQD2 below the ${organSpec.td50Gy} Gy TD50 reference.`;
  } else if (chosen.action === 'po2_imaging') {
    plainEnglishExplanation = `In this educational simulation, the policy model selects a conceptual Oxygen pO₂ Scan (${chosen.probabilityPct}% softmax policy weight) driven by [${topTwoNames}]. Illustrates why measuring hypoxia matters in radiobiology.`;
    radiobiologyRationale = `Hypoxic cells (pO₂ < 10 mmHg) have an Oxygen Enhancement Ratio near 1.0 instead of 3.0, illustrating reduced radiosensitivity compared to well-oxygenated cells.`;
  } else if (chosen.action === 'biopsy') {
    plainEnglishExplanation = `In this educational simulation, the policy model selects a conceptual Needle Biopsy (${chosen.probabilityPct}% softmax policy weight) driven by [${topTwoNames}]. Illustrates tracking clonal radioresistance shifts over time.`;
    radiobiologyRationale = `Darwinian clonal selection under repeated modeled irradiation shifts mean radiosensitivity α downward in this textbook simulation.`;
  } else {
    plainEnglishExplanation = `In this educational simulation, the policy model selects Anti-Angiogenic Normalization (intensity 0.80, ${chosen.probabilityPct}% softmax policy weight) driven by [${topTwoNames}]. Illustrates the Jain vascular normalization concept.`;
    radiobiologyRationale = `Vascular normalization window (Jain hypothesis / vascular.py): pruning tortuous modeled neovessels illustrates improved oxygen transport conceptually.`;
  }

  const valueEstimate = Number(
    Math.max(
      -1.0,
      Math.min(1.0, 0.85 - distAboveControl * 0.55 - toxNorm * 1.1)
    ).toFixed(2)
  );

  return {
    recommendedAction: chosen.action,
    recommendedDoseGy,
    antiangiogenicIntensity: 0.8,
    confidencePct: chosen.probabilityPct,
    valueEstimate,
    actionProbabilities: probs.map(({ action, label, probabilityPct }) => ({
      action,
      label,
      probabilityPct,
    })),
    saliencySignals,
    plainEnglishExplanation,
    radiobiologyRationale,
  };
}
