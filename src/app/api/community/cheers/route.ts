import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { allowRequest } from "@/lib/rate-limit";

const schema = z.object({
  toUserId: z.string().min(1).max(64),
  message: z.string().trim().min(2).max(160),
  badge: z.enum(["encourage", "streak", "sprint", "congrats"]).default("encourage"),
});

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Sign in to cheer on a study partner." }, { status: 401 });
  }
  const userId = session.user.id;

  if (!(await allowRequest(`cheer:${userId}`, 30, 60_000))) {
    return NextResponse.json({ error: "Slow down a bit before sending more cheers." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter a short encouraging message." }, { status: 400 });
  }

  if (parsed.data.toUserId === userId) {
    return NextResponse.json({ error: "You cannot send a cheer to yourself." }, { status: 400 });
  }

  const recipient = await prisma.user.findUnique({
    where: { id: parsed.data.toUserId },
    select: { id: true, profile: { select: { onboardingComplete: true } } },
  });
  if (!recipient?.profile?.onboardingComplete) {
    return NextResponse.json({ error: "Learner not found." }, { status: 404 });
  }

  const cheer = await prisma.$transaction(async (tx) => {
    const created = await tx.studyCheer.create({
      data: {
        fromUserId: userId,
        toUserId: recipient.id,
        message: parsed.data.message,
        badge: parsed.data.badge,
      },
    });
    await tx.notification.create({
      data: {
        userId: recipient.id,
        title: `Cheer from ${session.user.name?.trim() || "a study partner"}`,
        body: parsed.data.message,
      },
    });
    return created;
  });

  return NextResponse.json({ ok: true, cheerId: cheer.id }, { status: 201 });
}
