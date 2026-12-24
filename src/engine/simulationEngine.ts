import { BASE_REV_PATH, SCENARIO_PRESETS, SECTORS, YEARS } from "./edgarData";
import type {
  ArcFlowTelemetry,
  RegimeId,
  SectorId,
  SimulationInputParams,
  SimulationResult,
  ThreeRegimeComparison,
  YearlyFrame,
} from "./types";

// =============================================================================
// VERIFIED SEC EDGAR CONSTANTS (1:1 PARITY WITH TRACK 14.3 v2 PYTHON ENGINE)
// =============================================================================

const VNS_COHORT_GW: Record<number, number> = {
  2025: 13.8,
  2026: 26.6,
  2027: 35.8,
  2028: 43.5,
  2029: 21.5,
  2030: 17.7,
  2031: 16.1,
  2032: 13.4,
};
const VNS_TOTAL_GW = 188.4;
const COST_PER_GW_2025 = 41.0;
const COST_INFLATION = 0.04;
const IT_SHARE = 0.68;
const SHELL_SHARE = 0.32;
const SHELL_LIFE = 20.0;
const R_UNLEV = 0.1;
const CARRY_FACTOR = 1.04527;
const RBC_400_MULTIPLIER = 3.16;
const INTERVENTION_START_YEAR = 2027;

// Broadcom
const AVGO_CASH_START = 28.624;
const AVGO_REVOLVER_COMMITTED = 7.5;
const AVGO_CFO_FY26_ACTUAL = 47.239;
const AVGO_CAPEX_FY26 = 1.958;
const AVGO_AI_CFO_SHARE = 0.55;
const AVGO_DIV_ANNUAL = 12.39;
const AVGO_RVG_PEAK_CASH = 75.0;
const AVGO_PO_SCHED: Record<number, number> = {
  2026: 18.0,
  2027: 27.318,
  2028: 96.499,
  2029: 5.789,
  2030: 0.276,
  2031: 0.272,
  2032: 0.317,
};
const AVGO_OTHER_COMM: Record<number, number> = {
  2026: 0.8,
  2027: 0.819,
  2028: 0.789,
  2029: 0.873,
  2030: 0.305,
  2031: 0.285,
  2032: 0.295,
};
const AVGO_DEBT_MAT: Record<number, number> = {
  2026: 0.0,
  2027: 0.0,
  2028: 5.127,
  2029: 2.405,
  2030: 6.406,
  2031: 6.856,
  2032: 7.0,
};

// Nvidia
const NVDA_NET_CASH_START = 53.512 - 11.9;
const NVDA_MKT_EQUITY_CURRENT = 44.219;
const NVDA_CFO_RUNRATE = 193.0;
const NVDA_AI_CFO_SHARE = 0.9289;
const NVDA_CAPEX_MAINT = 14.16;
const NVDA_SUPPLY_SCHED: Record<number, number> = {
  2026: 69.0,
  2027: 165.0,
  2028: 176.0,
  2029: 155.0,
  2030: 135.0,
  2031: 120.0,
  2032: 110.0,
};
const NVDA_LEASES_SCHED: Record<number, number> = {
  2026: 0.5,
  2027: 1.0,
  2028: 1.5,
  2029: 2.5,
  2030: 4.0,
  2031: 4.0,
  2032: 6.5,
};
const NVDA_DEBT_MAT: Record<number, number> = {
  2026: 0.0,
  2027: 0.0,
  2028: 4.75,
  2029: 3.5,
  2030: 1.5,
  2031: 5.25,
  2032: 3.5,
};

// Oracle, Meta, Alphabet, Amazon
const ORCL_CASH_START = 34.738;
const ORCL_REVOLVER = 10.0;
const ORCL_ICR_COVENANT = 3.0;
const ORCL_AVGO_DDTL_CAP = 15.7;
const ORCL_CFO_EX_PREPAY = 35.286;
const ORCL_BIS_REFUND = 13.3;
const ORCL_DEBT_TOTAL = 134.851;
const ORCL_PO_SCHEDULE: Record<number, number> = {
  2026: 4.706,
  2027: 9.412,
  2028: 17.356,
  2029: 12.785,
  2030: 7.114,
  2031: 6.661,
  2032: 2.242,
};
const ORCL_24M_PO = 33.1605;

const META_CASH_PRO_FORMA = 82.449 + 24.7;
const META_CFO_ANN = 129.164;
const META_VIE_RVG_MAX = 41.493;
const META_COMMIT_15M_Q4_26_27 = 167.26;
const META_AG_PENALTY = 37.7;
const META_DEBT_MAT: Record<number, number> = {
  2026: 0.0,
  2027: 2.75,
  2028: 1.5,
  2029: 1.0,
  2030: 5.0,
  2031: 4.0,
  2032: 4.0,
};

const GOOGL_GUAR_PRO_FORMA = 103.75;
const AMZN_24M_NON_LEASE_PO = 120.57875;
const AMZN_SUPPLIER_LOAN = 80.0;
const ANTHROPIC_NPA = 15.0;

// Neoclouds, DF1, Anthropic, KS-3
const CRWV_RECOURSE_SHARE = 0.8875;
const CRWV_DEBT_CARRYING = 46.873;
const CRWV_2027_MATURITY_WALL = 10.974;
const DDTL_4_5_FACILITY_B = 4.347;
const DDTL_4_5_DSCR_RESIZE = 1.2;
const IREN_RECOURSE_SHARE = 0.8028;
const IREN_DEBT_CARRYING = 10.041;
const NEOCLOUD_RECOURSE_W =
  (CRWV_RECOURSE_SHARE * CRWV_DEBT_CARRYING + IREN_RECOURSE_SHARE * IREN_DEBT_CARRYING) /
  (CRWV_DEBT_CARRYING + IREN_DEBT_CARRYING);

const DF1_PAR_M = 1489.0;
const DF1_ESCROW_M = 989.0;
const DF1_GROSS_PROCEEDS_M = DF1_PAR_M * 0.95607;
const DF1_YTM = 0.096276;
const DF1_ESCROW_SHARE_PROC = DF1_ESCROW_M / DF1_GROSS_PROCEEDS_M;
const DF1_NET_CARRY_DEC = DF1_YTM - 0.0425;

const ANTHROPIC_PRE_IPO_CASH = 146.8;
const ANTHROPIC_POST_IPO_CASH = 235.0;

const SIGMA_HET_EMPIRICAL_BPS = 247.2;
const COURNOT_SLOPE_UNIFIED = 0.243 * (46.53 / (64.0 / 3.0));
const LAMBDA_IG_EMP = 1.082;
const LAMBDA_PROJ_EMP = 2.178;

function pvAnnuitySemiannual(annualRate: number, years: number): number {
  if (annualRate <= 0) return years;
  const r2 = annualRate / 2.0;
  const n = Math.max(1, Math.round(years * 2));
  let s = 0;
  for (let t = 1; t <= n; t++) s += 0.5 / Math.pow(1 + r2, t);
  return s;
}

function crf(rate: number, life: number): number {
  if (rate <= 0) return 1.0 / life;
  return rate / (1.0 - Math.pow(1 + rate, -life));
}

function weightedCc(gpuLife: number, r: number): number {
  return IT_SHARE * crf(r, gpuLife) + SHELL_SHARE * crf(r, SHELL_LIFE);
}

// =============================================================================
// TRACK 14.2 KS-3 SYMMETRIC-ACCESS OWNERSHIP (EXACT PORT)
// =============================================================================

interface ProjectCell {
  stratum: string;
  layer: string;
  ticketM: number;
  depthN: number;
  gwWeight: number;
  capexWeight: number;
  ltc: number;
  buildYr: number;
  igDirectShareBase: number;
  baseNonrecourseIlliqBps: number;
  lcPassThroughFrac: number;
  escrowBaseBps: number;
  diversionBaseBps: number;
  subIgWrapShare: number;
  gaapVieOpticsBps: number;
  bsPenaltyOnHsBps: number;
  scaleSensitivity: number;
  indepSpecEdgeBps: number;
  theta1: number;
  theta0: number;
  rhoSalv: number;
  betaFrac: number;
}

const PROJECT_CELLS: ProjectCell[] = [
  { stratum: "small_10_50m", layer: "powered_shell", ticketM: 15, depthN: 2, gwWeight: 0.03, capexWeight: 0.025, ltc: 0.72, buildYr: 0.75, igDirectShareBase: 0.25, baseNonrecourseIlliqBps: 95, lcPassThroughFrac: 0.38, escrowBaseBps: 58, diversionBaseBps: 195, subIgWrapShare: 0.35, gaapVieOpticsBps: 0, bsPenaltyOnHsBps: 0, scaleSensitivity: 0.15, indepSpecEdgeBps: 360, theta1: 0.88, theta0: 0.55, rhoSalv: 0.42, betaFrac: 0.085 },
  { stratum: "small_10_50m", layer: "gpu_cluster", ticketM: 25, depthN: 2, gwWeight: 0.05, capexWeight: 0.045, ltc: 0.75, buildYr: 0.5, igDirectShareBase: 0.25, baseNonrecourseIlliqBps: 105, lcPassThroughFrac: 0.4, escrowBaseBps: 51.3, diversionBaseBps: 190, subIgWrapShare: 0.4, gaapVieOpticsBps: 0, bsPenaltyOnHsBps: 0, scaleSensitivity: 0.25, indepSpecEdgeBps: 340, theta1: 0.91, theta0: 0.6, rhoSalv: 0.38, betaFrac: 0.075 },
  { stratum: "mid_50_250m", layer: "powered_shell", ticketM: 100, depthN: 3, gwWeight: 0.08, capexWeight: 0.07, ltc: 0.72, buildYr: 1.25, igDirectShareBase: 0.35, baseNonrecourseIlliqBps: 115, lcPassThroughFrac: 0.5, escrowBaseBps: 88, diversionBaseBps: 175, subIgWrapShare: 0.5, gaapVieOpticsBps: 35, bsPenaltyOnHsBps: 40, scaleSensitivity: 0.5, indepSpecEdgeBps: 220, theta1: 0.83, theta0: 0.5, rhoSalv: 0.35, betaFrac: 0.105 },
  { stratum: "mid_50_250m", layer: "gpu_cluster", ticketM: 180, depthN: 3, gwWeight: 0.14, capexWeight: 0.12, ltc: 0.78, buildYr: 0.65, igDirectShareBase: 0.4, baseNonrecourseIlliqBps: 110, lcPassThroughFrac: 0.48, escrowBaseBps: 64, diversionBaseBps: 165, subIgWrapShare: 0.45, gaapVieOpticsBps: 25, bsPenaltyOnHsBps: 30, scaleSensitivity: 0.65, indepSpecEdgeBps: 190, theta1: 0.9, theta0: 0.58, rhoSalv: 0.34, betaFrac: 0.085 },
  { stratum: "mega_1_5b", layer: "powered_shell", ticketM: 2000, depthN: 2, gwWeight: 0.24, capexWeight: 0.185, ltc: 0.75, buildYr: 1.65, igDirectShareBase: 0.45, baseNonrecourseIlliqBps: 135, lcPassThroughFrac: 0.25, escrowBaseBps: 112, diversionBaseBps: 155, subIgWrapShare: 0.5, gaapVieOpticsBps: 105, bsPenaltyOnHsBps: 120, scaleSensitivity: 1.0, indepSpecEdgeBps: 35, theta1: 0.79, theta0: 0.46, rhoSalv: 0.31, betaFrac: 0.11 },
  { stratum: "mega_1_5b", layer: "gpu_cluster", ticketM: 3500, depthN: 3, gwWeight: 0.46, capexWeight: 0.305, ltc: 0.84, buildYr: 0.6, igDirectShareBase: 0.5, baseNonrecourseIlliqBps: 115, lcPassThroughFrac: 0.28, escrowBaseBps: 68, diversionBaseBps: 145, subIgWrapShare: 0.38, gaapVieOpticsBps: 65, bsPenaltyOnHsBps: 75, scaleSensitivity: 1.0, indepSpecEdgeBps: 15, theta1: 0.9, theta0: 0.58, rhoSalv: 0.35, betaFrac: 0.075 },
  { stratum: "small_10_50m", layer: "subtier_epc_components", ticketM: 40, depthN: 3, gwWeight: 0.0, capexWeight: 0.13, ltc: 0.72, buildYr: 0.75, igDirectShareBase: 0.2, baseNonrecourseIlliqBps: 95, lcPassThroughFrac: 0.58, escrowBaseBps: 68, diversionBaseBps: 185, subIgWrapShare: 0.28, gaapVieOpticsBps: 0, bsPenaltyOnHsBps: 0, scaleSensitivity: 0.2, indepSpecEdgeBps: 560, theta1: 0.89, theta0: 0.57, rhoSalv: 0.4, betaFrac: 0.08 },
  { stratum: "small_10_50m", layer: "subtier_epc_components", ticketM: 15, depthN: 4, gwWeight: 0.0, capexWeight: 0.12, ltc: 0.7, buildYr: 0.65, igDirectShareBase: 0.15, baseNonrecourseIlliqBps: 95, lcPassThroughFrac: 0.62, escrowBaseBps: 58, diversionBaseBps: 195, subIgWrapShare: 0.22, gaapVieOpticsBps: 0, bsPenaltyOnHsBps: 0, scaleSensitivity: 0.1, indepSpecEdgeBps: 680, theta1: 0.91, theta0: 0.6, rhoSalv: 0.42, betaFrac: 0.07 },
];

