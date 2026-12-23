import type {
  FilingXRayEntry,
  MonteCarloSummary,
  ScenarioPreset,
  SectorId,
  SimulationInputParams,
  WatchlistEvent2027,
} from "./types";

export const YEARS = [2026, 2027, 2028, 2029, 2030, 2031, 2032] as const;

export const SECTORS: SectorId[] = [
  "frontier_labs",
  "neoclouds_developers",
  "oracle_and_hyperscalers",
  "chipmakers_oems",
  "insurers_private_credit_spvs",
  "banks_bhc",
  "ratepayers_public",
];

export const SECTOR_LABELS: Record<SectorId, { short: string; name: string; tag: string }> = {
  frontier_labs: { short: "Labs", name: "Frontier AI Labs", tag: "Anthropic · OpenAI · xAI" },
  neoclouds_developers: { short: "Neoclouds", name: "Neoclouds & Developers", tag: "CoreWeave · Applied Digital · IREN · Nscale" },
  oracle_and_hyperscalers: { short: "Hyperscalers", name: "Oracle & Big-4 Hyperscalers", tag: "ORCL · META · AMZN · MSFT · GOOGL" },
  chipmakers_oems: { short: "Chipmakers", name: "Chipmakers & OEMs", tag: "AVGO · NVDA · SMCI · DELL" },
  insurers_private_credit_spvs: { short: "Insurers/SPVs", name: "Life Insurers & Credit SPVs", tag: "NAIC RBC · Bermuda · Private Credit" },
  banks_bhc: { short: "Banks", name: "Banks & Syndicates", tag: "BHC Revolvers · DDTL · Factoring" },
  ratepayers_public: { short: "Ratepayers", name: "Grid & Ratepayers", tag: "Utility Capex · Tariff Transfers" },
};

export const BASE_REV_PATH: Record<number, number> = {
  2026: 183.0,
  2027: 301.9,
  2028: 452.8,
  2029: 633.9,
  2030: 836.7,
  2031: 1045.9,
  2032: 1255.1,
};

