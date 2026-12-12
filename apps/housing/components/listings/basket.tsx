"use client";
import { useT } from "../../i18n/client.ts";
import { useEffect, useState, useSyncExternalStore } from "react";
import { ClipboardList } from "lucide-react";
import { cn, fmt } from "@techverse/ui";

/**
 * The request basket lives in the visitor's browser (no account needed) until
 * they send one request for up to five properties (spec §10).
 */
const KEY = "tgh-basket";
export const MAX_BASKET = 5;
type Item = { id: string; title: string };
const listeners = new Set<() => void>();
let cache: Item[] | null = null;
const read = (): Item[] => {
  if (cache) return cache;
  try {
    cache = JSON.parse(localStorage.getItem(KEY) ?? "[]") as Item[];
  } catch {
    cache = [];
  }
  return cache;
};
const write = (items: Item[]) => {
  cache = items.slice(0, MAX_BASKET);
  localStorage.setItem(KEY, JSON.stringify(cache));
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => (listeners.add(l), () => listeners.delete(l));
const EMPTY: Item[] = [];

export function useBasket() {
  const items = useSyncExternalStore(subscribe, read, () => EMPTY);
  return {
    items,
    has: (id: string) => items.some((i) => i.id === id),
    // Always start from the stored list, not this render's copy, so quick clicks never overwrite each other.
    toggle: (item: Item) => {
      const now = read();
      write(
        now.some((i) => i.id === item.id) ? now.filter((i) => i.id !== item.id) : [...now, item],
      );
    },
    remove: (id: string) => write(read().filter((i) => i.id !== id)),
    clear: () => write([]),
    full: items.length >= MAX_BASKET,
  };
}

export function BasketLink({ overlay }: { overlay: boolean }) {
  const t = useT().nav;
  const { items } = useBasket();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const n = mounted ? items.length : 0;
  return (
    <a
      href="/request"
      aria-label={n === 1 ? t.basketOne : fmt(t.basket, { n })}
      className={cn(
        "relative grid size-11 place-items-center rounded-full",
        overlay ? "bg-white/15 backdrop-blur" : "border border-border hover:bg-surface-2",
      )}
    >
      <ClipboardList className="size-5" />
      {n > 0 && (
        <span className="absolute -top-1 -right-1 grid size-5 place-items-center rounded-full bg-[var(--tg-laterite)] text-2xs font-bold text-white">
          {n}
        </span>
      )}
    </a>
  );
}

export function BasketToggle({
  id,
  title,
  className,
}: {
  id: string;
  title: string;
  className?: string;
}) {
  const m = useT().listings;
  const b = useBasket();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const on = mounted && b.has(id);
  const disabled = mounted && !on && b.full;
  return (
    <button
      type="button"
      aria-pressed={on}
      disabled={disabled}
      title={disabled ? fmt(m.maxReached, { n: MAX_BASKET }) : undefined}
      onClick={() => b.toggle({ id, title })}
      className={cn(
        "relative z-10 inline-flex h-11 items-center rounded-full border px-4 text-sm font-medium transition-colors disabled:opacity-50",
        on
          ? "border-accent bg-accent text-accent-contrast"
          : "border-border text-text hover:border-accent hover:text-accent",
        className,
      )}
    >
      {on ? m.inRequest : m.addToRequest}
    </button>
  );
}
