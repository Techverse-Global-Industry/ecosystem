import type { ReactNode } from "react";

export function ShowcaseSection({
  id,
  eyebrow,
  title,
  description,
  children,
}: {
  id: string;
  eyebrow: string;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="scroll-mt-20 border-t border-border py-14 sm:py-20"
    >
      <div className="mb-8 max-w-2xl">
        <p className="font-mono text-xs tracking-widest text-accent uppercase">{eyebrow}</p>
        <h2
          id={`${id}-title`}
          className="mt-2 font-display text-display-sm font-semibold tracking-tight"
        >
          {title}
        </h2>
        {description && <p className="mt-3 text-text-muted">{description}</p>}
      </div>
      {children}
    </section>
  );
}
