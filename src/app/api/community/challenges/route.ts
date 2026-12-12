import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { allowRequest } from "@/lib/rate-limit";

const schema = z.object({
  opponentId: z.string().min(1).max(64),
  title: z.string().trim().min(3).max(80).default("7-day study sprint"),
  targetPoints: z.number().int().min(50).max(2000).default(200),
  durationDays: z.number().int().min(3).max(14).default(7),
});

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Sign in to start a study challenge." }, { status: 401 });
  }
  const userId = session.user.id;

  if (!(await allowRequest(`challenge:${userId}`, 15, 60_000))) {
    return NextResponse.json({ error: "Too many challenge requests. Try again shortly." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Check your challenge details." },
      { status: 400 },
    );
  }

  const { opponentId, title, targetPoints, durationDays } = parsed.data;
  if (opponentId === userId) {
    return NextResponse.json({ error: "Choose another learner to challenge." }, { status: 400 });
  }

  const [selfProfile, opponent] = await Promise.all([
    prisma.userProfile.findUnique({ where: { userId }, select: { targetLevelId: true } }),
    prisma.user.findUnique({
      where: { id: opponentId },
      select: { id: true, profile: { select: { onboardingComplete: true, leaderboardVisible: true } } },
    }),
  ]);

  if (!opponent?.profile?.onboardingComplete || !opponent.profile.leaderboardVisible) {
    return NextResponse.json({ error: "This learner cannot receive challenges right now." }, { status: 404 });
  }

  const existingOpen = await prisma.studyChallenge.findFirst({
    where: {
      OR: [
        { challengerId: userId, opponentId },
        { challengerId: opponentId, opponentId: userId },
      ],
      status: { in: ["PENDING", "ACTIVE"] },
    },
    select: { id: true },
  });
  if (existingOpen) {
    return NextResponse.json(
      { error: "You already have an active or pending challenge with this learner." },
      { status: 409 },
    );
  }

  const challenge = await prisma.$transaction(async (tx) => {
    const created = await tx.studyChallenge.create({
      data: {
        challengerId: userId,
        opponentId,
        examLevelId: selfProfile?.targetLevelId ?? null,
        title,
        targetPoints,
        durationDays,
      },
    });
    await tx.notification.create({
      data: {
        userId: opponentId,
        title: "New study sprint challenge",
        body: `${session.user.name?.trim() || "A learner"} challenged you to “${title}” (${targetPoints} pts in ${durationDays} days).`,
      },
    });
    return created;
  });

  return NextResponse.json({ ok: true, challengeId: challenge.id }, { status: 201 });
}
