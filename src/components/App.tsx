import { memo, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, type ComponentProps } from "react";
import { defaultParamsFromPreset } from "../engine/edgarData";
import { runThreeRegimeComparison } from "../engine/simulationEngine";
import type { RegimeId, SectorId } from "../engine/types";
import ContagionCanvas3D, { type SceneActions } from "../scene/ContagionCanvas3D";
import type { CameraView } from "../scene/layout";
import ControlDock from "./ControlDock";
import FilingXRayDrawer from "./FilingXRayDrawer";
import GuidedTour, { beats } from "./GuidedTour";
import MonteCarloModal from "./MonteCarloModal";
import ShareModal from "./ShareModal";
import TelemetryRibbon from "./TelemetryRibbon";
import TimelineBar from "./TimelineBar";
import TopHeader from "./TopHeader";
import WatchlistModal from "./WatchlistModal";
import { firstYear, lastYear, permalink, readView, regimes, type ModalId } from "./model";

const Scene = memo(ContagionCanvas3D);
const compactView = "(max-width: 1000px), (max-height: 540px)";
const compact = () => window.matchMedia(compactView).matches;

// Keep the scene's layout measurements out of the synchronous KPI update.
// Defer the frame and its backing comparison together, never pointer inputs.
function Network({ frame, comparison, result, ...interactions }: ComponentProps<typeof ContagionCanvas3D>) {
  const snapshot = useMemo(() => ({ frame, comparison, result }), [frame, comparison, result]);
  const deferred = useDeferredValue(snapshot);
  return <Scene {...deferred} {...interactions} />;
}

export default function App() {
  const [initial] = useState(() => readView(window.location.search));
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
  const [modal, setModal] = useState<ModalId | null>(null);
  const [tour, setTour] = useState<number | null>(null);
  const touring = tour !== null;
  const drawer = touring && narrow ? null : selected;

  // The engine runs all three architectures at once. Changing the year or
  // architecture is a lookup, even during playback.
  const comparison = useMemo(() => runThreeRegimeComparison(params), [params]);
  const result = comparison[regimes.find(r => r.id === regime)!.result];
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

  const select = useCallback((sector: SectorId | null) => {
    setTour(null);
    setSelected(sector);
    setHovered(null);
    if (sector && compact()) setControlsOpen(false);
  }, []);

  function changeView(next: CameraView) {
    if (view === next && !selected) scene.current?.recenter();
    if (narrow) setControlsOpen(false);
    setTour(null);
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
      if (touring) setTour(null);
      else if (selected) select(null);
      else setControlsOpen(false);
    }
    const viewport = window.matchMedia(compactView);
    const onResize = () => {
      if (viewport.matches) setControlsOpen(false);
      setNarrow(viewport.matches);
    };
    window.addEventListener("keydown", onKey);
    viewport.addEventListener("change", onResize);
    return () => {
      window.removeEventListener("keydown", onKey);
      viewport.removeEventListener("change", onResize);
    };
  }, [modal, touring, selected, select]);

  function visit(index: number) {
    const { year, regime, mode, sector } = beats[index];
    setPlaying(false);
    setControlsOpen(false);
    setParams({ ...defaultParamsFromPreset("T2_2028_2029_Credit_Crunch"), anthropicIpoMode: mode });
    setRegime(regime);
    setYear(year);
    setView(beats[index].view ?? "diorama");
    setSelected(sector);
    setHovered(null);
    setTour(index);
  }

  function seek(next: number) {
    setTour(null);
    setPlaying(false);
    setYear(next);
  }

  function openModal(id: ModalId) {
    if (id === "share" && window.location.href !== link) window.history.replaceState(window.history.state, "", link);
    setPlaying(false);
    setHovered(null);
    setModal(id);
  }

  return (
    <main className="observatory" data-regime={regime}>
      <TopHeader
        regime={regime}
        onRegime={next => { setTour(null); setRegime(next); }}
        onOpen={openModal}
        touring={touring}
        onTour={() => touring ? setTour(null) : visit(0)}
      />
      <div className="telemetry">
        <TelemetryRibbon
          result={result}
          baseline={comparison.baseline}
          onSelect={select}
          onCompare={() => openModal("monte-carlo")}
        />
        {touring && (
          <GuidedTour
            step={tour}
            result={result}
            baseline={comparison.baseline}
            onStep={visit}
            onExit={() => setTour(null)}
          />
        )}
      </div>
      <div className="stage">
        <div className="scene-viewport" inert={narrow && controlsOpen}>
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
          sector={drawer}
          frame={frame}
          comparison={comparison}
          result={result}
          onClose={() => select(null)}
        />
      </div>
      <TimelineBar
        frame={frame}
        result={result}
        view={view}
        onView={changeView}
        controlsOpen={controlsOpen}
        onControls={() => {
          if (narrow || touring) select(null);
          setControlsOpen(!controlsOpen);
        }}
        isPlaying={isPlaying}
        onYear={seek}
        onPlay={() => {
          setTour(null);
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
