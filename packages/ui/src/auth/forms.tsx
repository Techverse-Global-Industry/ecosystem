"use client";
import { useState, type FormEvent, type ReactNode } from "react";
import { Check, Copy, KeyRound, ShieldCheck } from "lucide-react";
import { Button } from "../components/button.tsx";
import { Field, Input } from "../components/form.tsx";
import { fmt } from "../i18n/locale.ts";
import { useUiText } from "../i18n/provider.tsx";

export type AuthResult = { ok: true } | { ok: false; message: string };

function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="rounded-lg border border-danger/30 bg-danger-soft px-3 py-2.5 text-sm text-danger"
    >
      {message}
    </p>
  );
}

function useSubmit(fn: () => Promise<AuthResult>) {
  const ui = useUiText();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setPending(true);
    setError(null);
    try {
      const r = await fn();
      if (!r.ok) setError(r.message);
    } catch {
      setError(ui.genericError);
    } finally {
      setPending(false);
    }
  };
  return { pending, error, submit };
}

export function SignInForm({
  onSubmit,
  forgotHref,
  notice,
}: {
  onSubmit: (email: string, password: string) => Promise<AuthResult>;
  forgotHref: string;
  notice?: ReactNode;
}) {
  const ui = useUiText();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { pending, error, submit } = useSubmit(() => onSubmit(email.trim(), password));
  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      {notice}
      <FormError message={error} />
      <Field label={ui.email}>
        {({ id }) => (
          <Input
            id={id}
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        )}
      </Field>
      <Field label={ui.password}>
        {({ id }) => (
          <Input
            id={id}
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        )}
      </Field>
      <div className="-mt-1 text-right text-sm">
        <a href={forgotHref} className="text-accent hover:underline">
          {ui.forgotPassword}
        </a>
      </div>
      <Button type="submit" loading={pending} disabled={!email || !password}>
        {ui.signIn}
      </Button>
    </form>
  );
}

export function SignUpForm({
  onSubmit,
  minPasswordLength = 10,
  terms,
}: {
  onSubmit: (name: string, email: string, password: string) => Promise<AuthResult>;
  minPasswordLength?: number;
  terms?: ReactNode;
}) {
  const ui = useUiText();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const tooShort = password.length > 0 && password.length < minPasswordLength;
  const { pending, error, submit } = useSubmit(() => onSubmit(name.trim(), email.trim(), password));
  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      <FormError message={error} />
      <Field label={ui.fullName}>
        {({ id }) => (
          <Input
            id={id}
            autoComplete="name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        )}
      </Field>
      <Field label={ui.email}>
        {({ id }) => (
          <Input
            id={id}
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        )}
      </Field>
      <Field
        label={ui.password}
        hint={fmt(ui.atLeast, { n: minPasswordLength })}
        error={tooShort ? fmt(ui.useAtLeast, { n: minPasswordLength }) : undefined}
      >
        {({ id, describedBy, invalid }) => (
          <Input
            id={id}
            type="password"
            autoComplete="new-password"
            aria-describedby={describedBy}
            aria-invalid={invalid}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        )}
      </Field>
      {terms}
      <Button
        type="submit"
        loading={pending}
        disabled={!name || !email || password.length < minPasswordLength}
      >
        {ui.createAccount}
      </Button>
    </form>
  );
}

/** Second step of sign-in: 6-digit authenticator code, or a backup code. */
export function TwoFactorForm({
  onTotp,
  onBackupCode,
}: {
  onTotp: (code: string) => Promise<AuthResult>;
  onBackupCode: (code: string) => Promise<AuthResult>;
}) {
  const ui = useUiText();
  const [useBackup, setUseBackup] = useState(false);
  const [code, setCode] = useState("");
  const { pending, error, submit } = useSubmit(() =>
    useBackup ? onBackupCode(code.trim()) : onTotp(code.replace(/\s/g, "")),
  );
  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      <FormError message={error} />
      <Field
        label={useBackup ? ui.backupCode : ui.sixDigitCode}
        hint={useBackup ? ui.backupHint : ui.totpHint}
      >
        {({ id, describedBy }) => (
          <Input
            id={id}
            aria-describedby={describedBy}
            autoComplete="one-time-code"
            inputMode={useBackup ? "text" : "numeric"}
            pattern={useBackup ? undefined : "[0-9]*"}
            maxLength={useBackup ? 32 : 6}
            className={useBackup ? "font-mono" : "text-center font-mono text-xl tracking-[0.5em]"}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            autoFocus
          />
        )}
      </Field>
      <Button
        type="submit"
        loading={pending}
        disabled={useBackup ? code.length < 6 : code.length !== 6}
        icon={<ShieldCheck className="size-4" />}
      >
        {ui.verify}
      </Button>
      <button
        type="button"
        onClick={() => (setUseBackup((b) => !b), setCode(""))}
        className="min-h-11 text-sm text-accent hover:underline"
      >
        {useBackup ? ui.useTotpInstead : ui.useBackup}
      </button>
    </form>
  );
}

