import { defaultParamsFromPreset, SCENARIO_PRESETS, SECTORS, YEARS } from "../engine/edgarData";
import type { RegimeId, SectorId, SimulationInputParams, ThreeRegimeComparison } from "../engine/types";
import type { CameraView } from "../scene/layout";

export const appName = "The AI Balance Sheet";
export const wordmark = "/dexter-wordmark-white.svg";
export const phoneView = "(max-width: 640px) and (orientation: portrait)";

export const regimes = [
  { id: "baseline", result: "baseline", label: "Baseline", detail: "Today's system" },
  { id: "cf1_micro_only", result: "cf1", label: "Micro-Only", detail: "CF1 · Fast credit without an exposure cap" },
  { id: "cf2_full_dexter", result: "cf2", label: "Full Dexter", detail: "CF2 · Conserved guarantees from 2027" },
] as const satisfies ReadonlyArray<{
  id: RegimeId;
  result: keyof ThreeRegimeComparison;
  label: string;
  detail: string;
}>;

export const ipoModes = [
  { id: "pre_ipo", label: "Pre-IPO", detail: "$146.8B" },
  { id: "post_ipo_fixed", label: "Post-IPO", detail: "Fixed" },
  { id: "post_ipo_scaled", label: "Post-IPO", detail: "Scaled 1.6x" },
] as const;

export const sliders = [
  { key: "revenueMultiplier", query: "rev", label: "End-user AI revenue", min: 0.4, max: 2, step: 0.05, display: (n: number) => `${n.toFixed(2)}x` },
  { key: "plannedGw2032", query: "gw", label: "Planned 2032 capacity", min: 80, max: 188.4, step: 1, display: (n: number) => `${n} GW` },
  { key: "gpuLife", query: "gpu", label: "GPU economic life", min: 4, max: 6, step: 0.5, display: (n: number) => `${n.toFixed(1)} yrs` },
  { key: "rateShockBps", query: "rate", label: "Real interest rate shock", min: -75, max: 225, step: 25, display: (n: number) => `${n > 0 ? "+" : ""}${n} bps` },
] as const;

export type Slider = (typeof sliders)[number];
export type ModalId = "monte-carlo" | "watchlist" | "share";
export const firstYear = YEARS[0];
export const lastYear = YEARS[YEARS.length - 1];

export function sliderValue(slider: Slider, n: number) {
  const { min, max, step } = slider;
  const tick = min + Math.round((n - min) / step) * step;
  // The final GW interval is 188 to 188.4, shorter than a full tick.
  if (Math.abs(n - max) < Math.abs(n - tick)) return max;
  return Number(Math.min(max, Math.max(min, tick)).toFixed(2));
}

export function readView(search: string) {
  const q = new URLSearchParams(search);
  const preset = SCENARIO_PRESETS.find(p => p.id.split("_")[0] === q.get("s"));
  const params = defaultParamsFromPreset(preset?.id);
  const regime = regimes.find(r => r.id === q.get("r"))?.id ?? "baseline";
  const year = YEARS.find(y => String(y) === q.get("y")) ?? 2028;
  const sector = SECTORS.find(s => s === q.get("sector")) ?? null;
  const camera = q.get("view");
  const view: CameraView = camera === "map" || camera === "basement" ? camera : "diorama";
  for (const slider of sliders) {
    const raw = q.get(slider.query)?.trim();
    if (raw && Number.isFinite(Number(raw))) {
      params[slider.key] = sliderValue(slider, Number(raw));
    }
  }
  const flag = (key: string, fallback: boolean) =>
    q.get(key) === "1" ? true : q.get(key) === "0" ? false : fallback;
  params.bondMarketsClosed2829 = flag("bonds", params.bondMarketsClosed2829);
  params.exportShock = flag("exp", params.exportShock);
  params.anthropicIpoMode = ipoModes.find(m => m.id === q.get("anth"))?.id ?? "pre_ipo";
  return { params, regime, year, sector, view };
}

export function permalink(
  params: SimulationInputParams, regime: RegimeId, year: number, sector: SectorId | null, view: CameraView = "diorama",
) {
  const url = new URL(window.location.href);
  const q = url.searchParams;
  q.set("s", params.scenarioId.split("_")[0]);
  q.set("r", regime);
  q.set("y", String(year));
  q.set("view", view);
  for (const { key, query } of sliders) q.set(query, String(params[key]));
  q.set("bonds", params.bondMarketsClosed2829 ? "1" : "0");
  q.set("exp", params.exportShock ? "1" : "0");
  q.set("anth", params.anthropicIpoMode);
  if (sector) q.set("sector", sector);
  else q.delete("sector");
  return url.href;
}

const billions = new Intl.NumberFormat("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
export const money = (n: number) => `${n < 0 ? "-" : ""}$${billions.format(Math.abs(n))}B`;
export const stressColor = (value: number) =>
  value >= 0.7 ? "var(--red)" : value >= 0.4 ? "var(--amber)" : "var(--mint)";
