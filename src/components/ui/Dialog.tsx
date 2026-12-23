"use client";
import { useEffect, useRef } from "react";
import { X } from "lucide-react";

export function Dialog({ open, onClose, title, children, footer, size = "md" }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; footer?: React.ReactNode; size?: "md" | "lg" }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      aria-labelledby="dialog-title"
      className={`modal${size === "lg" ? " wide" : ""}`}
      style={{ width: "calc(100% - 32px)" }}
    >
      {open && (
        <>
          <div className="mhd">
            <h2 id="dialog-title" className="mh">{title}</h2>
            <button type="button" onClick={onClose} className="iconbtn" aria-label="Close dialog">
              <X className="i" aria-hidden />
            </button>
          </div>
          <div className="mb">{children}</div>
          {footer && <div className="mf">{footer}</div>}
        </>
      )}
    </dialog>
  );
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  children,
  confirmLabel = "Confirm",
  tone = "primary",
  busy,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  children: React.ReactNode;
  confirmLabel?: string;
  tone?: "primary" | "danger";
  busy?: boolean;
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <>
          <button type="button" className="btn" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="button" className={`btn ${tone === "danger" ? "danger" : "pri"}`} onClick={onConfirm} disabled={busy} aria-busy={busy}>
            {busy ? "Working..." : confirmLabel}
          </button>
        </>
      }
    >
      <div>{children}</div>
    </Dialog>
  );
}
