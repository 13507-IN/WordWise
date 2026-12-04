import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  bio: z.string().trim().max(220).optional(),
  leaderboardVisible: z.boolean().optional(),
});

export async function PATCH(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Sign in to update your community profile." }, { status: 401 });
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
      { error: parsed.error.issues[0]?.message ?? "Check your profile settings." },
      { status: 400 },
    );
  }

  const profile = await prisma.userProfile.findUnique({
    where: { userId: session.user.id },
    select: { id: true },
  });
  if (!profile) {
    return NextResponse.json({ error: "Finish onboarding first." }, { status: 409 });
  }

  const updated = await prisma.userProfile.update({
    where: { userId: session.user.id },
    data: {
      ...(parsed.data.bio !== undefined ? { bio: parsed.data.bio || null } : {}),
      ...(parsed.data.leaderboardVisible !== undefined
        ? { leaderboardVisible: parsed.data.leaderboardVisible }
        : {}),
    },
    select: { bio: true, leaderboardVisible: true },
  });

  return NextResponse.json({ ok: true, profile: updated });
}
