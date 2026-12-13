"use client";
import { useUiText } from "../i18n/provider.tsx";
import { fmt } from "../i18n/locale.ts";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Search, CornerDownLeft } from "lucide-react";
import { cn } from "../cn.ts";
import { Kbd } from "./dashboard.tsx";

export interface Command {
  id: string;
  label: string;
  group: string;
  hint?: string;
  icon?: ReactNode;
  keywords?: string[];
  run: () => void;
}

/** ⌘K / Ctrl+K command palette for keyboard-first internal tools. */
export function CommandPalette({
  commands,
  open,
  onOpenChange,
  placeholder,
}: {
  commands: Command[];
  open: boolean;
  onOpenChange: (o: boolean) => void;
  placeholder?: string;
}) {
  const ui = useUiText();
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const ref = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onOpenChange]);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      setQ("");
      setActive(0);
      requestAnimationFrame(() => input.current?.focus());
    }
    if (!open && d.open) d.close();
  }, [open]);

  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return commands;
    return commands.filter((c) =>
      [c.label, c.group, ...(c.keywords ?? [])].some((t) => t.toLowerCase().includes(s)),
    );
  }, [q, commands]);

  const groups = useMemo(() => {
    const m = new Map<string, Command[]>();
    for (const c of results) m.set(c.group, [...(m.get(c.group) ?? []), c]);
    return [...m.entries()];
  }, [results]);

  const run = (c: Command | undefined) => {
    if (!c) return;
    onOpenChange(false);
    c.run();
  };

  let index = -1;
  return (
    <dialog
      ref={ref}
      onClose={() => onOpenChange(false)}
      onClick={(e) => e.target === ref.current && onOpenChange(false)}
      aria-label={ui.paletteLabel}
      className="mx-auto mt-[12vh] w-[min(640px,calc(100vw-2rem))] max-w-none overflow-hidden rounded-2xl border border-border bg-bg-elevated p-0 text-text shadow-2xl backdrop:bg-[var(--tv-overlay)] backdrop:backdrop-blur-sm"
    >
      <div className="flex items-center gap-3 border-b border-border px-4">
        <Search className="size-4 text-text-subtle" aria-hidden="true" />
        <input
          ref={input}
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setActive(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActive((a) => Math.min(a + 1, results.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((a) => Math.max(a - 1, 0));
            } else if (e.key === "Enter") {
              e.preventDefault();
              run(results[active]);
            }
          }}
          placeholder={placeholder ?? ui.palettePlaceholder}
          aria-label={ui.paletteSearch}
          role="combobox"
          aria-expanded="true"
          aria-controls="tv-cmd-list"
          aria-activedescendant={results[active] ? `cmd-${results[active].id}` : undefined}
          className="h-14 flex-1 bg-transparent text-[0.9375rem] outline-none placeholder:text-text-subtle"
        />
        <Kbd>Esc</Kbd>
      </div>
      <div id="tv-cmd-list" role="listbox" className="max-h-[50vh] overflow-y-auto p-2">
        {groups.length === 0 && (
          <p className="px-3 py-8 text-center text-sm text-text-muted">
            {fmt(ui.noMatches, { q })}
          </p>
        )}
        {groups.map(([group, items]) => (
          <div key={group} className="mb-1">
            <p className="px-3 pt-2 pb-1 text-2xs font-medium tracking-wider text-text-subtle uppercase">
              {group}
            </p>
            {items.map((c) => {
              index++;
              const i = index;
              return (
                <div
                  key={c.id}
                  id={`cmd-${c.id}`}
                  role="option"
                  aria-selected={i === active}
                  onMouseMove={() => setActive(i)}
                  onClick={() => run(c)}
                  className={cn(
                    "flex h-11 cursor-pointer items-center gap-3 rounded-lg px-3 text-sm",
                    i === active ? "bg-surface-2 text-text" : "text-text-muted",
                  )}
                >
                  <span className="text-text-subtle">{c.icon}</span>
                  <span className="flex-1 truncate">{c.label}</span>
                  {c.hint && <span className="text-xs text-text-subtle">{c.hint}</span>}
                  {i === active && (
                    <CornerDownLeft className="size-3.5 text-text-subtle" aria-hidden="true" />
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </dialog>
  );
}
