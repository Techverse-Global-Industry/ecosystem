import type { ReactNode } from "react";
import { LanguageToggle } from "../i18n/language-toggle.tsx";

/** Centered auth card used by every product's sign-in, 2FA and reset screens. */
export function AuthShell({
  brand,
  title,
  subtitle,
  children,
  footer,
}: {
  brand: ReactNode;
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <main className="relative grid min-h-dvh place-items-center px-4 py-16">
      <div className="absolute top-3 right-3 sm:top-4 sm:right-4">
        <LanguageToggle />
      </div>
      <div className="w-full max-w-sm">
        <div className="mb-8 flex justify-center">{brand}</div>
        <div className="rounded-2xl border border-border bg-bg-elevated p-6 shadow-[0_24px_60px_-32px_rgb(0_0_0/0.45)] sm:p-7">
          <h1 className="font-display text-xl font-semibold tracking-tight">{title}</h1>
          {subtitle && <p className="mt-1.5 text-sm text-text-muted">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </div>
        {footer && <div className="mt-6 text-center text-sm text-text-muted">{footer}</div>}
      </div>
    </main>
  );
}