export function ForgotPasswordForm({
  onSubmit,
}: {
  onSubmit: (email: string) => Promise<AuthResult>;
}) {
  const ui = useUiText();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const { pending, error, submit } = useSubmit(async () => {
    const r = await onSubmit(email.trim());
    if (r.ok) setSent(true);
    return r;
  });
  if (sent)
    return (
      <p role="status" className="rounded-lg bg-success-soft px-3 py-3 text-sm text-success">
        {fmt(ui.resetSent, { email })}
      </p>
    );
  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      <FormError message={error} />
      <Field label={ui.email}>
        {({ id }) => (
          <Input
            id={id}
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        )}
      </Field>
      <Button type="submit" loading={pending} disabled={!email}>
        {ui.sendResetLink}
      </Button>
    </form>
  );
}

export function ResetPasswordForm({
  onSubmit,
  minPasswordLength = 10,
}: {
  onSubmit: (password: string) => Promise<AuthResult>;
  minPasswordLength?: number;
}) {
  const ui = useUiText();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const mismatch = confirm.length > 0 && confirm !== password;
  const { pending, error, submit } = useSubmit(() => onSubmit(password));
  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      <FormError message={error} />
      <Field label={ui.newPassword} hint={fmt(ui.atLeast, { n: minPasswordLength })}>
        {({ id, describedBy }) => (
          <Input
            id={id}
            type="password"
            autoComplete="new-password"
            aria-describedby={describedBy}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        )}
      </Field>
      <Field label={ui.confirmPassword} error={mismatch ? ui.mismatch : undefined}>
        {({ id, describedBy, invalid }) => (
          <Input
            id={id}
            type="password"
            autoComplete="new-password"
            aria-describedby={describedBy}
            aria-invalid={invalid}
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
        )}
      </Field>
      <Button
        type="submit"
        loading={pending}
        disabled={password.length < minPasswordLength || password !== confirm}
      >
        {ui.setNewPassword}
      </Button>
    </form>
  );
}

export interface EnrolmentData {
  totpURI: string;
  qrDataUrl: string;
  backupCodes: string[];
}

