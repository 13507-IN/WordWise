import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

type Props = { params: Promise<{ connectionId: string }> };

const patchSchema = z.object({
  action: z.enum(["accept", "decline"]),
});

export async function PATCH(request: Request, { params }: Props) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Sign in to manage connections." }, { status: 401 });
  }
  const userId = session.user.id;
  const { connectionId } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid connection action." }, { status: 400 });
  }

  const connection = await prisma.studyConnection.findFirst({
    where: { id: connectionId, addresseeId: userId, status: "PENDING" },
  });
  if (!connection) {
    return NextResponse.json({ error: "Pending connection request not found." }, { status: 404 });
  }

  const nextStatus = parsed.data.action === "accept" ? "ACCEPTED" : "DECLINED";
  await prisma.$transaction(async (tx) => {
    await tx.studyConnection.update({
      where: { id: connection.id },
      data: { status: nextStatus },
    });
    if (nextStatus === "ACCEPTED") {
      await tx.notification.create({
        data: {
          userId: connection.requesterId,
          title: "Connection accepted",
          body: `${session.user.name?.trim() || "A learner"} is now in your study circle.`,
        },
      });
    }
  });

  return NextResponse.json({ ok: true, status: nextStatus });
}

export async function DELETE(_request: Request, { params }: Props) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Sign in to manage connections." }, { status: 401 });
  }
  const userId = session.user.id;
  const { connectionId } = await params;

  const connection = await prisma.studyConnection.findFirst({
    where: {
      id: connectionId,
      OR: [{ requesterId: userId }, { addresseeId: userId }],
    },
    select: { id: true },
  });
  if (!connection) {
    return NextResponse.json({ error: "Connection not found." }, { status: 404 });
  }

  await prisma.studyConnection.delete({ where: { id: connection.id } });
  return NextResponse.json({ ok: true });
}
