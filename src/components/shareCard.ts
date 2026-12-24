import { SCENARIO_PRESETS, SECTOR_LABELS, SECTORS } from "../engine/edgarData";
import type { SimulationInputParams, SimulationResult } from "../engine/types";
import { northRail, type ScenePhoto } from "../scene/camera";
import { CAMERA_VIEWS, cumulativeLoss, type CameraView } from "../scene/layout";
import { appName, lastYear, money, rateChange, regimes, sectorName, wordmark } from "./model";

export interface ShareView {
  params: SimulationInputParams;
  year: number;
  camera: CameraView;
  result: SimulationResult;
  baseline: SimulationResult;
}

const ipo = {
  pre_ipo: "Anthropic stays private",
  post_ipo_fixed: "Anthropic goes public and keeps its budget",
  post_ipo_scaled: "Anthropic goes public and spends 1.6x as much",
};
export function describeView({ params: p, year, result, baseline, camera }: ShareView, link: string) {
  const scenario = SCENARIO_PRESETS.find(s => s.id === p.scenarioId)?.shortLabel ?? "Custom";
  const regime = regimes.find(r => r.id === result.regime)!.label;
  const lossChange = result.totalLossesUsdB - baseline.totalLossesUsdB;
  const delta = `${lossChange > 0 ? "+" : ""}${money(lossChange)}`;
  const rate = `interest rates ${rateChange(p.rateShockBps)}`;
  const bonds = p.bondMarketsClosed2829 ? "bonds frozen" : "bonds open";
  const exports = p.exportShock ? "export shock" : "normal exports";
  const post = [
    `${scenario}, ${year}. ${regime}: ${money(result.totalLossesUsdB)} in modeled 7-year losses${lossChange ? ` (${delta} vs Today)` : ""}.`,
    `${p.revenueMultiplier.toFixed(2)}x AI revenue, ${p.plannedGw2032} GW, ${p.gpuLife.toFixed(1)}-year GPUs, ${rate}, ${bonds}, ${exports}, ${ipo[p.anthropicIpoMode]}.`,
    link,
  ].join("\n");
  return {
    post, camera, year, scenario, regime, delta, lossChange, result,
    filename: `stress-dexter-${scenario.split(" ")[0]}-${result.regime}-${year}-${camera}.png`,
    summary: `${scenario} · ${year} · ${regime} · ${CAMERA_VIEWS[camera]}`,
  };
}

type Context = CanvasRenderingContext2D;
type Card = ReturnType<typeof describeView>;
export const art = { x: 388, y: 132, width: 1190, height: 732 };
const ink = "#F4F3EF", muted = "#B3B8BE", mint = "#4BD6A5", red = "#FF7871";
const rule = "#2B2F33";
const accents = { baseline: "#D8D4CB", cf1_micro_only: red, cf2_full_dexter: mint };
const mono = (size: number) => `500 ${size}px "IBM Plex Mono", monospace`;
const inter = (size: number, weight = 500) => `${weight} ${size}px Inter, sans-serif`;

function drawViewport(ctx: Context, source: ScenePhoto, view: Card) {
  ctx.save();
  ctx.translate(art.x, art.y);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source.canvas, 0, 0, art.width, art.height);
  // Project the survey pins into print space. The export is the same size
  // whether it came from a phone, a desktop or an open filing drawer.
  ctx.textAlign = "center";
  ctx.letterSpacing = "-0.35px";
  for (const above of [true, false]) {
    const row = source.labels.filter(pin => northRail(pin.id, view.camera, false) === above).sort((a, b) => a.x - b.x);
    if (!row.length) continue;
    const edge = above ? 57 : Math.min(art.height - 64, Math.max(...row.map(pin => pin.y)) + 85);
    const inset = view.camera === "basement" ? 68 : 25;
    row.forEach((label, index) => {
      const x = inset + (index + .5) * (art.width - 2 * inset) / row.length;
      const y = above ? edge - 40 : edge + 20;
      ctx.strokeStyle = "#B3B8BE75";
      ctx.beginPath();
      ctx.moveTo(label.x, label.y);
      ctx.lineTo(x, edge);
      ctx.stroke();
      ctx.font = inter(19, 540);
      ctx.fillStyle = ink;
      ctx.fillText(sectorName(label.id), x, y);
      ctx.font = mono(17);
      ctx.fillStyle = label.color;
      ctx.fillText(label.reading, x, y + 24);
    });
  }
  ctx.restore();
}

