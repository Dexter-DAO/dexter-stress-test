import { ArrowUpRight } from "lucide-react";
import type { SectorId, SimulationResult } from "../engine/types";
import { money } from "./model";

interface RibbonProps {
  result: SimulationResult;
  baseline: SimulationResult;
  onSelect: (sector: SectorId) => void;
  onCompare: () => void;
}

function AnnualTrace({ values, label }: { values: number[]; label: string }) {
  const peak = Math.max(1, ...values);
  const points = values.map((value, index) => `${index * 14 + 2},${26 - value / peak * 23}`);
  return (
    <svg viewBox="0 0 88 29" className="annual-trace" role="img" aria-label={`Annual ${label}, 2026 to 2032: ${values.map(money).join(", ")}`}>
      <polygon points={`2,28 ${points.join(" ")} 86,28`} fill="currentColor" opacity=".1" />
      <polyline points={points.join(" ")} stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" fill="none" />
      <circle cx="86" cy={26 - values[values.length - 1] / peak * 23} r="2" fill="currentColor" />
    </svg>
  );
}

function Delta({ value, base, warn }: { value: number; base: number; warn: boolean }) {
  const diff = value - base;
  if (Math.abs(diff) < 0.005) return <span className="badge">Unchanged</span>;
  const sign = diff > 0 ? "+" : "";
  const percent = base > 0 ? ` (${sign}${(diff / base * 100).toFixed(1)}%)` : "";
  return (
    <span className={`badge delta ${diff > 0 ? "adverse" : "positive"}`} title="Change vs. Today's System">
      {sign}{money(diff)}{warn && diff > 0 ? " BACKFIRE" : percent}
    </span>
  );
}

export default function TelemetryRibbon({ result, baseline, onSelect, onCompare }: RibbonProps) {
  const today = result.regime === "baseline";
  const change = result.totalLossesUsdB - baseline.totalLossesUsdB;
  const c1 = result.peakNaicC1Mult;
  return (
    <section className="telemetry-cards" aria-label="Seven-year system metrics">
      <button className="metric panel metric-loss" onClick={onCompare} title="Annual losses, 2026–2032. Open the 500-path comparison.">
        <span className="metric-label">
          <span className="wide-metric">7-Yr System Losses</span>
          <span className="phone-metric">7-Yr Losses</span>
        </span>
        <span className="metric-row">
          <strong>{money(result.totalLossesUsdB)}</strong>
          {today ? (
            <AnnualTrace values={result.yearlyTrace.map(f => f.yearLossesUsdB)} label="losses" />
          ) : (
            <Delta value={result.totalLossesUsdB} base={baseline.totalLossesUsdB} warn={result.regime === "cf1_micro_only"} />
          )}
        </span>
        <small className="phone-metric">
          {today ? `Inj. ${money(result.totalInjectionsUsdB)}` :
            <span className={change > 0 ? "adverse" : change < 0 ? "positive" : ""}>
              {change > 0 ? "+" : ""}{money(change)} vs base
            </span>}
        </small>
      </button>
      <button className="metric panel wide-metric" onClick={onCompare} title="Annual distress injections, 2026–2032. Open the 500-path comparison.">
        <span className="metric-label">Balance-Sheet Injections</span>
        <span className="metric-row">
          <strong>{money(result.totalInjectionsUsdB)}</strong>
          {today ? (
            <AnnualTrace values={result.yearlyTrace.map(f => f.yearDistressInjectionsUsdB)} label="injections" />
          ) : (
            <Delta value={result.totalInjectionsUsdB} base={baseline.totalInjectionsUsdB} warn={false} />
          )}
        </span>
      </button>
      <button className="metric panel" onClick={() => onSelect("insurers_private_credit_spvs")} title="Inspect life insurers and credit SPVs">
        <span className="metric-label">
          <span className="wide-metric">Peak NAIC Insurer Drain</span>
          <span className="phone-metric">Peak Drain</span>
          <ArrowUpRight size={13} />
        </span>
        <span className="metric-row">
          <strong>{money(result.peakInsurerDrainUsdB)}</strong>
          <span className={`badge ${c1 >= 8.64 ? "adverse" : c1 >= 3.25 ? "caution" : ""}`}>{c1.toFixed(2)}x C-1</span>
        </span>
      </button>
      {[
        { label: "Broadcom FY28 h*", symbol: "AVGO", h: result.avgoFy28HStar, breach: result.avgoRealizedBreach, years: "FY27–28" },
        { label: "Nvidia FY29 h*", symbol: "NVDA", h: result.nvdaPostFy29HStar, breach: result.nvdaRealizedBreach, years: "FY29–30" },
      ].map(({ label, symbol, h, breach, years }) => (
        <button
          key={label}
          className="metric panel metric-issuer"
          onClick={() => onSelect("chipmakers_oems")}
          title={`Lowest solvency threshold in ${years}. Inspect chipmakers and OEMs.`}
        >
          <span className="metric-label">
            <span className="wide-metric">{label}</span>
            <span className="phone-metric">{symbol}</span>
            <ArrowUpRight size={13} />
          </span>
          <span className="metric-row">
            <strong>{h.toFixed(3)}</strong>
            <span className={`badge ${breach ? "adverse" : "positive"}`}>{breach ? "BREACH" : "SOLVENT"}</span>
          </span>
        </button>
      ))}
    </section>
  );
}
