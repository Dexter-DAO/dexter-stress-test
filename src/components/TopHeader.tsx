import { CalendarDays, ChartNoAxesColumn, Compass, Landmark, Link2, ShieldCheck, Zap } from "lucide-react";
import type { RegimeId } from "../engine/types";
import { regimes, type ModalId } from "./model";

const icons = { baseline: Landmark, cf1_micro_only: Zap, cf2_full_dexter: ShieldCheck };

interface HeaderProps {
  regime: RegimeId;
  onRegime: (regime: RegimeId) => void;
  onOpen: (id: ModalId) => void;
  touring: boolean;
  onTour: () => void;
}

export default function TopHeader({ regime, onRegime, onOpen, touring, onTour }: HeaderProps) {
  return (
    <header className="command-bar">
      <div className="brand">
        <svg className="brand-mark" viewBox="0 0 36 36" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.7">
          <path d="M3 4h14a14 14 0 0 1 0 28H3" />
          <path d="M3 11h14a7 7 0 0 1 0 14H3" />
          <path d="M3 18h14" stroke="var(--accent)" />
        </svg>
        <div>
          <h1>AI Buildout Stress Test</h1>
          <p>stress.dexter.cash · 2026–2032</p>
        </div>
      </div>
      <div className="regime-switch" role="group" aria-label="Credit architecture">
        {regimes.map(({ id, detail, label, short }) => {
          const Icon = icons[id];
          return (
            <button
              key={id}
              data-regime={id}
              aria-pressed={regime === id}
              title={detail}
              onClick={() => onRegime(id)}
            >
              <Icon size={17} />
              <span>{label}</span>
              {id !== "baseline" && <small>{short}</small>}
            </button>
          );
        })}
      </div>
      <div className="header-actions">
        <button className="tour-launch" title="Guided Tour" aria-label="Guided Tour" aria-expanded={touring} onClick={onTour}>
          <Compass size={16} /><span>Tour</span>
        </button>
        <button title="500-Path Monte Carlo" aria-label="500-Path MC" aria-haspopup="dialog" onClick={() => onOpen("monte-carlo")}>
          <ChartNoAxesColumn size={16} /><span>Monte Carlo</span>
        </button>
        <button title="2027 EDGAR Watchlist" aria-label="2027 Watchlist" aria-haspopup="dialog" onClick={() => onOpen("watchlist")}>
          <CalendarDays size={15} /><span>Watchlist</span>
        </button>
        <button className="share" title="Share Link" aria-label="Share Link" aria-haspopup="dialog" onClick={() => onOpen("share")}>
          <Link2 size={16} /><span>Share</span>
        </button>
      </div>
    </header>
  );
}
