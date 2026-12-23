import { ArrowUpRight, Check, PanelLeftClose, RotateCcw, SlidersHorizontal, Unplug, X } from "lucide-react";
import { defaultParamsFromPreset, SCENARIO_PRESETS, SECTOR_LABELS, SECTORS } from "../engine/edgarData";
import type { SectorId, SimulationInputParams, SimulationResult, YearlyFrame } from "../engine/types";
import { ipoModes, sliders, sliderValue, stressColor, type Slider } from "./model";

interface DockProps {
  params: SimulationInputParams;
  onChange: (params: SimulationInputParams) => void;
  onBreakBroadcom: () => void;
  result: SimulationResult;
  frame: YearlyFrame;
  selected: SectorId | null;
  hovered: SectorId | null;
  onSelect: (sector: SectorId | null) => void;
  onHover: (sector: SectorId | null) => void;
  collapsed: boolean;
  onToggle: () => void;
}

const shocks = [
  { key: "bondMarketsClosed2829", label: "2028-29 Bond Market Freeze" },
  { key: "exportShock", label: "2027-28 Export Control Shock" },
] as const;

const shortNames: Partial<Record<SectorId, string>> = {
  chipmakers_oems: "Chips",
  insurers_private_credit_spvs: "Insurers",
  ratepayers_public: "Grid",
};

interface SliderProps {
  slider: Slider;
  value: number;
  initial: number;
  onChange: (n: number) => void;
}

function StressSlider({ slider, value, initial, onChange }: SliderProps) {
  const { key, label, min, max, step, display } = slider;
  const fill = (value - min) / (max - min) * 100;
  const isCapacity = key === "plannedGw2032";
  return (
    <div className="stress-slider">
      <div className="slider-label">
        <label htmlFor={key}>{label}</label>
        <output htmlFor={key}>{display(value)}</output>
        <button
          className="icon-btn"
          aria-label={`Reset ${label}`}
          title={`Reset to ${display(initial)}`}
          disabled={initial === value}
          onClick={() => onChange(initial)}
        >
          <RotateCcw size={12} />
        </button>
      </div>
      <input
        id={key}
        type="range"
        min={min}
        max={max}
        step={isCapacity ? "any" : step}
        aria-valuetext={display(value)}
        value={value}
        style={{ backgroundImage: `linear-gradient(to right, var(--accent) ${fill}%, var(--track) ${fill}%)` }}
        onChange={e => {
          const next = sliderValue(slider, e.currentTarget.valueAsNumber);
          if (next !== value) onChange(next);
        }}
        onKeyDown={e => {
          if (!isCapacity || !e.key.startsWith("Arrow")) return;
          e.preventDefault();
          const up = e.key === "ArrowUp" || e.key === "ArrowRight";
          onChange(up ? Math.min(max, value + step) : Math.max(min, Math.ceil(value) - step));
        }}
      />
    </div>
  );
}

export default function ControlDock({
  params, onChange, onBreakBroadcom, result, frame, selected, hovered, onSelect, onHover, collapsed, onToggle,
}: DockProps) {
  const defaults = defaultParamsFromPreset(params.scenarioId === "custom" ? undefined : params.scenarioId);
  const update = (patch: Partial<SimulationInputParams>) => onChange({ ...params, ...patch });
  if (collapsed) {
    return (
      <button className="dock-launch panel" aria-label="Stress controls" aria-expanded={false} onClick={onToggle}>
        <SlidersHorizontal size={16} /> <span>Stress controls</span>
      </button>
    );
  }
  return (
    <aside className="control-dock panel" aria-label="Stress controls">
      <div className="dock-header">
        <SlidersHorizontal size={16} />
        <h2>Stress controls</h2>
        <button className="reset-all" onClick={() => onChange(defaults)} title="Reset the current preset">Reset</button>
        <button className="icon-btn" aria-label="Collapse stress controls" aria-expanded onClick={onToggle}>
          <PanelLeftClose size={17} />
          <X className="sheet-close" size={19} />
        </button>
      </div>
      <div className="dock-body scroll-area">
        <div className="presets" role="group" aria-label="Scenario presets and model probabilities">
          {SCENARIO_PRESETS.map(p => {
            const active = params.scenarioId === p.id;
            const name = p.shortLabel.slice(3).replace("Export/Rate Shock", "Export/Rate");
            return (
              <button
                key={p.id}
                title={p.summary}
                aria-pressed={active}
                onClick={() => onChange(defaultParamsFromPreset(p.id))}
              >
                <span className="preset-code">{p.shortLabel.slice(0, 2)}</span>
                {name}
                {active && <Check size={14} />}
                <span className="probability">{p.probPct}%</span>
              </button>
            );
          })}
        </div>
        <div className="challenge">
          <button onClick={onBreakBroadcom} aria-label="Break Broadcom" aria-describedby="challenge-result"
            title="Load T2 Credit Crunch, Micro-Only, 2028, 1.00x revenue">
            <Unplug size={15} />Break Broadcom<ArrowUpRight size={15} />
          </button>
          <p id="challenge-result">0.95x survives · 1.00x breaches · 1.05x survives</p>
        </div>
        <section className="ipo-group" aria-label="Anthropic IPO burn switch">
          <h3>Anthropic Nov 2026 IPO burn</h3>
          <div className="ipo-options">
            {ipoModes.map(mode => (
              <button
                key={mode.id}
                onClick={() => update({ anthropicIpoMode: mode.id })}
                aria-pressed={params.anthropicIpoMode === mode.id}
              >
                {mode.label} <span>{mode.detail}</span>
              </button>
            ))}
          </div>
          <button className="ipo-impact" onClick={() => onSelect("chipmakers_oems")}>
            Broadcom FY28 h* <b>{result.avgoFy28HStar.toFixed(3)}</b>
            <span className={result.avgoRealizedBreach ? "adverse" : "positive"}>
              {result.avgoRealizedBreach ? "BREACH" : "SOLVENT"}
            </span>
          </button>
        </section>
        <div className="parameters">
          {sliders.map(slider => (
            <StressSlider
              key={slider.key}
              slider={slider}
              value={params[slider.key]}
              initial={defaults[slider.key]}
              onChange={n => update({ [slider.key]: n })}
            />
          ))}
          {shocks.map(({ key, label }) => (
            <button
              className="shock-toggle"
              key={key}
              role="switch"
              aria-checked={params[key]}
              onClick={() => update({ [key]: !params[key] })}
            >
              {label}
              <span aria-hidden="true" />
            </button>
          ))}
        </div>
        <div className="sector-jump" role="group" aria-label="Sector X-ray">
          <h3>Sector X-ray</h3>
          <div>
            {SECTORS.map(id => (
              <button
                key={id}
                aria-label={SECTOR_LABELS[id].short}
                aria-pressed={selected === id}
                data-hovered={hovered === id}
                title={`${SECTOR_LABELS[id].name} · ${Math.round(frame.sectorStress[id] * 100)}% stress`}
                onPointerEnter={e => { if (e.pointerType === "mouse") onHover(id); }}
                onPointerLeave={() => onHover(null)}
                onClick={() => onSelect(selected === id ? null : id)}
              >
                <i style={{ backgroundColor: stressColor(frame.sectorStress[id]) }} />
                {shortNames[id] ?? SECTOR_LABELS[id].short}
              </button>
            ))}
          </div>
        </div>
      </div>
    </aside>
  );
}
