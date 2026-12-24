import { useLayoutEffect, useRef, type CSSProperties, type RefObject } from "react";
import { SECTORS, SECTOR_LABELS } from "../engine/edgarData";
import type { SectorId, SimulationResult, ThreeRegimeComparison, YearlyFrame } from "../engine/types";
import { money, sectorName } from "../components/model";
import { ContagionEngine3D } from "./ContagionEngine3D";
import { cumulativeLoss, warningLevel, type CameraView } from "./layout";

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
  onOrbit?: () => void;
  isPlaying: boolean;
}

const compactNames: Record<SectorId, string> = {
  ratepayers_public: "Grid", oracle_and_hyperscalers: "Cloud", insurers_private_credit_spvs: "Insurers",
  chipmakers_oems: "Chips", frontier_labs: "Labs", banks_bhc: "Banks", neoclouds_developers: "AI hosts",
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
    case "chipmakers_oems": {
      // Use this year's actual breach events, not the seven-year flags.
      const avgo = f.dominoEvents.some(event => event.startsWith("BROADCOM BREACH"));
      const nvda = f.dominoEvents.some(event => event.startsWith("NVIDIA BREACH"));
      if (avgo || nvda) return `${avgo && nvda ? "AVGO + NVDA" : avgo ? "AVGO" : "NVDA"} breach`;
      return f.hY >= .65 ? "High stress" : "Solvent";
    }
    case "oracle_and_hyperscalers": return f.orclRevolverFrozen ? "Revolver frozen" : "Solvent";
    case "neoclouds_developers":
      if (f.crwvDdtl45ResizeUsdB > 0) return "Debt resize";
      return f.sectorAnnualLoss[id] >= .05 ? `${money(f.sectorAnnualLoss[id])} loss` : "Solvent";
    case "insurers_private_credit_spvs":
      if (f.insDrainUsdB >= 10) return `$${Math.round(f.insDrainUsdB)}B capital hit`;
      return f.insDrainUsdB >= .5 ? `$${Math.round(f.insDrainUsdB)}B drain` : "Normal";
    case "ratepayers_public": return `${Math.round(f.activeGw)} GW built`;
    case "frontier_labs": return `$${Math.round(f.anthCashEoyUsdB)}B cash left`;
    case "banks_bhc": return `$${Math.round(f.sectorCashEoy[id])}B liquidity`;
  }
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
    <div className="contagion-field" ref={host} data-view={view} data-focus={props.selectedSector ?? undefined}
      role="group" aria-label={`Sector exposures in ${frame.year}`}>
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
            {sectorName(id)}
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
