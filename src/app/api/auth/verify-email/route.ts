import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { isEmailConfigured, issueAndSendVerificationEmail } from "@/lib/email";
import { logInfo, logWarn } from "@/lib/logger";
import { prisma } from "@/lib/prisma";
import { allowRequest } from "@/lib/rate-limit";

export async function POST() {
  const session = await auth();
  if (!session?.user?.id || !session.user.email) {
    return NextResponse.json({ error: "Sign in to verify your email." }, { status: 401 });
  }

  if (!(await allowRequest(`verify-email:${session.user.id}`, 3, 15 * 60_000))) {
    return NextResponse.json(
      { error: "Verification email limit reached. Please check your inbox or wait a few minutes." },
      { status: 429 },
    );
  }

  if (!isEmailConfigured()) {
    return NextResponse.json(
      { error: "Transactional email is not configured on this server yet." },
      { status: 503 },
    );
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { email: true, emailVerified: true },
  });
  if (!user) {
    return NextResponse.json({ error: "Account not found." }, { status: 404 });
  }
  if (user.emailVerified) {
    return NextResponse.json({ ok: true, alreadyVerified: true });
  }

  const sent = await issueAndSendVerificationEmail(user.email);
  if (!sent) {
    logWarn("verification_email_resend_failed", { userId: session.user.id });
    return NextResponse.json({ error: "Unable to send verification email right now." }, { status: 502 });
  }

  logInfo("verification_email_sent", { userId: session.user.id });
  return NextResponse.json({ ok: true, message: "Verification link sent to your inbox." });
}
