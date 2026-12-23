import React, { useLayoutEffect, useRef } from "react";
import { SECTORS, SECTOR_LABELS } from "../engine/edgarData";
import type { RegimeId, SectorId, ThreeRegimeComparison, YearlyFrame } from "../engine/types";
import { ContagionEngine3D } from "./ContagionEngine3D";
import { LAYOUT, warningLevel } from "./nodeGeometries";

export interface ContagionCanvas3DProps {
  frame: YearlyFrame;
  comparison: ThreeRegimeComparison;
  activeRegime: RegimeId;
  selectedSector: SectorId | null;
  hoveredSector: SectorId | null;
  onSelectSector: (sector: SectorId | null) => void;
  onHoverSector: (sector: SectorId | null) => void;
  isPlaying: boolean;
}

function readout(id: SectorId, frame: YearlyFrame) {
  switch (id) {
    case "chipmakers_oems":
      if (warningLevel(id, frame)) return "BREACH";
      break;
    case "oracle_and_hyperscalers":
      return warningLevel(id, frame) ? "ICR < 3×" : `${frame.orclIcr.toFixed(2)}× ICR`;
    case "neoclouds_developers":
      return frame.crwvDdtl45ResizeUsdB > 0 ? "RESIZE" : `${frame.crwvProjDscr.toFixed(2)}× DSCR`;
    case "insurers_private_credit_spvs":
      return `${frame.naicC1Mult.toFixed(2)}× NAIC`;
    case "ratepayers_public":
      return `${frame.cumGw.toFixed(1)} GW`;
  }
  return `$${frame.sectorCashEoy[id].toFixed(1)}B`;
}

const styles = `
  .contagion-field {
    position:absolute; inset:0; overflow:hidden; isolation:isolate; background:#05070b;
    font-variant-numeric:tabular-nums; user-select:none;
  }
  .contagion-field canvas { position:absolute; inset:0; width:100%; height:100%; cursor:grab; }
  .contagion-field canvas:active { cursor:grabbing; }
  .contagion-field [data-sector] {
    position:absolute; top:0; left:0; z-index:1; visibility:hidden;
    display:flex; align-items:center; justify-content:center; gap:7px; white-space:nowrap;
    appearance:none; padding:4px 5px 4px 9px; border:1px solid #bdd9ff22; border-radius:7px;
    color:#eaf3ff; font:600 13px/1.25 var(--heading, system-ui, sans-serif);
    background:#080f19e8; box-shadow:0 3px 12px #03060b70; cursor:pointer;
    transition:border-color 160ms, opacity 200ms, background-color 160ms;
    will-change:transform; touch-action:manipulation;
  }
  .contagion-field [data-sector] span {
    color:var(--reading); font:500 11px/1.3 var(--mono, monospace);
    padding:2px 5px; border-radius:4px;
    background:color-mix(in srgb, currentColor 11%, transparent);
  }
  .contagion-field [data-sector]:is(:hover,:focus-visible,[aria-pressed=true],[data-hovered=true]) {
    border-color:var(--reading); background:#0c1724; z-index:2;
  }
  .contagion-field[data-compact=true] [data-sector] {
    flex-direction:column; gap:1px; padding:2px 5px; font-size:11.5px; line-height:1.15;
    background:#060b12cc; border-color:transparent;
  }
  .contagion-field[data-compact=true] [data-sector] span { font-size:10px; padding:1px 4px; }
  .contagion-field[data-compact=true] [data-sector="chipmakers_oems"] {
    flex-direction:row; gap:4px; padding:3px 4px;
  }
  .contagion-field [data-flow-tooltip] {
    position:absolute; visibility:hidden; z-index:3; left:0; top:0; pointer-events:none;
    display:grid; grid-template-columns:auto auto; align-items:center; gap:5px 8px;
    width:max-content; max-width:min(310px, 90%); padding:10px 12px;
    color:#d1e1ef; background:#09111cf7; border:1px solid #b5d3f745; border-radius:9px;
    box-shadow:0 8px 30px #0008; font:500 12px/1.35 Inter, system-ui, sans-serif;
  }
  .contagion-field [data-flow-tooltip] :is(strong,small) { grid-column:1 / -1; }
  .contagion-field [data-flow-tooltip] strong { color:#f5faff; font:600 14px/1.2 var(--heading, system-ui); }
  .contagion-field [data-flow-tooltip] small { color:#acbfd3; font-size:11px; }
  .contagion-field [data-flow-tooltip] b {
    grid-area:2 / 2; justify-self:end; white-space:nowrap; border-radius:4px; padding:2px 6px;
    font-size:11px; font-weight:600; color:#8ddaff; background:color-mix(in srgb,currentColor 12%,transparent);
  }
  .contagion-field [data-flow-tooltip] b:empty { display:none; }
  .contagion-field [data-flow-tooltip] [data-status="Conserved"] { color:#53edb9; }
  .contagion-field [data-flow-tooltip] [data-status="Stressed"] { color:#ffb76f; }
  .contagion-field [data-flow-tooltip] [data-status="Dilution Stress"] { color:#ff89aa; background:#a855f72e; }
  .contagion-field .scene-fallback { display:none; }
  .contagion-field[data-fallback] {
    display:flex; flex-wrap:wrap; justify-content:center; align-content:center; gap:10px;
    padding:var(--stage-top, 5vh) 12px var(--stage-bottom, 5vh); overflow:auto;
  }
  .contagion-field[data-fallback] .scene-fallback {
    display:block; width:100%; text-align:center; color:#c0cbda; font-size:13px;
  }
  .contagion-field[data-fallback] [data-sector] { visibility:visible; position:static; }
  @media (min-width:1001px) {
    .observatory[data-collapsed=false] .contagion-field[data-fallback] { padding-left:calc(var(--dock) + 25px); }
  }
`;

