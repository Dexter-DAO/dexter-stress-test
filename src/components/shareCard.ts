import { SCENARIO_PRESETS, SECTOR_LABELS, SECTORS } from "../engine/edgarData";
import type { SimulationInputParams, SimulationResult } from "../engine/types";
import type { ScenePhoto } from "../scene/camera";
import { CAMERA_VIEWS, cumulativeLoss, type CameraView } from "../scene/layout";
import { lastYear, money, regimes } from "./model";

export interface ShareView {
  params: SimulationInputParams;
  year: number;
  camera: CameraView;
  result: SimulationResult;
  baseline: SimulationResult;
}

const ipo = {
  pre_ipo: "pre-IPO burn",
  post_ipo_fixed: "fixed post-IPO burn",
  post_ipo_scaled: "1.6x post-IPO burn",
};
const basementCaption = "The AI economy, including the part underneath.";

export function describeView({ params: p, year, result, baseline, camera }: ShareView, link: string) {
  const scenario = SCENARIO_PRESETS.find(s => s.id === p.scenarioId)?.shortLabel ?? "Custom";
  const regime = regimes.find(r => r.id === result.regime)!.label;
  const lossChange = result.totalLossesUsdB - baseline.totalLossesUsdB;
  const delta = `${lossChange > 0 ? "+" : ""}${money(lossChange)}`;
  const rate = `${p.rateShockBps > 0 ? "+" : ""}${p.rateShockBps} bps`;
  const bonds = p.bondMarketsClosed2829 ? "bonds frozen" : "bonds open";
  const exports = p.exportShock ? "export shock" : "normal exports";
  const post = [
    ...(camera === "basement" ? [basementCaption] : []),
    `${scenario}, ${year}. ${regime}: ${money(result.totalLossesUsdB)} in 7-year losses${lossChange ? ` (${delta} vs baseline)` : ""}.`,
    `${p.revenueMultiplier.toFixed(2)}x AI revenue, ${p.plannedGw2032} GW, ${p.gpuLife.toFixed(1)}-year GPUs, ${rate}, ${bonds}, ${exports}, ${ipo[p.anthropicIpoMode]}.`,
    link,
  ].join("\n");
  return {
    post, camera, year, scenario, regime, delta, lossChange, result,
    filename: `stress-dexter-${scenario.split(" ")[0]}-${result.regime}-${year}-${camera}.png`,
    pill: `${scenario} · ${year} · ${regime} · ${CAMERA_VIEWS[camera]}`,
  };
}

type Context = CanvasRenderingContext2D;
type Card = ReturnType<typeof describeView>;
export const art = { x: 382, y: 127, width: 1184, height: 666 };
const ink = "#ECEAE3", muted = "#A9AEAF", mint = "#4BD6A5", red = "#FF7871";
const rule = "#35383A";
const accents = { baseline: "#D8D4CB", cf1_micro_only: red, cf2_full_dexter: mint };
const mono = (size: number) => `500 ${size}px "IBM Plex Mono", monospace`;
const inter = (size: number, weight = 500) => `${weight} ${size}px Inter, sans-serif`;

function drawViewport(ctx: Context, source: ScenePhoto, view: Card) {
  ctx.save();
  ctx.translate(art.x, art.y);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source.canvas, 0, 0, art.width, art.height);
  // Re-typeset the projected readings at export resolution, never scale DOM
  // labels, which would be particularly blurry on narrow screens.
  const section = view.camera === "basement";
  const placed: { x: number; y: number; w: number }[] = [];
  for (const label of source.labels.slice().sort((a,b) => a.y - b.y)) {
    const text = SECTOR_LABELS[label.id].short;
    ctx.font = mono(14);
    const amountWidth = section ? ctx.measureText(label.reading).width : 0;
    ctx.font = inter(15, 600);
    const w = Math.max(amountWidth, ctx.measureText(text).width) + 20;
    const x = Math.min(art.width - w / 2 - 2, Math.max(w / 2 + 2, label.x));
    const h = section ? 47 : 29;
    let y = Math.max(h / 2, Math.min(art.height - h / 2, label.y));
    for (const other of placed) {
      if (Math.abs(other.x - x) < (w + other.w) / 2 + 4 && Math.abs(other.y - y) < h + 4) {
        y = other.y + 1.5 * h + 4 <= art.height ? other.y + h + 4 : other.y - h - 4;
      }
    }
    if (y < 0) continue;
    ctx.fillStyle = "#111315EE";
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y - h / 2, w, h, 4);
    ctx.fill();
    ctx.strokeStyle = rule;
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillStyle = ink;
    ctx.fillText(text, x, y + (section ? -8 : 1));
    if (section) {
      ctx.font = mono(14);
      ctx.fillStyle = label.color;
      ctx.fillText(label.reading, x, y + 11);
    }
    placed.push({ x, y, w });
  }
  ctx.restore();
}