function drawSectorTotals(ctx: Context, view: Card) {
  const losses = SECTORS.map(id => cumulativeLoss(view.result.yearlyTrace, view.year, id));
  const peak = Math.max(1, ...losses);
  ctx.fillStyle = ink;
  ctx.font = inter(26, 550);
  ctx.fillText(`Sector losses through ${view.year}`, 448, 198);
  SECTORS.forEach((sector, i) => {
    const y = 273 + i * 72;
    ctx.font = inter(21);
    ctx.fillStyle = muted;
    ctx.fillText(SECTOR_LABELS[sector].name, 448, y, 295);
    ctx.fillStyle = rule;
    ctx.fillRect(756, y - 7, 602, 14);
    ctx.fillStyle = accents[view.result.regime];
    ctx.fillRect(756, y - 7, 602 * losses[i] / peak, 14);
    ctx.font = mono(22);
    ctx.fillText(money(losses[i]), 1388, y);
  });
}

export async function renderShareCard(view: Card, source: ScenePhoto | null) {
  const logo = new Image(750, 250);
  logo.src = wordmark;
  await Promise.all([logo.decode(), document.fonts.ready]);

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
  ctx.drawImage(logo, 41, 26, 210, 70);
  ctx.strokeStyle = "#777B81";
  ctx.beginPath();
  ctx.moveTo(287, 40);
  ctx.lineTo(273, 82);
  ctx.stroke();
  ctx.fillStyle = ink;
  ctx.font = inter(37, 540);
  ctx.letterSpacing = "-1px";
  ctx.fillText(appName, 308, 62);
  ctx.textAlign = "right";
  ctx.fillStyle = muted;
  ctx.font = inter(25);
  ctx.letterSpacing = "-0.4px";
  const focus = source?.focus ? `${sectorName(source.focus)} · ` : "";
  ctx.fillText(`${focus}${CAMERA_VIEWS[view.camera]} · ${year}`, 1556, 62);
  ctx.fillStyle = rule;
  ctx.fillRect(44, 118, 1512, 1);

  ctx.textAlign = "left";
  ctx.font = inter(32, 545);
  ctx.letterSpacing = "-0.8px";
  ctx.fillStyle = ink;
  ctx.fillText(view.scenario, 44, 202, 320);
  ctx.font = inter(25);
  ctx.fillStyle = accent;
  ctx.fillText(view.regime, 44, 242);
  ctx.fillStyle = ink;
  ctx.font = mono(r.totalLossesUsdB >= 1000 ? 60 : 76);
  ctx.letterSpacing = "-4px";
  ctx.fillText(money(r.totalLossesUsdB), 39, 355, 318);
  ctx.fillStyle = muted;
  ctx.letterSpacing = "-0.4px";
  ctx.font = inter(24, 460);
  ctx.fillText("2026–2032 modeled losses", 44, 417);
  if (r.regime !== "baseline") {
    ctx.fillStyle = lossChange > 0 ? red : lossChange < 0 ? mint : muted;
    ctx.font = mono(20);
    ctx.fillText(`${delta} vs Today`, 44, 457);
  }
  const metrics = [
    year === lastYear ? ["Built by 2032", `${r.realizedGw2032.toFixed(1)} GW`, ink] :
      [`Through ${year}`, money(cumulativeLoss(r.yearlyTrace, year)), ink],
    ["Cash injections", money(r.totalInjectionsUsdB), ink],
    ["Peak insurer hit", money(r.peakInsurerDrainUsdB), ink],
    ["Broadcom 2027–28", r.avgoRealizedBreach ? "Breach" : "Solvent", r.avgoRealizedBreach ? red : mint],
    ["NVIDIA 2029–30", r.nvdaRealizedBreach ? "Breach" : "Solvent", r.nvdaRealizedBreach ? red : mint],
  ];
  metrics.forEach(([name, value, color], i) => {
    const y = 543 + i * 65;
    ctx.fillStyle = rule;
    ctx.fillRect(44, y - 32, 312, 1);
    ctx.font = inter(20, 460);
    ctx.fillStyle = muted;
    ctx.fillText(name, 44, y);
    ctx.fillStyle = color;
    ctx.font = mono(21);
    ctx.textAlign = "right";
    ctx.fillText(value, 356, y);
    ctx.textAlign = "left";
  });
  if (source) drawViewport(ctx, source, view);
  else drawSectorTotals(ctx, view);
  return card;
}