export const ContagionCanvas3D: React.FC<ContagionCanvas3DProps> = props => {
  const host = useRef<HTMLDivElement>(null);
  const engine = useRef<ContagionEngine3D | null>(null);
  const initial = useRef(props);

  useLayoutEffect(() => {
    const root = host.current!;
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2", {
      alpha: false, powerPreference: "high-performance", preserveDrawingBuffer: true,
    });
    if (!gl) {
      root.dataset.fallback = "true";
      return;
    }
    delete root.dataset.fallback;
    canvas.setAttribute("aria-hidden", "true");
    canvas.setAttribute("data-observatory-canvas", "true");
    root.prepend(canvas);
    const instance = new ContagionEngine3D(root, canvas, gl, initial.current);
    engine.current = instance;
    return () => {
      engine.current = null;
      instance.dispose();
    };
  }, []);

  useLayoutEffect(() => { engine.current?.update(props); }, [props]);

  return (
    <div className="contagion-field" ref={host} role="group" aria-label={`Sector exposures in ${props.frame.year}`}>
      <style>{styles}</style>
      <p className="scene-fallback">WebGL 2 is unavailable. Select a sector to inspect its filings.</p>
      {SECTORS.map(id => {
        const level = warningLevel(id, props.frame);
        const stress = props.frame.sectorStress[id];
        const reading = readout(id, props.frame);
        const color = level === 2 || stress > .65 ? "#ff8291" :
          level === 1 || stress > .4 ? "#ffca79" : LAYOUT[id].color;
        return (
          <button
            key={id}
            type="button"
            data-sector={id}
            data-hovered={props.hoveredSector === id}
            aria-pressed={props.selectedSector === id}
            aria-label={`${SECTOR_LABELS[id].name}, ${reading}, ${Math.round(stress * 100)}% stress`}
            style={{ "--reading": color } as React.CSSProperties}
            onPointerEnter={event => { if (event.pointerType !== "touch") props.onHoverSector(id); }}
            onPointerLeave={() => props.onHoverSector(null)}
            onFocus={() => props.onHoverSector(id)}
            onBlur={() => props.onHoverSector(null)}
            onClick={() => engine.current ? engine.current.select(id) : props.onSelectSector(id)}
          >
            {SECTOR_LABELS[id].short}
            <span>{reading}</span>
          </button>
        );
      })}
      <div data-flow-tooltip="" role="tooltip"><strong /><span /><small /><b /></div>
    </div>
  );
};

export default ContagionCanvas3D;
