import type { SectorId, SimulationResult } from "../engine/types";
import { money } from "./model";

interface RibbonProps {
  result: SimulationResult;
  baseline: SimulationResult;
  onSelect: (sector: SectorId) => void;
  onCompare: () => void;
}

function Delta({ value, base }: { value: number; base: number }) {
  const diff = value - base;
  if (Math.abs(diff) < 0.005) return <small>Unchanged</small>;
  const sign = diff > 0 ? "+" : "";
  const percent = base > 0 ? ` (${sign}${(diff / base * 100).toFixed(1)}%)` : "";
  return (
    <small className={diff > 0 ? "adverse" : "positive"} title={`Change vs. baseline${percent}`}>
      {sign}{money(diff)}<span className="sr-only"> vs. baseline</span>
    </small>
  );
}

export default function TelemetryRibbon({ result, baseline, onSelect, onCompare }: RibbonProps) {
  const comparing = result.regime !== "baseline";
  const c1 = result.peakNaicC1Mult;
  return (
    <section className="ledger" aria-label="Seven-year system metrics">
      {([
        ["totalLossesUsdB", "7-Yr Losses"],
        ["totalInjectionsUsdB", "Injections"],
      ] as const).map(([key, label]) => (
        <button key={key} className="metric" onClick={onCompare} aria-haspopup="dialog"
          title={`${label}, 2026–2032. Open the 500-path comparison.`}>
          <strong data-long={result[key] >= 1000}>{money(result[key])}</strong>
          <span className="metric-label">{label}</span>
          {comparing && <Delta value={result[key]} base={baseline[key]} />}
          {!comparing && key === "totalLossesUsdB" && (
            <small className="phone-metric">Inj. {money(result.totalInjectionsUsdB)}</small>
          )}
        </button>
      ))}
      <button className="metric" onClick={() => onSelect("insurers_private_credit_spvs")} title="Inspect life insurers and credit SPVs">
        <strong>{money(result.peakInsurerDrainUsdB)}</strong>
        <span className="metric-label">
          <span className="wide-metric">Peak Insurer Drain</span>
          <span className="phone-metric">Peak Drain</span>
        </span>
        <small className={c1 >= 8.64 ? "adverse" : c1 >= 3.25 ? "caution" : ""}>{c1.toFixed(2)}x C-1</small>
      </button>
      {[
        { label: "Broadcom FY28", symbol: "AVGO FY28", h: result.avgoFy28HStar, breach: result.avgoRealizedBreach, years: "FY27–28" },
        { label: "Nvidia FY29", symbol: "NVDA FY29", h: result.nvdaPostFy29HStar, breach: result.nvdaRealizedBreach, years: "FY29–30" },
      ].map(({ label, symbol, h, breach, years }) => (
        <button
          key={label}
          className="metric metric-issuer"
          onClick={() => onSelect("chipmakers_oems")}
          title={`Lowest solvency threshold (h*) in ${years}. Inspect chipmakers and OEMs.`}
        >
          <strong>{h.toFixed(3)}</strong>
          <span className="metric-label">
            <span className="wide-metric">{label}</span>
            <span className="phone-metric">{symbol}</span>
          </span>
          <small className={breach ? "adverse" : "positive"}>{breach ? "BREACH" : "SOLVENT"}</small>
        </button>
      ))}
    </section>
  );
}
