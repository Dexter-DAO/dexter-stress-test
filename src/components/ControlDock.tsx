import { useEffect, useRef } from "react";
import { ArrowUpRight, Check, RotateCcw, X } from "lucide-react";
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
  onClose: () => void;
}

const shocks = [
  { key: "bondMarketsClosed2829", label: "Freeze bond markets in 2028–29" },
  { key: "exportShock", label: "Restrict exports in 2027–28" },
] as const;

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
          <RotateCcw size={15} />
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
        style={{ backgroundImage: `linear-gradient(to right, var(--ember) ${fill}%, var(--track) ${fill}%)` }}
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
  params, onChange, onBreakBroadcom, result, frame, selected, hovered, onSelect, onHover, onClose,
}: DockProps) {
  const defaults = defaultParamsFromPreset(params.scenarioId === "custom" ? undefined : params.scenarioId);
  const update = (patch: Partial<SimulationInputParams>) => onChange({ ...params, ...patch });
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    // The launcher follows the panel in tab order.
    const launcher = document.activeElement;
    if (!(launcher instanceof HTMLElement) || !launcher.matches(":focus-visible")) return;
    close.current?.focus({ preventScroll: true });
    return () => {
      if (document.activeElement === document.body) launcher.focus({ preventScroll: true });
    };
  }, []);

  return (
    <aside className="control-dock" id="stress-controls" aria-label="Stress controls">
      <div className="dock-header">
        <h2>Stress controls</h2>
        <button className="reset-all" onClick={() => onChange(defaults)} title="Reset the current preset">Reset</button>
        <button ref={close} className="icon-btn" aria-label="Close stress controls" title="Close (Esc)" onClick={onClose}>
          <X size={20} />
        </button>
      </div>
      <div className="dock-body scroll-area">
        <div className="presets" role="group" aria-label="Scenario presets and model probabilities">
          {SCENARIO_PRESETS.map(p => {
            const active = params.scenarioId === p.id;
            return (
              <button
                key={p.id}
                title={`${p.shortLabel}: ${p.probPct}% probability in the model`}
                aria-pressed={active}
                onClick={() => onChange(defaultParamsFromPreset(p.id))}
              >
                <span className="preset-code">{p.shortLabel.slice(0, 2)}</span>
                {p.shortLabel.slice(3)}
                {active && <Check size={14} />}
                <span className="probability">{p.probPct}%</span>
              </button>
            );
          })}
        </div>
        <div className="challenge">
          <button onClick={onBreakBroadcom} aria-label="Break Broadcom" aria-describedby="challenge-result"
            title="Try the 2028 credit crunch with Uncapped Credit and 1.00x revenue">
            Break Broadcom<ArrowUpRight size={16} />
          </button>
          <p id="challenge-result">Try 0.95x vs 1.00x vs 1.05x revenue</p>
        </div>
        <section className="ipo-group" aria-label="Anthropic funding and spending">
          <h3>Anthropic in November 2026</h3>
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
          <button className="ipo-impact" title="See Broadcom's solvency test" onClick={() => onSelect("chipmakers_oems")}>
            Broadcom in 2027–28
            <span className={result.avgoRealizedBreach ? "adverse" : "positive"}>
              {result.avgoRealizedBreach ? "Short of cash" : "Solvent"}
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
          <h3>Sector stress in {frame.year}</h3>
          <div>
            {SECTORS.map(id => (
              <button
                key={id}
                aria-pressed={selected === id}
                data-hovered={hovered === id}
                title={`${SECTOR_LABELS[id].name} · ${Math.round(frame.sectorStress[id] * 100)}% stress`}
                onPointerEnter={e => { if (e.pointerType === "mouse") onHover(id); }}
                onPointerLeave={() => onHover(null)}
                onClick={() => onSelect(selected === id ? null : id)}
              >
                {SECTOR_LABELS[id].name}
                <span style={{ color: stressColor(frame.sectorStress[id]) }}>{Math.round(frame.sectorStress[id] * 100)}%</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </aside>
  );
}
