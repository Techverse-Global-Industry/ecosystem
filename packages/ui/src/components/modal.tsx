"use client";
import { useUiText } from "../i18n/provider.tsx";
import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "../cn.ts";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg";
}

/**
 * Accessible modal on the native <dialog>: focus is trapped and restored by the
 * browser, Escape closes it, and clicking the backdrop dismisses it.
 * On phones it becomes a bottom sheet.
 */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
}: ModalProps) {
  const ui = useUiText();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  const width = size === "sm" ? "sm:max-w-sm" : size === "lg" ? "sm:max-w-2xl" : "sm:max-w-lg";
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-labelledby="tv-modal-title"
      className={cn(
        "m-0 mt-auto w-full max-w-none rounded-t-2xl border border-border bg-bg-elevated p-0 text-text shadow-2xl backdrop:bg-[var(--tv-overlay)] backdrop:backdrop-blur-sm sm:m-auto sm:rounded-2xl",
        "open:animate-[tv-modal-in_var(--duration-base)_var(--ease-emphasized)]",
        width,
      )}
    >
      <style>{`@keyframes tv-modal-in{from{opacity:0;transform:translateY(16px) scale(.98)}to{opacity:1;transform:none}}`}</style>
      <div className="flex items-start justify-between gap-4 border-b border-border p-5">
        <div>
          <h2 id="tv-modal-title" className="text-base font-semibold">
            {title}
          </h2>
          {description && <p className="mt-1 text-sm text-text-muted">{description}</p>}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={ui.close}
          className="-m-2 grid size-11 place-items-center rounded-lg text-text-muted hover:bg-surface-2 hover:text-text"
        >
          <X className="size-5" />
        </button>
      </div>
      <div className="max-h-[70dvh] overflow-y-auto p-5">{children}</div>
      {footer && (
        <div className="flex flex-col-reverse gap-2 border-t border-border p-4 sm:flex-row sm:justify-end">
          {footer}
        </div>
      )}
    </dialog>
  );
}