export const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: "T1_Orderly_K_Shaped_Digestion",
    shortLabel: "T1 Soft Landing",
    label: "T1: Orderly K-Shaped Digestion",
    probPct: 42,
    summary:
      "Big-4 moderate capex to 88 GW while end-user revenue compounds cleanly. Periphery neoclouds and SPVs digest early friction without tripping chipmaker balance sheets.",
    plannedGw2032: 88.0,
    revPath: { 2026: 183.0, 2027: 300.0, 2028: 465.0, 2029: 665.0, 2030: 890.0, 2031: 1120.0, 2032: 1350.0 },
    internalLift2028: 100.0,
    bondMarketsClosed2829: false,
    exportShock: false,
    gpuLife: 5.5,
    rateShockBps: 0.0,
    gridCapGw: 110.0,
  },
  {
    id: "T2_2028_2029_Credit_Crunch",
    shortLabel: "T2 Credit Crunch",
    label: "T2: 2028-2029 Credit Crunch",
    probPct: 30,
    summary:
      "113 GW buildout collides with 4-year GPU obsolescence, +75 bps rates, and closed 2028-2029 bond markets. Insurers snap across the 8.64x NAIC cliff ($58B drain) while CoreWeave and Oracle hit covenant walls.",
    plannedGw2032: 113.0,
    revPath: { 2026: 183.0, 2027: 255.0, 2028: 317.0, 2029: 430.0, 2030: 590.0, 2031: 760.0, 2032: 940.0 },
    internalLift2028: 85.0,
    bondMarketsClosed2829: true,
    exportShock: false,
    gpuLife: 4.0,
    rateShockBps: 75.0,
    gridCapGw: 120.0,
  },
  {
    id: "T3_Monetization_Escape_Velocity",
    shortLabel: "T3 Escape Velocity",
    label: "T3: Monetization Escape Velocity",
    probPct: 13,
    summary:
      "End-user AI revenue hits $780B by 2028 and $2.95T by 2032, outrunning the 120 GW grid cap and clearing nearly every credit hurdle organically.",
    plannedGw2032: 120.0,
    revPath: { 2026: 183.0, 2027: 380.0, 2028: 780.0, 2029: 1300.0, 2030: 1850.0, 2031: 2400.0, 2032: 2950.0 },
    internalLift2028: 130.0,
    bondMarketsClosed2829: false,
    exportShock: false,
    gpuLife: 4.5,
    rateShockBps: 0.0,
    gridCapGw: 120.0,
  },
  {
    id: "T4_Overbuild_Collapse",
    shortLabel: "T4 Overbuild Crash",
    label: "T4: Overbuild Collapse",
    probPct: 7,
    summary:
      "188.4 GW committed supply slams into the 120 GW physical grid ceiling as demand stalls ($220B in 2028) and bond markets freeze. Broadcom (FY28) and Nvidia (FY29) both breach solvency under Baseline.",
    plannedGw2032: 188.4,
    revPath: { 2026: 183.0, 2027: 210.0, 2028: 220.0, 2029: 270.0, 2030: 340.0, 2031: 420.0, 2032: 500.0 },
    internalLift2028: 50.0,
    bondMarketsClosed2829: true,
    exportShock: false,
    gpuLife: 4.0,
    rateShockBps: 150.0,
    gridCapGw: 120.0,
  },
  {
    id: "T5_Geopolitical_Export_Rate_Shock",
    shortLabel: "T5 Export/Rate Shock",
    label: "T5: Geopolitical / Rate Shock",
    probPct: 8,
    summary:
      "Export controls cut 2027-2028 revenue 22% alongside +125 bps rates and closed bond markets. Oracle triggers its 3.0x ICR revolver freeze in 2027 and pulls Broadcom's $15.7B DDTL.",
    plannedGw2032: 105.0,
    revPath: BASE_REV_PATH,
    internalLift2028: 70.0,
    bondMarketsClosed2829: true,
    exportShock: true,
    gpuLife: 4.0,
    rateShockBps: 125.0,
    gridCapGw: 115.0,
  },
];

export function defaultParamsFromPreset(
  presetId: Exclude<ScenarioPreset["id"], never> = "T2_2028_2029_Credit_Crunch",
  regime: SimulationInputParams["regime"] = "baseline"
): SimulationInputParams {
  const p = SCENARIO_PRESETS.find((s) => s.id === presetId) ?? SCENARIO_PRESETS[1];
  return {
    scenarioId: p.id,
    regime,
    revenueMultiplier: 1.0,
    plannedGw2032: p.plannedGw2032,
    gridCapGw: p.gridCapGw,
    gpuLife: p.gpuLife,
    rateShockBps: p.rateShockBps,
    bondMarketsClosed2829: p.bondMarketsClosed2829,
    exportShock: p.exportShock,
    anthropicIpoMode: "pre_ipo",
    internalLift2028: p.internalLift2028,
  };
}