/** 2FA enrolment: confirm password → scan QR → save backup codes → confirm a code. */
export function EnableTwoFactor({
  onStart,
  onConfirm,
  required,
}: {
  onStart: (
    password: string,
  ) => Promise<{ ok: true; data: EnrolmentData } | { ok: false; message: string }>;
  onConfirm: (code: string) => Promise<AuthResult>;
  required?: boolean;
}) {
  const ui = useUiText();
  const [password, setPassword] = useState("");
  const [data, setData] = useState<EnrolmentData | null>(null);
  const [code, setCode] = useState("");
  const [copied, setCopied] = useState(false);
  const start = useSubmit(async () => {
    const r = await onStart(password);
    if (r.ok) setData(r.data);
    return r.ok ? { ok: true } : r;
  });
  const confirm = useSubmit(() => onConfirm(code.replace(/\s/g, "")));
  const secret = data ? new URL(data.totpURI).searchParams.get("secret") : null;

  if (!data)
    return (
      <form onSubmit={start.submit} className="flex flex-col gap-4" noValidate>
        {required && (
          <p className="flex gap-2 rounded-lg bg-warning-soft px-3 py-2.5 text-sm text-warning">
            <KeyRound className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> {ui.adminNeeds2fa}
          </p>
        )}
        <FormError message={start.error} />
        <Field label={ui.confirmYourPassword}>
          {({ id }) => (
            <Input
              id={id}
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          )}
        </Field>
        <Button type="submit" loading={start.pending} disabled={!password}>
          {ui.setUpAuthenticator}
        </Button>
      </form>
    );

  return (
    <form onSubmit={confirm.submit} className="flex flex-col gap-5" noValidate>
      <ol className="flex flex-col gap-5 text-sm">
        <li>
          <p className="font-medium">{ui.scanStep}</p>
          <p className="text-text-muted">{ui.appsExample}</p>
          <img
            src={data.qrDataUrl}
            alt={ui.qrAlt}
            width={176}
            height={176}
            className="mt-3 rounded-lg bg-white p-2"
          />
          {secret && (
            <p className="mt-2 text-xs text-text-muted">
              {ui.cantScan} <span className="font-mono break-all text-text">{secret}</span>
            </p>
          )}
        </li>
        <li>
          <p className="font-medium">{ui.saveCodesStep}</p>
          <p className="text-text-muted">{ui.saveCodesHint}</p>
          <ul className="mt-2 grid grid-cols-2 gap-1.5 rounded-lg bg-surface-2 p-3 font-mono text-xs">
            {data.backupCodes.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() =>
              navigator.clipboard.writeText(data.backupCodes.join("\n")).then(() => setCopied(true))
            }
            className="mt-2 inline-flex min-h-11 items-center gap-1.5 text-accent hover:underline"
          >
            {copied ? <Check className="size-4" /> : <Copy className="size-4" />}{" "}
            {copied ? ui.copied : ui.copyCodes}
          </button>
        </li>
      </ol>
      <FormError message={confirm.error} />
      <Field label={ui.finishStep}>
        {({ id }) => (
          <Input
            id={id}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            className="text-center font-mono text-xl tracking-[0.5em]"
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
        )}
      </Field>
      <Button
        type="submit"
        loading={confirm.pending}
        disabled={code.replace(/\s/g, "").length !== 6}
        icon={<ShieldCheck className="size-4" />}
      >
        {ui.turnOn2fa}
      </Button>
    </form>
  );
}

/** "Continue with Google" plus an "or" divider, shown above the email form when Google is set up. */
export function GoogleButton({
  onClick,
  label,
}: {
  onClick: () => Promise<unknown>;
  label: string;
}) {
  const ui = useUiText();
  const [pending, setPending] = useState(false);
  return (
    <div className="flex flex-col gap-4">
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          setPending(true);
          onClick().catch(() => setPending(false));
        }}
        className="inline-flex min-h-11 w-full items-center justify-center gap-2.5 rounded-lg border border-border bg-surface px-4 text-sm font-medium text-text transition-colors hover:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-60"
      >
        <svg aria-hidden="true" viewBox="0 0 48 48" className="size-5">
          <path
            fill="#FFC107"
            d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"
          />
          <path
            fill="#FF3D00"
            d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
          />
          <path
            fill="#4CAF50"
            d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2A11.9 11.9 0 0 1 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"
          />
          <path
            fill="#1976D2"
            d="M43.6 20.1H42V20H24v8h11.3a12 12 0 0 1-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"
          />
        </svg>
        {label}
      </button>
      <div className="flex items-center gap-3 text-xs text-text-subtle" aria-hidden="true">
        <span className="h-px flex-1 bg-border" />
        {ui.or}
        <span className="h-px flex-1 bg-border" />
      </div>
    </div>
  );
}
