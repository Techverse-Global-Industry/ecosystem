import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ComponentGallery } from "@techverse/ui";
import { ManagementDemo } from "../../components/design/management-demo";

export const metadata: Metadata = { title: "Design system" };

export default function DesignPage() {
  // Internal app: the sample-data showcase is for development only.
  if (process.env.NODE_ENV === "production" && process.env.SHOW_DESIGN !== "1") notFound();
  return (
    <main className="mx-auto max-w-[1600px] space-y-16 px-3 py-6 sm:px-6 sm:py-10">
      <header className="max-w-2xl">
        <p className="font-mono text-xs tracking-widest text-accent uppercase">
          TG Management · design system
        </p>
        <h1 className="mt-2 text-display-sm font-semibold tracking-tight">
          Calm, dense, data first
        </h1>
        <p className="mt-3 text-text-muted">
          A working screen with sample data. Try{" "}
          <kbd className="rounded border border-border px-1 font-mono text-xs">⌘K</kbd> /{" "}
          <kbd className="rounded border border-border px-1 font-mono text-xs">Ctrl K</kbd>, the
          business switcher, light and dark mode, and verifying or rejecting a payment.
        </p>
      </header>
      <ManagementDemo />
      <section aria-labelledby="gallery" className="space-y-6">
        <h2 id="gallery" className="text-xl font-semibold tracking-tight">
          Core components · TG Management theme
        </h2>
        <ComponentGallery />
      </section>
    </main>
  );
}