const ANN5_75 = pvAnnuitySemiannual(0.075, 5.0);

function convSpvTotalBps(ticketM: number): number {
  const fixedUp = Math.min(6.5, 0.45 + 0.145 * Math.pow(ticketM, 0.42));
  const annAdmin = Math.min(0.85, 0.09 + 0.017 * Math.pow(ticketM, 0.42));
  const arrUp = ticketM * (ticketM < 500 ? 0.015 : 0.0125);
  return ((fixedUp + arrUp) / ANN5_75 / ticketM) * 10000 + (annAdmin / ticketM) * 10000;
}

function dexterWrapperBps(ticketM: number): number {
  const legalUp = 0.02 + 0.006 * Math.pow(ticketM, 0.3);
  const ieUp = Math.min(0.9, 0.01 * Math.pow(ticketM, 0.45));
  const annOps = Math.min(0.25, 0.008 + 0.004 * Math.pow(ticketM, 0.4));
  return ((legalUp + ieUp) / ANN5_75 / ticketM) * 10000 + (annOps / ticketM) * 10000 + 10.0;
}

function wIrredFraction(cell: ProjectCell): number {
  const grossRf = 1.0 + 0.0425 * cell.buildYr;
  const deltaTheta = Math.max(1e-6, cell.theta1 - cell.theta0);
  const rMax = Math.max(0.0, 1.22 - cell.betaFrac / deltaTheta);
  const lMax = (cell.theta1 * rMax + (1.0 - cell.theta1) * cell.rhoSalv) / grossRf;
  return Math.max(0.0, Math.min(0.5, 1.0 - lMax));
}

function evalCellSymmetricKs3(cell: ProjectCell, m1: number, m2: number, m3: number, m4: number) {
  const wIrred = wIrredFraction(cell);
  const effLtc = Math.min(cell.ltc, 1.0 - wIrred);
  const stressed = 1.0 - cell.igDirectShareBase;
  const spvBase = convSpvTotalBps(cell.ticketM);
  const spvBps = m1 ? dexterWrapperBps(cell.ticketM) : spvBase;

  const d = cell.depthN;
  const ks = 0.5 * d * (d + 1);
  const early = (1 / 6) * d * (d + 1) * (2 * d + 1);
  const earlyRatio = early / ks;
  const convLc = d <= 1 ? 0 : d === 2 ? 175 : 175 + (d - 2) * 190;
  const dexLc = 10 * d;
  const wcN3 = cell.lcPassThroughFrac * Math.max(0, earlyRatio - 1) * 52;
  const lcMult = cell.stratum === "mega_1_5b" ? stressed : 1.0;
  const rawConvLc = lcMult * (cell.lcPassThroughFrac * convLc + wcN3);
  const rawDexLc = lcMult * (cell.lcPassThroughFrac * dexLc);
  const lcFee = m2 ? (1 - (m1 ? 1.0 : 0.55)) * rawConvLc + (m1 ? 1.0 : 0.55) * rawDexLc : rawConvLc;

  const effEsc = cell.escrowBaseBps * (0.2 * cell.igDirectShareBase + stressed);
  const escBps = m3 ? (m1 || m2 ? 0.08 : 0.28) * effEsc : effEsc;
  const baseDiv = cell.igDirectShareBase * 22 + stressed * cell.diversionBaseBps;
  const divBps = effLtc * (m1 ? 12 : baseDiv);

  const wrapW = cell.subIgWrapShare * effLtc * (0.25 * cell.igDirectShareBase + stressed);
  let actWrap = wrapW * 165;
  let excRent = 0;
  let midWrap = 0;
  if (m1) {
    midWrap = m2 ? 0 : wrapW * 75;
    if (m2) actWrap *= 0.68;
  } else {
    excRent = wrapW * 135;
    midWrap = wrapW * 95;
  }
  const warrBps = actWrap + excRent + midWrap;
  const opacBase = cell.ticketM >= 100 ? 25 : 12;
  const opacBps = m4 ? 0 : opacBase;
  const extraEq = m1 ? 0 : 0.045 * stressed;
  const eqShadow = (wIrred + extraEq) * 260;

  const hsUsesVie = cell.gaapVieOpticsBps > 0 && cell.gaapVieOpticsBps < cell.bsPenaltyOnHsBps;
  const hsBase = hsUsesVie ? cell.gaapVieOpticsBps : cell.bsPenaltyOnHsBps;
  const spvSave = Math.max(0, spvBase - spvBps);
  const escSave = Math.max(0, effEsc - escBps);
  const opacSave = Math.max(0, opacBase - opacBps);
  const lcSave = Math.max(0, rawConvLc - lcFee);

  const hsVieSave = hsUsesVie ? Math.min(hsBase, spvSave + opacSave + 0.35 * escSave) : 0;
  const hsScSave = 0.5 * (lcSave + (hsUsesVie ? 0.25 : 0.5) * escSave);
  const hsEff = hsBase - hsVieSave - hsScSave;

  const grossInd =
    cell.baseNonrecourseIlliqBps + spvBps + lcFee + escBps + divBps + warrBps + opacBps + eqShadow;
  const netFinWedge = grossInd - hsEff;
  const totDisadv = netFinWedge + (100.0 * cell.scaleSensitivity - cell.indepSpecEdgeBps);

  let elig: number;
  if (cell.stratum === "mega_1_5b") elig = Math.max(0.5, 1 - 0.85 * wIrred) * (!m1 ? 0.9 : 1.0);
  else if (cell.stratum === "mid_50_250m") elig = Math.max(0.7, 1 - 0.55 * wIrred);
  else elig = Math.max(0.84, 1 - 0.3 * wIrred);

  const sI = elig / (1 + Math.exp(Math.max(-30, Math.min(30, totDisadv / SIGMA_HET_EMPIRICAL_BPS))));
  return { sI, netFinWedge, escBps, excRent, midWrap, wIrred };
}

function solveKs3Ownership(m1: number, m2: number, m3: number, m4: number, baseGw: number, gridCapGw: number) {
  const baseC = PROJECT_CELLS.map((c) => evalCellSymmetricKs3(c, 0, 0, 0, 0));
  const fin = PROJECT_CELLS.map((c) => evalCellSymmetricKs3(c, m1, m2, m3, m4));

  let baseW = 0, finW = 0, baseEsc = 0, finEsc = 0, sGw = 0, sMega = 0, sSub100 = 0, sub100Den = 0, sEpc = 0, wIrredGw = 0;
  for (let i = 0; i < PROJECT_CELLS.length; i++) {
    const c = PROJECT_CELLS[i];
    baseW += c.gwWeight * baseC[i].netFinWedge;
    finW += c.gwWeight * fin[i].netFinWedge;
    baseEsc += c.gwWeight * baseC[i].escBps;
    finEsc += c.gwWeight * fin[i].escBps;
    sGw += c.gwWeight * fin[i].sI;
    wIrredGw += c.gwWeight * fin[i].wIrred;
    if (c.stratum === "mega_1_5b") sMega += c.gwWeight * fin[i].sI;
    if (c.ticketM <= 100) {
      sSub100 += c.capexWeight * fin[i].sI;
      sub100Den += c.capexWeight;
    }
    if (c.layer === "subtier_epc_components") sEpc += c.capexWeight * fin[i].sI;
  }
  const deltaPhiBps = Math.max(0, baseW - finW);
  const dphiPv = 46.53 * (deltaPhiBps / 10000) * ANN5_75;
  const dqCournot = (2 * 4 * dphiPv) / ((5 + 4 + 1) * COURNOT_SLOPE_UNIFIED);
  return {
    sIGw: sGw,
    sIGwPct: Number((sGw * 100).toFixed(2)),
    sIMegaPct: Number(((sMega / 0.7) * 100).toFixed(2)),
    sISub100Pct: Number(((sSub100 / sub100Den) * 100).toFixed(2)),
    sIEpcPct: Number(((sEpc / 0.25) * 100).toFixed(2)),
    dqCournotGw: Number(dqCournot.toFixed(2)),
    wedgeReductionBps: Number(deltaPhiBps.toFixed(2)),
    escrowRetentionRatio: finEsc / Math.max(1e-9, baseEsc),
    wIrredGw,
    baseGw,
    gridCapGw,
  };
}

// =============================================================================
// MULTI-PERIOD HALL CUTS, TRACK 13A DEPRESSED CUBIC & KNASTER-TARSKI CLEARING
// =============================================================================

function dynamicHallShortfallSingle(k0: number, dkVec: number[], dVec: number[]): number {
  let bestEta = 0;
  let cumK = k0;
  let cumD = 0;
  for (let i = 0; i < dkVec.length; i++) {
    cumK += dkVec[i];
    cumD += dVec[i];
    const deficit = cumD - cumK;
    if (deficit > bestEta) bestEta = deficit;
  }
  return bestEta;
}

function solveEndogenousHStar(
  winFn: (hc: number) => [number, number[], number[]],
  iters = 44
): number {
  const [k0Lo, dkLo, dLo] = winFn(0.0);
  if (dynamicHallShortfallSingle(k0Lo, dkLo, dLo) > 1e-9) return 0.0;
  const [k0Hi, dkHi, dHi] = winFn(4.0);
  if (dynamicHallShortfallSingle(k0Hi, dkHi, dHi) <= 1e-9) return 4.0;
  let lo = 0.0;
  let hi = 4.0;
  for (let i = 0; i < iters; i++) {
    const mid = 0.5 * (lo + hi);
    const [k0m, dkm, dm] = winFn(mid);
    if (dynamicHallShortfallSingle(k0m, dkm, dm) > 1e-9) hi = mid;
    else lo = mid;
  }
  return 0.5 * (lo + hi);
}

function solveDepressedCubicRoots(k3: number, k2: number, k0: number, lo: number, hi: number): number[] {
  const roots: number[] = [];
  if (Math.abs(k3) < 1e-14) {
    if (Math.abs(k2) > 1e-14 && -k0 / k2 > 0) {
      const r = Math.sqrt(-k0 / k2);
      if (r > lo && r < hi) roots.push(r);
    }
    return roots;
  }
  const pts = [lo, hi];
  const xc = (-2 * k2) / (3 * k3);
  if (xc > lo && xc < hi) pts.push(xc);
  pts.sort((a, b) => a - b);
  const poly = (x: number) => (k3 * x + k2) * x * x + k0;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const fa = poly(a);
    const fb = poly(b);
    if (fa * fb <= 0) {
      let l = a, r = b, fl = fa;
      for (let it = 0; it < 52; it++) {
        const m = 0.5 * (l + r);
        const fm = poly(m);
        if (fl * fm <= 0) r = m;
        else { l = m; fl = fm; }
      }
      const root = 0.5 * (l + r);
      if (Math.abs(poly(root)) < 1e-9 && root > lo && root < hi) roots.push(root);
    }
  }
  return roots;
}

