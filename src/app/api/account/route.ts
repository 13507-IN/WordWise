import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { logInfo } from "@/lib/logger";
import { prisma } from "@/lib/prisma";
import { allowRequest } from "@/lib/rate-limit";

const deleteSchema = z.object({
  confirmation: z.literal("DELETE MY ACCOUNT"),
  password: z.string().max(128).optional(),
});

export async function DELETE(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Sign in to manage your account." }, { status: 401 });
  }

  if (!(await allowRequest(`delete-account:${session.user.id}`, 3, 15 * 60_000))) {
    return NextResponse.json({ error: "Too many attempts. Try again shortly." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = deleteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Type "DELETE MY ACCOUNT" exactly to confirm permanent deletion.' },
      { status: 400 },
    );
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, email: true, passwordHash: true },
  });

  if (!user) {
    return NextResponse.json({ error: "Account not found." }, { status: 404 });
  }

  if (user.passwordHash) {
    const provided = parsed.data.password ?? "";
    const valid = provided.length > 0 && (await bcrypt.compare(provided, user.passwordHash));
    if (!valid) {
      return NextResponse.json(
        { error: "Enter your current password to confirm account deletion." },
        { status: 403 },
      );
    }
  }

  await prisma.$transaction([
    prisma.verificationToken.deleteMany({ where: { identifier: user.email } }),
    prisma.user.delete({ where: { id: user.id } }),
  ]);

  logInfo("account_deleted", { userId: user.id });

  return NextResponse.json({ ok: true });
}
