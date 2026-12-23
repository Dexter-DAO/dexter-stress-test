import type { SectorId, YearlyFrame } from "../engine/types";

// One survey, in model units. North is -Z. The edge of a plot is also its
// picking boundary; the loss core is always inside that same footprint.
export const TABLE = { width: 19, depth: 11.6, thickness: .22 };
export const LAYOUT = {
  frontier_labs:                { x: 0,     z: -4.04, w: 6,   d: 2.86, roof: 1.92, core: [ .56, -4.26] },
  oracle_and_hyperscalers:      { x: -6.18, z: -2.37, w: 5.9, d: 6.20, roof: 2.76, core: [-6.32, -2.38] },
  neoclouds_developers:         { x: 6.18,  z: -2.37, w: 5.9, d: 6.20, roof: 1.88, core: [ 6.90, -2.38] },
  chipmakers_oems:              { x: 0,     z: -.37,  w: 6,   d: 4.02, roof: 1.43, core: [ .02,  -.19] },
  insurers_private_credit_spvs: { x: 0,     z: 3.67,  w: 6,   d: 3.60, roof: 2.94, core: [-.47,  3.90] },
  banks_bhc:                    { x: 6.18,  z: 3.22,  w: 5.9, d: 4.50, roof: 3.86, core: [ 5.66,  3.30] },
  ratepayers_public:            { x: -6.18, z: 3.22,  w: 5.9, d: 4.50, roof: 2.18, core: [-6.44,  3.22] },
} as const satisfies Record<SectorId, {
  x: number; z: number; w: number; d: number; roof: number; core: readonly [number, number];
}>;

export const STATE = {
  amber: "#F59E0B", crimson: "#EF4444", gold: "#EAB308", mint: "#10B981",
};

export function fracture(frame: YearlyFrame) {
  if ((frame.year === 2027 || frame.year === 2028) && frame.hY > frame.avgoHStar) return "AVGO";
  if ((frame.year === 2029 || frame.year === 2030) && frame.hY > frame.nvdaHStar) return "NVDA";
  return null;
}

export function warningLevel(id: SectorId, f: YearlyFrame) {
  switch (id) {
    case "chipmakers_oems": return fracture(f) ? 2 : 0;
    case "insurers_private_credit_spvs": return f.naicC1Mult >= 8.64 ? 2 : f.naicC1Mult >= 3.25 ? 1 : 0;
    case "oracle_and_hyperscalers": return f.orclRevolverFrozen ? 2 : 0;
    case "neoclouds_developers": return f.crwvDdtl45ResizeUsdB > 0 ? 1 : 0;
    default: return 0;
  }
}

export const CAMERA_VIEWS = {
  diorama: "Diorama",
  basement: "Loss Basement",
  map: "Top-Down Map",
} as const;
export type CameraView = keyof typeof CAMERA_VIEWS;

export function cumulativeLoss(trace: readonly YearlyFrame[], year: number, id?: SectorId) {
  let total = 0;
  for (const frame of trace) {
    if (frame.year > year) break;
    if (id) total += frame.sectorAnnualLoss[id];
    else for (const value of Object.values(frame.sectorAnnualLoss)) total += value;
  }
  return total;
}