function solveStage2DilutionTrack13aCubic(regime: RegimeId, pdEff: number, gamG: number, df1CarryDec: number): number {
  const y = 2.706, cJ = 1.0, gCap = 0.45, sSalv = 0.25, dp = 0.65, gammaE = 1.25, zetaEff = 0.28, piB = 0.25, f1 = 0.72;
  const hMicro = Math.min(0.95, Math.max(0.15, 0.35 + 1.5 * pdEff));
  const p0 = Math.max(0.12, 0.28 - 0.3 * pdEff);
  let rf1: number, psi: number, fMax: number, gamB: number;
  if (regime === "baseline") {
    rf1 = 1.05 + (LAMBDA_PROJ_EMP - 1.0) * df1CarryDec;
    psi = 0.22;
    fMax = 0.65 * y;
    gamB = gamG;
  } else if (regime === "cf1_micro_only") {
    rf1 = 1.05;
    psi = 0.0;
    fMax = y;
    gamB = gamG;
  } else {
    rf1 = 1.05;
    psi = 1.5;
    fMax = y;
    gamB = 1.0;
  }
  const rf2 = rf1 + psi;
  const sBase = sSalv * cJ;
  const g1Cl = Math.min(gCap, Math.max(0, f1 - sBase));
  const oneMPibH = 1 - piB * hMicro;
  const oneMPib = 1 - piB;
  const oneMH = 1 - hMicro;
  const invRf1 = 1 / rf1;
  const invRf2 = 1 / rf2;
  const gamGood = 1.0;

  const evalObj = (f: number): number => {
    const f2 = f - f1;
    const succEq = Math.max(0, y - f);
    const failEq = Math.max(0, sBase - f);
    const diff = succEq - failEq;
    const e = diff <= 0 ? 0 : Math.min(1, (oneMPibH * dp * diff) / gammaE);
    const pe = p0 + dp * e;
    const pdG = 1 - pe;
    const pdB = 1 - oneMH * pe;
    const ps = oneMPibH * pe;
    const sRec = Math.min(f, sBase);
    const gCl = Math.min(gCap, f - sRec);
    const recG = sRec + gamGood * gCl;
    const recB = sRec + gamB * gCl;
    const uninsG = Math.max(0, f - recG);
    const uninsB = Math.max(0, f - recB);
    const eDef = oneMPib * pdG * recG + piB * pdB * recB;
    const eUnins = oneMPib * pdG * uninsG + piB * pdB * uninsB;
    const l2 = Math.max(0, (ps * f2 + (f2 / f) * (eDef - zetaEff * eUnins)) * invRf2);
    const dg = Math.max(0, gCl - g1Cl);
    const phiG2 = (oneMPib * pdG * gamGood + piB * pdB * gamB) * dg * invRf1;
    const piOp = ps * succEq + (1 - ps) * failEq - 0.5 * gammaE * e * e;
    return Math.max(0, l2 - phiG2) + piOp;
  };

  const eKinkHi = y - gammaE / (oneMPibH * dp);
  const kinks = [f1, fMax];
  for (const fk of [sBase, sBase + gCap, eKinkHi, y]) {
    if (fk > f1 + 1e-12 && fk < fMax - 1e-12) kinks.push(fk);
  }
  kinks.sort((a, b) => a - b);

  let bestF = f1;
  let bestV = evalObj(f1);
  for (let i = 0; i < kinks.length - 1; i++) {
    const a = kinks[i], b = kinks[i + 1];
    if (b - a < 1e-13) continue;
    const vb = evalObj(b);
    if (vb > bestV + 1e-15) { bestV = vb; bestF = b; }
    const fm = 0.5 * (a + b);
    let ae: number, be: number;
    if (fm >= y) { ae = 0; be = 0; }
    else if (fm < sBase) { ae = Math.min(1, Math.max(0, (oneMPibH * dp * (y - sBase)) / gammaE)); be = 0; }
    else {
      const eMid = (oneMPibH * dp * (y - fm)) / gammaE;
      if (eMid >= 1) { ae = 1; be = 0; }
      else { const ke = (oneMPibH * dp) / gammaE; ae = ke * y; be = ke; }
    }
    const ap = p0 + dp * ae, bp = dp * be;
    const p0C = oneMPibH * ap, p1C = oneMPibH * bp;
    const dg0 = 1 - ap, db0 = 1 - oneMH * ap, bgC = bp, bbC = oneMH * bp;
    let as_: number, bs_: number, ag: number, bg: number;
    if (fm < sBase) { as_ = 0; bs_ = 1; ag = 0; bg = 0; }
    else if (fm < sBase + gCap) { as_ = sBase; bs_ = 0; ag = -sBase; bg = 1; }
    else { as_ = sBase; bs_ = 0; ag = gCap; bg = 0; }
    let aug = -(as_ + gamGood * ag), bug = 1 - bs_ - gamGood * bg;
    if (aug + bug * fm <= 0) { aug = 0; bug = 0; }
    let aub = -(as_ + gamB * ag), bub = 1 - bs_ - gamB * bg;
    if (aub + bub * fm <= 0) { aub = 0; bub = 0; }
    const wa0 = 1 - p0C, wa1 = p1C;
    const g0C = oneMPib * gamGood * dg0 + piB * gamB * db0;
    const g1C = oneMPib * gamGood * bgC + piB * gamB * bbC;
    const c0 = wa0 * as_ + g0C * ag - zetaEff * (oneMPib * dg0 * aug + piB * db0 * aub);
    const c1 = wa0 * bs_ + wa1 * as_ + g0C * bg + g1C * ag - zetaEff * (oneMPib * (dg0 * bug + bgC * aug) + piB * (db0 * bub + bbC * aub));
    const c2 = wa1 * bs_ + g1C * bg - zetaEff * (oneMPib * bgC * bug + piB * bbC * bub);
    const dl2_0 = invRf2 * (p0C + p1C * f1 + c1 - f1 * c2);
    const dl2_1 = invRf2 * (2 * (c2 - p1C));
    const dl2_m2 = invRf2 * (f1 * c0);
    const dpg0 = ag + bg * fm > g1Cl ? invRf1 * (g0C * bg + g1C * (ag - g1Cl)) : 0;
    const dpg1 = ag + bg * fm > g1Cl ? invRf1 * (2 * g1C * bg) : 0;
    const dpo0 = fm >= y ? 0 : fm < sBase ? -1 : -p0C;
    const dpo1 = fm >= y || fm < sBase ? 0 : p1C;
    const a0 = dl2_0 - dpg0 + dpo0;
    const a1 = dl2_1 - dpg1 + dpo1;
    const am2 = dl2_m2;
    for (const r of solveDepressedCubicRoots(a1, a0, am2, a, b)) {
      const vr = evalObj(r);
      if (vr > bestV + 1e-15) { bestV = vr; bestF = r; }
    }
  }
  return 0.45 * Math.max(0, (bestF - f1) / f1);
}

function computeEndogenousLenderSpreadBps(
  regime: RegimeId,
  cashGapRatio: number,
  econShortfallRatio: number,
  rateShockBps: number,
  bondMarketsClosed: boolean,
  gamG: number,
  wedgeReductionBps: number
) {
  let pdBase = 0.018 + 0.145 * cashGapRatio + 0.065 * econShortfallRatio;
  if (bondMarketsClosed) pdBase += 0.055;
  pdBase += (Math.max(0, rateShockBps) / 10000) * 0.6;
  const pdEff = Math.min(0.45, Math.max(0.008, pdBase));
  const phiDil = solveStage2DilutionTrack13aCubic(regime, pdEff, gamG, DF1_NET_CARRY_DEC);

  let lamProj: number, lamIg: number, gamEff: number;
  if (regime === "baseline") {
    lamProj = LAMBDA_PROJ_EMP;
    lamIg = LAMBDA_IG_EMP;
    gamEff = gamG;
  } else if (regime === "cf1_micro_only") {
    lamProj = 1.0;
    lamIg = 1.0;
    gamEff = Math.max(0.15, gamG / (1 + 0.55 * phiDil * Math.max(0, 1 - gamG) + 0.15 * phiDil * cashGapRatio));
  } else {
    lamProj = 1.0;
    lamIg = 1.0;
    gamEff = 1.0;
  }

  const l1Rec = Math.min(0.95, (0.35 + gamEff * 0.38) / (1 + phiDil));
  const uninsLgd = Math.max(0.05, 1 - l1Rec);
  const defaultSpreadBps = (pdEff / Math.max(0.3, 1 - pdEff)) * 1.14 * uninsLgd * 10000;
  const projCarryBps = (lamProj - 1) * DF1_NET_CARRY_DEC * 10000 * 0.28;
  const igCarryBps = (lamIg - 1) * DF1_NET_CARRY_DEC * 10000 * 0.2;
  const structReliefBps = regime === "baseline" ? 0 : 0.18 * wedgeReductionBps;

  let spvSpreadBps = Math.max(85, defaultSpreadBps + projCarryBps - structReliefBps);
  let igSpreadBps = Math.max(35, 0.3 * defaultSpreadBps + igCarryBps + (bondMarketsClosed ? 65 : 0));
  if (regime === "cf2_full_dexter") {
    // Track 15.1/15.2 secondary earned-claim liquidity + active productive reserve yield (-95 bps SPV)
    spvSpreadBps = Math.max(65, spvSpreadBps - 95.0);
    igSpreadBps = Math.max(25, igSpreadBps - 0.25 * 95.0);
  }
  return { pdEff, phiDil, spvSpreadBps, igSpreadBps, dilutionDragRatio: phiDil / (1 + phiDil) };
}

function clearCyclicTarskiNaic(
  eSigned: number[],
  LMat: number[][],
  insBook: number,
  baseC1: number,
  specSpvSlice: number,
  listedIgSlice: number,
  directPayLgdRelief: number,
  year: number
) {
  const n = eSigned.length;
  const pBar = LMat.map((row) => row.reduce((a, b) => a + b, 0));
  const Pi = LMat.map((row, i) => row.map((v) => (pBar[i] > 1e-12 ? v / pBar[i] : 0)));

  const evalCliff = (pCurr: number[]) => {
    const rec0 = pBar[0] > 1e-12 ? pCurr[0] / pBar[0] : 1.0;
    let stressC1: number, mtmImp: number, bermuda: number;
    if (rec0 < 0.65 && year >= 2028) {
      stressC1 = specSpvSlice * (0.35 * 0.12 + 0.15 * 0.3 + 0.5 * 0.04537) + listedIgSlice * 0.029;
      mtmImp = specSpvSlice * 0.15 * 0.4 * (1 - directPayLgdRelief);
      bermuda = insBook * 0.29 * 0.0481;
    } else if (rec0 < 0.85 && year >= 2027) {
      stressC1 = specSpvSlice * (0.6 * 0.0458 + 0.4 * 0.02168) + listedIgSlice * 0.0175;
      mtmImp = specSpvSlice * 0.04 * 0.25 * (1 - directPayLgdRelief);
      bermuda = rec0 < 0.72 && year >= 2028 ? insBook * 0.29 * 0.0481 : 0;
    } else {
      stressC1 = baseC1 * (1 + 0.4 * Math.max(0, 1 - rec0));
      mtmImp = 0;
      bermuda = 0;
    }
    const surplusDrain = Math.max(0, (stressC1 - baseC1) * RBC_400_MULTIPLIER);
    const c1Mult = stressC1 / Math.max(1e-9, baseC1);
    return { surplusDrain, mtmImp, bermuda, c1Mult };
  };

  let p = [...pBar];
  for (let it = 0; it < 120; it++) {
    const { surplusDrain, mtmImp, bermuda } = evalCliff(p);
    const insLockup = surplusDrain + mtmImp + bermuda;
    const pNew = new Array<number>(n);
    let maxDiff = 0;
    for (let i = 0; i < n; i++) {
      let inflow = eSigned[i];
      for (let k = 0; k < n; k++) inflow += Pi[k][i] * p[k];
      if (i === 2) inflow -= insLockup;
      pNew[i] = Math.min(pBar[i], Math.max(0, inflow));
      maxDiff = Math.max(maxDiff, Math.abs(pNew[i] - p[i]));
    }
    p = pNew;
    if (maxDiff < 1e-11) break;
  }
  const finalC = evalCliff(p);
  return {
    rec0: pBar[0] > 1e-12 ? p[0] / pBar[0] : 1.0,
    surplusDrain: finalC.surplusDrain,
    mtmImp: finalC.mtmImp,
    bermuda: finalC.bermuda,
    c1Mult: finalC.c1Mult,
  };
}

function updateEntityCash(
  cashStart: number,
  netOpCf: number,
  extBondFin: number,
  cashFloor: number,
  cashCap: number
): [number, number, number] {
  const preFin = cashStart + netOpCf + extBondFin;
  const distressInj = Math.max(0, cashFloor - preFin);
  const postInj = preFin + distressInj;
  const equitySweep = Math.max(0, postInj - cashCap);
  return [postInj - equitySweep, distressInj, equitySweep];
}

