import { SCENARIO_PRESETS, SECTOR_LABELS, SECTORS } from "../engine/edgarData";
import type { SimulationInputParams, SimulationResult } from "../engine/types";
import { money, regimes } from "./model";

export interface ShareView {
  params: SimulationInputParams;
  year: number;
  result: SimulationResult;
  baseline: SimulationResult;
}

const ipo = {
  pre_ipo: "pre-IPO burn",
  post_ipo_fixed: "fixed post-IPO burn",
  post_ipo_scaled: "1.6x post-IPO burn",
};

export function describeView({ params: p, year, result, baseline }: ShareView, link: string) {
  const scenario = SCENARIO_PRESETS.find(s => s.id === p.scenarioId)?.shortLabel ?? "Custom";
  const regime = regimes.find(r => r.id === result.regime)!.label;
  const lossChange = result.totalLossesUsdB - baseline.totalLossesUsdB;
  const delta = `${lossChange > 0 ? "+" : ""}${money(lossChange)}`;
  const rate = `${p.rateShockBps > 0 ? "+" : ""}${p.rateShockBps} bps`;
  const bonds = p.bondMarketsClosed2829 ? "bonds frozen" : "bonds open";
  const exports = p.exportShock ? "export shock" : "normal exports";
  const post = [
    `${scenario}, ${year}. ${regime}: ${money(result.totalLossesUsdB)} in 7-year losses (${delta} vs. today).`,
    `${p.revenueMultiplier.toFixed(2)}x AI revenue, ${p.plannedGw2032} GW, ${p.gpuLife.toFixed(1)}-year GPUs, ${rate}, ${bonds}, ${exports}, ${ipo[p.anthropicIpoMode]}.`,
    link,
  ].join("\n");
  return {
    post,
    filename: `stress-dexter-${scenario.split(" ")[0]}-${result.regime}-${year}.png`,
    pill: `${scenario} · ${year} · ${regime}`,
    delta,
    lossChange,
    result,
  };
}

const ink = "#f1f5fc", muted = "#a9b9ce", green = "#58dfb1", red = "#ff798c";
const accents = { baseline: "#a7c8ef", cf1_micro_only: red, cf2_full_dexter: green };
const width = 1600, height = 900, top = 98, bottom = 704;
type Context = CanvasRenderingContext2D;

function panel(ctx: Context, x: number, y: number, w: number, h: number, color: string) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = "#ffffff26";
  ctx.stroke();
}

function drawViewport(ctx: Context, source: HTMLCanvasElement) {
  // Fit the camera's visible aperture, preserving aspect ratio even on phones.
  const box = source.getBoundingClientRect();
  const bounds = (s: string) => document.querySelector(s)?.getBoundingClientRect();
  const drawer = bounds(".xray");
  const sheet = drawer && box.width <= 515 && box.height > 540;
  const l = box.width > 1000 ? bounds(".control-dock")?.right ?? box.left : box.left;
  const r = drawer && !sheet ? drawer.left : box.right;
  const t = bounds(".telemetry")?.bottom ?? box.top;
  const b = sheet ? drawer.top : bounds(".timeline")?.top ?? box.bottom;
  const zoom = Math.min(width / Math.max(r - l, 1), (bottom - top) / Math.max(b - t, 1));
  const x = (width - (l + r) * zoom) / 2;
  const y = (bottom + top - (t + b) * zoom) / 2;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, top, width, bottom - top);
  ctx.clip();
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, x + box.left * zoom, y + box.top * zoom, box.width * zoom, box.height * zoom);

  // The sector labels are DOM overlays, so composite them in card pixels.
  ctx.font = '600 17px "Space Grotesk", sans-serif';
  ctx.textAlign = "center";
  for (const label of document.querySelectorAll<HTMLElement>(".contagion-field [data-sector]")) {
    if (getComputedStyle(label).visibility !== "visible") continue;
    const rect = label.getBoundingClientRect();
    const name = label.firstChild?.textContent ?? "";
    const w = ctx.measureText(name).width + 22;
    const cx = Math.min(width - w / 2 - 5, Math.max(w / 2 + 5, x + (rect.x + rect.width / 2) * zoom));
    const cy = Math.min(bottom - 18, Math.max(top + 18, y + (rect.y + rect.height / 2) * zoom));
    panel(ctx, cx - w / 2, cy - 15, w, 30, "#080f19eb");
    ctx.fillStyle = ink;
    ctx.fillText(name, cx, cy);
  }
  ctx.restore();
}

