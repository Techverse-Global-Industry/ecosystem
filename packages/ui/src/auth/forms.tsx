"use client";
import { useState, type FormEvent, type ReactNode } from "react";
import { Check, Copy, KeyRound, ShieldCheck } from "lucide-react";
import { Button } from "../components/button.tsx";
import { Field, Input } from "../components/form.tsx";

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
      setError("Something went wrong. Check your connection and try again.");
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
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { pending, error, submit } = useSubmit(() => onSubmit(email.trim(), password));
  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      {notice}
      <FormError message={error} />
      <Field label="Email">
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
      <Field label="Password">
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
          Forgot password?
        </a>
      </div>
      <Button type="submit" loading={pending} disabled={!email || !password}>
        Sign in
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
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const tooShort = password.length > 0 && password.length < minPasswordLength;
  const { pending, error, submit } = useSubmit(() => onSubmit(name.trim(), email.trim(), password));
  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      <FormError message={error} />
      <Field label="Full name">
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
      <Field label="Email">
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
        label="Password"
        hint={`At least ${minPasswordLength} characters.`}
        error={tooShort ? `Use at least ${minPasswordLength} characters.` : undefined}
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
        Create account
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
  const [useBackup, setUseBackup] = useState(false);
  const [code, setCode] = useState("");
  const { pending, error, submit } = useSubmit(() =>
    useBackup ? onBackupCode(code.trim()) : onTotp(code.replace(/\s/g, "")),
  );
  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      <FormError message={error} />
      <Field
        label={useBackup ? "Backup code" : "6-digit code"}
        hint={useBackup ? "Each backup code works once." : "From your authenticator app."}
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
        Verify
      </Button>
      <button
        type="button"
        onClick={() => (setUseBackup((b) => !b), setCode(""))}
        className="min-h-11 text-sm text-accent hover:underline"
      >
        {useBackup ? "Use authenticator code instead" : "Use a backup code"}
      </button>
    </form>
  );
}

export function ForgotPasswordForm({
  onSubmit,
}: {
  onSubmit: (email: string) => Promise<AuthResult>;
}) {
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
        If an account exists for {email}, a reset link is on its way. It expires in 30 minutes.
      </p>
    );
  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      <FormError message={error} />
      <Field label="Email">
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
        Send reset link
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
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const mismatch = confirm.length > 0 && confirm !== password;
  const { pending, error, submit } = useSubmit(() => onSubmit(password));
  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      <FormError message={error} />
      <Field label="New password" hint={`At least ${minPasswordLength} characters.`}>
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
      <Field label="Confirm password" error={mismatch ? "Passwords don’t match." : undefined}>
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
        Set new password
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
            <KeyRound className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> Admin accounts must
            use two-factor authentication before they can do anything else.
          </p>
        )}
        <FormError message={start.error} />
        <Field label="Confirm your password">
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
          Set up authenticator
        </Button>
      </form>
    );

  return (
    <form onSubmit={confirm.submit} className="flex flex-col gap-5" noValidate>
      <ol className="flex flex-col gap-5 text-sm">
        <li>
          <p className="font-medium">1. Scan this with an authenticator app</p>
          <p className="text-text-muted">Google Authenticator, Microsoft Authenticator, Aegis…</p>
          <img
            src={data.qrDataUrl}
            alt="QR code for your authenticator app"
            width={176}
            height={176}
            className="mt-3 rounded-lg bg-white p-2"
          />
          {secret && (
            <p className="mt-2 text-xs text-text-muted">
              Can’t scan? Enter <span className="font-mono break-all text-text">{secret}</span>
            </p>
          )}
        </li>
        <li>
          <p className="font-medium">2. Save your backup codes</p>
          <p className="text-text-muted">
            Each works once if you lose your phone. Store them somewhere safe.
          </p>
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
            {copied ? "Copied" : "Copy codes"}
          </button>
        </li>
      </ol>
      <FormError message={confirm.error} />
      <Field label="3. Enter the 6-digit code to finish">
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
        Turn on two-factor
      </Button>
    </form>
  );
}