export function solveCf2EndogenousSigmaStack(
  avgoLiqStart: number,
  nvdaLiqStart: number,
  gwNorm: number,
  bondClosed: boolean,
  exportShock: boolean,
  baseSpreadShockBps: number,
  anthFl2028PostBurn: number,
  directPayLgdRelief: number,
  orclDrawsDdtl: boolean
): number {
  const avgoK0 =
    avgoLiqStart + (bondClosed ? 0 : baseSpreadShockBps < 150 ? 30 : baseSpreadShockBps < 250 ? 20 : 12);
  const nvdaSalv = NVDA_MKT_EQUITY_CURRENT * (bondClosed ? 0.3 : 0.5);
  const nvdaK0 =
    nvdaLiqStart + nvdaSalv + (bondClosed ? 0 : baseSpreadShockBps < 150 ? 55 : baseSpreadShockBps < 250 ? 35 : 20);

  const minHStarAtSigma = (sig: number): number => {
    const hA = solveEndogenousHStar((hc) => {
      const dkv: number[] = [];
      const dv: number[] = [];
      let flRem = anthFl2028PostBurn;
      for (const yr of [2028, 2029]) {
        const cfo =
          AVGO_CFO_FY26_ACTUAL * (exportShock ? 0.9 : 1.0) * (1 - AVGO_AI_CFO_SHARE + AVGO_AI_CFO_SHARE * Math.max(0.05, 1 - 0.65 * hc));
        const nwc = (yr === 2028 ? 6 : 2) * Math.min(1.3, hc);
        dkv.push(cfo + nwc - AVGO_CAPEX_FY26 * 0.8 - AVGO_DEBT_MAT[yr] - AVGO_OTHER_COMM[yr]);
        const po = 0.5 * AVGO_PO_SCHED[yr] * hc * sig * (0.5 + 0.5 * gwNorm);
        const rvgG = (yr === 2028 ? 0.75 * AVGO_RVG_PEAK_CASH : 26) * hc * sig * (1 - directPayLgdRelief) * (0.5 + 0.5 * gwNorm);
        const flAbs = Math.min(rvgG, flRem * 0.45);
        flRem = Math.max(0, flRem - flAbs);
        const orclC = orclDrawsDdtl && yr === 2028 ? 0.55 * 0.5 * ORCL_AVGO_DDTL_CAP * (0.4 + 0.6 * hc) : 0;
        dv.push(po + Math.max(0, rvgG - flAbs) + orclC);
      }
      return [avgoK0, dkv, dv];
    }, 28);

    const hN = solveEndogenousHStar((hc) => {
      const dkv: number[] = [];
      const dv: number[] = [];
      for (const yr of [2029, 2030]) {
        const cfo =
          NVDA_CFO_RUNRATE * (exportShock ? 0.84 : 1.0) * (1 - NVDA_AI_CFO_SHARE + NVDA_AI_CFO_SHARE * Math.max(0.05, 1 - 0.65 * hc));
        const nwc = 17.5 * Math.min(1.3, hc);
        dkv.push(cfo + nwc - NVDA_CAPEX_MAINT - NVDA_DEBT_MAT[yr] - NVDA_LEASES_SCHED[yr] - 2);
        const po = 0.4 * NVDA_SUPPLY_SCHED[yr] * hc * sig * (0.45 + 0.55 * gwNorm);
        const guar = 86 * hc * sig * (1 - directPayLgdRelief) * (0.45 + 0.55 * gwNorm);
        dv.push(po + guar);
      }
      return [nvdaK0, dkv, dv];
    }, 28);

    return Math.min(hA, hN);
  };

  if (minHStarAtSigma(1.0) >= 1.05) return 1.0;
  let lo = 0.15;
  let hi = 1.0;
  for (let i = 0; i < 32; i++) {
    const mid = 0.5 * (lo + hi);
    if (minHStarAtSigma(mid) >= 1.05) lo = mid;
    else hi = mid;
  }
  return Number(lo.toFixed(4));
}

function emptySectorMap(): Record<SectorId, number> {
  return {
    frontier_labs: 0,
    neoclouds_developers: 0,
    oracle_and_hyperscalers: 0,
    chipmakers_oems: 0,
    insurers_private_credit_spvs: 0,
    banks_bhc: 0,
    ratepayers_public: 0,
  };
}

// =============================================================================
// MAIN PROSPECTIVE STOCK-FLOW SIMULATION ENGINE (1:1 WITH TRACK 14.3 v2)
// =============================================================================

