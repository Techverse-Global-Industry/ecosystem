import { getT } from "../../../i18n/server.ts";
import type { Metadata } from "next";
import Link from "next/link";
import { Filter, ShieldCheck } from "lucide-react";
import { Badge, Button, ButtonLink, Input, Select, fmt } from "@techverse/ui";
import { listAudit } from "@techverse/domain-ledger";
import { PageHeader } from "../../../components/shell/page-header.tsx";
import { auditHref, auditLabel } from "../../../server/audit-labels.ts";
import { db } from "../../../server/db.ts";
import { dateTime, withParams } from "../../../server/format.ts";
import { requirePageRole } from "../../../server/guard.ts";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.auditPage.title };
}

const short = (v: unknown) => {
  if (v === null || v === undefined) return null;
  const s = JSON.stringify(v);
  return s.length > 160 ? `${s.slice(0, 157)}…` : s;
};

/** Spec §25: read-only. The database role can't update or delete audit rows. */
export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const actor = await requirePageRole(["MANAGEMENT_ADMIN"], "/audit");
  const sp = await searchParams;
  const { t, locale } = await getT();
  const m = t.auditPage;
  const f = { app: sp.app, action: sp.action, target: sp.target, page: Number(sp.page) || 1 };
  const r = await listAudit(db, actor, f);
  const lbl = "text-2xs font-medium uppercase tracking-wide text-text-subtle";
  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title={m.title}
        description={
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="size-4 text-success" /> {fmt(m.lead, { n: r.total })}
          </span>
        }
      />
      <form
        method="get"
        action="/audit"
        className="mb-5 grid grid-cols-2 gap-3 rounded-xl border border-border bg-surface p-3 sm:grid-cols-4"
      >
        <label className="flex flex-col gap-1">
          <span className={lbl}>{m.system}</span>
          <Select name="app" defaultValue={f.app ?? ""} className="h-10">
            <option value="">{m.allSystems}</option>
            <option value="MANAGEMENT">TG Management</option>
            <option value="HOUSING">TG Housing</option>
            <option value="TECHVERSE">TechVerse Global</option>
          </Select>
        </label>
        <label className="flex flex-col gap-1">
          <span className={lbl}>{m.actionContains}</span>
          <Input
            name="action"
            defaultValue={f.action}
            placeholder={m.actionPlaceholder}
            className="h-10"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className={lbl}>{m.target}</span>
          <Input
            name="target"
            defaultValue={f.target}
            placeholder={m.targetPlaceholder}
            className="h-10"
          />
        </label>
        <div className="flex items-end gap-2">
          <Button
            type="submit"
            size="sm"
            className="h-10 flex-1"
            icon={<Filter className="size-4" />}
          >
            {t.common.apply}
          </Button>
          <ButtonLink href="/audit" size="sm" variant="ghost" className="h-10">
            {t.common.clear}
          </ButtonLink>
        </div>
      </form>
      <ol className="divide-y divide-border rounded-xl border border-border bg-surface">
        {r.rows.map((a) => {
          const href = auditHref(a.targetType, a.targetId);
          return (
            <li
              key={String(a.id)}
              className="grid gap-1 px-4 py-3 text-sm md:grid-cols-[10rem_1fr]"
            >
              <div className="text-xs text-text-subtle">
                <time dateTime={a.occurredAt.toISOString()}>{dateTime(a.occurredAt, locale)}</time>
                <Badge tone="neutral" className="ml-2 md:ml-0 md:mt-1">
                  {a.app.toLowerCase()}
                </Badge>
              </div>
              <div className="min-w-0">
                <p>
                  <span className="font-medium">{a.actorLabel}</span> {auditLabel(a.action, t)}{" "}
                  <span className="text-text-subtle">· {a.targetType} </span>
                  {href ? (
                    <Link href={href} className="font-mono text-xs text-accent hover:underline">
                      {a.targetId.slice(0, 8)}
                    </Link>
                  ) : (
                    <span className="font-mono text-xs text-text-subtle">
                      {a.targetId.slice(0, 8)}
                    </span>
                  )}
                </p>
                {a.reason && <p className="mt-0.5 text-text-muted">“{a.reason}”</p>}
                {(a.before || a.after) && (
                  <details className="mt-1">
                    <summary className="cursor-pointer text-xs text-text-subtle hover:text-text">
                      {m.beforeAfter}
                    </summary>
                    <dl className="mt-1 grid gap-1 font-mono text-2xs break-all text-text-muted">
                      {a.before != null && (
                        <div>
                          <dt className="inline text-danger">{m.before} </dt>
                          <dd className="inline">{short(a.before)}</dd>
                        </div>
                      )}
                      {a.after != null && (
                        <div>
                          <dt className="inline text-success">{m.after} </dt>
                          <dd className="inline">{short(a.after)}</dd>
                        </div>
                      )}
                    </dl>
                  </details>
                )}
              </div>
            </li>
          );
        })}
        {r.rows.length === 0 && (
          <li className="px-4 py-8 text-center text-sm text-text-muted">{m.noMatch}</li>
        )}
      </ol>
      {r.pages > 1 && (
        <nav aria-label={t.common.pages} className="mt-4 flex items-center justify-between text-sm">
          <span className="text-text-muted">
            {fmt(t.common.pageOf, { page: r.page, pages: r.pages })}
          </span>
          <span className="flex gap-2">
            {r.page > 1 && (
              <ButtonLink
                size="sm"
                variant="secondary"
                href={withParams("/audit", { ...f, page: r.page - 1 })}
              >
                {t.common.newer}
              </ButtonLink>
            )}
            {r.page < r.pages && (
              <ButtonLink
                size="sm"
                variant="secondary"
                href={withParams("/audit", { ...f, page: r.page + 1 })}
              >
                {t.common.older}
              </ButtonLink>
            )}
          </span>
        </nav>
      )}
    </div>
  );
}
