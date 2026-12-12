import { createHash, randomBytes } from "node:crypto";
import { logWarn } from "@/lib/logger";
import { prisma } from "@/lib/prisma";

export function getAppBaseUrl(): string {
  const configured =
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.AUTH_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "");
  return (configured || "http://localhost:3000").replace(/\/+$/, "");
}

export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

type SendEmailParams = {
  to: string;
  subject: string;
  text: string;
  html: string;
};

export async function sendEmail({ to, subject, text, html }: SendEmailParams): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) return false;

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to: [to], subject, text, html }),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });

    if (!response.ok) {
      logWarn("email_delivery_failed", { status: response.status, subject });
      return false;
    }
    return true;
  } catch {
    logWarn("email_delivery_exception", { subject });
    return false;
  }
}

function wrapEmailHtml(heading: string, bodyParagraphs: string[], ctaLabel: string, ctaUrl: string): string {
  const paragraphs = bodyParagraphs
    .map((p) => `<p style="margin:0 0 14px;color:#3d4d4b;font-size:15px;line-height:1.6;">${p}</p>`)
    .join("");

  return `
    <div style="background:#f6f7f6;padding:32px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
      <div style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #e3e7e7;border-radius:14px;padding:32px;">
        <p style="margin:0 0 8px;font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#0d9488;">Fluentio</p>
        <h1 style="margin:0 0 16px;font-size:22px;line-height:1.25;color:#0e3835;">${heading}</h1>
        ${paragraphs}
        <p style="margin:24px 0;">
          <a href="${ctaUrl}" style="display:inline-block;padding:12px 22px;background:#0e3835;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:600;font-size:14px;">${ctaLabel}</a>
        </p>
        <p style="margin:20px 0 0;color:#6b7a78;font-size:12px;line-height:1.5;">
          If the button does not work, open this link:<br />
          <a href="${ctaUrl}" style="color:#0d9488;word-break:break-all;">${ctaUrl}</a>
        </p>
      </div>
    </div>
  `;
}

export async function sendPasswordResetEmail(email: string, token: string): Promise<boolean> {
  const resetUrl = new URL("/reset-password", getAppBaseUrl());
  resetUrl.searchParams.set("token", token);
  const url = resetUrl.toString();

  return sendEmail({
    to: email,
    subject: "Reset your Fluentio password",
    text: `Use this one-time link within 30 minutes to reset your Fluentio password: ${url}`,
    html: wrapEmailHtml(
      "Reset your password",
      [
        "We received a request to reset the password for your Fluentio account.",
        "This one-time link expires in 30 minutes. If you didn’t request this, you can safely ignore this email.",
      ],
      "Reset password",
      url,
    ),
  });
}

export async function issueAndSendVerificationEmail(email: string): Promise<boolean> {
  if (!isEmailConfigured()) return false;

  const rawToken = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(rawToken).digest("hex");
  const expires = new Date(Date.now() + 24 * 60 * 60_000);

  await prisma.verificationToken.deleteMany({ where: { identifier: email } });
  await prisma.verificationToken.create({
    data: { identifier: email, token: tokenHash, expires },
  });

  const verifyUrl = new URL("/verify-email", getAppBaseUrl());
  verifyUrl.searchParams.set("token", rawToken);
  verifyUrl.searchParams.set("email", email);
  const url = verifyUrl.toString();

  return sendEmail({
    to: email,
    subject: "Verify your Fluentio email address",
    text: `Confirm your email address for Fluentio within 24 hours: ${url}`,
    html: wrapEmailHtml(
      "Verify your email address",
      [
        "Welcome to Fluentio! Confirming your email helps keep your study account recoverable and unlocks email notifications.",
        "This verification link stays active for 24 hours.",
      ],
      "Verify email",
      url,
    ),
  });
}
