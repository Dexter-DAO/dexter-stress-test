import type { SimulationResult } from "../engine/types";
import { fracture } from "../scene/layout";
import { money } from "./model";

interface LossFigureProps {
  result: SimulationResult;
  baseline: SimulationResult;
  onCompare: () => void;
}

export default function LossFigure({ result, baseline, onCompare }: LossFigureProps) {
  const delta = result.totalLossesUsdB - baseline.totalLossesUsdB;
  const breaches = ([
    ["AVGO", "Broadcom", result.avgoRealizedBreach],
    ["NVDA", "Nvidia", result.nvdaRealizedBreach],
  ] as const).flatMap(([ticker, name, breached]) => {
    if (!breached) return [];
    const first = result.yearlyTrace.find(frame => fracture(frame) === ticker);
    return [`${name}${first ? ` FY${first.year % 100}` : ""} breach`];
  });

  return (
    <figure className="loss-figure">
      <button type="button" onClick={onCompare} aria-haspopup="dialog" title="Open the 500-path Monte Carlo comparison">
        {money(result.totalLossesUsdB)}
        {result.regime !== "baseline" && (
          <small className={delta < 0 ? "positive" : delta > 0 ? "adverse" : ""}>
            {delta > 0 ? "+" : ""}{money(delta)}
            <span className="sr-only"> vs Baseline</span>
          </small>
        )}
        <span className="sr-only"> seven-year modeled losses. Open Monte Carlo comparison</span>
      </button>
      <figcaption>
        Seven-year modeled losses · {money(result.peakInsurerDrainUsdB)} peak insurer drain{" "}
        {breaches.length > 0 && <span className="adverse">{breaches.join(" · ")}</span>}
      </figcaption>
    </figure>
  );
}
