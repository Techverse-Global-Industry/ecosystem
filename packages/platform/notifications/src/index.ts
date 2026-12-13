/**
 * @techverse/platform-notifications — one service for every channel. Every
 * notification is logged (recipient, channel, type, time, result, related
 * record; spec §16, §37). In-app is delivered immediately; SMS, email and web
 * push go through provider adapters (Phase 2) and stay SCHEDULED until sent.
 * This file is the ONLY public entry point of the package.
 */
import type { AppKey, DbOrTx, NotificationChannel } from "@techverse/platform-db";

export interface NotifyInput {
  app: AppKey;
  recipientUserId?: string | null;
  recipientAddress?: string | null;
  channel: NotificationChannel;
  /** Template key, e.g. "catalog.payment.verified". */
  type: string;
  title?: string;
  body: string;
  /**
   * The same message in French (D-068). When given, the recipient's saved language
   * (`User.locale`) decides which one is stored and shown; unknown means French,
   * the default in Benin.
   */
  fr?: { title?: string; body: string };
  related?: { type: string; id: string };
  scheduledFor?: Date;
}

/** The language a person reads notifications in: their saved choice, else French (D-068). */
export async function recipientLocale(
  db: DbOrTx,
  userId: string | null | undefined,
): Promise<"en" | "fr"> {
  if (!userId) return "fr";
  const u = await db.user.findUnique({ where: { id: userId }, select: { locale: true } });
  return u?.locale === "en" ? "en" : "fr";
}

/** Record (and, for in-app, deliver) a notification inside the caller's transaction. */
export async function notify(db: DbOrTx, n: NotifyInput) {
  const inApp = n.channel === "IN_APP";
  const locale = n.fr ? await recipientLocale(db, n.recipientUserId) : "en";
  const text = locale === "fr" && n.fr ? n.fr : { title: n.title, body: n.body };
  return db.notification.create({
    data: {
      app: n.app,
      recipientUserId: n.recipientUserId ?? null,
      recipientAddress: n.recipientAddress ?? null,
      channel: n.channel,
      type: n.type,
      title: text.title,
      body: text.body,
      relatedType: n.related?.type,
      relatedId: n.related?.id,
      scheduledFor: n.scheduledFor ?? new Date(),
      status: inApp ? "DELIVERED" : "SCHEDULED",
      sentAt: inApp ? new Date() : null,
      deliveryResult: inApp ? "in-app" : null,
    },
  });
}

/** Provider adapter contract for SMS / email / WhatsApp (Phase 2). */
export interface NotificationChannelAdapter {
  channel: NotificationChannel;
  send(to: string, body: string): Promise<{ providerMessageId: string } | { error: string }>;
}

export {
  mailerFromEnv,
  smtpMailer,
  smtpSettingsFromEnv,
  passwordResetEmail,
  type Mailer,
  type EmailMessage,
  type SmtpSettings,
} from "./email.ts";
