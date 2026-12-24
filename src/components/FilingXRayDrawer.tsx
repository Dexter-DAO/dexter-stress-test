import { X } from "lucide-react";
import { FILING_XRAY_BY_SECTOR } from "../engine/edgarData";
import type { SectorId, SimulationResult, ThreeRegimeComparison, YearlyFrame } from "../engine/types";
import { lastYear, money, regimes, stressColor } from "./model";

interface DrawerProps {
  sector: SectorId | null;
  frame: YearlyFrame;
  result: SimulationResult;
  comparison: ThreeRegimeComparison;
  onClose: () => void;
}

function yearlyReading(sector: SectorId, f: YearlyFrame) {
  switch (sector) {
    case "oracle_and_hyperscalers":
      return `Oracle interest coverage (ICR): ${f.orclIcr.toFixed(2)}×. Its $10B credit line freezes below 3.00×.`;
    case "neoclouds_developers":
      return `CoreWeave debt service coverage (DSCR): ${f.crwvProjDscr.toFixed(3)}×. Below 1.20×, lenders can reduce the loan.`;
    case "insurers_private_credit_spvs":
      return `Insurer capital charge (NAIC C-1): ${f.naicC1Mult.toFixed(2)}×. Capital hit: ${money(f.insDrainUsdB)}.`;
    case "frontier_labs": return `Anthropic ends the year with ${money(f.anthCashEoyUsdB)} in cash.`;
    case "ratepayers_public": return `${f.activeGw.toFixed(1)} GW in use out of ${f.cumGw.toFixed(1)} GW built.`;
    default: return null;
  }
}

function ChipBridge({ frame, result }: Pick<DrawerProps, "frame" | "result">) {
  const { avgoHStar, nvdaHStar, hY } = frame;
  const scale = Math.max(avgoHStar, nvdaHStar, hY, 1) * 1.06;
  return (
    <section className="bridge">
      <h3>Broadcom's 2028 borrowing scenarios</h3>
      <div className="benchmarks">
        <span>1 yr closed<b>0.576</b></span>
        <span>2 yrs closed<b>0.719</b></span>
        <span>Open $30B<b>0.919</b></span>
      </div>
      <h3 className="window-heading">Solvency thresholds in {frame.year}</h3>
      <p>
        Each bar shows stress (hY). The tick marks the threshold (h*) for {frame.year}
        {frame.year === lastYear ? ", the final model year" : ` and ${frame.year + 1}`}.
        {" "}The company runs short of cash when the bar passes the tick during its test years.
      </p>
      {([
        ["AVGO", avgoHStar, "FY27-28", result.avgoFy28HStar, frame.year === 2027 || frame.year === 2028],
        ["NVDA", nvdaHStar, "FY29-30", result.nvdaPostFy29HStar, frame.year === 2029 || frame.year === 2030],
      ] as const).map(([ticker, h, window, minimum, active]) => (
        <div className="threshold" key={ticker}>
          <div>
            <strong>{ticker}</strong>
            <span className={!active ? "" : hY > h ? "adverse" : "positive"}>hY {hY.toFixed(3)}</span>
            <span>h* {h.toFixed(3)}</span>
          </div>
          <div className="meter" aria-hidden="true">
            <i className={!active ? "" : hY > h ? "adverse" : "positive"} style={{ width: `${hY / scale * 100}%` }} />
            <b style={{ left: `${h / scale * 100}%` }} />
          </div>
          <p className="window-min">{window} minimum h* <b>{minimum.toFixed(3)}</b></p>
        </div>
      ))}
    </section>
  );
}

export default function FilingXRayDrawer({ sector, frame, comparison, result, onClose }: DrawerProps) {
  if (!sector) return null;
  const data = FILING_XRAY_BY_SECTOR[sector];
  const stress = frame.sectorStress[sector];
  const reading = yearlyReading(sector, frame);
  const pct = Math.round(stress * 100);
  const metrics = [
    { label: "Losses", field: "sectorLossesUsdB" },
    { label: "Injections", field: "sectorInjectionsUsdB" },
  ] as const;
  return (
    <aside className="xray" aria-label="SEC filing X-ray">
      <div className="xray-heading">
        <div>
          <h2>{data.title}</h2>
          <p>{data.keyEntities.join(" · ")}</p>
        </div>
        <button className="icon-btn" aria-label="Close filing X-ray" title="Close (Esc)" onClick={onClose}>
          <X size={20} />
        </button>
      </div>
      <div className="xray-body scroll-area" key={sector}>
        <div className="sector-status">
          <span>{frame.year} stress <b style={{ color: stressColor(stress) }}>{pct}%</b></span>
          <span>Year-end cash <b>{money(frame.sectorCashEoy[sector])}</b></span>
        </div>
        <div className="meter" role="meter" aria-label="Sector stress" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
          <i style={{ width: `${pct}%`, color: stressColor(stress) }} />
        </div>
        {reading && <p className="yearly-reading">{reading}</p>}
        <table className="sector-ledger">
          <caption>2026–2032 sector totals</caption>
          <thead>
            <tr>
              <th scope="col">USD</th>
              {regimes.map(r => <th key={r.id} scope="col" data-regime={r.id}>{r.label}</th>)}
            </tr>
          </thead>
          <tbody>
            {metrics.map(({ label, field }) => (
              <tr key={field}>
                <th scope="row">{label}</th>
                {regimes.map(r => <td key={r.id}>{money(comparison[r.result][field][sector])}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
        {sector === "chipmakers_oems" ? <ChipBridge frame={frame} result={result} /> : (
          <div className="source-fact">
            <span>{data.headlineMetricLabel}</span>
            <b>{data.headlineMetricValue}</b>
          </div>
        )}
        <section>
          <h3>SEC filings and regulations</h3>
          {data.filings.map(filing => (
            <article className="filing" key={filing.issuer}>
              <h4>{filing.issuer}</h4>
              <p>{filing.filing}</p>
              <p>{filing.fact}</p>
              <small>{filing.triggerDate}</small>
            </article>
          ))}
        </section>
        <section>
          <h3>How stress spreads</h3>
          <p>{data.mechanismPlainEnglish}</p>
        </section>
        <section>
          <h3>With Dexter</h3>
          <p>{data.dexterImpactPlainEnglish}</p>
        </section>
      </div>
    </aside>
  );
}
