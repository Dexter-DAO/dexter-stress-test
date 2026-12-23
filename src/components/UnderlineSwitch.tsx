import { useLayoutEffect, useRef, type KeyboardEvent } from "react";

interface SwitchProps<T extends string> {
  className: string;
  label: string;
  choices: readonly { id: T; label: string; short?: string; detail?: string }[];
  value: T;
  onChange: (value: T) => void;
}

export default function UnderlineSwitch<T extends string>({ className, label, choices, value, onChange }: SwitchProps<T>) {
  const track = useRef<HTMLDivElement>(null);

  // Measure the type, not the hit target. A font swap can move any of the labels.
  useLayoutEffect(() => {
    const root = track.current!;
    const active = root.querySelector<HTMLElement>('[aria-pressed="true"] span')!;
    const measure = () => {
      const box = active.getBoundingClientRect();
      root.style.setProperty("--start", `${box.left - root.getBoundingClientRect().left}px`);
      root.style.setProperty("--span", `${box.width}px`);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    root.querySelectorAll("button, span").forEach(item => observer.observe(item));
    return () => observer.disconnect();
  }, [value]);

  function navigate(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const count = choices.length;
    let next: number;
    switch (event.key) {
      case "Home": next = 0; break;
      case "End": next = count - 1; break;
      case "ArrowRight": next = (index + 1) % count; break;
      case "ArrowLeft": next = (index + count - 1) % count; break;
      default: return;
    }
    event.preventDefault();
    track.current!.querySelectorAll("button")[next].focus({ preventScroll: true });
    onChange(choices[next].id);
  }

  return (
    <div ref={track} className={`underline-switch ${className}`} role="group" aria-label={label}>
      {choices.map(({ id, label, short, detail }, index) => (
        <button key={id} type="button" aria-label={label} aria-pressed={id === value} title={detail}
          onClick={() => onChange(id)} onKeyDown={event => navigate(event, index)}>
          <span data-short={short}>{label}</span>
        </button>
      ))}
    </div>
  );
}
