import type { ReactNode } from "react";

export function PageHeader({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="relative overflow-hidden border-b border-border bg-[radial-gradient(90%_140%_at_100%_0%,rgb(240_173_80/0.12),transparent_60%)]">
      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
        <p className="font-mono text-xs tracking-widest text-accent uppercase">{eyebrow}</p>
        <h1 className="mt-2 font-display text-display font-semibold tracking-tight text-balance">
          {title}
        </h1>
        {children && <div className="mt-4 max-w-2xl text-text-muted">{children}</div>}
      </div>
    </div>
  );
}
