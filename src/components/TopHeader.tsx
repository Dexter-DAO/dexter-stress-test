import { CalendarDays, ChartNoAxesColumn, Compass, Share } from "lucide-react";
import type { RegimeId } from "../engine/types";
import { regimes, wordmark, type ModalId } from "./model";
import UnderlineSwitch from "./UnderlineSwitch";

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
        <a href="https://dexter.cash" aria-label="Dexter home">
          <img src={wordmark} alt="Dexter" width={98} height={33} />
        </a>
        <h1>AI <span>Buildout </span>Stress Test</h1>
      </div>
      <UnderlineSwitch className="regime-switch" label="Credit architecture" choices={regimes}
        value={regime} onChange={onRegime} />
      <nav className="header-actions" aria-label="Research and sharing">
        <button title="Guided tour" aria-label="Guided tour" aria-expanded={touring} onClick={onTour}>
          <Compass size={19} /><span>Tour</span>
        </button>
        <button title="500-path Monte Carlo" aria-label="Monte Carlo" aria-haspopup="dialog" onClick={() => onOpen("monte-carlo")}>
          <ChartNoAxesColumn size={19} /><span>Monte Carlo</span>
        </button>
        <button title="2027 EDGAR watchlist" aria-label="Watchlist" aria-haspopup="dialog" onClick={() => onOpen("watchlist")}>
          <CalendarDays size={18} /><span>Watchlist</span>
        </button>
        <button className="share" title="Share this stress test" aria-label="Share" aria-haspopup="dialog" onClick={() => onOpen("share")}>
          <Share size={18} /><span>Share</span>
        </button>
      </nav>
    </header>
  );
}
