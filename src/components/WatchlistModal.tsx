import { ChevronRight } from "lucide-react";
import { SECTOR_LABELS, WATCHLIST_2027 } from "../engine/edgarData";
import type { SectorId } from "../engine/types";
import ResearchDialog from "./ResearchDialog";

const events = [...WATCHLIST_2027].sort((a, b) => a.dateIso.localeCompare(b.dateIso));

interface WatchlistProps {
  onClose: () => void;
  onJump: (sector: SectorId) => void;
}

export default function WatchlistModal({ onClose, onJump }: WatchlistProps) {
  return (
    <ResearchDialog
      title="2027 EDGAR Watchlist"
      subtitle="Select a filing or statutory trigger to inspect the affected sector in 2027."
      onClose={onClose}
    >
      <ol className="watchlist">
        {events.map(event => (
          <li key={event.id}>
            <button onClick={() => onJump(event.sectorId)}>
              <time dateTime={event.dateIso}>{event.dateDisplay}</time>
              <span className="watch-facts">
                <strong>{event.title}</strong>
                <small>{event.issuerOrLaw} · {SECTOR_LABELS[event.sectorId].short}</small>
                <span>{event.exactFilingAnchor}</span>
                <b>{event.quantitativeThreshold}</b>
                <span>{event.regimeSignal}</span>
              </span>
              <ChevronRight size={17} />
            </button>
          </li>
        ))}
      </ol>
    </ResearchDialog>
  );
}
