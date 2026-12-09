import type { ReactNode } from "react";

export function ShowcaseSection({
  id,
  eyebrow,
  title,
  description,
  children,
  tone = "plain",
}: {
  id: string;
  eyebrow: string;
  title: string;
  description?: string;
  children: ReactNode;
  tone?: "plain" | "sand";
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={tone === "sand" ? "bg-surface-2" : undefined}
    >
      <div className="mx-auto max-w-7xl scroll-mt-20 px-5 py-14 sm:px-8 sm:py-20">
        <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-[0.2em] text-[var(--tg-laterite)] uppercase">
              {eyebrow}
            </p>
            <h2
              id={`${id}-title`}
              className="mt-2 font-display text-display-sm font-bold tracking-tight"
            >
              {title}
            </h2>
          </div>
          {description && <p className="max-w-md text-text-muted">{description}</p>}
        </div>
        {children}
      </div>
    </section>
  );
}
