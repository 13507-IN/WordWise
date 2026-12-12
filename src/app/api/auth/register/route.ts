import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import { isEmailConfigured, issueAndSendVerificationEmail } from "@/lib/email";
import { logError, logWarn } from "@/lib/logger";
import { prisma } from "@/lib/prisma";
import { allowRequest, getRequestAddress } from "@/lib/rate-limit";

const registrationSchema = z.object({
  name: z.string().trim().min(1).max(80),
  email: z.email().trim().toLowerCase().max(254),
  password: z.string().min(10).max(128),
});

export async function POST(request: Request) {
  const address = getRequestAddress(request);
  if (!(await allowRequest(`register:${address}`, 5, 60_000))) {
    return NextResponse.json({ error: "Too many attempts. Try again in a minute." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = registrationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Check the form and try again." }, { status: 400 });
  }

  try {
    const existing = await prisma.user.findUnique({
      where: { email: parsed.data.email },
      select: {
        id: true,
        passwordHash: true,
        accounts: { select: { provider: true } },
      },
    });
    if (existing) {
      if (!existing.passwordHash || existing.accounts.some((acc) => acc.provider === "google")) {
        return NextResponse.json(
          {
            error:
              "You already registered with Google. Please follow that login method using 'Continue with Google'.",
            code: "USE_GOOGLE",
          },
          { status: 409 },
        );
      }
      return NextResponse.json(
        {
          error:
            "You already registered with email and password. Please sign in with your password instead.",
          code: "USE_EMAIL",
        },
        { status: 409 },
      );
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    const user = await prisma.user.create({
      data: {
        name: parsed.data.name,
        email: parsed.data.email,
        passwordHash,
        profile: { create: {} },
      },
      select: { id: true },
    });
    if (isEmailConfigured()) {
      void issueAndSendVerificationEmail(parsed.data.email).catch(() => {
        logWarn("signup_verification_email_skipped");
      });
    }

    return NextResponse.json({ ok: true, userId: user.id }, { status: 201 });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
      return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
    }
    logError("account_registration_failed", error);
    return NextResponse.json({ error: "Account creation failed. Please try again." }, { status: 500 });
  }
}