function drawSectorTotals(ctx: Context, result: SimulationResult) {
  const values = result.sectorLossesUsdB;
  const peak = Math.max(1, ...Object.values(values));
  ctx.fillStyle = ink;
  ctx.font = '600 28px "Space Grotesk", sans-serif';
  ctx.fillText("Seven-year losses by sector", 88, 162);
  SECTORS.forEach((sector, i) => {
    const y = 234 + i * 64;
    ctx.font = '500 22px Inter, sans-serif';
    ctx.fillStyle = muted;
    ctx.fillText(SECTOR_LABELS[sector].name, 88, y);
    ctx.fillStyle = "#192231";
    ctx.fillRect(460, y - 7, 850, 14);
    ctx.fillStyle = accents[result.regime];
    ctx.fillRect(460, y - 7, 850 * values[sector] / peak, 14);
    ctx.font = '500 23px "IBM Plex Mono", monospace';
    ctx.fillText(money(values[sector]), 1344, y);
  });
}

export function renderShareCard(view: ReturnType<typeof describeView>, source: HTMLCanvasElement | null) {
  const card = document.createElement("canvas");
  card.width = width;
  card.height = height;
  const ctx = card.getContext("2d");
  if (!ctx) throw new Error("Missing 2D canvas");
  const { result: r, pill, delta, lossChange } = view;
  const accent = accents[r.regime];
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#05070b";
  ctx.fillRect(0, 0, width, height);
  if (source) drawViewport(ctx, source);
  else drawSectorTotals(ctx, r);

  ctx.fillStyle = "#090e17";
  ctx.fillRect(0, 0, width, top);
  ctx.fillRect(0, bottom, width, height - bottom);
  ctx.fillStyle = "#28303d";
  for (const y of [top, bottom, 849]) ctx.fillRect(0, y, width, 1);
  ctx.font = '600 22px "Space Grotesk", sans-serif';
  const pillWidth = Math.min(745, Math.ceil(ctx.measureText(pill).width) + 42);
  const pillX = width - 42 - pillWidth;
  panel(ctx, pillX, 24, pillWidth, 50, `${accent}16`);
  ctx.fillStyle = accent;
  ctx.fillText(pill, pillX + 21, 49, pillWidth - 42);
  ctx.fillStyle = ink;
  ctx.font = '600 30px "Space Grotesk", sans-serif';
  ctx.fillText("stress.dexter.cash · The 2027 AI Buildout Stress Test", 42, 49, pillX - 72);

  const metrics = [
    ["7-Yr Losses", money(r.totalLossesUsdB), `${delta} vs Today`, lossChange < 0 ? green : lossChange > 0 ? red : muted],
    ["Injections", money(r.totalInjectionsUsdB), "Balance-sheet support", muted],
    ["Peak Insurer Drain", money(r.peakInsurerDrainUsdB), `${r.peakNaicC1Mult.toFixed(2)}x NAIC C-1`, muted],
    ["Broadcom h*", r.avgoFy28HStar.toFixed(3), r.avgoRealizedBreach ? "BREACH" : "SOLVENT", r.avgoRealizedBreach ? red : green],
    ["Nvidia h*", r.nvdaPostFy29HStar.toFixed(3), r.nvdaRealizedBreach ? "BREACH" : "SOLVENT", r.nvdaRealizedBreach ? red : green],
  ];
  metrics.forEach(([label, value, note, color], i) => {
    const x = 42 + i * 314;
    ctx.fillStyle = muted;
    ctx.font = '500 21px Inter, sans-serif';
    ctx.fillText(label, x, 735);
    ctx.fillStyle = ink;
    ctx.font = '600 41px "IBM Plex Mono", monospace';
    ctx.fillText(value, x, 777, 278);
    ctx.fillStyle = color;
    ctx.font = '500 18px "IBM Plex Mono", monospace';
    ctx.fillText(note, x, 820);
  });
  ctx.fillStyle = muted;
  ctx.font = '500 18px Inter, sans-serif';
  ctx.fillText("60 Documents Across 51 SEC Filings · Model by Dexter", 42, 875);
  return card;
}
