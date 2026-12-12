"use client";
import { useActionState, useState } from "react";
import { Check, Copy, Link2, MessageCircle, UserMinus, UserPlus } from "lucide-react";
import { Badge } from "../components/badge.tsx";
import { Button } from "../components/button.tsx";
import { Field, Input, Select } from "../components/form.tsx";

export interface TeamMember {
  membershipId: string;
  userId: string;
  displayName: string;
  email: string;
  role: string;
  hasSignedUp: boolean;
  twoFactorEnabled: boolean;
  isMe: boolean;
}

export type TeamState = {
  error?: string;
  fieldErrors?: Record<string, string>;
  ok?: string;
  link?: { url: string; name: string; expiresAt: string };
} | null;

type Action = (s: TeamState, f: FormData) => Promise<TeamState>;

function Messages({ state }: { state: TeamState }) {
  if (!state) return null;
  return (
    <>
      {state.error && (
        <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
          {state.error}
        </p>
      )}
      {state.fieldErrors && (
        <ul role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
          {Object.values(state.fieldErrors).map((v) => (
            <li key={v}>{v}</li>
          ))}
        </ul>
      )}
      {state.ok && !state.link && (
        <p role="status" className="rounded-lg bg-success-soft px-3 py-2 text-sm text-success">
          {state.ok}
        </p>
      )}
    </>
  );
}

/** The one-time set-password link, ready to copy or send on WhatsApp. */
function LinkCard({
  link,
  appName,
}: {
  link: NonNullable<TeamState>["link"] & {};
  appName: string;
}) {
  const [copied, setCopied] = useState(false);
  const expires = new Date(link.expiresAt).toLocaleString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Porto-Novo",
  });
  const message = `Hi ${link.name}, here is your ${appName} access. Open this link to set your password (it works once, until ${expires}): ${link.url}`;
  return (
    <div role="status" className="rounded-xl border border-success/30 bg-success-soft p-4 text-sm">
      <p className="font-medium text-text">Send this link to {link.name}</p>
      <p className="mt-1 text-text-muted">
        It works once and expires {expires} (Benin time). Anyone with it can set the password, so
        send it only to them. They’ll set up two-factor when they first sign in.
      </p>
      <label className="mt-3 block">
        <span className="sr-only">Set-password link</span>
        <Input
          readOnly
          value={link.url}
          onFocus={(e) => e.currentTarget.select()}
          className="font-mono text-xs"
        />
      </label>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          variant="secondary"
          icon={copied ? <Check className="size-4" /> : <Copy className="size-4" />}
          onClick={() => navigator.clipboard.writeText(link.url).then(() => setCopied(true))}
        >
          {copied ? "Copied" : "Copy link"}
        </Button>
        <a
          href={`https://wa.me/?text=${encodeURIComponent(message)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-medium text-accent hover:underline"
        >
          <MessageCircle className="size-4" /> Send on WhatsApp
        </a>
      </div>
    </div>
  );
}

function MemberRow({
  m,
  roleLabels,
  linkAction,
  removeAction,
}: {
  m: TeamMember;
  roleLabels: Record<string, string>;
  linkAction: Action;
  removeAction: Action;
}) {
  const [linkState, link, linking] = useActionState(linkAction, null);
  const [removeState, remove, removing] = useActionState(removeAction, null);
  return (
    <li className="flex flex-col gap-3 py-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-medium">
            {m.displayName} {m.isMe && <span className="text-text-muted">(you)</span>}
          </p>
          <p className="truncate text-sm text-text-muted">{m.email}</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <Badge tone="info">{roleLabels[m.role] ?? m.role}</Badge>
            {!m.hasSignedUp ? (
              <Badge tone="warning">Hasn’t set a password yet</Badge>
            ) : m.twoFactorEnabled ? (
              <Badge tone="success">2FA on</Badge>
            ) : (
              <Badge tone="neutral">2FA not set up</Badge>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <form action={link}>
            <input type="hidden" name="userId" value={m.userId} />
            <Button
              type="submit"
              size="sm"
              variant="secondary"
              loading={linking}
              icon={<Link2 className="size-4" />}
            >
              {m.hasSignedUp ? "Password reset link" : "New set-up link"}
            </Button>
          </form>
          {!m.isMe && (
            <form
              action={remove}
              onSubmit={(e) => {
                if (!confirm(`Remove ${m.displayName}’s access? They’ll be signed out at once.`))
                  e.preventDefault();
              }}
            >
              <input type="hidden" name="membershipId" value={m.membershipId} />
              <Button
                type="submit"
                size="sm"
                variant="ghost"
                loading={removing}
                icon={<UserMinus className="size-4" />}
              >
                Remove
              </Button>
            </form>
          )}
        </div>
      </div>
      <Messages state={linkState} />
      <Messages state={removeState} />
      {linkState?.link && (
        <LinkCard link={linkState.link} appName={roleLabels.__app ?? "TechVerse"} />
      )}
    </li>
  );
}

/**
 * Staff list + "add a person" form. Admins are equal: any admin adds or removes
 * another (never themselves), and hands over access with a one-time link (D-066).
 */
export function TeamManager({
  appName,
  members,
  roles,
  addAction,
  linkAction,
  removeAction,
}: {
  appName: string;
  members: TeamMember[];
  roles: { value: string; label: string; hint?: string }[];
  addAction: Action;
  linkAction: Action;
  removeAction: Action;
}) {
  const [state, add, adding] = useActionState(addAction, null);
  const roleLabels: Record<string, string> = {
    __app: appName,
    ...Object.fromEntries(roles.map((r) => [r.value, r.label])),
  };
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
      <section
        aria-labelledby="team-list"
        className="rounded-2xl border border-border bg-surface p-5"
      >
        <h2 id="team-list" className="font-display text-lg font-semibold">
          Team · {members.length}
        </h2>
        {members.length === 0 ? (
          <p className="mt-3 text-sm text-text-muted">Nobody yet.</p>
        ) : (
          <ul className="divide-y divide-border">
            {members.map((m) => (
              <MemberRow
                key={m.membershipId}
                m={m}
                roleLabels={roleLabels}
                linkAction={linkAction}
                removeAction={removeAction}
              />
            ))}
          </ul>
        )}
      </section>
      <section
        aria-labelledby="team-add"
        className="rounded-2xl border border-border bg-surface p-5"
      >
        <h2 id="team-add" className="font-display text-lg font-semibold">
          Add a person
        </h2>
        <p className="mt-1 text-sm text-text-muted">
          You’ll get a one-time link to send them. They set their own password.
        </p>
        <form action={add} className="mt-4 flex flex-col gap-4">
          <Field label="Full name" error={state?.fieldErrors?.displayName}>
            {({ id }) => <Input id={id} name="displayName" autoComplete="off" required />}
          </Field>
          <Field label="Email" error={state?.fieldErrors?.email}>
            {({ id }) => <Input id={id} name="email" type="email" autoComplete="off" required />}
          </Field>
          {roles.length > 1 ? (
            <Field
              label="Role"
              hint={roles
                .map((r) => r.hint && `${r.label}: ${r.hint}`)
                .filter(Boolean)
                .join(" ")}
            >
              {({ id, describedBy }) => (
                <Select id={id} name="role" aria-describedby={describedBy}>
                  {roles.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          ) : (
            <input type="hidden" name="role" value={roles[0]?.value} />
          )}
          {state && !state.fieldErrors && <Messages state={state} />}
          {state?.link && <LinkCard link={state.link} appName={appName} />}
          <div>
            <Button type="submit" loading={adding} icon={<UserPlus className="size-4" />}>
              Add and get link
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}
