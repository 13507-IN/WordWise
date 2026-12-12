import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { allowRequest } from "@/lib/rate-limit";

const schema = z.object({
  addresseeId: z.string().min(1).max(64),
  note: z.string().trim().max(180).optional(),
});

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Sign in to connect with study partners." }, { status: 401 });
  }
  const userId = session.user.id;

  if (!(await allowRequest(`connect:${userId}`, 25, 60_000))) {
    return NextResponse.json({ error: "Too many connection requests. Try again shortly." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Choose a learner to connect with." }, { status: 400 });
  }

  const { addresseeId, note } = parsed.data;
  if (addresseeId === userId) {
    return NextResponse.json({ error: "You cannot connect with yourself." }, { status: 400 });
  }

  const target = await prisma.user.findUnique({
    where: { id: addresseeId },
    select: {
      id: true,
      name: true,
      profile: { select: { onboardingComplete: true, leaderboardVisible: true } },
    },
  });
  if (!target?.profile?.onboardingComplete || !target.profile.leaderboardVisible) {
    return NextResponse.json({ error: "This learner is not open to new study connections." }, { status: 404 });
  }

  const existing = await prisma.studyConnection.findFirst({
    where: {
      OR: [
        { requesterId: userId, addresseeId },
        { requesterId: addresseeId, addresseeId: userId },
      ],
    },
  });

  if (existing) {
    if (existing.status === "ACCEPTED") {
      return NextResponse.json({ ok: true, connectionId: existing.id, status: "ACCEPTED" });
    }
    if (existing.status === "PENDING") {
      if (existing.addresseeId === userId) {
        // Mutual request: auto-accept!
        const accepted = await prisma.$transaction(async (tx) => {
          const updated = await tx.studyConnection.update({
            where: { id: existing.id },
            data: { status: "ACCEPTED" },
          });
          await tx.notification.create({
            data: {
              userId: addresseeId,
              title: "New study partner",
              body: `${session.user.name?.trim() || "A learner"} accepted your study partner request.`,
            },
          });
          return updated;
        });
        return NextResponse.json({ ok: true, connectionId: accepted.id, status: "ACCEPTED" });
      }
      return NextResponse.json({ ok: true, connectionId: existing.id, status: "PENDING" });
    }

    // Re-open declined connection from current requester
    const reopened = await prisma.$transaction(async (tx) => {
      const updated = await tx.studyConnection.update({
        where: { id: existing.id },
        data: {
          requesterId: userId,
          addresseeId,
          status: "PENDING",
          note: note || null,
        },
      });
      await tx.notification.create({
        data: {
          userId: addresseeId,
          title: "Study partner request",
          body: `${session.user.name?.trim() || "A learner"} wants to connect and study together.`,
        },
      });
      return updated;
    });
    return NextResponse.json({ ok: true, connectionId: reopened.id, status: "PENDING" }, { status: 201 });
  }

  const created = await prisma.$transaction(async (tx) => {
    const conn = await tx.studyConnection.create({
      data: {
        requesterId: userId,
        addresseeId,
        note: note || null,
      },
    });
    await tx.notification.create({
      data: {
        userId: addresseeId,
        title: "Study partner request",
        body: `${session.user.name?.trim() || "A learner"} sent you a study connection request.`,
      },
    });
    return conn;
  });

  return NextResponse.json({ ok: true, connectionId: created.id, status: created.status }, { status: 201 });
}