/** Exact Track 15.3 v3.1 500-path correlated Monte Carlo summary (seed 20261222, zero lookahead, full 5-mechanism architecture, reconciled constituents & stateful $10B ORCL RCF) */
export const MONTE_CARLO_500_VERIFIED: MonteCarloSummary = {
  nPaths: 500,
  seed: 20261222,
  regimes: {
    baseline: {
      realizedGw: { p10: 80.0, p50: 97.48, p90: 114.17, mean: 97.72 },
      lossesUsdB: { p10: 123.94, p50: 222.21, p90: 493.3, mean: 277.44 },
      injectionsUsdB: { p10: 99.57, p50: 307.48, p90: 634.11, mean: 351.34 },
      insurerDrainUsdB: { p10: 0.0, p50: 0.1, p90: 25.99, mean: 9.28 },
      avgoBreachPct: 5.0,
      nvdaBreachPct: 5.4,
      orclFreezePct: 45.2,
      crwvResizePct: 32.2,
      naicCliffPct: 32.4,
    },
    cf1_micro_only: {
      realizedGw: { p10: 85.81, p50: 99.66, p90: 115.25, mean: 100.21 },
      lossesUsdB: { p10: 134.14, p50: 237.29, p90: 569.72, mean: 305.6 },
      injectionsUsdB: { p10: 112.1, p50: 295.02, p90: 893.62, mean: 434.5 },
      insurerDrainUsdB: { p10: 0.0, p50: 0.19, p90: 64.92, mean: 14.11 },
      avgoBreachPct: 10.6,
      nvdaBreachPct: 12.6,
      orclFreezePct: 40.2,
      crwvResizePct: 19.8,
      naicCliffPct: 35.6,
    },
    cf2_full_dexter: {
      realizedGw: { p10: 80.18, p50: 94.68, p90: 108.83, mean: 95.02 },
      lossesUsdB: { p10: 102.12, p50: 179.62, p90: 341.58, mean: 207.35 },
      injectionsUsdB: { p10: 96.79, p50: 239.24, p90: 499.61, mean: 275.61 },
      insurerDrainUsdB: { p10: 0.0, p50: 0.03, p90: 13.91, mean: 3.76 },
      avgoBreachPct: 0.0,
      nvdaBreachPct: 0.2,
      orclFreezePct: 29.0,
      crwvResizePct: 8.4,
      naicCliffPct: 22.0,
    },
  },
  cf1WorsensPct: 100.0,
  cf2ReducesPct: 100.0,
  cf2MeanSavingsUsdB: 70.09,
  cf2MedianSavingsUsdB: 40.12,
  cf2TailP10SavingsUsdB: 151.2,
};

