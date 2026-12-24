import { CalendarDays, ChartNoAxesColumn, Share } from "lucide-react";
import type { ReactNode } from "react";
import { appName, wordmark, type ModalId } from "./model";

interface HeaderProps {
  regimeSwitch: ReactNode;
  onOpen: (id: ModalId) => void;
  touring: boolean;
  visited: boolean;
  onTour: () => void;
}

export default function TopHeader({ regimeSwitch, onOpen, touring, visited, onTour }: HeaderProps) {
  return (
    <header className="command-bar">
      <div className="brand">
        <a href="https://dexter.cash" aria-label="Dexter home">
          <img src={wordmark} alt="Dexter" width={98} height={33} />
        </a>
        <span aria-hidden="true">/</span>
        <h1>{appName}</h1>
      </div>
      {regimeSwitch}
      <nav className="header-actions" aria-label="Research and sharing">
        <button className="walkthrough-launch" data-new={!visited || undefined}
          title={touring ? "Close walkthrough (Esc)" : "Start walkthrough"}
          aria-expanded={touring} aria-controls={touring ? "guided-tour" : undefined} onClick={onTour}>
          Walkthrough
        </button>
        <button title="500-path Monte Carlo" aria-label="Monte Carlo" aria-haspopup="dialog" onClick={() => onOpen("monte-carlo")}>
          <ChartNoAxesColumn size={19} /><span>Monte Carlo</span>
        </button>
        <button title="2027 EDGAR watchlist" aria-label="Watchlist" aria-haspopup="dialog" onClick={() => onOpen("watchlist")}>
          <CalendarDays size={18} /><span>Watchlist</span>
        </button>
        <button className="share" title="Share this view" aria-label="Share" aria-haspopup="dialog" onClick={() => onOpen("share")}>
          <Share size={18} /><span>Share</span>
        </button>
      </nav>
    </header>
  );
}