function drawSectorTotals(ctx: Context, view: Card) {
  const losses = SECTORS.map(id => cumulativeLoss(view.result.yearlyTrace, view.year, id));
  const peak = Math.max(1, ...losses);
  ctx.fillStyle = ink;
  ctx.font = inter(26, 600);
  ctx.fillText(`Sector losses through ${view.year}`, 448, 198);
  SECTORS.forEach((sector, i) => {
    const y = 273 + i * 72;
    ctx.font = inter(21);
    ctx.fillStyle = muted;
    ctx.fillText(SECTOR_LABELS[sector].name, 448, y);
    ctx.fillStyle = rule;
    ctx.fillRect(756, y - 7, 602, 14);
    ctx.fillStyle = accents[view.result.regime];
    ctx.fillRect(756, y - 7, 602 * losses[i] / peak, 14);
    ctx.font = mono(22);
    ctx.fillText(money(losses[i]), 1388, y);
  });
}

export function renderShareCard(view: Card, source: ScenePhoto | null) {
  const card = document.createElement("canvas");
  card.width = 1600;
  card.height = 900;
  const ctx = card.getContext("2d");
  if (!ctx) throw new Error("Missing 2D canvas");
  const { result: r, year, delta, lossChange } = view;
  const accent = accents[r.regime];
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#090B0E";
  ctx.fillRect(0, 0, card.width, card.height);
  ctx.fillStyle = rule;
  for (const y of [108, 818]) ctx.fillRect(44, y, 1512, 1);
  ctx.fillRect(359, 146, 1, 631);
  ctx.fillStyle = ink;
  ctx.font = inter(43, 600);
  ctx.fillText(view.camera === "basement" ? basementCaption : "The 2027 AI Buildout Stress Test", 44, 58);
  ctx.textAlign = "right";
  ctx.fillStyle = accent;
  ctx.font = mono(24);
  ctx.fillText("stress.dexter.cash", 1556, 58);
  ctx.textAlign = "left";
  ctx.font = mono(20);
  ctx.fillText(`${year} / ${CAMERA_VIEWS[view.camera]}`, 44, 159);
  ctx.font = inter(26, 600);
  ctx.fillStyle = ink;
  ctx.fillText(view.scenario, 44, 208, 280);
  ctx.font = inter(23);
  ctx.fillStyle = accent;
  ctx.fillText(view.regime, 44, 245);
  ctx.fillStyle = muted;
  ctx.font = inter(21);
  ctx.fillText("Seven-year losses", 44, 326);
  ctx.font = mono(53);
  ctx.fillStyle = ink;
  ctx.fillText(money(r.totalLossesUsdB), 41, 381, 288);
  ctx.fillStyle = lossChange > 0 ? red : lossChange < 0 ? mint : muted;
  ctx.font = mono(18);
  ctx.fillText(r.regime === "baseline" ? "2026–2032" : `${delta} vs baseline`, 44, 431, 280);
  const metrics = [
    year === lastYear ? ["Built by 2032", `${r.realizedGw2032.toFixed(1)} GW`, ink] :
      [`Through ${year}`, money(cumulativeLoss(r.yearlyTrace, year)), ink],
    ["Injections", money(r.totalInjectionsUsdB), ink],
    ["Peak drain", money(r.peakInsurerDrainUsdB), ink],
    ["Broadcom", r.avgoRealizedBreach ? "BREACH" : "SOLVENT", r.avgoRealizedBreach ? red : mint],
    ["NVIDIA", r.nvdaRealizedBreach ? "BREACH" : "SOLVENT", r.nvdaRealizedBreach ? red : mint],
  ];
  metrics.forEach(([name, value, color], i) => {
    const y = 513 + i * 56;
    ctx.fillStyle = rule;
    ctx.fillRect(44, y - 28, 278, 1);
    ctx.font = inter(18);
    ctx.fillStyle = muted;
    ctx.fillText(name, 44, y);
    ctx.fillStyle = color;
    ctx.font = mono(19);
    ctx.textAlign = "right";
    ctx.fillText(value, 322, y);
    ctx.textAlign = "left";
  });
  if (source) drawViewport(ctx, source, view);
  else drawSectorTotals(ctx, view);
  ctx.fillStyle = muted;
  ctx.font = mono(19);
  ctx.fillText("Track 15.3 v3.1 · Zero-Lookahead · 60 Documents / 51 SEC Filings", 44, 859);
  ctx.textAlign = "right";
  ctx.fillText("DEXTER", 1556, 859);
  return card;
}
