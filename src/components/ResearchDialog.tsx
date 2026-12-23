import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

interface Props {
  title: string;
  subtitle: string;
  onClose: () => void;
  children: ReactNode;
}

export default function ResearchDialog({ title, subtitle, onClose, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    dialog.querySelector("h2")?.focus({ preventScroll: true });
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="research-dialog"
      aria-labelledby="dialog-title"
      onCancel={onClose}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="dialog-content">
        <div className="dialog-header">
          <div>
            <h2 id="dialog-title" tabIndex={-1}>{title}</h2>
            <p>{subtitle}</p>
          </div>
          <button className="icon-btn" aria-label="Close dialog" title="Close (Esc)" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <div className="dialog-body scroll-area">{children}</div>
      </div>
    </dialog>
  );
}
