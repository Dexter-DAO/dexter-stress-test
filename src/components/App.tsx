import { memo, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, type ComponentProps } from "react";
import { defaultParamsFromPreset } from "../engine/edgarData";
import { runThreeRegimeComparison } from "../engine/simulationEngine";
import type { RegimeId, SectorId } from "../engine/types";
import ContagionCanvas3D, { type SceneActions } from "../scene/ContagionCanvas3D";
import type { CameraView } from "../scene/layout";
import ControlDock from "./ControlDock";
import FilingXRayDrawer from "./FilingXRayDrawer";
import GuidedTour, { beats } from "./GuidedTour";
import LossFigure from "./LossFigure";
import MonteCarloModal from "./MonteCarloModal";
import ShareModal from "./ShareModal";
import TimelineBar from "./TimelineBar";
import TopHeader from "./TopHeader";
import UnderlineSwitch from "./UnderlineSwitch";
import WatchlistModal from "./WatchlistModal";
import { firstYear, lastYear, permalink, phoneView, readView, regimes, type ModalId } from "./model";

const Scene = memo(ContagionCanvas3D);
const compactView = "(max-width: 1000px), (max-height: 540px)";
const compact = () => window.matchMedia(compactView).matches;
const walkthroughKey = "dexter:walkthrough";

// Decide once, before the first frame and before permalink synchronization.
function landing() {
  const { pathname, search } = window.location;
  let visited = false;
  try {
    visited = window.sessionStorage.getItem(walkthroughKey) === "seen";
  } catch { /* Storage can be disabled in embedded browsers. */ }
  const start = pathname === "/" && search === "" && !visited;
  return { ...readView(search), ...(start ? beats[0] : {}), start, visited };
}

// Keep the scene's layout measurements out of the synchronous loss update.
// Defer the frame and its backing comparison together, never pointer inputs.
function Network({ frame, comparison, result, ...interactions }: ComponentProps<typeof ContagionCanvas3D>) {
  const snapshot = useMemo(() => ({ frame, comparison, result }), [frame, comparison, result]);
  const deferred = useDeferredValue(snapshot);
  return <Scene {...deferred} {...interactions} />;
}

