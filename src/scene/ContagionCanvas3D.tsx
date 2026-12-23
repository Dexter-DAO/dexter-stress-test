import { useLayoutEffect, useRef, type CSSProperties, type RefObject } from "react";
import { SECTORS, SECTOR_LABELS } from "../engine/edgarData";
import type { SectorId, SimulationResult, ThreeRegimeComparison, YearlyFrame } from "../engine/types";
import { lastYear, money } from "../components/model";
import { ContagionEngine3D } from "./ContagionEngine3D";
import { cumulativeLoss, fracture, warningLevel, type CameraView } from "./layout";

export type SceneActions = Pick<ContagionEngine3D, "capture" | "recenter">;

export interface ContagionCanvas3DProps {
  frame: YearlyFrame;
  comparison: ThreeRegimeComparison;
  result: SimulationResult;
  view: CameraView;
  sceneRef: RefObject<SceneActions | null>;
  selectedSector: SectorId | null;
  hoveredSector: SectorId | null;
  onSelectSector: (sector: SectorId | null) => void;
  onHoverSector: (sector: SectorId | null) => void;
  isPlaying: boolean;
}

const compactNames: Record<SectorId, string> = {
  ratepayers_public: "Grid", oracle_and_hyperscalers: "Cloud", insurers_private_credit_spvs: "SPVs",
  chipmakers_oems: "Chips", frontier_labs: "Labs", banks_bhc: "Banks", neoclouds_developers: "Neo",
};
const mapNames: Record<SectorId, string | [string, string]> = {
  chipmakers_oems: "NVDA · AVGO",
  frontier_labs: "Anthropic · OpenAI",
  oracle_and_hyperscalers: ["ORCL · AMZN", "GOOGL · META"],
  neoclouds_developers: ["CRWV · APLD", "xAI · WULF"],
  insurers_private_credit_spvs: "APO · BX · OWL",
  banks_bhc: "JPM · MS · GS",
  ratepayers_public: "Power grid",
};

function readout(id: SectorId, f: YearlyFrame) {
  switch (id) {
    case "chipmakers_oems": return fracture(f) ? `${fracture(f)} breach` : `${f.hY.toFixed(3)} hY`;
    case "oracle_and_hyperscalers": return f.orclRevolverFrozen ? "ICR < 3×" : `${f.orclIcr.toFixed(2)}× ICR`;
    case "neoclouds_developers": return f.crwvDdtl45ResizeUsdB > 0 ? "Resize" : `${f.crwvProjDscr.toFixed(2)}× DSCR`;
    case "insurers_private_credit_spvs": return `${f.naicC1Mult.toFixed(2)}× C-1`;
    case "ratepayers_public": return `${f.cumGw.toFixed(1)} GW`;
    case "frontier_labs": return money(f.anthCashEoyUsdB);
    case "banks_bhc": return money(f.sectorCashEoy[id]);
  }
}

function LossCaption({ frame, result, comparison }: ContagionCanvas3DProps) {
  const through = (r: SimulationResult) => frame.year === lastYear
    ? r.totalLossesUsdB : cumulativeLoss(r.yearlyTrace, frame.year);
  const loss = through(result);
  const baseline = through(comparison.baseline);
  const delta = loss - baseline;
  // At the end the ledger already shows both dollar figures.
  const showRate = frame.year === lastYear && baseline > 0 && Math.abs(delta) > .05;
  return (
    <div className="basement-key" aria-live="polite">
      <b>{showRate ? `${delta > 0 ? "+" : ""}${(delta / baseline * 100).toFixed(1)}%` : money(loss)}</b>
      <span>Losses {showRate && "vs Baseline "}through {frame.year}</span>
      {!showRate && Math.abs(delta) > .05 && <strong className={delta < 0 ? "positive" : "adverse"}>
        {delta > 0 ? "+" : ""}{money(delta)} vs baseline
      </strong>}
    </div>
  );
}

export default function ContagionCanvas3D(props: ContagionCanvas3DProps) {
  const host = useRef<HTMLDivElement>(null);
  const engine = useRef<ContagionEngine3D | null>(null);
  const latest = useRef(props);
  const { sceneRef, frame, view } = props;

  useLayoutEffect(() => {
    const root = host.current!;
    // StrictMode can unmount before the first paint. Avoid creating an extra
    // GPU context, compiling the shaders and baking the probe on that mount.
    const start = requestAnimationFrame(() => {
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
      canvas.style.touchAction = "none";
      root.prepend(canvas);
      const instance = new ContagionEngine3D(root, canvas, gl, latest.current);
      engine.current = instance;
      sceneRef.current = instance;
    });
    return () => {
      cancelAnimationFrame(start);
      sceneRef.current = null;
      engine.current?.dispose();
      engine.current = null;
    };
  }, [sceneRef]);

  useLayoutEffect(() => {
    latest.current = props;
    engine.current?.update(props);
  }, [props]);

  return (
    <div className="contagion-field" ref={host} data-view={view} role="group" aria-label={`Sector exposures in ${frame.year}`}>
      {view === "basement" && <LossCaption {...props} />}
      <p className="scene-fallback">WebGL 2 is unavailable. Select a sector to inspect its filings.</p>
      <svg className="label-leaders" aria-hidden="true">
        <defs>
          <marker id="survey-point" markerWidth="5" markerHeight="5" refX="2.5" refY="2.5" markerUnits="userSpaceOnUse">
            <circle cx="2.5" cy="2.5" r="1.5" fill="#D8D4CB" stroke="#111315" strokeWidth=".65" />
          </marker>
        </defs>
        {SECTORS.map(id => <line data-leader={id} key={id} />)}
      </svg>
      {SECTORS.map(id => {
        const level = warningLevel(id, frame), stress = frame.sectorStress[id];
        const names = mapNames[id];
        const basement = view === "basement";
        const reading = basement ? money(cumulativeLoss(props.result.yearlyTrace, frame.year, id)) : readout(id, frame);
        const color = level === 2 ? "#FF7871" : level === 1 || stress >= .56 ? "#F6B44A" :
          frame.activeRegime === "cf2_full_dexter" ? "#4BD6A5" : "#D8D4CB";
        return (
          <button key={id} type="button" data-sector={id} data-short={compactNames[id]} data-hovered={props.hoveredSector === id}
            aria-pressed={props.selectedSector === id}
            aria-label={`${SECTOR_LABELS[id].name}, ${reading}${basement ? " cumulative loss" : ""}, ${Math.round(stress * 100)}% stress`}
            style={{ "--reading": color } as CSSProperties}
            onPointerEnter={e => { if (e.pointerType !== "touch") props.onHoverSector(id); }}
            onPointerLeave={() => props.onHoverSector(null)}
            onFocus={e => { if (e.currentTarget.matches(":focus-visible")) props.onHoverSector(id); }}
            onBlur={() => props.onHoverSector(null)}
            onClick={() => props.onSelectSector(id)}>
            {SECTOR_LABELS[id].short}
            <span>{reading}</span>
            {view === "map" && <small>
              {typeof names === "string" ? names : <>{names[0]}<i> · </i>{names[1]}</>}
            </small>}
          </button>
        );
      })}
      <div data-flow-tooltip="" role="tooltip"><strong /><span /><small /><b /></div>
    </div>
  );
}