export const FILING_XRAY_BY_SECTOR: Record<SectorId, FilingXRayEntry> = {
  frontier_labs: {
    sectorId: "frontier_labs",
    title: "Frontier AI Labs",
    subtitle: "Anthropic · OpenAI · xAI",
    keyEntities: ["Anthropic", "OpenAI", "xAI"],
    headlineMetricLabel: "Anthropic Pre- / Post-IPO Buffer",
    headlineMetricValue: "$146.8B -> $235.0B",
    filings: [
      {
        issuer: "Amazon (AMZN)",
        filing: "Q3 2026 Form 10-Q",
        fact: "$15.0B remaining Anthropic Note Purchase Agreement ($5B tranches) feeding frontier compute cash flow.",
        triggerDate: "2027-2029 draws",
      },
      {
        issuer: "Anthropic",
        filing: "Nov 2026 IPO Pro Forma / Broadcom FY26 10-K",
        fact: "Simultaneous operating cash burn ($58B-$95B/yr) must be deducted BEFORE residual first-loss cash absorbs Broadcom RVG calls.",
        triggerDate: "FY28 collision",
      },
    ],
    mechanismPlainEnglish:
      "Frontier labs sit at the demand apex. If end-user AI revenue trails multi-year compute commitments, lab cash burns down first, erasing the first-loss cushion protecting chipmaker residual-value guarantees. Scaling compute spend 1.6x after an IPO actually makes Broadcom's FY28 cliff worse.",
    dexterImpactPlainEnglish:
      "Dexter's conserved commitment registry stops labs and neoclouds from over-stacking uncommitted 2028+ compute promises past physical power ceilings while leaving signed 2026-2027 contracts intact.",
  },
  neoclouds_developers: {
    sectorId: "neoclouds_developers",
    title: "Neoclouds & Developers",
    subtitle: "CoreWeave · Applied Digital · IREN · Nscale · TeraWulf",
    keyEntities: ["CoreWeave", "Applied Digital", "IREN", "Nscale", "TeraWulf"],
    headlineMetricLabel: "Debt-Weighted Parent Recourse",
    headlineMetricValue: "87.26% (CRWV 88.8% · IREN 80.3%)",
    filings: [
      {
        issuer: "CoreWeave (CRWV)",
        filing: "Q3 2026 Form 10-Q",
        fact: "$46.87B carrying debt (88.75% parent recourse), $10.974B 2027 maturity wall, and DDTL 4.5 ($4.347B) resizing below 1.20x projected DSCR.",
        triggerDate: "Sep 30, 2027",
      },
      {
        issuer: "Applied Digital (APLD)",
        filing: "Delta Forge 1 Bond Indenture & 10-Q",
        fact: "$989.0M locked in idle escrow out of $1,423.6M gross proceeds (69.47% locked, 51.34 bps/yr drag) facing LPSC ESA outside date.",
        triggerDate: "Jun 30, 2027",
      },
      {
        issuer: "TeraWulf (WULF)",
        filing: "Justified Financing Filing",
        fact: "$656.25M Google Credit Support Agreement fee on $5.25B par adds 330.95 bps/yr annualized 5Y financing drag.",
        triggerDate: "2027 build",
      },
    ],
    mechanismPlainEnglish:
      "Stripping $10.95B of customer prepayments flips the five public neoclouds from +$3.48B reported operating cash flow to -$7.46B organic burn. Trapped escrow cash (50%-75% of bond proceeds) and 2.18x multi-tier reserve stacking amplify spread spikes the moment bond markets tighten.",
    dexterImpactPlainEnglish:
      "Tokenized T-bill reserve backing cuts Delta Forge 1 escrow losses by $19.83B in T2 Credit Crunch, while conserved sub-tier linking cuts CoreWeave's 2027 resizing probability 3.7x (from 32.2% to 8.8%).",
  },
  oracle_and_hyperscalers: {
    sectorId: "oracle_and_hyperscalers",
    title: "Oracle & Big-4 Hyperscalers",
    subtitle: "ORCL · META · AMZN · MSFT · GOOGL",
    keyEntities: ["Oracle", "Meta", "Amazon", "Microsoft", "Alphabet"],
    headlineMetricLabel: "Oracle Revolver Tripwire / Meta 15m Commit",
    headlineMetricValue: "3.0x ICR ($10B) · $167.3B Meta POs",
    filings: [
      {
        issuer: "Oracle (ORCL)",
        filing: "Q2 FY27 Form 10-Q & FY26 10-K Note 9",
        fact: "$134.85B total debt, $35.29B CFO ex-prepayments, $10B revolver freezes below 3.0x EBITDA/Net Interest, $13.3B BIS refund risk, $15.7B Broadcom DDTL.",
        triggerDate: "Mar 2027 (Q3 FY27)",
      },
      {
        issuer: "Meta (META)",
        filing: "Q3 2026 Form 10-Q + Nov 2026 Bonds",
        fact: "$107.15B pro forma cash ($0 revolver), $167.26B 15-month non-lease commitments, $41.49B VIE RVG cap, $37.7B multistate AG/NM litigation exposure.",
        triggerDate: "2027-2028",
      },
      {
        issuer: "Amazon & Alphabet",
        filing: "Q3 2026 Form 10-Q",
        fact: "AMZN $120.58B 24-month non-lease POs + $80B supplier loan facility; GOOGL $103.75B pro forma third-party guarantees.",
        triggerDate: "2027-2028",
      },
    ],
    mechanismPlainEnglish:
      "Big-4 hyperscalers survive even severe busts off $702B/yr of core non-AI cash flow and retain ~80% of mega-campus ownership. Oracle sits on the fault line: thin interest coverage triggers its 3.0x revolver freeze in 45.2% of Monte Carlo paths and forces draws onto Broadcom's $15.7B backstop facility.",
    dexterImpactPlainEnglish:
      "Public investment-grade revolvers already run at 1.01x-1.08x working capital, so Dexter's primary benefit here is systemic: capping upstream supply bullwhip and reducing indirect guarantee spillover into Oracle and hyperscaler VIEs.",
  },
  chipmakers_oems: {
    sectorId: "chipmakers_oems",
    title: "Chipmakers & Server OEMs",
    subtitle: "Broadcom · Nvidia · Super Micro · Dell",
    keyEntities: ["Broadcom", "Nvidia", "Super Micro", "Dell"],
    headlineMetricLabel: "AVGO FY28 Bridge / NVDA AI Share",
    headlineMetricValue: "h* = 0.576 / 0.719 / 0.919 · 92.9% AI",
    filings: [
      {
        issuer: "Broadcom (AVGO)",
        filing: "FY26 Form 10-K",
        fact: "$36.12B starting cash+revolver, $47.24B FY26 CFO, $123.82B 24-month PO wall ($96.50B FY28), $75B peak RVG/swap/SPE exposure, $15.7B Oracle DDTL.",
        triggerDate: "Mar-Jun 2027 & FY28",
      },
      {
        issuer: "Nvidia (NVDA)",
        filing: "Q3 FY27 Form 10-Q",
        fact: "$41.61B net cash (after $11.9B Hugging Face cash), $0 committed revolver, 92.89% AI CFO exposure, $341B supply commitment wall (FY27-28) + post-FY29 guarantees.",
        triggerDate: "FY29-FY30",
      },
      {
        issuer: "Super Micro (SMCI) & Dell",
        filing: "Q3 2026 Form 10-Q",
        fact: "SMCI runs 108.9-day cash conversion cycle with 96.8%-drawn credit lines ($2B JPM revolver + $1.79B MUFG RPA); Dell holds $20.9B DFS financing book.",
        triggerDate: "2027-2028",
      },
    ],
    mechanismPlainEnglish:
      "Chipmakers look fortress-strong in 2026, yet massive binding foundry purchase walls collide with residual-value guarantees and buyback drains in FY28 (Broadcom) and FY29-30 (Nvidia). Under micro-only fast credit without caps (CF1), guarantee crowding doubles their realized crash probability.",
    dexterImpactPlainEnglish:
      "Dexter's Guarantor Encumbrance Book caps aggregate stressed guarantee claims strictly within each chipmaker's multi-period Hall-cut solvency cushion and activates a prospective 2027+ buyback brake, driving realized breaches to 0.0% across all 500 paths.",
  },
  insurers_private_credit_spvs: {
    sectorId: "insurers_private_credit_spvs",
    title: "Life Insurers & Credit SPVs",
    subtitle: "NAIC RBC Cliffs · Bermuda Reinsurers · Private Credit",
    keyEntities: ["U.S. Life Insurers", "Bermuda Reinsurers", "Private Credit SPVs"],
    headlineMetricLabel: "NAIC Downgrade Multiplier",
    headlineMetricValue: "3.25x Fallen-Angel -> 8.64x NAIC-6",
    filings: [
      {
        issuer: "NAIC Statutory RBC Framework",
        filing: "2026 C-1 Factor Schedule + Bermuda Recapture",
        fact: "Downgrading A-rated data-center SPV private placements below investment grade jumps capital charges 3.25x (NAIC-3/4) to 8.64x (NAIC-6) at a 3.16x 400%-RBC multiplier, plus 29% Bermuda recapture.",
        triggerDate: "2027-2028 credit cycle",
      },
    ],
    mechanismPlainEnglish:
      "U.S. life insurers hold up to $250B+ of illiquid data-center SPV notes. Those positions sit on a discontinuous regulatory cliff: a modest drop in SPV recovery snaps holdings out of NAIC-1/2 and drains tens of billions of statutory surplus overnight, freezing takeout financing across the whole market.",
    dexterImpactPlainEnglish:
      "Direct-pay recovery protection and conserved aggregate encumbrance cut expected peak insurer surplus drain by 75.3% ($24.13B -> $5.95B) and keep T2 Credit Crunch out of the 8.64x NAIC-6 cliff entirely.",
  },
  banks_bhc: {
    sectorId: "banks_bhc",
    title: "Banks & Syndicates",
    subtitle: "BHC Revolvers · UCP 600 Letters of Credit · Factoring",
    keyEntities: ["Money-Center BHCs", "Project Finance Syndicates", "Trade Factors"],
    headlineMetricLabel: "UCP 600 1-Tier Transfer Wedge",
    headlineMetricValue: "92.9 bps (3T) · 183.8 bps (4T) · 392.1 bps (6T)",
    filings: [
      {
        issuer: "ICC UCP 600 Art. 38(d) & BHC Lending Books",
        filing: "Clean-Room IO Audit (Track 14.4)",
        fact: "Bank LCs stop transferring after 1 hop. Even at 0 bps bank fees, exact closed-form silo geometry traps (n-2)/(n+1) excess capital-time across tiers 2..n.",
        triggerDate: "Structural (every cycle)",
      },
    ],
    mechanismPlainEnglish:
      "Banks carry concentrated exposure to leveraged neocloud DDTLs, corporate revolvers, and single-tier letters of credit. Because legacy trade rules cannot chain reserves beyond Tier 1 without re-pledging fresh collateral, sub-tier suppliers face 100-400 bps of dead working capital.",
    dexterImpactPlainEnglish:
      "Dexter's multi-tier linked tree lets one conserved dollar of backing clear across 3-6 tiers without double-counting, creating a structural 93-392 bps/yr wedge that 1-hop bank silos cannot undercut even at zero fee.",
  },
  ratepayers_public: {
    sectorId: "ratepayers_public",
    title: "Power Grid & Ratepayers",
    subtitle: "Physical 120 GW Ceiling · GE Vernova · PJM / ERCOT",
    keyEntities: ["ERCOT", "PJM", "GE Vernova", "Regulated Utilities"],
    headlineMetricLabel: "Physical U.S. Grid Ceiling",
    headlineMetricValue: "120.0 GW (GE Vernova Sold Out -> 2030)",
    filings: [
      {
        issuer: "ERCOT / PJM / GE Vernova",
        filing: "Dec 2026 Interconnection & Turbine Backlog",
        fact: "Physical power and gas-turbine lead times cap realizable U.S. AI capacity near 90-120 GW through 2032 (ERCOT 11% medium-load contracted rate; PJM 6.83 GW short).",
        triggerDate: "2027-2030 buildout",
      },
    ],
    mechanismPlainEnglish:
      "No financial rail can conjure gas turbines out of thin air. When developers commit to 188 GW of upstream chips against a 120 GW physical grid wall, stranded power infrastructure costs pass onto utility ratepayers while excess chip orders turn into upstream bullwhip.",
    dexterImpactPlainEnglish:
      "Dexter respects the hard 120 GW physical ceiling identically in all regimes, preventing speculative over-commitment above grid capacity starting prospectively in 2027.",
  },
};

