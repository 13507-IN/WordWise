import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

type Props = { params: Promise<{ challengeId: string }> };

const patchSchema = z.object({
  action: z.enum(["accept", "decline"]),
});

export async function PATCH(request: Request, { params }: Props) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Sign in to respond to challenges." }, { status: 401 });
  }
  const userId = session.user.id;
  const { challengeId } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid challenge action." }, { status: 400 });
  }

  const challenge = await prisma.studyChallenge.findFirst({
    where: { id: challengeId, opponentId: userId, status: "PENDING" },
  });
  if (!challenge) {
    return NextResponse.json({ error: "Pending challenge not found." }, { status: 404 });
  }

  const now = new Date();
  const isAccept = parsed.data.action === "accept";
  const endsAt = isAccept ? new Date(now.getTime() + challenge.durationDays * 86_400_000) : null;

  await prisma.$transaction(async (tx) => {
    await tx.studyChallenge.update({
      where: { id: challenge.id },
      data: {
        status: isAccept ? "ACTIVE" : "DECLINED",
        ...(isAccept ? { startsAt: now, endsAt } : {}),
      },
    });
    if (isAccept) {
      await tx.notification.create({
        data: {
          userId: challenge.challengerId,
          title: "Challenge accepted",
          body: `${session.user.name?.trim() || "Your peer"} accepted “${challenge.title}”. The sprint starts now!`,
        },
      });
    }
  });

  return NextResponse.json({ ok: true, status: isAccept ? "ACTIVE" : "DECLINED" });
}
