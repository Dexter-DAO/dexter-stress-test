import { ChevronLeft, ChevronRight } from "lucide-react";
import { MONTE_CARLO_500_VERIFIED as mc } from "../engine/edgarData";
import type { RegimeId, SectorId, SimulationInputParams, SimulationResult } from "../engine/types";
import { money } from "./model";

interface Beat {
  title: string;
  year: number;
  regime: RegimeId;
  mode: SimulationInputParams["anthropicIpoMode"];
  sector: SectorId | null;
  caption: (result: SimulationResult, baseline: SimulationResult) => string;
}

const savings = (value: number, baseline: number) => `${Math.round((1 - value / baseline) * 100)}%`;
const average = (100 * mc.cf2MeanSavingsUsdB / mc.regimes.baseline.lossesUsdB.mean).toFixed(1);

export const beats: Beat[] = [
  {
    title: "2026: Historical Commitments Locked",
    year: 2026, regime: "baseline", mode: "pre_ipo", sector: null,
    caption: () => "All three systems start with the same 2025-2026 builds and signed 2026-2027 commitments from 60 documents across 51 SEC filings. Only new financing changes from 2027 onward.",
  },
  {
    title: "2028 Crunch + Anthropic Burn Switch",
    year: 2028, regime: "baseline", mode: "post_ipo_scaled", sector: "chipmakers_oems",
    caption: r => `Bond markets close in 2028-29. The ${r.peakNaicC1Mult.toFixed(2)}x NAIC capital charge drains $${Math.round(r.peakInsurerDrainUsdB)}B from insurers. Anthropic scales compute spending 1.6x after its IPO, pushing Broadcom into an FY28 breach at h* = ${r.avgoFy28HStar.toFixed(3)}.`,
  },
  {
    title: "The Surprise: Fast Credit Alone Backfires",
    year: 2028, regime: "cf1_micro_only", mode: "pre_ipo", sector: null,
    caption: (r, base) => `Faster credit lets suppliers add claims against the same guarantees. Without a cap, this Stage-2 dilution pushes losses above today's system (+${money(r.totalLossesUsdB - base.totalLossesUsdB)}). Both Broadcom and Nvidia breach.`,
  },
  {
    title: "Dexter Conserved Rail (From 2027)",
    year: 2028, regime: "cf2_full_dexter", mode: "pre_ipo", sector: null,
    caption: (r, base) => `Dexter caps total claims on each guarantor. Idle reserves earn T-bill yield. T2 losses fall ${savings(r.totalLossesUsdB, base.totalLossesUsdB)} (${money(r.totalLossesUsdB - base.totalLossesUsdB)}) and insurer drain falls ${savings(r.peakInsurerDrainUsdB, base.peakInsurerDrainUsdB)}. Losses fell in all ${mc.nPaths} Monte Carlo paths (-${average}% on average). Broadcom and Nvidia breach rates fell to 0%.`,
  },
];

interface TourProps {
  step: number;
  result: SimulationResult;
  baseline: SimulationResult;
  onStep: (index: number) => void;
  onExit: () => void;
}

export default function GuidedTour({ step, result, baseline, onStep, onExit }: TourProps) {
  const beat = beats[step];
  const last = step === beats.length - 1;
  return (
    <section className="guided-tour panel" id="guided-tour" aria-label="Guided Tour">
      <h2>{beat.title}</h2>
      <div className="tour-nav">
        <span className="tour-index">{step + 1} / {beats.length}</span>
        <div className="tour-dots">
          {beats.map((item, index) => (
            <button
              key={item.title}
              aria-current={index === step ? "step" : undefined}
              aria-label={`Step ${index + 1}: ${item.title}`}
              title={item.title}
              onClick={() => onStep(index)}
            />
          ))}
        </div>
        <button disabled={!step} onClick={() => onStep(step - 1)}><ChevronLeft size={13} />Back</button>
        <button className="tour-next" onClick={() => last ? onExit() : onStep(step + 1)}>
          {last ? "Finish" : "Next"}{!last && <ChevronRight size={13} />}
        </button>
        <button title="Exit tour (Esc)" onClick={onExit}>Exit</button>
      </div>
      <p aria-live="polite" aria-atomic="true">{beat.caption(result, baseline)}</p>
    </section>
  );
}