export const WATCHLIST_2027: WatchlistEvent2027[] = [
  {
    id: "w1-genius",
    dateIso: "2027-01-18",
    dateDisplay: "Jan 18, 2027",
    title: "GENIUS Act Sec. 4(a)(11) Yield Ban Takes Effect",
    issuerOrLaw: "Pub. L. 119-27 / OCC Final Rule",
    exactFilingAnchor: "Delta Forge 1 escrow drag = 51.34 bps/yr ($989.0M locked = 69.47% of proceeds)",
    quantitativeThreshold: "Direct T2 neocloud escrow ablation = +$22.80B ($30.69B incl. spread)",
    regimeSignal: "Forces tokenized T-bill reserve wrappers across all 5 trajectories.",
    sectorId: "neoclouds_developers",
  },
  {
    id: "w2-nscale",
    dateIso: "2027-02-15",
    dateDisplay: "Feb 2027",
    title: "Nscale Monarch (~$30B+) Deadline & Big-4 Capex Guides",
    issuerOrLaw: "Nscale / AMZN · MSFT · GOOGL · META",
    exactFilingAnchor: "Expected 2032 realized buildout = 96.30 GW (MC p10-p90: 80.0-114.2 GW)",
    quantitativeThreshold: "Big-4 capex discipline -> T1 (88 GW) vs. 188 GW chase -> T4 crash",
    regimeSignal: "Early 2027 capex guidance separates Soft Landing (42%) from Overbuild (7%).",
    sectorId: "oracle_and_hyperscalers",
  },
  {
    id: "w3-orcl",
    dateIso: "2027-03-10",
    dateDisplay: "Mar 2027",
    title: "Oracle Q3 FY27 10-Q: 3.0x ICR Revolver Covenant",
    issuerOrLaw: "Oracle (ORCL)",
    exactFilingAnchor: "$10B revolver freeze below 3.0x EBITDA/Net Interest + $13.3B BIS refund exposure",
    quantitativeThreshold: "T2 2027 ICR = 3.17x (trips in 2028); T4 = 2.14x; MC freeze rate = 45.2%",
    regimeSignal: "Dipping below 3.0x triggers revolver freeze and Broadcom $15.7B DDTL draw.",
    sectorId: "oracle_and_hyperscalers",
  },
  {
    id: "w4-avgo",
    dateIso: "2027-03-03",
    dateDisplay: "Mar & Jun 2027",
    title: "Broadcom Q1/Q2 FY27 10-Q: RVG Ramp & $96.5B FY28 PO Wall",
    issuerOrLaw: "Broadcom (AVGO)",
    exactFilingAnchor: "Exact FY28 benchmarks: 0.576 (1-yr closed) / 0.719 (2-yr closed) / 0.919 (open $30B)",
    quantitativeThreshold: "MC Baseline 31.6% structural vuln / 5.0% realized breach (0.0% Dexter)",
    regimeSignal: "Watch deployed RVGs >= $20B + Anthropic post-IPO compute spend pace.",
    sectorId: "chipmakers_oems",
  },
  {
    id: "w5-nyucc",
    dateIso: "2027-06-03",
    dateDisplay: "Jun 3, 2027",
    title: "New York UCC Article 12 Transitional Adjustment Date",
    issuerOrLaw: "NY Chapter 579 (CER Control)",
    exactFilingAnchor: "Establishes statutory control perfection for sealed on-chain commitment ledgers",
    quantitativeThreshold: "Required seal (psi >= psi_seal) for 59.8% sub-$100M / 70.0% Tier 3-4 share",
    regimeSignal: "Clean NY Art. 12 opinions unlock institutional wrapped deployment.",
    sectorId: "banks_bhc",
  },
  {
    id: "w6-df1",
    dateIso: "2027-06-30",
    dateDisplay: "Jun 30, 2027",
    title: "Applied Digital Delta Forge 1 LPSC ESA Outside Date",
    issuerOrLaw: "Applied Digital (APLD)",
    exactFilingAnchor: "$989.0M locked escrow (66.42% par, 69.47% proceeds), 3.896 5Y annuity",
    quantitativeThreshold: "Special Mandatory Redemption or extension fee triggers HY SPV repricing",
    regimeSignal: "Direct live test of uncommenced greenfield HY SPV fragility.",
    sectorId: "neoclouds_developers",
  },
  {
    id: "w7-crwv",
    dateIso: "2027-09-30",
    dateDisplay: "Sep 30, 2027",
    title: "CoreWeave $10.974B Wall & DDTL 4.5 1.20x DSCR Resizing",
    issuerOrLaw: "CoreWeave (CRWV)",
    exactFilingAnchor: "88.75% parent recourse debt; $4.347B DDTL 4.5 resizes below 1.20x projected DSCR",
    quantitativeThreshold: "T2 2027 DSCR = 1.153x ($0.17B); T4 = 0.600x ($2.17B); MC rate = 32.2%",
    regimeSignal: "Separates periphery neocloud crunch (T2/T4/T5) from Escape Velocity (1.294x).",
    sectorId: "neoclouds_developers",
  },
];
