import { MONTE_CARLO_500_VERIFIED as mc } from "../engine/edgarData";
import { regimes } from "./model";
import ResearchDialog from "./ResearchDialog";

const metrics = [
  { key: "lossesUsdB", label: "System losses" },
  { key: "injectionsUsdB", label: "Cash injections" },
  { key: "insurerDrainUsdB", label: "Peak insurer hit" },
] as const;
const rates = [
  { key: "avgoBreachPct", label: "AVGO" },
  { key: "nvdaBreachPct", label: "NVDA" },
] as const;
const lowerCount = Math.round(mc.nPaths * mc.cf2ReducesPct / 100);
const average = (mc.cf2MeanSavingsUsdB * 100 / mc.regimes.baseline.lossesUsdB.mean).toFixed(1);
const maxRate = Math.max(...regimes.flatMap(r => rates.map(rate => mc.regimes[r.id][rate.key])));

type Range = typeof mc.regimes.baseline.lossesUsdB;

function Whisker({ range, max }: { range: Range; max: number }) {
  const x = (n: number) => `${n / max * 100}%`;
  return (
    <svg className="whisker" width="100%" height="20" aria-hidden="true" stroke="currentColor">
      <line x1="0" x2="100%" y1="10" y2="10" stroke="var(--track)" />
      <line x1={x(range.p10)} x2={x(range.p90)} y1="10" y2="10" strokeWidth="2" />
      {[range.p10, range.p90].map((value, i) => (
        <line key={i} x1={x(value)} x2={x(value)} y1="5" y2="15" strokeWidth="1.5" />
      ))}
      <circle cx={x(range.p50)} cy="10" r="3.6" fill="currentColor" />
      <svg x={x(range.mean)} width="12" height="20" overflow="visible">
        <path d="M0 4.5 5.5 10 0 15.5 -5.5 10Z" fill="var(--surface)" stroke="#f7faff" strokeWidth="1.6" />
      </svg>
    </svg>
  );
}

export default function MonteCarloModal({ onClose }: { onClose: () => void }) {
  return (
    <ResearchDialog
      title={`Monte Carlo: ${mc.nPaths} simulations`}
      subtitle="Each simulation tests all three sets of credit rules against the same market conditions."
      onClose={onClose}
    >
      <section className="mc-summary">
        <h3>With Dexter, losses fell in {lowerCount} of {mc.nPaths} simulations</h3>
        <p>Average losses were ${mc.cf2MeanSavingsUsdB.toFixed(2)}B ({average}%) lower than under today's credit rules. Uncapped Credit raised losses in {mc.cf1WorsensPct}% of simulations.</p>
      </section>
      <div className="mc-legend">
        <span>USD billions</span>
        <span><i className="legend-range" />P10–P90</span>
        <span><i className="legend-dot" />Median</span>
        <span><i className="legend-diamond" />Mean</span>
      </div>
      {metrics.map(({ key, label }) => {
        const max = Math.max(...regimes.map(r => mc.regimes[r.id][key].p90));
        return (
          <table className="mc-table" key={key}>
            <thead>
              <tr>
                <th scope="col" colSpan={2}>{label}</th>
                <th scope="col">P10</th>
                <th scope="col">P50</th>
                <th scope="col">P90</th>
                <th scope="col">Mean</th>
              </tr>
            </thead>
            <tbody>
              {regimes.map(r => {
                const v = mc.regimes[r.id][key];
                return (
                  <tr key={r.id} data-regime={r.id}>
                    <th scope="row">{r.label}</th>
                    <td><Whisker range={v} max={max} /></td>
                    <td>{v.p10.toFixed(2)}</td>
                    <td>{v.p50.toFixed(2)}</td>
                    <td>{v.p90.toFixed(2)}</td>
                    <td>{v.mean.toFixed(2)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        );
      })}
      <table className="breach-table">
        <thead>
          <tr>
            <th scope="col">Breach rates</th>
            {rates.map(r => <th scope="col" key={r.key}>{r.label}</th>)}
          </tr>
        </thead>
        <tbody>
          {regimes.map(r => (
            <tr key={r.id} data-regime={r.id}>
              <th scope="row">{r.label}</th>
              {rates.map(({ key }) => {
                const value = mc.regimes[r.id][key];
                return (
                  <td key={key}>
                    <div>
                      <span className="meter">
                        <i style={{ width: `${value / maxRate * 100}%` }} />
                      </span>
                      {value.toFixed(1)}%
                    </div>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <details className="methodology">
        <summary>Methodology and sources</summary>
        <p>Track 15.3 v3.1 uses a fixed seed ({mc.seed}). The model holds signed contracts fixed through 2026 and changes credit terms starting in 2027. The sliders affect only the interactive simulation.</p>
        <p>Zero lookahead: the model sets one exposure cap using December 2026 balance sheets before it runs any path.</p>
        <p>A breach occurs when annual stress exceeds the firm's modeled solvency threshold. Broadcom's test covers FY27–28 and Nvidia's covers FY29–30.</p>
        <p>60 Documents / 51 SEC Filings · <a href="https://dexter.cash/research" target="_blank" rel="noreferrer">Dexter research</a></p>
      </details>
    </ResearchDialog>
  );
}