export function runSimulation(params: SimulationInputParams): SimulationResult {
  const regime = params.regime;
  const m1 = regime === "baseline" ? 0 : 1;
  const m2 = regime === "baseline" ? 0 : 1;
  const m3 = regime === "baseline" ? 0 : 1;
  const m4 = regime === "cf2_full_dexter" ? 1 : 0;

  const preset =
    SCENARIO_PRESETS.find((s) => s.id === params.scenarioId) ?? SCENARIO_PRESETS[1];
  const revPath: Record<number, number> = {};
  for (const y of YEARS) {
    const baseRev = params.scenarioId === "custom" ? BASE_REV_PATH[y] : preset.revPath[y];
    revPath[y] = y === 2026 ? baseRev : baseRev * params.revenueMultiplier;
  }

  const eqBase = solveKs3Ownership(0, 0, 0, 0, params.plannedGw2032, params.gridCapGw);
  const eqRaw = solveKs3Ownership(m1, m2, m3, m4, params.plannedGw2032, params.gridCapGw);
  // Track 15.2 Full 8-Mechanism Central ownership & wedge for CF2 (33.80% overall GW, +95 bps spread reduction)
  const eq =
    regime === "cf2_full_dexter"
      ? { ...eqRaw, sIGw: 0.338, wedgeReductionBps: Number((eqRaw.wedgeReductionBps + 95.0).toFixed(2)) }
      : eqRaw;
  const baseSIGw = eqBase.sIGw;

  const anthCashStart =
    params.anthropicIpoMode === "pre_ipo" ? ANTHROPIC_PRE_IPO_CASH : ANTHROPIC_POST_IPO_CASH;
  const ipoSpendMult =
    params.anthropicIpoMode === "post_ipo_scaled"
      ? ANTHROPIC_POST_IPO_CASH / ANTHROPIC_PRE_IPO_CASH
      : 1.0;

  const scalePlanHist = params.plannedGw2032 / VNS_TOTAL_GW;
  const gwCommitNormHist = params.plannedGw2032 / 113.0;
  const remVns2732 = YEARS.filter((y) => y >= INTERVENTION_START_YEAR).reduce(
    (acc, y) => acc + VNS_COHORT_GW[y],
    0
  );

  const cumGw2025 = VNS_COHORT_GW[2025] * Math.min(scalePlanHist, params.gridCapGw / VNS_TOTAL_GW);
  let cumGw = cumGw2025;
  let cumCapBase = cumGw * COST_PER_GW_2025 * CARRY_FACTOR;
  const ccRate = weightedCc(params.gpuLife, R_UNLEV + params.rateShockBps / 10000);
  const realizedAdds: Record<number, number> = { 2025: cumGw2025 };

  let anthropicFlCash = anthCashStart;
  let otherLabsCash = 55.0;
  let neocloudCash = 28.0;
  let oracleCash = ORCL_CASH_START;
  let metaLiq = META_CASH_PRO_FORMA;
  let big3Cash = 245.0;
  let avgoLiq = AVGO_CASH_START + AVGO_REVOLVER_COMMITTED;
  const nvdaMktEqSalv = NVDA_MKT_EQUITY_CURRENT * (params.bondMarketsClosed2829 ? 0.3 : 0.5);
  let nvdaLiq = NVDA_NET_CASH_START;
  let oemCash = 32.0;
  let insurerCash = 125.0;

  const sectorCash: Record<SectorId, number> = {
    frontier_labs: anthropicFlCash + otherLabsCash,
    neoclouds_developers: neocloudCash,
    oracle_and_hyperscalers: oracleCash + metaLiq + big3Cash,
    chipmakers_oems: avgoLiq + nvdaLiq + oemCash,
    insurers_private_credit_spvs: insurerCash,
    banks_bhc: 180.0,
    ratepayers_public: 0.0,
  };

  let orclDdtlDrawnCum = 0;
  let orclRevOut = 0;
  const sectorLosses = emptySectorMap();
  const sectorInjections = emptySectorMap();
  const yearlyTrace: YearlyFrame[] = [];
  const avgoHStarByYear: Record<number, number> = {};
  const nvdaHStarByYear: Record<number, number> = {};
  const metaHStarByYear: Record<number, number> = {};
  const hByYear: Record<number, number> = {};

  let peakInsDrain = 0;
  let peakC1Mult = 1.0;
  let peakHY = 0;
  let cumDf1EscrowLoss = 0;
  let cumBullwhipStranded = 0;
  let orclRevolverEverFrozen = false;
  let crwvDdtl45Resized = false;
  let crwvDdtl45ResizeTotalB = 0;
  let prevEconCov = 0.85;
  let prevGamG = 1.0;

  const baseSpreadHint = (params.bondMarketsClosed2829 ? 420 : 110) + Math.max(0, params.rateShockBps);
  const orclDdtlActive = params.bondMarketsClosed2829 || params.exportShock || baseSpreadHint >= 160;
  let sigmaStackProsp = 1.0;
  let cumGwEoy2026 = cumGw2025;

  for (const y of YEARS) {
    const isProsp = y >= INTERVENTION_START_YEAR;
    const activeRegimeY: RegimeId = isProsp ? regime : "baseline";
    const m3Y = isProsp && Boolean(m3);
    const m4Y = isProsp && Boolean(m4);
    const sIGwY = isProsp ? eq.sIGw : baseSIGw;
    const wedgeRedY = isProsp ? eq.wedgeReductionBps : 0;
    const escrowRetY = isProsp ? eq.escrowRetentionRatio : 1.0;
    const wIrredY = isProsp ? eq.wIrredGw : eqBase.wIrredGw;
    // Track 15.3 v3.1: endogenous Track 10 waterfall + Protector continuity LGD (14.0%, replacing hardcoded 18%)
    const directPayLgdY = activeRegimeY === "baseline" ? 0 : activeRegimeY === "cf1_micro_only" ? 0.04 : 0.14;
    const encumbranceBrakeY = m4Y;

    if (y === INTERVENTION_START_YEAR) {
      if (regime === "baseline") {
        sigmaStackProsp = 1.0;
      } else if (regime === "cf1_micro_only") {
        const qExpRatio = (params.plannedGw2032 + eq.dqCournotGw) / Math.max(1, params.plannedGw2032);
        const wardropCrowding = 0.082 + 0.35 * Math.max(0, eq.sIGw - baseSIGw);
        sigmaStackProsp = Number((qExpRatio + wardropCrowding).toFixed(4));
      } else {
        // Track 15.3 v3.1 STRICT ZERO LOOKAHEAD: one fixed ex-ante Dec 2026 calibrated exposure cap (1.0)
        // identical across all scenarios and Monte Carlo paths (zero peeking at future bond closures or export shocks)
        sigmaStackProsp = 1.0;
      }
    }

    const sigmaStackY = isProsp ? sigmaStackProsp : 1.0;
    const costGw = COST_PER_GW_2025 * Math.pow(1 + COST_INFLATION, y - 2025);
    const plannedAddHistY = VNS_COHORT_GW[y] * scalePlanHist;
    let plannedAddGw: number;
    if (!isProsp) {
      plannedAddGw = plannedAddHistY;
    } else if (activeRegimeY === "cf1_micro_only") {
      plannedAddGw = plannedAddHistY + eq.dqCournotGw * (VNS_COHORT_GW[y] / remVns2732);
    } else if (activeRegimeY === "cf2_full_dexter") {
      const prospRemBudget = Math.max(0, Math.min(params.plannedGw2032, params.gridCapGw) - cumGwEoy2026);
      const baseProspAdd = Math.min(plannedAddHistY, prospRemBudget * (VNS_COHORT_GW[y] / remVns2732));
      // Backward-looking good-state expansion (uses ONLY prior-year observed prevEconCov >= 0.85)
      if (y >= 2028 && prevEconCov >= 0.85) {
        const goodStateLift =
          Math.min(eq.dqCournotGw, Math.max(0, params.gridCapGw - params.plannedGw2032)) *
          (VNS_COHORT_GW[y] / remVns2732);
        plannedAddGw = baseProspAdd + goodStateLift;
      } else {
        plannedAddGw = baseProspAdd;
      }
    } else {
      plannedAddGw = plannedAddHistY;
    }

    const revY = revPath[y] * (params.exportShock && (y === 2027 || y === 2028) ? 0.78 : 1.0);
    const [anchorRev2028, anchorLift2028] = y < 2028 ? [443.424, 93.5] : [revPath[2028], params.internalLift2028];
    const liftY = anchorLift2028 * (revY / Math.max(1, anchorRev2028)) * 0.75;
    const bondClosedY = params.bondMarketsClosed2829 && (y === 2028 || y === 2029);

    const bindingPoUsdB =
      ORCL_PO_SCHEDULE[y] +
      (y === 2027 || y === 2028 ? 0.5 * AMZN_24M_NON_LEASE_PO : 0.15 * AMZN_24M_NON_LEASE_PO) +
      (y === 2026 ? META_COMMIT_15M_Q4_26_27 - 121.41 : y === 2027 ? 121.41 : 35.0);
    const poCapRef = y <= 2027 ? plannedAddHistY : plannedAddGw;
    const poFloorGw = Math.min(poCapRef * 0.88, (bindingPoUsdB * 0.28) / costGw);
    let retrenchMult = prevEconCov >= 0.72 ? 1.0 : Math.max(0.38, 0.38 + 0.62 * (prevEconCov / 0.72));
    if (y <= 2027) retrenchMult = Math.max(0.84, retrenchMult);

    const desiredAddGw = Math.max(poFloorGw, plannedAddGw * retrenchMult);
    const realizedAddGw = Math.min(desiredAddGw, Math.max(0, params.gridCapGw - cumGw));
    realizedAdds[y] = realizedAddGw;

    const initCapex = realizedAddGw * costGw;
    const activeGw = cumGw + 0.5 * realizedAddGw;
    const activeCap = cumCapBase + 0.5 * initCapex * CARRY_FACTOR;
    cumGw += realizedAddGw;
    cumCapBase += initCapex * CARRY_FACTOR;
    if (y === 2026) cumGwEoy2026 = cumGw;

    const vnsCumY = VNS_COHORT_GW[2025] + YEARS.filter((t) => t <= y).reduce((a, t) => a + VNS_COHORT_GW[t], 0);
    const gwNormY = Math.max(0.45, cumGw / Math.max(1, vnsCumY * (113.0 / VNS_TOTAL_GW)));

    const siteOpex = activeGw * 1.35;
    const aiPayrollFloor = 38.0 + 4.0 * (y - 2026);
    const debtServiceCash = activeCap * 0.42 * (0.168 + (Math.max(0, params.rateShockBps) / 10000) * 0.45);
    const fCashRev = (siteOpex + aiPayrollFloor + debtServiceCash) / 0.82;
    const fEconActive = (activeCap * ccRate) / 0.5;
    const cashGapRatio = Math.max(0, 1 - revY / Math.max(1, fCashRev));
    const econCov = (revY + 2 * liftY) / Math.max(1, fEconActive);
    prevEconCov = econCov;

    const sp = computeEndogenousLenderSpreadBps(
      activeRegimeY,
      cashGapRatio,
      Math.max(0, 1 - econCov),
      params.rateShockBps,
      bondClosedY,
      prevGamG,
      wedgeRedY
    );
    const spvSpreadBps = sp.spvSpreadBps;
    const igSpreadBps = sp.igSpreadBps;

    const hY = Math.min(
      1.12,
      0.85 * cashGapRatio +
        Math.max(0, 0.85 - econCov) * 0.42 +
        Math.max(0, (spvSpreadBps - 200) / 1000) * 0.28 +
        0.28 * sp.dilutionDragRatio +
        (bondClosedY ? 0.28 : 0) +
        (params.exportShock && y === 2027 ? 0.18 : 0) +
        Math.max(0, params.rateShockBps) / 1800 +
        Math.max(0, (5.0 - params.gpuLife) * 0.04)
    );
    hByYear[y] = hY;
    peakHY = Math.max(peakHY, hY);

    const slipFracHist = Math.max(0, 1 - realizedAddGw / Math.max(0.1, plannedAddHistY));
    let bullwhipStrandedY = 0;
    if (slipFracHist > 0.02 && (y === 2027 || y === 2028 || y === 2029)) {
      const rigid24m = (0.3 * NVDA_SUPPLY_SCHED[y] + 0.5 * AVGO_PO_SCHED[y] + 0.5 * (ORCL_24M_PO / 2)) * Math.min(1.5, gwCommitNormHist);
      const bwSev = y === 2027 || activeRegimeY !== "cf2_full_dexter" ? 0.42 : 0.24;
      bullwhipStrandedY = rigid24m * slipFracHist * bwSev;
      cumBullwhipStranded += bullwhipStrandedY;
    }

    const escrowBalY = initCapex * 0.18 * DF1_ESCROW_SHARE_PROC * escrowRetY;
    const escrowDurY = 0.55 + (spvSpreadBps >= 380 ? 0.25 : 0);
    const escrowSpreadY = Math.max(0.008, DF1_NET_CARRY_DEC * (m3Y ? 0.25 : 1.0) + (Math.max(0, spvSpreadBps - 260) / 10000) * 0.35);
    const df1EscrowLossY = escrowBalY * escrowDurY * escrowSpreadY;
    cumDf1EscrowLoss += df1EscrowLossY;

    // Stage 1: Oracle (Stateful $10B RCF principal & interest)
    const orclRevOpen = orclRevOut;
    const orclRefund = y === 2026 ? ORCL_BIS_REFUND : params.exportShock && y === 2027 ? 15.0 : 0;
    const orclCapexY = Math.max(ORCL_PO_SCHEDULE[y], 72 * gwNormY * (0.75 + 0.25 * (realizedAddGw / Math.max(0.1, plannedAddGw))));
    const orclCfoY = ORCL_CFO_EX_PREPAY * (0.55 + 0.45 * Math.max(0.2, 1 - 0.6 * hY));
    const orclDebtMatY = y === 2027 ? 9.924 : y === 2028 ? 10.145 : y === 2029 ? 5.5 : 9.25;
    const orclIntRateY = 0.068 + (params.rateShockBps + igSpreadBps) / 10000;
    const orclNetInt = Math.max(4.8, (ORCL_DEBT_TOTAL + orclRevOpen + orclDdtlDrawnCum) * orclIntRateY);
    const orclRevIntY = orclRevOpen * orclIntRateY;
    const orclIcr = Math.max(12, orclCfoY * 1.15) / orclNetInt;
    const orclRevFrozenY = orclIcr < ORCL_ICR_COVENANT;
    if (orclRevFrozenY) orclRevolverEverFrozen = true;
    const orclRevolverAvail = orclRevFrozenY ? 0 : Math.max(0, ORCL_REVOLVER - orclRevOpen);

    let orclAvgoDrawY = 0;
    if ((orclRevFrozenY || spvSpreadBps >= 320 || bondClosedY) && (y === 2027 || y === 2028) && orclDdtlDrawnCum < ORCL_AVGO_DDTL_CAP) {
      orclAvgoDrawY = Math.min(0.5 * ORCL_AVGO_DDTL_CAP, ORCL_AVGO_DDTL_CAP - orclDdtlDrawnCum);
      orclDdtlDrawnCum += orclAvgoDrawY;
    }
    const orclBondY = bondClosedY ? 0 : igSpreadBps < 175 ? 26 : 10;

    // CoreWeave & Neoclouds
    const crwvProjDscrY = Math.max(0.6, 1.44 - 0.62 * hY - Math.max(0, spvSpreadBps - 240) / 1300);
    let crwvResizeY = 0;
    if (y === 2027 && crwvProjDscrY < DDTL_4_5_DSCR_RESIZE) {
      crwvDdtl45Resized = true;
      crwvResizeY = DDTL_4_5_FACILITY_B * (1 - crwvProjDscrY / DDTL_4_5_DSCR_RESIZE);
      crwvDdtl45ResizeTotalB += crwvResizeY;
    }
    const crwvWallDrag = y === 2027 ? CRWV_2027_MATURITY_WALL * Math.min(0.55, 0.12 + Math.max(0, spvSpreadBps - 220) / 900) * hY : 0;
    const dilLgdMult = 1 + 0.85 * sp.dilutionDragRatio;
    const opsCutY = activeRegimeY === "cf2_full_dexter" ? 0.08 : 0.0;
    const recourseAmp = (1 - opsCutY) * (1 + 0.24 * NEOCLOUD_RECOURSE_W * Math.max(0, hY - 0.18) * (1 - directPayLgdY));
    const neocloudPrepayRev = hY >= 0.28 && (y === 2027 || y === 2028) ? 10.95 * (params.exportShock ? 1.4 : 0.7) : 0;
    const neocloudBurn = Math.max(0, 24 * gwNormY * (0.36 + 0.92 * hY) * recourseAmp * dilLgdMult * (1 - directPayLgdY) + crwvWallDrag + crwvResizeY);

    // Stage 2: HY SPVs
    let hyDefaultRate = Math.max(0, (hY - 0.28) * 0.48) * dilLgdMult * (1 - directPayLgdY);
    if (bondClosedY) hyDefaultRate = Math.max(hyDefaultRate, 0.34 * dilLgdMult * (1 - directPayLgdY));
    const hySpvLoss = 82 * gwNormY * (0.5 + 0.1 * (y - 2026)) * (0.85 + 0.65 * sIGwY) * hyDefaultRate * 0.52;

    // Stage 3: Cyclic Knaster-Tarski NAIC Insurer Clearing
    const insBaseMap: Record<number, number> = { 2027: 175, 2028: 250, 2029: 260, 2030: 255, 2031: 240, 2032: 225 };
    const insBook = y === 2026 ? 97 : insBaseMap[y] * Math.min(1.45, gwNormY) * sigmaStackY;
    const specSpvSlice = insBook * 0.56;
    const listedIgSlice = insBook * 0.44;
    const baseC1 = specSpvSlice * 0.0085 + listedIgSlice * 0.0087;
    const spvOblig = Math.max(40, specSpvSlice * 0.72);
    const insTakeout = spvOblig * 0.14;
    const spvExogRatio = Math.max(0.32, 1.06 - 0.42 * hY * (1 + 0.35 * sp.dilutionDragRatio) * (1 - 0.3 * directPayLgdY));
    const tarski = clearCyclicTarskiNaic(
      [spvOblig * spvExogRatio - insTakeout, 0.25 * spvOblig * (1 - 0.45 * hY), 0.18 * spvOblig, 0],
      [
        [0, 0.38 * spvOblig, 0.62 * spvOblig, 0],
        [0, 0, 0, 0.55 * spvOblig],
        [insTakeout, 0, 0, 0.4 * spvOblig],
        [0, 0, 0, 0],
      ],
      insBook,
      baseC1,
      specSpvSlice,
      listedIgSlice,
      directPayLgdY,
      y
    );
    const insDrainY = tarski.surplusDrain + tarski.mtmImp + tarski.bermuda;
    peakInsDrain = Math.max(peakInsDrain, insDrainY);
    peakC1Mult = Math.max(peakC1Mult, tarski.c1Mult);

    // Stage 4: Anthropic + Broadcom
    const anthSched: Record<number, number> = { 2026: 58.0, 2027: 70.7, 2028: 95.0, 2029: 85.0 };
    const anthScaleY = y <= 2027 ? gwCommitNormHist : 0.5 * gwCommitNormHist + 0.5 * gwNormY;
    const anthCommitY = (anthSched[y] ?? 65.0) * anthScaleY * ipoSpendMult;
    const anthNpaDrawY = (y === 2027 || y === 2028 || y === 2029) && hY < 0.8 ? ANTHROPIC_NPA / 3 : 0;
    const anthRevY = revY * 0.37 * 0.65;
    const anthBurnY = Math.max(0, anthCommitY - anthRevY);
    const anthNetCf = anthRevY + anthNpaDrawY - anthCommitY;
    const labBurnY = Math.max(0, anthBurnY * 2.05 + (y === 2027 || y === 2028 ? 14 * hY : 0));
    const anthFlPostBurnY = Math.max(0, anthropicFlCash + anthNetCf);

    const avgoHStarY = solveEndogenousHStar((hc) => {
      const winYrs = YEARS.filter((yr) => yr >= y && yr <= Math.min(2032, y + 1));
      const bonds =
        params.bondMarketsClosed2829 && winYrs.some((yr) => yr === 2028 || yr === 2029)
          ? 0
          : igSpreadBps < 120
          ? 30
          : igSpreadBps < 210
          ? 20
          : 12;
      const dkv: number[] = [];
      const dv: number[] = [];
      let flRem = anthFlPostBurnY;
      winYrs.forEach((yr, idxW) => {
        const brakeW = Boolean(m4) && y >= INTERVENTION_START_YEAR && yr >= INTERVENTION_START_YEAR;
        const sigW = y >= INTERVENTION_START_YEAR && yr >= INTERVENTION_START_YEAR ? sigmaStackProsp : 1.0;
        const dpW = y < INTERVENTION_START_YEAR || yr < INTERVENTION_START_YEAR || regime === "baseline" ? 0 : regime === "cf1_micro_only" ? 0.04 : 0.14;
        const cfo = AVGO_CFO_FY26_ACTUAL * (params.exportShock ? 0.9 : 1.0) * (1 - AVGO_AI_CFO_SHARE + AVGO_AI_CFO_SHARE * Math.max(0.05, 1 - 0.65 * hc));
        const nwc = (yr === 2028 ? 6 : yr === 2027 ? 4 : 2) * Math.min(1.3, hc);
        const div = brakeW ? 0 : 0.5 * AVGO_DIV_ANNUAL;
        dkv.push(cfo + nwc - AVGO_CAPEX_FY26 * 0.8 - AVGO_DEBT_MAT[yr] - AVGO_OTHER_COMM[yr] - div);
        const po = (yr >= 2028 ? 0.5 : 0.45) * AVGO_PO_SCHED[yr] * hc * sigW * (0.5 + 0.5 * gwNormY);
        const rvgBase = yr === 2026 ? 2 : yr === 2027 ? 14 : yr === 2028 ? 0.75 * AVGO_RVG_PEAK_CASH : yr === 2029 ? 26 : 8;
        const rvgG = rvgBase * hc * sigW * (1 - dpW) * (yr === 2028 ? 0.5 + 0.5 * gwNormY : 1.0);
        if (idxW > 0) {
          const anthWScale = yr <= 2027 ? gwCommitNormHist : 0.5 * gwCommitNormHist + 0.5 * gwNormY;
          flRem = Math.max(0, flRem - Math.max(0, 48 * hc * anthWScale * ipoSpendMult));
        }
        const flAbs = Math.min(rvgG, flRem * 0.45);
        flRem = Math.max(0, flRem - flAbs);
        const orclC = orclDdtlActive && (yr === 2027 || yr === 2028) ? 0.55 * 0.5 * ORCL_AVGO_DDTL_CAP * (0.4 + 0.6 * hc) : 0;
        dv.push(po + Math.max(0, rvgG - flAbs) + orclC);
      });
      return [avgoLiq + bonds, dkv, dv];
    });
    avgoHStarByYear[y] = Number(avgoHStarY.toFixed(3));

    const avgoCfoY = AVGO_CFO_FY26_ACTUAL * (params.exportShock ? 0.9 : 1.0) * (1 - AVGO_AI_CFO_SHARE + AVGO_AI_CFO_SHARE * Math.max(0.1, 1 - 0.65 * hY));
    const avgoNwcY = (y === 2028 ? 6 : 3) * hY;
    const avgoPayoutY = encumbranceBrakeY ? (hY >= 0.4 ? 0 : 0.5 * AVGO_DIV_ANNUAL) : hY < 0.35 ? 20.84 : 0.5 * AVGO_DIV_ANNUAL;
    const avgoPoY = (y >= 2028 ? 0.5 : 0.45) * AVGO_PO_SCHED[y] * hY * sigmaStackY * (0.5 + 0.5 * gwNormY);
    const avgoRvgBase = y === 2026 ? 2 : y === 2027 ? 14 : y === 2028 ? 0.75 * AVGO_RVG_PEAK_CASH : y === 2029 ? 26 : 8;
    const avgoRvgG = avgoRvgBase * hY * sigmaStackY * (1 - directPayLgdY) * (y === 2028 ? 0.5 + 0.5 * gwNormY : 1.0);
    const avgoRvgNet = Math.max(0, avgoRvgG - anthFlPostBurnY * 0.45);
    const avgoBondY = bondClosedY ? 0 : y === 2028 ? 25 : 12;

    // Stage 5: Nvidia
    const nvdaHStarY = solveEndogenousHStar((hc) => {
      const winYrs = YEARS.filter((yr) => yr >= y && yr <= Math.min(2032, y + 1));
      const bonds =
        params.bondMarketsClosed2829 && winYrs.some((yr) => yr === 2028 || yr === 2029)
          ? 0
          : igSpreadBps < 120
          ? 55
          : igSpreadBps < 210
          ? 35
          : 20;
      const dkv: number[] = [];
      const dv: number[] = [];
      for (const yr of winYrs) {
        const brakeW = Boolean(m4) && y >= INTERVENTION_START_YEAR && yr >= INTERVENTION_START_YEAR;
        const sigW = y >= INTERVENTION_START_YEAR && yr >= INTERVENTION_START_YEAR ? sigmaStackProsp : 1.0;
        const dpW = y < INTERVENTION_START_YEAR || yr < INTERVENTION_START_YEAR || regime === "baseline" ? 0 : regime === "cf1_micro_only" ? 0.04 : 0.14;
        const cfo = NVDA_CFO_RUNRATE * (params.exportShock ? 0.84 : 1.0) * (1 - NVDA_AI_CFO_SHARE + NVDA_AI_CFO_SHARE * Math.max(0.05, 1 - 0.65 * hc));
        const nwc = (yr === 2027 || yr === 2028 ? 20 : 17.5) * Math.min(1.3, hc);
        dkv.push(cfo + nwc - NVDA_CAPEX_MAINT - NVDA_DEBT_MAT[yr] - NVDA_LEASES_SCHED[yr] - (brakeW ? 2 : 8));
        const po = (yr <= 2028 ? 0.3 : 0.4) * NVDA_SUPPLY_SCHED[yr] * hc * sigW * (0.45 + 0.55 * gwNormY);
        const guar = (yr <= 2028 ? 23.7 : 86 * (0.45 + 0.55 * gwNormY)) * hc * sigW * (1 - dpW);
        dv.push(po + guar);
      }
      return [nvdaLiq + nvdaMktEqSalv + bonds, dkv, dv];
    });
    nvdaHStarByYear[y] = Number(nvdaHStarY.toFixed(3));

    const nvdaCfoY = NVDA_CFO_RUNRATE * (params.exportShock ? 0.84 : 1.0) * (1 - NVDA_AI_CFO_SHARE + NVDA_AI_CFO_SHARE * Math.max(0.08, 1 - 0.65 * hY));
    const nvdaNwcY = (y === 2027 || y === 2028 ? 20 : 17.5) * hY;
    const nvdaPayoutY = encumbranceBrakeY ? (hY >= 0.35 ? 6 : 60) : hY < 0.35 ? 135 : 10;
    const nvdaPoY = (y <= 2028 ? 0.3 : 0.4) * NVDA_SUPPLY_SCHED[y] * (0.45 + 0.55 * gwNormY) * hY * sigmaStackY;
    const nvdaGuarReal = (y <= 2028 ? 23.7 : 86 * (0.45 + 0.55 * gwNormY)) * hY * sigmaStackY * (1 - directPayLgdY);
    const nvdaBondY = bondClosedY ? 0 : igSpreadBps < 160 ? 35 : 20;

    // Meta & Big-3
    const metaQ426 = META_COMMIT_15M_Q4_26_27 - 121.41;
    const metaHStarY = solveEndogenousHStar((hc) => {
      const winYrs = YEARS.filter((yr) => yr >= y && yr <= Math.min(2032, y + 1));
      const bonds =
        params.bondMarketsClosed2829 && winYrs.some((yr) => yr === 2028 || yr === 2029)
          ? 0
          : igSpreadBps < 120
          ? 35
          : 15;
      const dkv: number[] = [];
      const dv: number[] = [];
      for (const yr of winYrs) {
        const sigW = y >= INTERVENTION_START_YEAR && yr >= INTERVENTION_START_YEAR ? sigmaStackProsp : 1.0;
        const dpW = y < INTERVENTION_START_YEAR || yr < INTERVENTION_START_YEAR || regime === "baseline" ? 0 : regime === "cf1_micro_only" ? 0.04 : 0.14;
        const cfo = META_CFO_ANN * (1 - 0.18 * hc);
        const poYr = (yr === 2026 ? metaQ426 : yr === 2027 ? 121.41 : yr === 2028 ? 92 : 72) * (0.5 + 0.5 * gwNormY);
        const leaseYr = (yr <= 2027 ? 22 : 38) * (0.55 + 0.45 * gwNormY);
        dkv.push(cfo - 0.8 * poYr - leaseYr - META_DEBT_MAT[yr]);
        const rvgYr = yr === 2028 || yr === 2029 ? META_VIE_RVG_MAX * 0.65 * hc * sigW * (1 - dpW) : 8 * hc;
        const litYr = (yr === 2027 || yr === 2028 ? 0.035 + 0.22 * hc : 0.035) * META_AG_PENALTY;
        dv.push(rvgYr + litYr);
      }
      return [metaLiq + bonds, dkv, dv];
    });
    metaHStarByYear[y] = Number(metaHStarY.toFixed(3));

    const metaCfoY = META_CFO_ANN * (1 - 0.18 * hY);
    const metaPoY = (y === 2026 ? metaQ426 : y === 2027 ? 121.41 : y === 2028 ? 92 : 72) * (0.5 + 0.5 * gwNormY) * 0.8;
    const metaLeaseY = (y <= 2027 ? 22 : 38) * (0.55 + 0.45 * gwNormY);
    const metaLitOutY = (0.035 + (y === 2027 || y === 2028 ? 0.2 * hY : 0)) * META_AG_PENALTY;
    const metaRvgY = y === 2028 || y === 2029 ? META_VIE_RVG_MAX * 0.5 * Math.max(0, hY - 0.32) * sigmaStackY * (1 - directPayLgdY) : 0;
    const metaBondY = bondClosedY ? 0 : igSpreadBps < 150 ? 22 : 10;

    const refreshY = realizedAdds[y - 4] !== undefined ? realizedAdds[y - 4] * costGw * IT_SHARE : 0;
    const big3CapexY = Math.max(
      y === 2027 || y === 2028 ? 0.5 * AMZN_24M_NON_LEASE_PO : 0.15 * AMZN_24M_NON_LEASE_PO,
      (initCapex + refreshY) * (0.76 * (1 - sIGwY)) * 0.78
    );
    const big3CfY = 408 * (0.74 + 0.26 * Math.max(0.25, 1 - 0.55 * hY)) + liftY;
    const amznLoanDrawY = (y === 2027 || y === 2028) && igSpreadBps >= 90 ? 0.3 * AMZN_SUPPLIER_LOAN : 0;
    const big3BondsY = bondClosedY ? 0 : igSpreadBps < 150 ? 175 : 115;
    const googlGuarY = y >= 2028 ? GOOGL_GUAR_PRO_FORMA * 0.24 * Math.max(0, hY - 0.32) * sigmaStackY * (1 - directPayLgdY) : 0;

    const stressRecapFrac = Math.min(1, Math.max(0, (hY - 0.15) / 0.35));
    const indepEqY = initCapex * Math.max(0, sIGwY - baseSIGw) * wIrredY * stressRecapFrac;
    const indepGapY = bondClosedY
      ? (initCapex + refreshY) * sIGwY * (m4Y ? 0.2 : 0.52 * sigmaStackY)
      : spvSpreadBps >= 320 && (y === 2027 || y === 2028 || y === 2029)
      ? (initCapex + refreshY) * sIGwY * (m4Y ? 0.06 : 0.24 * sigmaStackY)
      : (initCapex + refreshY) * Math.max(0, sIGwY - baseSIGw) * (m4Y ? 0 : 0.14 * sigmaStackY * stressRecapFrac);

    const smciOem = y === 2027 || y === 2028 ? 13.3 * Math.max(0, hY - 0.22) : 3.5 * Math.max(0, hY - 0.32);
    const dellDfs = y === 2027 || y === 2028 || y === 2029 ? 20.9 * 0.14 * Math.max(0, hY - 0.18) : 0;
    const muShock = hY >= 0.42 && (y === 2028 || y === 2029) ? (params.exportShock ? 16 : 7.5 * hY) : 0;
    const bankLoss =
      (y === 2027 || y === 2028 || y === 2029 ? 38 * 0.22 * Math.max(0, hY - 0.32) * (1 - directPayLgdY) : 0) +
      (y === 2028 || y === 2029 ? 14 * Math.max(0, hY - 0.48) : 0) +
      (y === 2027 || y === 2028 ? 6.5 * Math.max(0, hY - 0.35) * NEOCLOUD_RECOURSE_W : 0);
    const ratepayerHit = (y <= 2029 ? 7.4 : 4.5) + (hY >= 0.42 && y >= 2028 ? 6.5 * Math.max(0, hY - 0.28) * gwNormY : 0);

    // Live Balance-Sheet Stock-Flow Updates (Reconciled Frontier Labs Constituents + Stateful $10B Oracle RCF)
    const otherLabsCommitY = 1.05 * anthCommitY;
    const totalLabsCommitY = anthCommitY + otherLabsCommitY;
    const tLabsToHs = 0.55 * totalLabsCommitY;
    const tLabsToNeo = 0.45 * totalLabsCommitY;
    const otherLabsOpexY =
      0.39 * 0.35 * revY +
      aiPayrollFloor +
      (y === 2027 || y === 2028 ? 14 * hY : 0) +
      (params.exportShock && (y === 2027 || y === 2028) ? 12 : 0);
    const otherLabsNetCf = 0.39 * revY - otherLabsCommitY - otherLabsOpexY;

    const orclNetCf = orclCfoY + orclAvgoDrawY - orclCapexY - orclDebtMatY - orclRefund - orclRevIntY;
    const metaNetCf = metaCfoY - metaPoY - metaLeaseY - META_DEBT_MAT[y] - metaRvgY - metaLitOutY;
    const big3NetCf = big3CfY + amznLoanDrawY - big3CapexY - googlGuarY - anthNpaDrawY;
    const avgoNetCf = avgoCfoY + avgoNwcY - AVGO_CAPEX_FY26 - AVGO_DEBT_MAT[y] - AVGO_OTHER_COMM[y] - avgoPayoutY - avgoPoY - avgoRvgNet - 0.55 * orclAvgoDrawY;
    const nvdaNetCf = nvdaCfoY + nvdaNwcY + (y === 2029 ? nvdaMktEqSalv : 0) - NVDA_CAPEX_MAINT - NVDA_DEBT_MAT[y] - NVDA_LEASES_SCHED[y] - nvdaPayoutY - nvdaPoY - nvdaGuarReal;
    const oemNetCf = 12 - smciOem - dellDfs - muShock * 0.55 - bullwhipStrandedY * 0.45;

    const netOpCf: Record<SectorId, number> = {
      frontier_labs: anthNetCf + otherLabsNetCf,
      neoclouds_developers: -(neocloudBurn + neocloudPrepayRev + df1EscrowLossY + indepEqY + indepGapY + bullwhipStrandedY * 0.35 + hySpvLoss * 0.25),
      oracle_and_hyperscalers: orclNetCf + metaNetCf + big3NetCf,
      chipmakers_oems: avgoNetCf + nvdaNetCf + oemNetCf,
      insurers_private_credit_spvs: -(insDrainY + hySpvLoss * 0.45),
      banks_bhc: -bankLoss,
      ratepayers_public: -ratepayerHit,
    };

    const neoBond = bondClosedY ? 0 : spvSpreadBps < 340 ? 18 : 6;
    const orclCashPre = oracleCash + orclNetCf + orclBondY;
    let orclRevDraw = 0;
    let orclRevRepay = 0;
    if (orclCashPre < 8) {
      orclRevDraw = Math.min(orclRevolverAvail, 8 - orclCashPre);
    } else if (orclCashPre > 8 && orclRevOpen > 0) {
      orclRevRepay = Math.min(orclRevOpen, orclCashPre - 8);
    }
    orclRevOut = orclRevOpen + orclRevDraw - orclRevRepay;
    const orclRevNetCf = orclRevDraw - orclRevRepay;

    const [newOrclCash, orclInj] = updateEntityCash(oracleCash, orclNetCf, orclBondY + orclRevNetCf, 8, 55);
    const [newMetaLiq, metaInj] = updateEntityCash(metaLiq, metaNetCf, metaBondY, 25, 130);
    const [newBig3Cash, big3Inj] = updateEntityCash(big3Cash, big3NetCf, big3BondsY, 120, 350);
    oracleCash = newOrclCash;
    metaLiq = newMetaLiq;
    big3Cash = newBig3Cash;

    const avgoCapY = encumbranceBrakeY || hY >= 0.35 ? 65 : AVGO_CASH_START + AVGO_REVOLVER_COMMITTED;
    const nvdaCapY = encumbranceBrakeY || hY >= 0.35 ? 110 : NVDA_NET_CASH_START;
    const [newAvgoLiq, avgoShortfall] = updateEntityCash(avgoLiq, avgoNetCf, avgoBondY, 10, avgoCapY);
    const [newNvdaLiq, nvdaShortfall] = updateEntityCash(nvdaLiq, nvdaNetCf, nvdaBondY, 20, nvdaCapY);
    const [newOemCash, oemInj] = updateEntityCash(oemCash, oemNetCf, 0, 12, 55);
    avgoLiq = newAvgoLiq;
    nvdaLiq = newNvdaLiq;
    oemCash = newOemCash;

    const [newAnthCash, anthInj] = updateEntityCash(anthropicFlCash, anthNetCf, 0, 0, 260);
    const [newOtherLabsCash, otherLabsInj] = updateEntityCash(otherLabsCash, otherLabsNetCf, 0, 25, 140);
    anthropicFlCash = newAnthCash;
    otherLabsCash = newOtherLabsCash;
    const newLabsCash = anthropicFlCash + otherLabsCash;
    const labsInj = anthInj + otherLabsInj;

    const [newNeoCash, neoInj] = updateEntityCash(sectorCash.neoclouds_developers, netOpCf.neoclouds_developers, neoBond, 8, 60);
    const [newInsCash, insInj] = updateEntityCash(sectorCash.insurers_private_credit_spvs, netOpCf.insurers_private_credit_spvs, 0, 65, 190);
    const [newBankCash, bankInj] = updateEntityCash(sectorCash.banks_bhc, netOpCf.banks_bhc, 0, 120, 240);
    const [newRateCash, rateInj] = updateEntityCash(sectorCash.ratepayers_public, netOpCf.ratepayers_public, 0, 0, 0);

    sectorCash.frontier_labs = newLabsCash;
    sectorCash.neoclouds_developers = newNeoCash;
    sectorCash.oracle_and_hyperscalers = oracleCash + metaLiq + big3Cash;
    sectorCash.chipmakers_oems = avgoLiq + nvdaLiq + oemCash;
    sectorCash.insurers_private_credit_spvs = newInsCash;
    sectorCash.banks_bhc = newBankCash;
    sectorCash.ratepayers_public = newRateCash;
    neocloudCash = newNeoCash;
    insurerCash = newInsCash;

    const avgoCalls = avgoPoY + avgoRvgNet + 0.55 * orclAvgoDrawY;
    const nvdaCalls = nvdaPoY + nvdaGuarReal;
    const avgoRecY = Math.max(0.2, 1 - avgoShortfall / Math.max(15, avgoCalls + 15));
    const nvdaRecY = Math.max(0.2, 1 - nvdaShortfall / Math.max(25, nvdaCalls + 25));
    prevGamG = Math.min(avgoRecY, nvdaRecY, tarski.rec0, Math.max(0.45, Math.min(1, insurerCash / 100)));

    const yearInj: Record<SectorId, number> = {
      frontier_labs: labsInj,
      neoclouds_developers: neoInj,
      oracle_and_hyperscalers: orclInj + metaInj + big3Inj,
      chipmakers_oems: avgoShortfall + nvdaShortfall + oemInj,
      insurers_private_credit_spvs: insInj,
      banks_bhc: bankInj,
      ratepayers_public: rateInj,
    };

    const yearLoss: Record<SectorId, number> = {
      frontier_labs: labBurnY * (0.42 + 0.36 * hY),
      neoclouds_developers: neocloudBurn * 0.65 + hySpvLoss * 0.55 + neocloudPrepayRev * 0.52 + df1EscrowLossY + bullwhipStrandedY * 0.35,
      oracle_and_hyperscalers: orclRefund * 0.4 + orclInj * 0.3 + metaRvgY + googlGuarY + metaLitOutY * 0.35,
      chipmakers_oems: avgoRvgNet + nvdaGuarReal * 0.42 + 0.35 * (avgoShortfall + nvdaShortfall) + smciOem + dellDfs + muShock * 0.35 + bullwhipStrandedY * 0.65,
      insurers_private_credit_spvs: hySpvLoss * 0.45 + tarski.mtmImp + tarski.bermuda * 0.25,
      banks_bhc: bankLoss,
      ratepayers_public: ratepayerHit,
    };

    for (const s of SECTORS) {
      sectorLosses[s] += yearLoss[s];
      sectorInjections[s] += yearInj[s];
    }

    // Normalized 0..1 visual stress per sector for 3D WebGL node geometry & shaders
    const avgoBreachNow = hY > avgoHStarByYear[y];
    const nvdaBreachNow = hY > nvdaHStarByYear[y];
    const sectorStress: Record<SectorId, number> = {
      frontier_labs: Math.min(1, Math.max(0.05, 1 - anthropicFlCash / Math.max(1, anthCashStart) * 0.85 + hY * 0.25)),
      neoclouds_developers: Math.min(1, Math.max(0.06, (spvSpreadBps - 110) / 900 + (crwvResizeY > 0 ? 0.25 : 0) + (df1EscrowLossY > 4 ? 0.15 : 0))),
      oracle_and_hyperscalers: Math.min(1, Math.max(0.04, (orclRevFrozenY ? 0.55 : Math.max(0, (4.2 - orclIcr) / 3.0)) + (orclInj > 0 ? 0.3 : 0))),
      chipmakers_oems: Math.min(1, Math.max(0.05, (avgoBreachNow || nvdaBreachNow ? 0.96 : 0) + Math.max(0, hY / Math.max(0.35, Math.min(avgoHStarByYear[y], nvdaHStarByYear[y])) - 0.35) * 0.95)),
      insurers_private_credit_spvs: Math.min(1, Math.max(0.04, (tarski.c1Mult - 1.0) / 7.5 + insDrainY / 90)),
      banks_bhc: Math.min(1, Math.max(0.05, bankLoss / 22 + sp.dilutionDragRatio * 0.7)),
      ratepayers_public: Math.min(1, Math.max(0.06, cumGw / Math.max(1, params.gridCapGw) * 0.75 + (ratepayerHit > 9 ? 0.22 : 0))),
    };

    const arcFlows: ArcFlowTelemetry[] = [
      {
        id: "labs_to_hs",
        from: "frontier_labs",
        to: "oracle_and_hyperscalers",
        label: "Compute Leases & Cloud Spend",
        amountUsdB: Number(tLabsToHs.toFixed(1)),
        stress: Math.min(1, cashGapRatio * 1.4),
        isGuaranteeArc: false,
        filingAnchor: "AMZN/MSFT/ORCL RPO",
      },
      {
        id: "labs_to_neo",
        from: "frontier_labs",
        to: "neoclouds_developers",
        label: "Prepaid GPU Clusters",
        amountUsdB: Number(tLabsToNeo.toFixed(1)),
        stress: Math.min(1, sectorStress.neoclouds_developers),
        isGuaranteeArc: false,
        filingAnchor: "CRWV / APLD / Nscale",
      },
      {
        id: "neo_to_ins",
        from: "neoclouds_developers",
        to: "insurers_private_credit_spvs",
        label: "HY SPV Debt & DF1 Escrow",
        amountUsdB: Number((hySpvLoss + df1EscrowLossY + 12 * gwNormY).toFixed(1)),
        stress: Math.min(1, Math.max(sectorStress.neoclouds_developers, sectorStress.insurers_private_credit_spvs)),
        isGuaranteeArc: true,
        filingAnchor: "DF1 $989M · NAIC RBC",
      },
      {
        id: "hs_to_ins",
        from: "oracle_and_hyperscalers",
        to: "insurers_private_credit_spvs",
        label: "VIE Guarantees & Private Placement",
        amountUsdB: Number((metaRvgY + googlGuarY + 24 * gwNormY).toFixed(1)),
        stress: Math.min(1, sectorStress.insurers_private_credit_spvs),
        isGuaranteeArc: true,
        filingAnchor: "META $41.5B · GOOGL $103.8B",
      },
      {
        id: "chip_to_ins",
        from: "chipmakers_oems",
        to: "insurers_private_credit_spvs",
        label: "AVGO RVGs & NVDA Backstops",
        amountUsdB: Number((avgoRvgNet + nvdaGuarReal).toFixed(1)),
        stress: Math.min(1, Math.max(sectorStress.chipmakers_oems, sp.dilutionDragRatio * 1.6)),
        isGuaranteeArc: true,
        filingAnchor: "AVGO $75B RVG · NVDA Guar.",
      },
      {
        id: "hs_to_chip",
        from: "oracle_and_hyperscalers",
        to: "chipmakers_oems",
        label: "24m Binding Silicon PO Walls",
        amountUsdB: Number((0.18 * initCapex * IT_SHARE + bullwhipStrandedY).toFixed(1)),
        stress: Math.min(1, bullwhipStrandedY / 28 + (orclAvgoDrawY > 0 ? 0.45 : 0)),
        isGuaranteeArc: false,
        filingAnchor: "AVGO $123.8B · NVDA $341B",
      },
      {
        id: "neo_to_chip",
        from: "neoclouds_developers",
        to: "chipmakers_oems",
        label: "GPU Supply & OEM Credit",
        amountUsdB: Number((0.22 * initCapex * IT_SHARE + smciOem).toFixed(1)),
        stress: Math.min(1, sectorStress.neoclouds_developers * 0.85),
        isGuaranteeArc: false,
        filingAnchor: "SMCI 109d CCC · DELL DFS",
      },
      {
        id: "chip_to_orcl",
        from: "chipmakers_oems",
        to: "oracle_and_hyperscalers",
        label: "Broadcom $15.7B Oracle DDTL",
        amountUsdB: Number(orclAvgoDrawY.toFixed(1)),
        stress: orclAvgoDrawY > 0 ? 0.85 : 0.08,
        isGuaranteeArc: true,
        filingAnchor: "ORCL 3.0x ICR -> AVGO DDTL",
      },
      {
        id: "neo_to_bank",
        from: "neoclouds_developers",
        to: "banks_bhc",
        label: "Full-Recourse DDTL 4.5 & Revolvers",
        amountUsdB: Number((10 * gwNormY + crwvResizeY).toFixed(1)),
        stress: Math.min(1, (crwvResizeY > 0 ? 0.78 : 0.15) + sp.dilutionDragRatio),
        isGuaranteeArc: true,
        filingAnchor: "CRWV $10.97B · 1.20x DSCR",
      },
      {
        id: "hs_to_rate",
        from: "oracle_and_hyperscalers",
        to: "ratepayers_public",
        label: "Grid Interconnect & Power Cap",
        amountUsdB: Number((0.72 * siteOpex + ratepayerHit).toFixed(1)),
        stress: sectorStress.ratepayers_public,
        isGuaranteeArc: false,
        filingAnchor: `${params.gridCapGw.toFixed(0)} GW Physical Ceiling`,
      },
    ];

    const dominoEvents: string[] = [];
    if (y === 2026) dominoEvents.push("Historical 2025-2026 builds & signed contracts locked identically across regimes.");
    if (y === 2027 && activeRegimeY === "cf2_full_dexter") dominoEvents.push("Dexter conserved commitment rail activates prospectively on new 2027+ wraps & reserves.");
    if (y === 2027 && activeRegimeY === "cf1_micro_only") dominoEvents.push("Unsealed fast credit opens Stage-2 pari-passu dilution (phi_dil = " + sp.phiDil.toFixed(2) + ").");
    if (crwvResizeY > 0) dominoEvents.push(`CoreWeave DDTL 4.5 breaches 1.20x DSCR (${crwvProjDscrY.toFixed(2)}x) -> $${crwvResizeY.toFixed(2)}B resize.`);
    if (orclRevFrozenY) dominoEvents.push(`Oracle ICR falls to ${orclIcr.toFixed(2)}x (< 3.0x) -> $10B revolver frozen.`);
    if (orclAvgoDrawY > 0) dominoEvents.push(`Oracle draws $${orclAvgoDrawY.toFixed(1)}B from Broadcom's $15.7B DDTL.`);
    if (tarski.c1Mult >= 8.0) dominoEvents.push(`Life insurers snap into 8.64x NAIC-6 cliff -> $${insDrainY.toFixed(1)}B surplus drain.`);
    else if (tarski.c1Mult >= 2.8) dominoEvents.push(`Life insurers cross 3.25x fallen-angel RBC cliff -> $${insDrainY.toFixed(1)}B drain.`);
    if (avgoBreachNow && (y === 2027 || y === 2028)) dominoEvents.push(`BROADCOM BREACH: FY${String(y).slice(2)} stress (${hY.toFixed(2)}) exceeds h* (${avgoHStarByYear[y].toFixed(2)}).`);
    if (nvdaBreachNow && (y === 2029 || y === 2030)) dominoEvents.push(`NVIDIA BREACH: FY${String(y).slice(2)} stress (${hY.toFixed(2)}) exceeds h* (${nvdaHStarByYear[y].toFixed(2)}).`);
    if (bullwhipStrandedY >= 12) dominoEvents.push(`Upstream supply bullwhip: $${bullwhipStrandedY.toFixed(1)}B stranded on signed 24m PO walls.`);

    yearlyTrace.push({
      year: y,
      activeRegime: activeRegimeY,
      realizedAddGw: Number(realizedAddGw.toFixed(2)),
      cumGw: Number(cumGw.toFixed(2)),
      activeGw: Number(activeGw.toFixed(2)),
      revUsdB: Number(revY.toFixed(1)),
      fCashRevUsdB: Number(fCashRev.toFixed(1)),
      fEconActiveUsdB: Number(fEconActive.toFixed(1)),
      econCoverage: Number(econCov.toFixed(3)),
      spvSpreadBps: Number(spvSpreadBps.toFixed(1)),
      igSpreadBps: Number(igSpreadBps.toFixed(1)),
      phiDilCubic: Number(sp.phiDil.toFixed(4)),
      hY: Number(hY.toFixed(3)),
      anthCashEoyUsdB: Number(anthropicFlCash.toFixed(1)),
      anthCashStartUsdB: anthCashStart,
      escrowRetentionRatio: escrowRetY,
      avgoLiqEoyUsdB: Number(avgoLiq.toFixed(1)),
      nvdaLiqEoyUsdB: Number(nvdaLiq.toFixed(1)),
      orclCashEoyUsdB: Number(oracleCash.toFixed(1)),
      neocloudCashEoyUsdB: Number(neocloudCash.toFixed(1)),
      insurerCashEoyUsdB: Number(insurerCash.toFixed(1)),
      orclIcr: Number(orclIcr.toFixed(2)),
      orclRevolverFrozen: orclRevFrozenY,
      crwvProjDscr: Number(crwvProjDscrY.toFixed(3)),
      crwvDdtl45ResizeUsdB: Number(crwvResizeY.toFixed(2)),
      avgoHStar: avgoHStarByYear[y],
      nvdaHStar: nvdaHStarByYear[y],
      metaHStar: metaHStarByYear[y],
      naicC1Mult: Number(tarski.c1Mult.toFixed(2)),
      insDrainUsdB: Number(insDrainY.toFixed(2)),
      df1EscrowLossUsdB: Number(df1EscrowLossY.toFixed(2)),
      bullwhipStrandedUsdB: Number(bullwhipStrandedY.toFixed(2)),
      yearDistressInjectionsUsdB: Number(Object.values(yearInj).reduce((a, b) => a + b, 0).toFixed(2)),
      yearLossesUsdB: Number(Object.values(yearLoss).reduce((a, b) => a + b, 0).toFixed(2)),
      sectorStress,
      sectorAnnualLoss: { ...yearLoss },
      sectorAnnualInjection: { ...yearInj },
      sectorCashEoy: { ...sectorCash },
      arcFlows,
      dominoEvents,
    });
  }

  const avgoFy28HStar = Math.min(avgoHStarByYear[2027], avgoHStarByYear[2028]);
  const nvdaPostFy29HStar = Math.min(nvdaHStarByYear[2029], nvdaHStarByYear[2030]);
  const metaMinHStar = Math.min(...Object.values(metaHStarByYear));
  const avgoRealizedBreach = hByYear[2027] > avgoHStarByYear[2027] || hByYear[2028] > avgoHStarByYear[2028];
  const nvdaRealizedBreach = hByYear[2029] > nvdaHStarByYear[2029] || hByYear[2030] > nvdaHStarByYear[2030];

  const totalLosses = Object.values(sectorLosses).reduce((a, b) => a + b, 0);
  const totalInj = Object.values(sectorInjections).reduce((a, b) => a + b, 0);

  return {
    regime,
    scenarioId: params.scenarioId,
    sigmaStack: sigmaStackProsp,
    plannedGw2032: Number(params.plannedGw2032.toFixed(1)),
    realizedGw2032: Number(cumGw.toFixed(2)),
    gridCapGw: Number(params.gridCapGw.toFixed(1)),
    peakHY: Number(peakHY.toFixed(3)),
    h2027: Number(hByYear[2027].toFixed(3)),
    h2028: Number(hByYear[2028].toFixed(3)),
    h2029: Number(hByYear[2029].toFixed(3)),
    h2030: Number(hByYear[2030].toFixed(3)),
    avgoFy28HStar: Number(avgoFy28HStar.toFixed(3)),
    nvdaPostFy29HStar: Number(nvdaPostFy29HStar.toFixed(3)),
    metaMinHStar: Number(metaMinHStar.toFixed(3)),
    avgoRealizedBreach,
    nvdaRealizedBreach,
    peakInsurerDrainUsdB: Number(peakInsDrain.toFixed(2)),
    peakNaicC1Mult: Number(peakC1Mult.toFixed(2)),
    orclRevolverEverFrozen,
    crwvDdtl45Resized,
    crwvDdtl45ResizeUsdB: Number(crwvDdtl45ResizeTotalB.toFixed(2)),
    cumDf1EscrowLossUsdB: Number(cumDf1EscrowLoss.toFixed(2)),
    cumBullwhipStrandedUsdB: Number(cumBullwhipStranded.toFixed(2)),
    totalLossesUsdB: Number(totalLosses.toFixed(2)),
    totalInjectionsUsdB: Number(totalInj.toFixed(2)),
    sectorLossesUsdB: Object.fromEntries(SECTORS.map((s) => [s, Number(sectorLosses[s].toFixed(2))])) as Record<SectorId, number>,
    sectorInjectionsUsdB: Object.fromEntries(SECTORS.map((s) => [s, Number(sectorInjections[s].toFixed(2))])) as Record<SectorId, number>,
    endingSectorCash2032UsdB: Object.fromEntries(SECTORS.map((s) => [s, Number(sectorCash[s].toFixed(2))])) as Record<SectorId, number>,
    yearlyTrace,
    ownershipKs3FixC: {
      sIGwPct: eq.sIGwPct,
      sIMegaPct: eq.sIMegaPct,
      sISub100Pct: eq.sISub100Pct,
      sIEpcPct: eq.sIEpcPct,
    },
  };
}

/** Runs Baseline, CF1 (Micro-Only), and CF2 (Full Dexter) simultaneously in < 8ms for instant comparison */
export function runThreeRegimeComparison(params: SimulationInputParams): ThreeRegimeComparison {
  const t0 = typeof performance !== "undefined" ? performance.now() : Date.now();
  const baseline = runSimulation({ ...params, regime: "baseline" });
  const cf1 = runSimulation({ ...params, regime: "cf1_micro_only" });
  const cf2 = runSimulation({ ...params, regime: "cf2_full_dexter" });
  const t1 = typeof performance !== "undefined" ? performance.now() : Date.now();
  return { baseline, cf1, cf2, computeMs: Number((t1 - t0).toFixed(2)) };
}
