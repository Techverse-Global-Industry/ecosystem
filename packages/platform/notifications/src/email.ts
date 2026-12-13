/**
 * Email delivery (D-073). One SMTP sender, configured from the environment, so the
 * provider can change without code: Gmail now (no domain needed), Resend or
 * Postmark (also SMTP) once techverseglobal.com exists.
 */
import nodemailer, { type Transporter } from "nodemailer";

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
}

export interface Mailer {
  send(m: EmailMessage): Promise<{ messageId: string }>;
}

export interface SmtpSettings {
  host: string;
  port: number;
  user: string;
  password: string;
  /** e.g. "TechVerse Global <techverseglobalindustry@gmail.com>" */
  from: string;
}

/** Reads SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, MAIL_FROM. Null when any is missing. */
export function smtpSettingsFromEnv(env: Record<string, string | undefined>): SmtpSettings | null {
  const host = env.SMTP_HOST?.trim();
  const user = env.SMTP_USER?.trim();
  const password = env.SMTP_PASSWORD?.replace(/\s/g, ""); // Google shows app passwords in groups of 4
  const from = env.MAIL_FROM?.trim() || user;
  if (!host || !user || !password || !from) return null;
  return { host, port: Number(env.SMTP_PORT ?? 465) || 465, user, password, from };
}

export function smtpMailer(s: SmtpSettings, transport?: Transporter): Mailer {
  const t =
    transport ??
    nodemailer.createTransport({
      host: s.host,
      port: s.port,
      secure: s.port === 465, // 465: TLS from the start; 587: STARTTLS
      requireTLS: s.port !== 465,
      auth: { user: s.user, pass: s.password },
    });
  return {
    async send(m) {
      const info = await t.sendMail({ from: s.from, ...m });
      return { messageId: String(info.messageId) };
    },
  };
}

/** The mailer for this environment, or null (emails are then only logged, D-029). */
export const mailerFromEnv = (env: Record<string, string | undefined> = process.env) => {
  const s = smtpSettingsFromEnv(env);
  return s ? smtpMailer(s) : null;
};

const escape = (v: string) =>
  v.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );

/** The password-reset email in the reader's language. The link is never stored in the log. */
export function passwordResetEmail(
  locale: "en" | "fr",
  p: { appName: string; url: string; minutes: number },
): Omit<EmailMessage, "to"> {
  const t =
    locale === "fr"
      ? {
          subject: `Réinitialiser votre mot de passe ${p.appName}`,
          intro: `Vous avez demandé à réinitialiser votre mot de passe ${p.appName}.`,
          button: "Choisir un nouveau mot de passe",
          expiry: `Ce lien fonctionne une fois et expire dans ${p.minutes} minutes.`,
          ignore:
            "Si vous n’êtes pas à l’origine de cette demande, ignorez cet e-mail : votre mot de passe ne change pas.",
        }
      : {
          subject: `Reset your ${p.appName} password`,
          intro: `You asked to reset your ${p.appName} password.`,
          button: "Choose a new password",
          expiry: `This link works once and expires in ${p.minutes} minutes.`,
          ignore: "If you didn’t ask for this, ignore this email: your password stays the same.",
        };
  const url = escape(p.url);
  return {
    subject: t.subject,
    text: `${t.intro}\n\n${t.button}: ${p.url}\n\n${t.expiry}\n${t.ignore}`,
    html: `<div style="font-family:system-ui,sans-serif;font-size:15px;line-height:1.5;color:#111;max-width:480px">
<p>${escape(t.intro)}</p>
<p><a href="${url}" style="display:inline-block;background:#111;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none">${escape(t.button)}</a></p>
<p style="color:#555;font-size:13px">${escape(t.expiry)}<br>${escape(t.ignore)}</p>
<p style="color:#888;font-size:12px;word-break:break-all">${url}</p>
</div>`,
  };
}
