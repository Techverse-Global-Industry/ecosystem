import nodemailer from "nodemailer";
import { describe, expect, it } from "vitest";
import { passwordResetEmail, smtpMailer, smtpSettingsFromEnv } from "../src/index.ts";

describe("email settings (D-073)", () => {
  it("reads Gmail settings; Google's spaced app password is accepted", () => {
    expect(
      smtpSettingsFromEnv({
        SMTP_HOST: "smtp.gmail.com",
        SMTP_USER: "someone@gmail.com",
        SMTP_PASSWORD: "abcd efgh ijkl mnop",
        MAIL_FROM: "TechVerse Global <someone@gmail.com>",
      }),
    ).toEqual({
      host: "smtp.gmail.com",
      port: 465,
      user: "someone@gmail.com",
      password: "abcdefghijklmnop",
      from: "TechVerse Global <someone@gmail.com>",
    });
  });
  it("is off unless host, user and password are all set", () => {
    expect(smtpSettingsFromEnv({ SMTP_HOST: "smtp.gmail.com", SMTP_USER: "a@b.c" })).toBeNull();
    expect(smtpSettingsFromEnv({})).toBeNull();
  });
});

describe("password-reset email", () => {
  const url = "https://manage.example/api/auth/reset-password/tok?callbackURL=%2Freset";
  it("is written in the reader's language, with the link and its expiry", () => {
    const en = passwordResetEmail("en", { appName: "TG Housing", url, minutes: 30 });
    expect(en.subject).toBe("Reset your TG Housing password");
    expect(en.text).toContain(url);
    expect(en.text).toContain("30 minutes");
    const fr = passwordResetEmail("fr", { appName: "TG Housing", url, minutes: 30 });
    expect(fr.subject).toBe("Réinitialiser votre mot de passe TG Housing");
    expect(fr.html).toContain("Choisir un nouveau mot de passe");
  });
  it("escapes the link in HTML", () => {
    const m = passwordResetEmail("en", { appName: "X", url: 'https://a/"><script>', minutes: 5 });
    expect(m.html).not.toContain("<script>");
    expect(m.html).toContain("&quot;&gt;&lt;script&gt;");
  });
  it("is handed to SMTP with the configured sender", async () => {
    const transport = nodemailer.createTransport({ jsonTransport: true });
    const mailer = smtpMailer(
      { host: "x", port: 465, user: "u", password: "p", from: "TechVerse <t@example.com>" },
      transport,
    );
    const res = await mailer.send({
      to: "r@example.com",
      subject: "S",
      text: "T",
      html: "<p>H</p>",
    });
    expect(res.messageId).toBeTruthy();
  });
});
