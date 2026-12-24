import { ArrowRight } from "lucide-react";
import { MONTE_CARLO_500_VERIFIED as mc } from "../engine/edgarData";
import type { RegimeId, SimulationResult } from "../engine/types";
import type { CameraView } from "../scene/layout";
import { money } from "./model";

interface Beat {
  title: string;
  year: number;
  regime: RegimeId;
  view: CameraView;
  caption: (result: SimulationResult, baseline: SimulationResult) => string;
}

const paths = (percent: number) =>
  `${percent === 100 ? "all" : `${Math.round(mc.nPaths * percent / 100)} of`} ${mc.nPaths} simulations`;

export const beats: Beat[] = [
  {
    title: "The AI Economy on One Table",
    year: 2026, regime: "baseline", view: "diorama",
    caption: () => "The buildings represent NVIDIA, Oracle, CoreWeave, Apollo, JPMorgan and their peers. The lines trace leases, chip orders and loan guarantees from 51 SEC filings. Choose Next to see what happens when credit dries up.",
  },
  {
    title: "When 2028 Hits",
    year: 2028, regime: "baseline", view: "diorama",
    caption: r => `In this scenario, AI revenue growth slows and bond markets freeze. Oracle loses access to its $10B credit line and insurers lose $${Math.round(r.peakInsurerDrainUsdB)}B in capital. Seven-year losses reach ${money(r.totalLossesUsdB)}. Select any building to see its SEC filings.`,
  },
  {
    title: "Why Uncapped Credit Backfires",
    year: 2028, regime: "cf1_micro_only", view: "diorama",
    caption: (r, base) => `The red strands show several lenders counting on the same guarantee. Suppliers borrow faster, but Broadcom and NVIDIA run short of cash when the claims come due. Losses rise in ${paths(mc.cf1WorsensPct)}. The extra cost here is ${money(r.totalLossesUsdB - base.totalLossesUsdB)}.`,
  },
  {
    title: "Look Underneath the Table",
    year: 2032, regime: "baseline", view: "basement",
    caption: () => "Each dark tower shows one sector's losses under today's rules, one floor per year from 2026 to 2032. Deeper floors mean bigger losses on the same dollar scale. Select Loss Basement or drag below the horizon to return here.",
  },
  {
    title: "Flip Dexter On",
    year: 2032, regime: "cf2_full_dexter", view: "basement",
    caption: (r, base) => `Lenders cap each backer's total guarantees. Reserves earn Treasury interest. The $989M Delta Forge escrow tank drains as the arcs turn green. Losses fall ${money(base.totalLossesUsdB - r.totalLossesUsdB)} here, with savings in ${paths(mc.cf2ReducesPct)}. Drag the timeline, pick a building or try Controls.`,
  },
];

interface TourProps {
  step: number;
  leaving: boolean;
  result: SimulationResult;
  baseline: SimulationResult;
  onStep: (index: number) => void;
  onExit: () => void;
}

export default function GuidedTour({ step, leaving, result, baseline, onStep, onExit }: TourProps) {
  const beat = beats[step];
  const last = step === beats.length - 1;
  return (
    <section className="guided-tour" id="guided-tour" aria-label="Walkthrough" inert={leaving}>
      <div aria-live="polite" aria-atomic="true">
        <h2><span className="sr-only">Step {step + 1} of {beats.length}: </span>{beat.title}</h2>
        <p>{beat.caption(result, baseline)}</p>
      </div>
      <button className="tour-skip" title="Skip walkthrough (Esc)" onClick={onExit}>Skip</button>
      <div className="tour-nav">
        <span className="tour-index" aria-hidden="true">{step + 1} / {beats.length}</span>
        <div className="tour-progress" aria-hidden="true">
          <i style={{ transform: `scaleX(${(step + 1) / beats.length})` }} />
        </div>
        <button disabled={!step} onClick={() => onStep(step - 1)}>Back</button>
        <button className="tour-next" onClick={() => last ? onExit() : onStep(step + 1)}>
          {last ? "Explore" : "Next"}<ArrowRight size={17} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
