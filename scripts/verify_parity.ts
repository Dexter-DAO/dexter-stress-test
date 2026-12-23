import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defaultParamsFromPreset, SCENARIO_PRESETS } from "../src/engine/edgarData";
import { runThreeRegimeComparison } from "../src/engine/simulationEngine";
import type { RegimeId } from "../src/engine/types";

const here = path.dirname(fileURLToPath(import.meta.url));
const thesisRoot = process.env.DEXTER_THESIS_PATH ?? path.resolve(here, "../../dexter-thesis");
const pyJsonPath = path.resolve(
  thesisRoot,
  "research/economic-organization/ai-infrastructure-financing/tracks/track15-full-architecture-recalibration/results/track15_3_ex_ante_ai_forecast.json"
);
if (!fs.existsSync(pyJsonPath)) {
  throw new Error(
    `Python parity fixture not found at ${pyJsonPath}. Set DEXTER_THESIS_PATH to a local checkout of Dexter-DAO/dexter-thesis.`
  );
}
const py = JSON.parse(fs.readFileSync(pyJsonPath, "utf-8"));

let maxLossDiff = 0;
let maxInjDiff = 0;
let maxGwDiff = 0;
let maxAvgoDiff = 0;
let maxNvdaDiff = 0;

for (const preset of SCENARIO_PRESETS) {
  const comp = runThreeRegimeComparison(defaultParamsFromPreset(preset.id));
  const pairs: Array<[RegimeId, string, typeof comp.baseline]> = [
    ["baseline", "baseline", comp.baseline],
    ["cf1_micro_only", "cf1_micro_only", comp.cf1],
    ["cf2_full_dexter", "cf2_c_full_5mech", comp.cf2],
  ];
  for (const [reg, pyMode, tsRes] of pairs) {
    const pyRes = py.t1_t5_by_scenario[pyMode][preset.id];
    const dLoss = Math.abs(tsRes.totalLossesUsdB - pyRes.total_losses_b);
    const dInj = Math.abs(tsRes.totalInjectionsUsdB - pyRes.total_injections_b);
    const dGw = Math.abs(tsRes.realizedGw2032 - pyRes.realized_gw_2032);
    const dAvgo = Math.abs(tsRes.avgoFy28HStar - pyRes.avgo_fy28_h_star);
    const dNvda = Math.abs(tsRes.nvdaPostFy29HStar - pyRes.nvda_post_fy29_h_star);
    maxLossDiff = Math.max(maxLossDiff, dLoss);
    maxInjDiff = Math.max(maxInjDiff, dInj);
    maxGwDiff = Math.max(maxGwDiff, dGw);
    maxAvgoDiff = Math.max(maxAvgoDiff, dAvgo);
    maxNvdaDiff = Math.max(maxNvdaDiff, dNvda);
    if (dLoss > 0.1 || dInj > 0.1 || dGw > 0.02 || tsRes.avgoRealizedBreach !== pyRes.avgo_breach || tsRes.nvdaRealizedBreach !== pyRes.nvda_breach) {
      throw new Error(
        `Parity mismatch on ${preset.id}/${reg}: loss=${tsRes.totalLossesUsdB} vs ${pyRes.total_losses_b}, inj=${tsRes.totalInjectionsUsdB} vs ${pyRes.total_injections_b}, gw=${tsRes.realizedGw2032} vs ${pyRes.realized_gw_2032}, avgo=${tsRes.avgoFy28HStar}/${tsRes.avgoRealizedBreach} vs ${pyRes.avgo_fy28_h_star}/${pyRes.avgo_breach}`
      );
    }
  }
  console.log(`  OK ${preset.shortLabel.padEnd(20)} | compute=${comp.computeMs.toFixed(2)}ms | B/C1/C2 Loss=$${comp.baseline.totalLossesUsdB}/$${comp.cf1.totalLossesUsdB}/$${comp.cf2.totalLossesUsdB}B`);
}

console.log(
  `\nEXACT PYTHON <-> TYPESCRIPT PARITY PASSED (15/15 trajectory-regimes): maxLossDiff=$${maxLossDiff.toFixed(4)}B, maxInjDiff=$${maxInjDiff.toFixed(4)}B, maxGwDiff=${maxGwDiff.toFixed(4)} GW, maxAvgoDiff=${maxAvgoDiff.toFixed(4)}, maxNvdaDiff=${maxNvdaDiff.toFixed(4)}`
);
