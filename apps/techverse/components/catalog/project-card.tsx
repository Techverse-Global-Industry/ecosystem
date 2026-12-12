import { ArrowUpRight, BookOpen } from "lucide-react";
import { Badge } from "@techverse/ui";
import type { LEVEL_LABEL } from "@techverse/domain-catalog";
import { getT } from "../../i18n/server.ts";
import { fcfa } from "../../server/format.ts";

type Card = {
  code: string;
  slug: string;
  title: string;
  level: keyof typeof LEVEL_LABEL;
  tags: string[];
  price: { toFixed(n: number): string };
  status: string;
  department: { name: string };
  category: { name: string };
};

export async function ProjectCard({ p }: { p: Card }) {
  const { t } = await getT();
  const unavailable = p.status !== "AVAILABLE";
  return (
    <article className="group relative flex h-full flex-col gap-4 overflow-hidden rounded-2xl border border-border bg-surface p-5 transition-[border-color,transform] duration-[var(--duration-base)] hover:-translate-y-1 hover:border-accent/40">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 size-48 rounded-full bg-accent/10 opacity-0 blur-3xl transition-opacity duration-500 group-hover:opacity-100"
      />
      <div className="flex items-center justify-between gap-2">
        <Badge tone="accent" icon={<BookOpen className="size-3.5" aria-hidden="true" />}>
          {p.category.name}
        </Badge>
        <span className="font-mono text-2xs text-text-subtle">{p.code}</span>
      </div>
      <h3 className="font-display text-lg leading-snug font-semibold text-text">
        <a href={`/projects/${p.slug}`} className="after:absolute after:inset-0">
          {p.title}
        </a>
      </h3>
      <p className="text-sm text-text-muted">
        {p.department.name} · {t.levels[p.level] ?? p.level}
      </p>
      {p.tags.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {p.tags.slice(0, 5).map((t) => (
            <li
              key={t}
              className="rounded-md border border-border px-2 py-0.5 font-mono text-2xs text-text-muted"
            >
              #{t}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-auto flex items-center justify-between border-t border-border pt-4">
        <span className="font-display text-xl font-semibold tabular text-text">
          {fcfa(p.price)}
        </span>
        {unavailable ? (
          <Badge>{t.projects.unavailable}</Badge>
        ) : (
          <span className="inline-flex items-center gap-1 text-sm font-medium text-accent">
            {t.projects.details}{" "}
            <ArrowUpRight
              className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              aria-hidden="true"
            />
          </span>
        )}
      </div>
    </article>
  );
}
