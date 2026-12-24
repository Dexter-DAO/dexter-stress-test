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
    title: "The Map",
    year: 2026, regime: "baseline", view: "diorama",
    caption: () => "Every landmark is a company from 51 SEC filings (NVIDIA, Oracle, CoreWeave, Apollo, JPMorgan), connected by the leases, chip orders, and credit guarantees behind the AI buildout.",
  },
  {
    title: "2028 Credit Crunch",
    year: 2028, regime: "baseline", view: "diorama",
    caption: r => `When AI revenue slows and bond markets freeze in 2028, Oracle's $10B revolver locks up, insurers lose $${Math.round(r.peakInsurerDrainUsdB)}B in surplus, and seven-year losses reach ${money(r.totalLossesUsdB)}. Click any district to read the underlying filings.`,
  },
  {
    title: "Uncapped Credit",
    year: 2028, regime: "cf1_micro_only", view: "diorama",
    caption: (r, base) => `Faster supply-chain credit without a shared cap per guarantor makes the crash worse in ${paths(mc.cf1WorsensPct)}. Multiple lenders count on the same backing, pushing Broadcom and NVIDIA short of cash and adding ${money(r.totalLossesUsdB - base.totalLossesUsdB)} in losses.`,
  },
  {
    title: "The Loss Basement",
    year: 2032, regime: "baseline", view: "basement",
    caption: () => "Beneath the table, each dark tower stacks a sector's cumulative losses one floor per year from 2026 through 2032. You can orbit underneath the table at any time.",
  },
  {
    title: "With Dexter",
    year: 2032, regime: "cf2_full_dexter", view: "basement",
    caption: (r, base) => `Capping total guarantees per backer across lenders while keeping reserves invested in Treasuries drains the $989M Delta Forge escrow tank, turns the guarantee arcs green, and cuts losses by ${money(base.totalLossesUsdB - r.totalLossesUsdB)} (with savings in ${paths(mc.cf2ReducesPct)}).`,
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
