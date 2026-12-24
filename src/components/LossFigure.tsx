import { X } from "lucide-react";
import type { SimulationResult } from "../engine/types";
import { fracture } from "../scene/layout";
import { money } from "./model";

interface LossFigureProps {
  result: SimulationResult;
  baseline: SimulationResult;
  onCompare: () => void;
  hint: "Tap" | "Click" | null;
  onDismissHint: () => void;
}

export default function LossFigure({ result, baseline, onCompare, hint, onDismissHint }: LossFigureProps) {
  const delta = result.totalLossesUsdB - baseline.totalLossesUsdB;
  const breaches = ([
    ["AVGO", "Broadcom", result.avgoRealizedBreach],
    ["NVDA", "NVIDIA", result.nvdaRealizedBreach],
  ] as const).flatMap(([ticker, name, breached]) => {
    if (!breached) return [];
    const first = result.yearlyTrace.find(frame => fracture(frame) === ticker);
    return [`${name}${first ? ` ${first.year}` : ""} breach`];
  });

  return (
    <figure className="loss-figure">
      <button type="button" onClick={onCompare} aria-haspopup="dialog" title="Open the 500-path Monte Carlo comparison">
        {money(result.totalLossesUsdB)}
        {result.regime !== "baseline" && (
          <small className={delta < 0 ? "positive" : delta > 0 ? "adverse" : ""}>
            {delta > 0 ? "+" : ""}{money(delta)}
            <span className="sr-only"> vs Today</span>
          </small>
        )}
        <span className="sr-only"> seven-year modeled losses. Open Monte Carlo comparison</span>
      </button>
      <figcaption>
        2026–2032 modeled losses · {money(result.peakInsurerDrainUsdB)} peak insurer hit{" "}
        {breaches.length > 0 && <span className="adverse">{breaches.join(" · ")}</span>}
      </figcaption>
      {hint && (
        <div className="explore-hint">
          <span>{hint} any building for SEC filings · Drag to orbit under the table</span>
          <button aria-label="Dismiss hint" onClick={onDismissHint}><X size={14} /></button>
        </div>
      )}
    </figure>
  );
}
