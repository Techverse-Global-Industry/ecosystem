import { ArrowUpRight, BookOpen } from "lucide-react";
import { Badge } from "@techverse/ui";
import { formatXof } from "./fixtures.ts";

export function ProjectCard({
  p,
}: {
  p: {
    code: string;
    title: string;
    department: string;
    level: string;
    category: string;
    price: number;
    tags: string[];
  };
}) {
  return (
    <article className="group relative flex h-full flex-col gap-4 overflow-hidden rounded-2xl border border-border bg-surface p-5 backdrop-blur-sm transition-[border-color,transform] duration-[var(--duration-base)] hover:-translate-y-1 hover:border-accent/40">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 size-48 rounded-full bg-accent/10 opacity-0 blur-3xl transition-opacity duration-500 group-hover:opacity-100"
      />
      <div className="flex items-center justify-between gap-2">
        <Badge tone="accent" icon={<BookOpen className="size-3.5" aria-hidden="true" />}>
          {p.category}
        </Badge>
        <span className="font-mono text-2xs text-text-subtle">{p.code}</span>
      </div>
      <h3 className="font-display text-lg leading-snug font-semibold text-text">
        <a href={`#${p.code}`} className="after:absolute after:inset-0">
          {p.title}
        </a>
      </h3>
      <p className="text-sm text-text-muted">
        {p.department} · {p.level}
      </p>
      <ul className="flex flex-wrap gap-1.5">
        {p.tags.map((t) => (
          <li
            key={t}
            className="rounded-md border border-border px-2 py-0.5 font-mono text-2xs text-text-muted"
          >
            #{t}
          </li>
        ))}
      </ul>
      <div className="mt-auto flex items-center justify-between border-t border-border pt-4">
        <span className="font-display text-xl font-semibold tabular text-text">
          {formatXof(p.price)}
        </span>
        <span className="inline-flex items-center gap-1 text-sm font-medium text-accent">
          Details{" "}
          <ArrowUpRight
            className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            aria-hidden="true"
          />
        </span>
      </div>
      <p className="text-2xs text-text-subtle">
        Learning resource: study it, don’t submit it as your own work.
      </p>
    </article>
  );
}
