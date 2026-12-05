import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { PracticeSession, type PracticeMode, type PracticeQuestionData } from "@/components/practice-session";
import { jsonText } from "@/lib/content";
import { prisma } from "@/lib/prisma";
import { resolveQuestionHints } from "@/lib/question-hints";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ skill?: string; mode?: string }> };

const skillLabels: Record<string, string> = {
  VOCABULARY: "Vocabulary",
  GRAMMAR: "Grammar",
  READING: "Reading",
  LISTENING: "Listening",
  WRITING: "Writing",
  SPEAKING: "Speaking",
  INTEGRATED: "Integrated",
};

const VALID_MODES = new Set<PracticeMode>(["smart", "mistakes", "unseen", "sprint", "saved"]);

export default async function PracticePage({ searchParams }: Props) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const userId = session.user.id;
  const params = await searchParams;
  const profile = await prisma.userProfile.findUnique({
    where: { userId },
    include: { targetLevel: { include: { exam: true, sections: { orderBy: { sortOrder: "asc" } } } } },
  });
  if (!profile?.targetLevel) redirect("/onboarding");

  const allowedSkills = new Set(profile.targetLevel.sections.map((section) => section.skill));
  const skill = params.skill && allowedSkills.has(params.skill as (typeof profile.targetLevel.sections)[number]["skill"])
    ? params.skill
    : undefined;

  const initialMode: PracticeMode = params.mode && VALID_MODES.has(params.mode as PracticeMode)
    ? (params.mode as PracticeMode)
    : "smart";

  const [questions, attempts] = await Promise.all([
    prisma.question.findMany({
      where: {
        examLevelId: profile.targetLevel.id,
        ...(skill ? { skill: skill as (typeof profile.targetLevel.sections)[number]["skill"] } : {}),
      },
      orderBy: [{ difficulty: "asc" }, { createdAt: "asc" }],
      include: { options: { orderBy: { sortOrder: "asc" } } },
    }),
    prisma.questionAttempt.findMany({
      where: {
        userId,
        question: {
          examLevelId: profile.targetLevel.id,
          ...(skill ? { skill: skill as (typeof profile.targetLevel.sections)[number]["skill"] } : {}),
        },
        isCorrect: { not: null },
      },
      orderBy: { attemptedAt: "desc" },
      take: 2500,
      select: {
        questionId: true,
        isCorrect: true,
        attemptedAt: true,
      },
    }),
  ]);

  // Aggregate per-question history (attempts are ordered newest -> oldest)
  const historyMap = new Map<
    string,
    {
      attemptCount: number;
      correctCount: number;
      lastCorrect: boolean | null;
      lastAttemptedAt: number;
      streak: number;
      streakOpen: boolean;
    }
  >();

  for (const attempt of attempts) {
    const existing = historyMap.get(attempt.questionId);
    const correct = Boolean(attempt.isCorrect);
    if (!existing) {
      historyMap.set(attempt.questionId, {
        attemptCount: 1,
        correctCount: correct ? 1 : 0,
        lastCorrect: correct,
        lastAttemptedAt: attempt.attemptedAt.getTime(),
        streak: correct ? 1 : 0,
        streakOpen: correct,
      });
    } else {
      existing.attemptCount += 1;
      if (correct) existing.correctCount += 1;
      if (existing.streakOpen) {
        if (correct) existing.streak += 1;
        else existing.streakOpen = false;
      }
    }
  }

  const enriched: PracticeQuestionData[] = questions.map((question) => {
    const prompt = jsonText(question.prompt);
    const context = jsonText(question.prompt, "context");
    const hints = resolveQuestionHints(question.slug, question.prompt, prompt, context, question.explanation);
    const correctOption = question.options.find((option) => option.isCorrect);
    const stats = historyMap.get(question.id);
    const status: PracticeQuestionData["masteryStatus"] = !stats
      ? "new"
      : stats.lastCorrect === false
        ? "due"
        : "mastered";

    return {
      id: question.id,
      skill: question.skill,
      difficulty: question.difficulty,
      prompt,
      context,
      hints,
      correctOptionId: correctOption?.id ?? null,
      correctOptionLabel: correctOption?.label ?? null,
      explanation: question.explanation,
      sourceLabel: question.sourceLabel,
      isOfficial: question.isOfficial,
      masteryStatus: status,
      attemptCount: stats?.attemptCount ?? 0,
      correctCount: stats?.correctCount ?? 0,
      streak: stats?.streak ?? 0,
      lastAttemptedAt: stats?.lastAttemptedAt ?? 0,
      options: question.options.map((option) => ({
        id: option.id,
        label: option.label,
        text: jsonText(option.content),
      })),
    };
  });

  // Smart Queue ordering:
  // 1. "due" (missed on last attempt) -> lowest accuracy & most recent error first
  // 2. "new" (never attempted) -> progressive difficulty asc
  // 3. "mastered" (spaced review) -> oldest attempted first
  const priorityOrder: Record<PracticeQuestionData["masteryStatus"], number> = {
    due: 0,
    new: 1,
    mastered: 2,
  };

  enriched.sort((a, b) => {
    const pDiff = priorityOrder[a.masteryStatus] - priorityOrder[b.masteryStatus];
    if (pDiff !== 0) return pDiff;

    if (a.masteryStatus === "due") {
      const aRatio = a.attemptCount ? a.correctCount / a.attemptCount : 0;
      const bRatio = b.attemptCount ? b.correctCount / b.attemptCount : 0;
      if (aRatio !== bRatio) return aRatio - bRatio;
      return b.lastAttemptedAt - a.lastAttemptedAt;
    }

    if (a.masteryStatus === "new") {
      return a.difficulty - b.difficulty;
    }

    return a.lastAttemptedAt - b.lastAttemptedAt;
  });

  return (
    <div className="student-page">
      <div className="app-title-row">
        <div>
          <p className="eyebrow">{profile.targetLevel.exam.name} · {profile.targetLevel.code}</p>
          <h1>Practice with purpose</h1>
          <p className="page-intro">Adaptive question queue prioritizes weak spots first, introduces fresh items progressively, and refreshes mastered skills over time.</p>
        </div>
        <Link className="button button-secondary" href="/mocks">Try a mock exam</Link>
      </div>

      <div className="practice-filter-row" aria-label="Practice skill filters">
        <Link className={`practice-filter${!skill ? " active" : ""}`} href="/practice">All skills</Link>
        {profile.targetLevel.sections.map((section) => (
          <Link
            className={`practice-filter${skill === section.skill ? " active" : ""}`}
            href={`/practice?skill=${section.skill}`}
            key={section.id}
          >
            {section.name}
          </Link>
        ))}
      </div>

      <PracticeSession
        key={`${profile.targetLevel.id}-${skill ?? "all"}`}
        questions={enriched}
        skillLabels={skillLabels}
        examCode={profile.targetLevel.exam.code}
        examName={profile.targetLevel.exam.name}
        levelCode={profile.targetLevel.code}
        officialSourceUrl={profile.targetLevel.officialSourceUrl}
        initialMode={initialMode}
        storageScope={`${userId}:${profile.targetLevel.id}`}
      />
    </div>
  );
}
