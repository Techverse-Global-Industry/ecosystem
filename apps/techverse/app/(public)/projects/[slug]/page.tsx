import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Download, FileText, GraduationCap, Info, Lock, ShieldCheck } from "lucide-react";
import { Badge, Button, ButtonLink, StatusBadge } from "@techverse/ui";
import { getProjectForViewer, LEVEL_LABEL } from "@techverse/domain-catalog";
import { currentActor } from "../../../../server/auth.ts";
import { db } from "../../../../server/db.ts";
import { fcfa, fileSize } from "../../../../server/format.ts";
import { buyAction } from "../../../../server/actions/catalog.ts";
import { SiteHeader } from "../../../../components/site/header.tsx";
import { ProjectCard } from "../../../../components/catalog/project-card.tsx";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = await db.project.findUnique({ where: { slug }, select: { title: true, status: true } });
  return p && p.status !== "DRAFT" && p.status !== "ARCHIVED"
    ? { title: p.title }
    : { title: "Not found" };
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const actor = await currentActor();
  const view = await getProjectForViewer(db, actor, slug);
  if (!view) notFound();
  const { project: p, owned, openOrder, related, canBuy } = view;
  const signedIn = actor.kind === "user";

  return (
    <main>
      <SiteHeader />
      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-12">
        <nav aria-label="Breadcrumb" className="text-sm text-text-muted">
          <a href="/projects" className="hover:text-text">
            Projects
          </a>{" "}
          <span aria-hidden="true">/</span> <span>{p.category.name}</span>
        </nav>
        <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <article>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="accent">{p.category.name}</Badge>
              <Badge icon={<GraduationCap className="size-3.5" />}>{LEVEL_LABEL[p.level]}</Badge>
              {p.status !== "AVAILABLE" && <StatusBadge status={p.status} />}
              <span className="font-mono text-xs text-text-subtle">{p.code}</span>
            </div>
            <h1 className="mt-4 font-display text-display-sm font-semibold tracking-tight text-balance">
              {p.title}
            </h1>
            <p className="mt-2 text-text-muted">
              {p.department.name}
              {p.department.faculty && <> · {p.department.faculty}</>}
              {p.year && <> · {p.year}</>}
              {p.version && <> · v{p.version}</>}
            </p>
            <div className="mt-8 space-y-4 text-[0.9375rem] leading-relaxed whitespace-pre-line text-text">
              {p.description}
            </div>
            {p.previewText && (
              <section className="mt-8 rounded-2xl border border-border bg-surface p-5">
                <h2 className="text-sm font-semibold">Preview</h2>
                <p className="mt-2 text-sm whitespace-pre-line text-text-muted">{p.previewText}</p>
              </section>
            )}
            {p.tags.length > 0 && (
              <ul className="mt-6 flex flex-wrap gap-1.5">
                {p.tags.map((t) => (
                  <li key={t}>
                    <a
                      href={`/projects?q=${encodeURIComponent(t)}`}
                      className="rounded-md border border-border px-2 py-1 font-mono text-xs text-text-muted hover:text-text"
                    >
                      #{t}
                    </a>
                  </li>
                ))}
              </ul>
            )}
            <section className="mt-10" aria-labelledby="files">
              <h2 id="files" className="text-sm font-semibold">
                What’s included
              </h2>
              {p.files.length ? (
                <ul className="mt-3 divide-y divide-border rounded-2xl border border-border bg-surface">
                  {p.files.map((f) => (
                    <li key={f.id} className="flex items-center gap-3 p-4">
                      <FileText className="size-5 shrink-0 text-text-muted" aria-hidden="true" />
                      <span className="min-w-0 flex-1 truncate text-sm">{f.fileName}</span>
                      <span className="text-xs text-text-subtle tabular">
                        {fileSize(f.sizeBytes)}
                      </span>
                      {owned ? (
                        <ButtonLink
                          href={`/files/${f.id}`}
                          size="sm"
                          variant="secondary"
                          icon={<Download className="size-4" />}
                        >
                          Download
                        </ButtonLink>
                      ) : (
                        <Lock
                          className="size-4 text-text-subtle"
                          aria-label="Unlocks after purchase"
                        />
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-sm text-text-muted">Files are being prepared.</p>
              )}
            </section>
          </article>

          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-2xl border border-border bg-surface p-6">
              <p className="font-display text-3xl font-semibold tabular">{fcfa(p.price)}</p>
              <div className="mt-5">
                {owned ? (
                  <p className="flex items-center gap-2 rounded-lg bg-success-soft px-3 py-2.5 text-sm text-success">
                    <ShieldCheck className="size-4" /> You own this resource. Download the files on
                    this page.
                  </p>
                ) : openOrder ? (
                  <ButtonLink href={`/account/orders/${openOrder.reference}`} className="w-full">
                    {openOrder.status === "PENDING_VERIFICATION"
                      ? "Payment under review"
                      : "Continue to payment"}
                  </ButtonLink>
                ) : !canBuy ? (
                  <p className="text-sm text-text-muted">
                    This resource isn’t available to buy right now.
                  </p>
                ) : signedIn ? (
                  <form action={buyAction.bind(null, p.id, p.slug)}>
                    <Button type="submit" className="w-full">
                      Buy with Mobile Money
                    </Button>
                  </form>
                ) : (
                  <ButtonLink
                    href={`/sign-in?next=${encodeURIComponent(`/projects/${p.slug}`)}`}
                    className="w-full"
                  >
                    Sign in to buy
                  </ButtonLink>
                )}
              </div>
              <ul className="mt-5 space-y-2 text-sm text-text-muted">
                <li className="flex gap-2">
                  <ShieldCheck className="mt-0.5 size-4 shrink-0" />
                  Payment is checked by a TechVerse admin before access unlocks.
                </li>
                <li className="flex gap-2">
                  <Download className="mt-0.5 size-4 shrink-0" />
                  Download from your account any time after purchase.
                </li>
                {p.supportContact && (
                  <li className="flex gap-2">
                    <Info className="mt-0.5 size-4 shrink-0" />
                    Questions: {p.supportContact}
                  </li>
                )}
              </ul>
            </div>
            <p className="mt-4 rounded-2xl border border-border p-4 text-xs text-text-muted">
              <strong className="text-text">Academic integrity.</strong> This is a learning
              resource: study the approach, adapt it, cite it. Don’t submit it as your own work.
            </p>
          </aside>
        </div>
        {related.length > 0 && (
          <section className="mt-16 border-t border-border pt-10" aria-labelledby="rel">
            <h2 id="rel" className="font-display text-xl font-semibold">
              Related resources
            </h2>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((r) => (
                <li key={r.id}>
                  <ProjectCard p={r} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </main>
  );
}
