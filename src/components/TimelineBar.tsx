import { useState, type PointerEvent } from "react";
import { Activity, ChevronDown, ChevronUp, Pause, Play, RotateCcw } from "lucide-react";
import { YEARS } from "../engine/edgarData";
import type { YearlyFrame } from "../engine/types";
import { firstYear, lastYear } from "./model";

const markers: Record<number, string> = {
  2026: "Locked",
  2027: "Dexter On",
  2028: "Peak",
  2029: "NVDA",
};

interface TimelineProps {
  frame: YearlyFrame;
  isPlaying: boolean;
  onPlay: () => void;
  onYear: (year: number) => void;
}

export default function TimelineBar({ frame, isPlaying, onPlay, onYear }: TimelineProps) {
  const [expanded, setExpanded] = useState(false);
  const { year, dominoEvents } = frame;
  const finished = year === lastYear;
  const progress = (year - firstYear) / (lastYear - firstYear) * 100;
  const action = isPlaying ? "Pause" : finished ? "Replay" : "Play";

  function scrub(event: PointerEvent<HTMLDivElement>) {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    const index = Math.floor((event.clientX - left) * YEARS.length / width);
    onYear(YEARS[Math.max(0, Math.min(YEARS.length - 1, index))]);
  }

  return (
    <div className="timeline">
      <section className="scrubber panel" aria-label="Simulation timeline">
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
              aria-current={y === year ? "step" : undefined}
              className={y <= year ? "elapsed" : ""}
            >
              <b>{y}</b>
              <i aria-hidden="true" />
              <small>{markers[y]}</small>
            </button>
          ))}
        </div>
      </section>
      <section className="domino-feed panel" data-expanded={expanded} aria-label={`${year} Domino Feed`}>
        <button
          className="feed-header"
          aria-expanded={expanded}
          aria-controls="year-events"
          onClick={() => setExpanded(!expanded)}
        >
          <Activity size={15} />
          <strong>Domino Feed</strong>
          <span className="event-count">{dominoEvents.length}</span>
          <span className="cash-floor" title="End-user revenue vs. cash floor and SPV credit spread">
            <b>${Math.round(frame.revUsdB)}B</b> Rev / <b>${Math.round(frame.fCashRevUsdB)}B</b> Cash Floor
            {" · "}Spread <b>{Math.round(frame.spvSpreadBps)} bps</b>
          </span>
          {expanded ? <ChevronDown size={15} /> : <ChevronUp size={15} />}
        </button>
        <ul
          id="year-events"
          className="scroll-area"
          aria-live="polite"
          key={`${year}-${frame.activeRegime}`}
        >
          {dominoEvents.length === 0 && <li>No model triggers in {year}.</li>}
          {dominoEvents.map(event => (
            <li key={event} className={event.includes("BREACH") ? "adverse" : event.startsWith("Dexter") ? "positive" : ""}>
              {event}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
