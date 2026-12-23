export type RegimeId = "baseline" | "cf1_micro_only" | "cf2_full_dexter";

export type ScenarioId =
  | "T1_Orderly_K_Shaped_Digestion"
  | "T2_2028_2029_Credit_Crunch"
  | "T3_Monetization_Escape_Velocity"
  | "T4_Overbuild_Collapse"
  | "T5_Geopolitical_Export_Rate_Shock"
  | "custom";

export type SectorId =
  | "frontier_labs"
  | "neoclouds_developers"
  | "oracle_and_hyperscalers"
  | "chipmakers_oems"
  | "insurers_private_credit_spvs"
  | "banks_bhc"
  | "ratepayers_public";

export type EntityKey =
  | "frontier_labs"
  | "neoclouds_developers"
  | "oracle_and_hyperscalers"
  | "chipmakers_oems"
  | "insurers_private_credit_spvs"
  | "banks_bhc"
  | "ratepayers_public";

export interface SimulationInputParams {
  scenarioId: ScenarioId;
  regime: RegimeId;
  /** Multiplier applied onto the scenario's end-user AI revenue curve (0.40 .. 2.00; 1.0 = exact scenario) */
  revenueMultiplier: number;
  /** Planned 2032 GW pipeline (80 .. 188.4) */
  plannedGw2032: number;
  /** Physical grid & gas-turbine cap (85 .. 125 GW) */
  gridCapGw: number;
  /** GPU economic life in years (4.0 .. 6.0) */
  gpuLife: number;
  /** Real interest rate shock in bps (-75 .. +225) */
  rateShockBps: number;
  /** Bond market closure across 2028-2029 */
  bondMarketsClosed2829: boolean;
  /** Export-control / tariff shock across 2027-2028 */
  exportShock: boolean;
  /** Anthropic Nov 2026 IPO cash mode */
  anthropicIpoMode: "pre_ipo" | "post_ipo_fixed" | "post_ipo_scaled";
  /** Internal hyperscaler lift in 2028 ($B) */
  internalLift2028: number;
}

export interface ScenarioPreset {
  id: Exclude<ScenarioId, "custom">;
  shortLabel: string;
  label: string;
  probPct: number;
  summary: string;
  plannedGw2032: number;
  revPath: Record<number, number>;
  internalLift2028: number;
  bondMarketsClosed2829: boolean;
  exportShock: boolean;
  gpuLife: number;
  rateShockBps: number;
  gridCapGw: number;
}

export interface YearlyFrame {
  year: number;
  activeRegime: RegimeId;
  realizedAddGw: number;
  cumGw: number;
  activeGw: number;
  revUsdB: number;
  fCashRevUsdB: number;
  fEconActiveUsdB: number;
  econCoverage: number;
  spvSpreadBps: number;
  igSpreadBps: number;
  phiDilCubic: number;
  hY: number;
  anthCashEoyUsdB: number;
  readonly anthCashStartUsdB: number;
  readonly escrowRetentionRatio: number;
  avgoLiqEoyUsdB: number;
  nvdaLiqEoyUsdB: number;
  orclCashEoyUsdB: number;
  neocloudCashEoyUsdB: number;
  insurerCashEoyUsdB: number;
  orclIcr: number;
  orclRevolverFrozen: boolean;
  crwvProjDscr: number;
  crwvDdtl45ResizeUsdB: number;
  avgoHStar: number;
  nvdaHStar: number;
  metaHStar: number;
  naicC1Mult: number;
  insDrainUsdB: number;
  df1EscrowLossUsdB: number;
  bullwhipStrandedUsdB: number;
  yearDistressInjectionsUsdB: number;
  yearLossesUsdB: number;
  sectorStress: Record<SectorId, number>; // 0.0 (calm) .. 1.0 (acute failure)
  sectorAnnualLoss: Record<SectorId, number>;
  sectorAnnualInjection: Record<SectorId, number>;
  sectorCashEoy: Record<SectorId, number>;
  arcFlows: ArcFlowTelemetry[];
  dominoEvents: string[];
}

export interface ArcFlowTelemetry {
  id: string;
  from: SectorId;
  to: SectorId;
  label: string;
  amountUsdB: number;
  /** 0.0 = healthy flow, 1.0 = distressed/defaulted obligation */
  stress: number;
  /** True when the obligation carries a guarantee/stacking arc relieved by Dexter */
  isGuaranteeArc: boolean;
  /** Filing anchor tag */
  filingAnchor: string;
}

export interface SimulationResult {
  regime: RegimeId;
  scenarioId: ScenarioId;
  sigmaStack: number;
  plannedGw2032: number;
  realizedGw2032: number;
  gridCapGw: number;
  peakHY: number;
  h2027: number;
  h2028: number;
  h2029: number;
  h2030: number;
  avgoFy28HStar: number;
  nvdaPostFy29HStar: number;
  metaMinHStar: number;
  avgoRealizedBreach: boolean;
  nvdaRealizedBreach: boolean;
  peakInsurerDrainUsdB: number;
  peakNaicC1Mult: number;
  orclRevolverEverFrozen: boolean;
  crwvDdtl45Resized: boolean;
  crwvDdtl45ResizeUsdB: number;
  cumDf1EscrowLossUsdB: number;
  cumBullwhipStrandedUsdB: number;
  totalLossesUsdB: number;
  totalInjectionsUsdB: number;
  sectorLossesUsdB: Record<SectorId, number>;
  sectorInjectionsUsdB: Record<SectorId, number>;
  endingSectorCash2032UsdB: Record<SectorId, number>;
  yearlyTrace: YearlyFrame[];
  ownershipKs3FixC: {
    sIGwPct: number;
    sIMegaPct: number;
    sISub100Pct: number;
    sIEpcPct: number;
  };
}

export interface ThreeRegimeComparison {
  baseline: SimulationResult;
  cf1: SimulationResult;
  cf2: SimulationResult;
  computeMs: number;
}

export interface FilingXRayEntry {
  sectorId: SectorId;
  title: string;
  subtitle: string;
  keyEntities: string[];
  headlineMetricLabel: string;
  headlineMetricValue: string;
  filings: Array<{
    issuer: string;
    filing: string;
    fact: string;
    triggerDate: string;
  }>;
  mechanismPlainEnglish: string;
  dexterImpactPlainEnglish: string;
}

export interface WatchlistEvent2027 {
  id: string;
  dateIso: string;
  dateDisplay: string;
  title: string;
  issuerOrLaw: string;
  exactFilingAnchor: string;
  quantitativeThreshold: string;
  regimeSignal: string;
  sectorId: SectorId;
}

export interface MonteCarloSummary {
  nPaths: number;
  seed: number;
  regimes: Record<
    RegimeId,
    {
      realizedGw: { p10: number; p50: number; p90: number; mean: number };
      lossesUsdB: { p10: number; p50: number; p90: number; mean: number };
      injectionsUsdB: { p10: number; p50: number; p90: number; mean: number };
      insurerDrainUsdB: { p10: number; p50: number; p90: number; mean: number };
      avgoBreachPct: number;
      nvdaBreachPct: number;
      orclFreezePct: number;
      crwvResizePct: number;
      naicCliffPct: number;
    }
  >;
  cf1WorsensPct: number;
  cf2ReducesPct: number;
  cf2MeanSavingsUsdB: number;
  cf2MedianSavingsUsdB: number;
  cf2TailP10SavingsUsdB: number;
}