export default function App() {
  const [initial] = useState(landing);
  const [params, setParams] = useState(initial.params);
  const [regime, setRegime] = useState<RegimeId>(initial.regime);
  const [year, setYear] = useState<number>(initial.year);
  const [view, setView] = useState<CameraView>(initial.view);
  const scene = useRef<SceneActions | null>(null);
  const [isPlaying, setPlaying] = useState(false);
  const [selected, setSelected] = useState<SectorId | null>(initial.sector);
  const [hovered, setHovered] = useState<SectorId | null>(null);
  const [controlsOpen, setControlsOpen] = useState(false);
  const [narrow, setNarrow] = useState(compact);
  const [phone, setPhone] = useState(() => window.matchMedia(phoneView).matches);
  const [modal, setModal] = useState<ModalId | null>(null);
  const [tour, setTour] = useState<number | null>(initial.start ? 0 : null);
  const [leaving, setLeaving] = useState(false);
  const [visited, setVisited] = useState(initial.visited);
  const [hint, setHint] = useState(false);
  const touring = tour !== null && !leaving;

  // The engine runs all three architectures at once. Changing the year or
  // architecture is a lookup, even during playback.
  const comparison = useMemo(() => runThreeRegimeComparison(params), [params]);
  const resultFor = (id: RegimeId) => comparison[regimes.find(r => r.id === id)!.result];
  const result = resultFor(regime);
  const frame = result.yearlyTrace[year - firstYear];
  const link = useMemo(() => permalink(params, regime, year, selected, view), [params, regime, year, selected, view]);

  useEffect(() => {
    // Coalesce drag events to stay under mobile browsers' History API quota.
    const timer = window.setTimeout(() => {
      if (window.location.href !== link) window.history.replaceState(window.history.state, "", link);
    }, 60);
    return () => window.clearTimeout(timer);
  }, [link]);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setTimeout(() => {
      setYear(year + 1);
      if (year + 1 >= lastYear) setPlaying(false);
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [isPlaying, year]);

  const exitTour = useCallback(() => {
    if (!touring) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setTour(null);
    else setLeaving(true);
    setVisited(true);
    setHint(true);
    try {
      window.sessionStorage.setItem(walkthroughKey, "seen");
    } catch { /* Keep the in-memory state when storage is unavailable. */ }
  }, [touring]);

  // Release the scene's reserved space after the card fades out. All other
  // inputs, including a new walkthrough, take effect immediately.
  useEffect(() => {
    if (!leaving) return;
    const timer = window.setTimeout(() => {
      setTour(null);
      setLeaving(false);
    }, 140);
    return () => window.clearTimeout(timer);
  }, [leaving]);

  const select = useCallback((sector: SectorId | null) => {
    exitTour();
    setSelected(sector);
    setHovered(null);
    if (sector) setHint(false);
    if (sector && compact()) setControlsOpen(false);
  }, [exitTour]);

  function changeView(next: CameraView) {
    if (view === next && !selected) scene.current?.recenter();
    if (narrow) setControlsOpen(false);
    exitTour();
    setView(next);
    setSelected(null);
    setHovered(null);
  }

  function breakBroadcom() {
    setPlaying(false);
    setParams(defaultParamsFromPreset("T2_2028_2029_Credit_Crunch", "cf1_micro_only"));
    setYear(2028);
    setRegime("cf1_micro_only");
    setView("diorama");
    select("chipmakers_oems");
  }

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape" || modal || event.defaultPrevented) return;
      if (touring) exitTour();
      else if (selected) select(null);
      else setControlsOpen(false);
    }
    const viewport = window.matchMedia(compactView);
    const portrait = window.matchMedia(phoneView);
    const onResize = () => {
      if (viewport.matches) setControlsOpen(false);
      setNarrow(viewport.matches);
      setPhone(portrait.matches);
    };
    window.addEventListener("keydown", onKey);
    viewport.addEventListener("change", onResize);
    portrait.addEventListener("change", onResize);
    return () => {
      window.removeEventListener("keydown", onKey);
      viewport.removeEventListener("change", onResize);
      portrait.removeEventListener("change", onResize);
    };
  }, [modal, touring, selected, select, exitTour]);

  function visit(index: number) {
    const beat = beats[index];
    setPlaying(false);
    setControlsOpen(false);
    if (!touring) setParams(defaultParamsFromPreset());
    if (view === beat.view && !selected) scene.current?.recenter();
    setRegime(beat.regime);
    setYear(beat.year);
    setView(beat.view);
    setSelected(null);
    setHovered(null);
    setHint(false);
    setLeaving(false);
    setTour(index);
  }

  function seek(next: number) {
    exitTour();
    setPlaying(false);
    setYear(next);
  }

  function openModal(id: ModalId) {
    if (id === "share" && window.location.href !== link) window.history.replaceState(window.history.state, "", link);
    setPlaying(false);
    setHovered(null);
    setModal(id);
  }

  const regimeSwitch = (
    <UnderlineSwitch className="regime-switch" label="Credit rules" choices={regimes}
      value={regime} onChange={next => { exitTour(); setRegime(next); }} />
  );

  return (
    <main className="observatory" data-regime={regime}>
      <TopHeader
        regimeSwitch={!phone && regimeSwitch}
        onOpen={openModal}
        touring={touring}
        visited={visited}
        onTour={() => touring ? exitTour() : visit(0)}
      />
      <div className="stage">
        <div className="scene-viewport" inert={narrow && controlsOpen}>
          {tour !== null && (
            <GuidedTour
              step={tour}
              leaving={leaving}
              result={resultFor(beats[tour].regime)}
              baseline={comparison.baseline}
              onStep={visit}
              onExit={exitTour}
            />
          )}
          <LossFigure
            result={result}
            baseline={comparison.baseline}
            onCompare={() => openModal("monte-carlo")}
            hint={hint && !controlsOpen && !selected && tour === null ? (phone ? "Tap" : "Click") : null}
            onDismissHint={() => setHint(false)}
          />
          <Network
            frame={frame}
            comparison={comparison}
            result={result}
            view={view}
            sceneRef={scene}
            selectedSector={selected}
            hoveredSector={hovered}
            onSelectSector={select}
            onHoverSector={setHovered}
            onOrbit={touring ? exitTour : undefined}
            isPlaying={isPlaying}
          />
        </div>
        {narrow && controlsOpen && (
          <button className="sheet-scrim" tabIndex={-1} aria-label="Dismiss stress controls" onClick={() => setControlsOpen(false)} />
        )}
        {controlsOpen && <ControlDock
          params={params}
          onChange={setParams}
          onBreakBroadcom={breakBroadcom}
          result={result}
          frame={frame}
          selected={selected}
          hovered={hovered}
          onSelect={select}
          onHover={setHovered}
          onClose={() => setControlsOpen(false)}
        />}
        <FilingXRayDrawer
          sector={selected}
          frame={frame}
          comparison={comparison}
          result={result}
          onClose={() => select(null)}
        />
      </div>
      <TimelineBar
        frame={frame}
        result={result}
        regimeSwitch={phone && regimeSwitch}
        view={view}
        onView={changeView}
        onEvents={exitTour}
        controlsOpen={controlsOpen}
        onControls={() => {
          if (narrow || touring) select(null);
          setControlsOpen(!controlsOpen);
        }}
        isPlaying={isPlaying}
        onYear={seek}
        onPlay={() => {
          exitTour();
          if (year === lastYear) setYear(firstYear);
          setPlaying(!isPlaying);
        }}
      />
      {modal === "monte-carlo" && <MonteCarloModal onClose={() => setModal(null)} />}
      {modal === "share" && (
        <ShareModal
          params={params}
          year={year}
          camera={view}
          sceneRef={scene}
          result={result}
          baseline={comparison.baseline}
          onClose={() => setModal(null)}
        />
      )}
      {modal === "watchlist" && (
        <WatchlistModal
          onClose={() => setModal(null)}
          onJump={sector => {
            setModal(null);
            seek(2027);
            select(sector);
          }}
        />
      )}
    </main>
  );
}
