import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { logInfo } from "@/lib/logger";
import { prisma } from "@/lib/prisma";
import { allowRequest } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Sign in to export your data." }, { status: 401 });
  }

  if (!(await allowRequest(`export:${session.user.id}`, 5, 10 * 60_000))) {
    return NextResponse.json({ error: "Please wait before generating another export." }, { status: 429 });
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      emailVerified: true,
      role: true,
      createdAt: true,
      updatedAt: true,
      profile: {
        include: {
          targetLevel: {
            select: {
              code: true,
              name: true,
              exam: { select: { code: true, name: true, language: true } },
            },
          },
        },
      },
      studyPlans: {
        include: {
          tasks: {
            orderBy: [{ date: "asc" }, { sortOrder: "asc" }],
          },
        },
      },
      questionAttempts: {
        orderBy: { attemptedAt: "desc" },
        take: 500,
        select: {
          id: true,
          questionId: true,
          isCorrect: true,
          elapsedSeconds: true,
          attemptedAt: true,
        },
      },
      mockAttempts: {
        orderBy: { startedAt: "desc" },
        select: {
          id: true,
          mockExamId: true,
          status: true,
          score: true,
          startedAt: true,
          submittedAt: true,
        },
      },
      lessonProgress: true,
      bookmarks: true,
    },
  });

  if (!user) {
    return NextResponse.json({ error: "Account not found." }, { status: 404 });
  }

  logInfo("account_data_exported", { userId: session.user.id });

  const payload = JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      platform: "Fluentio",
      account: user,
    },
    null,
    2,
  );

  return new NextResponse(payload, {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="fluentio-account-export.json"',
      "Cache-Control": "no-store",
    },
  });
}
