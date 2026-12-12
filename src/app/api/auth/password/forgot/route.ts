import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { isEmailConfigured, sendPasswordResetEmail } from "@/lib/email";
import { logWarn } from "@/lib/logger";
import { prisma } from "@/lib/prisma";
import { allowRequest, getRequestAddress } from "@/lib/rate-limit";

const schema = z.object({ email: z.email().trim().toLowerCase().max(254) });

export async function POST(request: Request) {
  const address = getRequestAddress(request);
  if (!(await allowRequest(`forgot:${address}`, 5, 60_000))) {
    return NextResponse.json({ error: "Too many attempts. Try again in a minute." }, { status: 429 });
  }
  if (!isEmailConfigured()) {
    return NextResponse.json({ error: "Password reset email is not configured on this server." }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });

  const user = await prisma.user.findUnique({ where: { email: parsed.data.email }, select: { id: true, email: true } });
  if (user) {
    const token = randomBytes(32).toString("base64url");
    const tokenHash = createHash("sha256").update(token).digest("hex");
    await prisma.passwordResetToken.create({
      data: { userId: user.id, tokenHash, expiresAt: new Date(Date.now() + 30 * 60_000) },
    });

    const sent = await sendPasswordResetEmail(user.email, token);
    if (!sent) {
      await prisma.passwordResetToken.delete({ where: { tokenHash } });
      logWarn("password_reset_email_failed");
      return NextResponse.json({ error: "Password reset email could not be sent. Try again later." }, { status: 502 });
    }
  }

  return NextResponse.json({ ok: true, message: "If the account exists, a reset link has been sent." });
}
