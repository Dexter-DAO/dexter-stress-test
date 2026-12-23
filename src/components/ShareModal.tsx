import { useEffect, useState, type RefObject } from "react";
import { Check, Copy, Download, Link2 } from "lucide-react";
import type { SceneActions } from "../scene/ContagionCanvas3D";
import { appName } from "./model";
import ResearchDialog from "./ResearchDialog";
import { art, describeView, renderShareCard, type ShareView } from "./shareCard";

type CopyTarget = "permalink" | "post";
type Preview = { url: string; hasScene: boolean };

function hasFrame(canvas: HTMLCanvasElement) {
  if (!canvas.width || !canvas.height) return false;
  const probe = document.createElement("canvas");
  probe.width = 32;
  probe.height = 18;
  const ctx = probe.getContext("2d");
  if (!ctx) return false;
  ctx.drawImage(canvas, 0, 0, 32, 18);
  return ctx.getImageData(0, 0, 32, 18).data.some((v, i) => i % 4 !== 3 && v > 20);
}

export default function ShareModal(props: ShareView & { sceneRef: RefObject<SceneActions | null>; onClose: () => void }) {
  const { sceneRef } = props;
  const [link] = useState(() => window.location.href);
  const [view] = useState(() => describeView(props, link));
  const [preview, setPreview] = useState<Preview | null>(null);
  const [copied, setCopied] = useState<CopyTarget | null>(null);
  const [manual, setManual] = useState<CopyTarget | null>(null);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(null), 1800);
    return () => window.clearTimeout(timer);
  }, [copied]);

  useEffect(() => {
    let cancelled = false;
    let frame = 0;
    let attempts = 0;
    let url = "";
    const failed = () => { if (!cancelled) setPreview({ url: "", hasScene: false }); };
    async function capture() {
      try {
        const source = sceneRef.current?.capture(art.width, art.height) ?? null;
        const hasScene = !!source && hasFrame(source.canvas);
        if (!hasScene && ++attempts < 3) {
          frame = requestAnimationFrame(capture);
          return;
        }
        const card = await renderShareCard(view, hasScene ? source : null);
        if (cancelled) return;
        card.toBlob(blob => {
          if (cancelled) return;
          if (!blob) return failed();
          url = URL.createObjectURL(blob);
          setPreview({ url, hasScene });
        }, "image/png");
      } catch {
        failed();
      }
    }
    frame = requestAnimationFrame(capture);
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      if (url) URL.revokeObjectURL(url);
    };
  }, [view, sceneRef]);

  async function copy(target: CopyTarget) {
    setManual(null);
    try {
      await navigator.clipboard.writeText(target === "post" ? view.post : link);
      setCopied(target);
    } catch {
      setCopied(null);
      setManual(target);
    }
  }

  return (
    <ResearchDialog title="Share this view" subtitle={view.summary} onClose={props.onClose}>
      <div className="share-view">
        <div className="permalink">
          <input aria-label="Permalink URL" readOnly value={link} onFocus={e => e.target.select()} />
          <button onClick={() => copy("permalink")}>
            {copied === "permalink" ? <Check size={16} /> : <Link2 size={16} />}
            {copied === "permalink" ? "Copied" : "Copy link"}
          </button>
        </div>
        <div className="share-thumbnail" aria-live="polite">
          {preview?.url ? (
            <img src={preview.url} alt={`${appName}: ${view.summary}`} width="1600" height="900" />
          ) : preview ? "PNG export is unavailable in this browser." : "Preparing the PNG card…"}
        </div>
        {preview?.url && !preview.hasScene && (
          <p>The 3D view was unavailable. This card shows losses by sector.</p>
        )}
        <div className="share-actions">
          <button disabled={!preview?.url} onClick={() => {
            if (!preview?.url) return;
            const anchor = document.createElement("a");
            anchor.href = preview.url;
            anchor.download = view.filename;
            anchor.click();
          }}>
            <Download size={16} />Download PNG
          </button>
          <button onClick={() => copy("post")}>
            {copied === "post" ? <Check size={16} /> : <Copy size={16} />}
            {copied === "post" ? "Copied" : "Copy post"}
          </button>
        </div>
        {manual && (
          <label>Clipboard unavailable. Copy the selected text:
            <textarea autoFocus readOnly rows={manual === "post" ? 5 : 2} value={manual === "post" ? view.post : link}
              onFocus={e => e.target.select()} />
          </label>
        )}
      </div>
    </ResearchDialog>
  );
}
