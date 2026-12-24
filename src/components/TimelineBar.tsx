import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { ChevronUp, Pause, Play, RotateCcw, SlidersHorizontal } from "lucide-react";
import { SCENARIO_PRESETS, YEARS } from "../engine/edgarData";
import type { SimulationResult, YearlyFrame } from "../engine/types";
import { CAMERA_VIEWS, cumulativeLoss, type CameraView } from "../scene/layout";
import { firstYear, lastYear, money } from "./model";
import UnderlineSwitch from "./UnderlineSwitch";

const views = (Object.keys(CAMERA_VIEWS) as CameraView[]).map(id => ({
  id, label: CAMERA_VIEWS[id], detail: `Show ${CAMERA_VIEWS[id]}`,
  short: { diorama: "3D", basement: "Basement", map: "Map" }[id],
}));

const markers: Record<number, string> = {
  2026: "Signed contracts",
  2027: "New lending begins",
  2028: "Broadcom stress test",
  2029: "NVIDIA stress test",
};

interface TimelineProps {
  frame: YearlyFrame;
  result: SimulationResult;
  regimeSwitch: ReactNode;
  view: CameraView;
  onView: (view: CameraView) => void;
  onEvents: () => void;
  controlsOpen: boolean;
  onControls: () => void;
  isPlaying: boolean;
  onPlay: () => void;
  onYear: (year: number) => void;
}

function headline(f: YearlyFrame) {
  const breach = f.dominoEvents.find(event => event.includes("BREACH"));
  if (breach) return `${breach.startsWith("BROADCOM") ? "Broadcom" : "NVIDIA"} runs short of cash`;
  if (f.orclRevolverFrozen) return "Oracle's $10B credit line freezes";
  if (f.crwvDdtl45ResizeUsdB) return "Lenders cut CoreWeave's loan";
  if (f.year === firstYear) return "Signed contracts stay in place";
  if (f.year === 2027 && f.activeRegime === "cf2_full_dexter") return "Dexter caps new guarantees";
  if (f.year === 2027 && f.activeRegime === "cf1_micro_only") return "Lenders share uncapped guarantees";
  if (f.insDrainUsdB >= 10) return `Insurers take a ${money(f.insDrainUsdB)} capital hit`;
  if (f.bullwhipStrandedUsdB >= 12) return `${money(f.bullwhipStrandedUsdB)} in unused chip orders`;
  return `${f.year} losses: ${money(f.yearLossesUsdB)}`;
}

function DominoTicker({ frame, result, view, onEvents }: Pick<TimelineProps, "frame" | "result" | "view" | "onEvents">) {
  const root = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [expanded, setExpanded] = useState(false);
  const { year, dominoEvents } = frame;
  const scenario = SCENARIO_PRESETS.find(item => item.id === result.scenarioId);
  const summary = headline(frame);

  useEffect(() => {
    if (!expanded) return;
    const dismiss = (event: PointerEvent | FocusEvent) => {
      const target = event.target;
      if (target instanceof Element && !root.current?.contains(target) && !target.closest(".scrubber")) setExpanded(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      setExpanded(false);
      trigger.current?.focus({ preventScroll: true });
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [expanded]);

  return (
    <section ref={root} className="domino-feed" data-expanded={expanded} aria-label={`${year} domino events`}>
      <button ref={trigger} className="feed-header" aria-expanded={expanded} aria-controls="year-events"
        onClick={() => { onEvents(); setExpanded(!expanded); }}>
        <strong>{dominoEvents.length} <span>{dominoEvents.length === 1 ? "event" : "events"}</span></strong>
        <span className="event-summary">{summary}</span>
        <ChevronUp size={16} />
      </button>
      <div id="year-events" className="feed-popover scroll-area" aria-hidden={!expanded} inert={!expanded} tabIndex={0}>
        <h2>{year} · {scenario?.shortLabel ?? "Custom"}</h2>
        <ul aria-live="polite">
          {!dominoEvents.length && <li>No model triggers in {year}.</li>}
          {dominoEvents.map(event => (
            <li key={event} className={event.includes("BREACH") ? "adverse" : event.startsWith("Dexter") ? "positive" : ""}>
              {event.replace(" -> ", ": ")}
            </li>
          ))}
        </ul>
        <dl>
          <div><dt>Revenue / cash floor</dt><dd>{money(frame.revUsdB)} / {money(frame.fCashRevUsdB)}</dd></div>
          <div><dt>Economic coverage</dt><dd>{frame.econCoverage.toFixed(3)}x</dd></div>
          <div><dt>SPV / IG spreads</dt><dd>{Math.round(frame.spvSpreadBps)} / {Math.round(frame.igSpreadBps)} bps</dd></div>
          <div><dt>Losses through {year}</dt><dd>{money(cumulativeLoss(result.yearlyTrace, year))}</dd></div>
        </dl>
        <p>{view === "basement" ? "Each floor records one year of losses at the same scale across sectors." :
          view === "map" ? "North is up. Select a district to inspect its filings." :
          "Channels carry payments. The arcs above the table show guarantees."}</p>
      </div>
    </section>
  );
}

export default function TimelineBar({
  frame, result, regimeSwitch, view, onView, onEvents, controlsOpen, onControls, isPlaying, onPlay, onYear,
}: TimelineProps) {
  const { year } = frame;
  const finished = year === lastYear;
  const progress = (year - firstYear) / (lastYear - firstYear) * 100;
  const action = isPlaying ? "Pause" : finished ? "Replay" : "Play";

  function scrub(event: ReactPointerEvent<HTMLDivElement>) {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    const index = Math.floor((event.clientX - left) * YEARS.length / width);
    onYear(YEARS[Math.max(0, Math.min(YEARS.length - 1, index))]);
  }

  return (
    <footer className="timeline">
      {regimeSwitch}
      <div className="view-controls">
        <button className="dock-launch" aria-expanded={controlsOpen} aria-label="Controls"
          aria-controls={controlsOpen ? "stress-controls" : undefined} onClick={onControls}>
          <SlidersHorizontal size={17} /><span>Controls</span>
        </button>
        <UnderlineSwitch className="view-switch" label="Camera view" choices={views} value={view} onChange={onView} />
      </div>
      <section className="scrubber" aria-label="Simulation timeline">
        <button className="play" aria-label={action} title={action} onClick={onPlay}>
          {isPlaying ? <Pause size={16} fill="currentColor" /> :
            finished ? <RotateCcw size={17} /> : <Play size={16} fill="currentColor" />}
        </button>
        <div
          className="year-track"
          role="group"
          aria-label="Simulation year"
          onPointerDown={event => {
            if (event.button !== 0 || !event.isPrimary) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            scrub(event);
          }}
          onPointerMove={event => {
            if (event.currentTarget.hasPointerCapture(event.pointerId)) scrub(event);
          }}
        >
          <div className="year-line"><i style={{ width: `${progress}%` }} /></div>
          {YEARS.map(y => (
            <button
              key={y}
              onClick={() => onYear(y)}
              aria-label={markers[y] ? `${y} ${markers[y]}` : String(y)}
              title={markers[y] ? `${y} · ${markers[y]}` : String(y)}
              aria-current={y === year ? "step" : undefined}
              className={y <= year ? "elapsed" : ""}
            >
              <b>{y}</b>
              <i aria-hidden="true" />
            </button>
          ))}
        </div>
      </section>
      <DominoTicker frame={frame} result={result} view={view} onEvents={onEvents} />
    </footer>
  );
}
