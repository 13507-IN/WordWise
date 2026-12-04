import { prisma } from "@/lib/prisma";

export type LeaderboardScope = "level" | "exam" | "circle" | "global";
export type LeaderboardTimeframe = "week" | "all";
export type ConnectionState = "NONE" | "PENDING_OUT" | "PENDING_IN" | "CONNECTED";

export type LeaderboardEntry = {
  rank: number;
  userId: string;
  name: string;
  initials: string;
  examCode: string;
  levelCode: string;
  levelName: string;
  bio: string | null;
  points: number;
  streakDays: number;
  accuracy: number | null;
  questionsAnswered: number;
  lessonsCompleted: number;
  mocksCompleted: number;
  isSelf: boolean;
  connectionState: ConnectionState;
  connectionId: string | null;
};

export type PeerProfileCard = {
  userId: string;
  name: string;
  initials: string;
  examCode: string;
  examName: string;
  levelCode: string;
  levelName: string;
  language: string;
  bio: string | null;
  dailyStudyMinutes: number | null;
  schedulePreference: string | null;
  daysUntilExam: number | null;
  matchScore: number;
  matchReasons: string[];
  weeklyPoints: number;
  streakDays: number;
  accuracy: number | null;
  connectionState: ConnectionState;
  connectionId: string | null;
  connectionNote: string | null;
};

export type ChallengeSummary = {
  id: string;
  title: string;
  status: "PENDING" | "ACTIVE" | "COMPLETED" | "DECLINED";
  targetPoints: number;
  durationDays: number;
  startsAt: string | null;
  endsAt: string | null;
  daysLeft: number | null;
  isChallenger: boolean;
  myPoints: number;
  opponentPoints: number;
  opponent: {
    userId: string;
    name: string;
    initials: string;
    levelName: string;
  };
};

export type CheerItem = {
  id: string;
  fromUserId: string;
  fromName: string;
  toUserId: string;
  toName: string;
  message: string;
  badge: string;
  createdAt: string;
  isIncoming: boolean;
};

export type NotificationItem = {
  id: string;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
};

export type UserMetrics = {
  points: number;
  streakDays: number;
  accuracy: number | null;
  questionsAnswered: number;
  correctAnswers: number;
  tasksCompleted: number;
  lessonsCompleted: number;
  mocksCompleted: number;
};

function utcDayKey(date: Date): string {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()))
    .toISOString()
    .slice(0, 10);
}

export function getInitials(name?: string | null): string {
  const clean = (name ?? "").trim();
  if (!clean) return "LC";
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

function computeStreak(activeDays: Set<string>, now: Date): number {
  let streak = 0;
  const cursor = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  if (!activeDays.has(cursor.toISOString().slice(0, 10))) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  while (activeDays.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}

export async function computeUserMetrics(
  userIds: string[],
  options?: { since?: Date; until?: Date },
): Promise<Map<string, UserMetrics>> {
  const result = new Map<string, UserMetrics>();
  if (!userIds.length) return result;

  for (const id of userIds) {
    result.set(id, {
      points: 0,
      streakDays: 0,
      accuracy: null,
      questionsAnswered: 0,
      correctAnswers: 0,
      tasksCompleted: 0,
      lessonsCompleted: 0,
      mocksCompleted: 0,
    });
  }

  const now = new Date();
  const dateFilter =
    options?.since || options?.until
      ? {
          ...(options.since ? { gte: options.since } : {}),
          ...(options.until ? { lte: options.until } : {}),
        }
      : undefined;

  const streakLookback = new Date(now.getTime() - 60 * 86_400_000);

  const [attempts, tasks, lessons, mocks, streakAttempts, streakTasks, streakLessons, streakMocks] =
    await Promise.all([
      prisma.questionAttempt.findMany({
        where: { userId: { in: userIds }, ...(dateFilter ? { attemptedAt: dateFilter } : {}) },
        select: { userId: true, isCorrect: true },
      }),
      prisma.dailyTask.findMany({
        where: {
          plan: { userId: { in: userIds } },
          status: "COMPLETED",
          ...(dateFilter ? { completedAt: dateFilter } : {}),
        },
        select: { plan: { select: { userId: true } } },
      }),
      prisma.lessonProgress.findMany({
        where: { userId: { in: userIds }, ...(dateFilter ? { completedAt: dateFilter } : {}) },
        select: { userId: true },
      }),
      prisma.mockAttempt.findMany({
        where: {
          userId: { in: userIds },
          status: "SUBMITTED",
          ...(dateFilter ? { submittedAt: dateFilter } : {}),
        },
        select: { userId: true, score: true },
      }),
      prisma.questionAttempt.findMany({
        where: { userId: { in: userIds }, attemptedAt: { gte: streakLookback } },
        select: { userId: true, attemptedAt: true },
      }),
      prisma.dailyTask.findMany({
        where: {
          plan: { userId: { in: userIds } },
          status: "COMPLETED",
          completedAt: { gte: streakLookback },
        },
        select: { completedAt: true, plan: { select: { userId: true } } },
      }),
      prisma.lessonProgress.findMany({
        where: { userId: { in: userIds }, completedAt: { gte: streakLookback } },
        select: { userId: true, completedAt: true },
      }),
      prisma.mockAttempt.findMany({
        where: {
          userId: { in: userIds },
          status: "SUBMITTED",
          submittedAt: { gte: streakLookback },
        },
        select: { userId: true, submittedAt: true },
      }),
    ]);

  const activeDaySets = new Map<string, Set<string>>();
  const markDay = (uid: string, dt: Date | null) => {
    if (!dt) return;
    let set = activeDaySets.get(uid);
    if (!set) {
      set = new Set<string>();
      activeDaySets.set(uid, set);
    }
    set.add(utcDayKey(dt));
  };

  for (const row of streakAttempts) markDay(row.userId, row.attemptedAt);
  for (const row of streakTasks) markDay(row.plan.userId, row.completedAt);
  for (const row of streakLessons) markDay(row.userId, row.completedAt);
  for (const row of streakMocks) markDay(row.userId, row.submittedAt);

  for (const attempt of attempts) {
    const m = result.get(attempt.userId);
    if (!m) continue;
    m.questionsAnswered += 1;
    m.points += 10;
    if (attempt.isCorrect) {
      m.correctAnswers += 1;
      m.points += 10;
    }
  }

  for (const task of tasks) {
    const m = result.get(task.plan.userId);
    if (!m) continue;
    m.tasksCompleted += 1;
    m.points += 25;
  }

  for (const lesson of lessons) {
    const m = result.get(lesson.userId);
    if (!m) continue;
    m.lessonsCompleted += 1;
    m.points += 30;
  }

  for (const mock of mocks) {
    const m = result.get(mock.userId);
    if (!m) continue;
    m.mocksCompleted += 1;
    m.points += 50 + Math.round((mock.score ?? 0) * 0.5);
  }

  for (const [uid, m] of result.entries()) {
    m.accuracy = m.questionsAnswered > 0 ? Math.round((m.correctAnswers / m.questionsAnswered) * 100) : null;
    const days = activeDaySets.get(uid);
    m.streakDays = days ? computeStreak(days, now) : 0;
  }

  return result;
}

export async function getConnectionLookup(userId: string) {
  const rows = await prisma.studyConnection.findMany({
    where: { OR: [{ requesterId: userId }, { addresseeId: userId }] },
    select: {
      id: true,
      requesterId: true,
      addresseeId: true,
      status: true,
      note: true,
    },
  });

  const map = new Map<
    string,
    { state: ConnectionState; connectionId: string; note: string | null }
  >();
  const acceptedPeerIds = new Set<string>();
  let pendingIncomingCount = 0;

  for (const row of rows) {
    const isRequester = row.requesterId === userId;
    const peerId = isRequester ? row.addresseeId : row.requesterId;

    if (row.status === "ACCEPTED") {
      acceptedPeerIds.add(peerId);
      map.set(peerId, { state: "CONNECTED", connectionId: row.id, note: row.note });
    } else if (row.status === "PENDING") {
      if (isRequester) {
        map.set(peerId, { state: "PENDING_OUT", connectionId: row.id, note: row.note });
      } else {
        pendingIncomingCount += 1;
        map.set(peerId, { state: "PENDING_IN", connectionId: row.id, note: row.note });
      }
    }
  }

  return { map, acceptedPeerIds, pendingIncomingCount };
}

export async function getLeaderboardData(
  userId: string,
  { scope = "level", timeframe = "week" }: { scope?: LeaderboardScope; timeframe?: LeaderboardTimeframe } = {},
) {
  const selfProfile = await prisma.userProfile.findUnique({
    where: { userId },
    include: {
      user: { select: { id: true, name: true } },
      targetLevel: { include: { exam: true } },
    },
  });

  if (!selfProfile?.targetLevel) {
    return null;
  }

  const { map: connectionMap, acceptedPeerIds, pendingIncomingCount } = await getConnectionLookup(userId);

  const whereScope =
    scope === "level"
      ? {
          onboardingComplete: true,
          targetLevelId: selfProfile.targetLevel.id,
          OR: [{ userId }, { leaderboardVisible: true }],
        }
      : scope === "exam"
        ? {
            onboardingComplete: true,
            targetLevel: { examId: selfProfile.targetLevel.examId },
            OR: [{ userId }, { leaderboardVisible: true }],
          }
        : scope === "circle"
          ? {
              onboardingComplete: true,
              userId: { in: [userId, ...acceptedPeerIds] },
            }
          : {
              onboardingComplete: true,
              OR: [{ userId }, { leaderboardVisible: true }],
            };

  const profiles = await prisma.userProfile.findMany({
    where: whereScope,
    include: {
      user: { select: { id: true, name: true } },
      targetLevel: { include: { exam: true } },
    },
    take: 150,
  });

  const userIds = profiles.map((p) => p.userId);
  const since = timeframe === "week" ? new Date(Date.now() - 7 * 86_400_000) : undefined;
  const metricsMap = await computeUserMetrics(userIds, { since });

  const unsorted: Omit<LeaderboardEntry, "rank">[] = profiles
    .filter((p) => p.targetLevel !== null)
    .map((p) => {
      const m = metricsMap.get(p.userId)!;
      const conn = connectionMap.get(p.userId);
      const displayName = p.user.name?.trim() || "Learner";
      return {
        userId: p.userId,
        name: displayName,
        initials: getInitials(displayName),
        examCode: p.targetLevel!.exam.code,
        levelCode: p.targetLevel!.code,
        levelName: p.targetLevel!.name,
        bio: p.bio,
        points: m.points,
        streakDays: m.streakDays,
        accuracy: m.accuracy,
        questionsAnswered: m.questionsAnswered,
        lessonsCompleted: m.lessonsCompleted,
        mocksCompleted: m.mocksCompleted,
        isSelf: p.userId === userId,
        connectionState: p.userId === userId ? "NONE" : (conn?.state ?? "NONE"),
        connectionId: conn?.connectionId ?? null,
      };
    });

  unsorted.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.streakDays !== a.streakDays) return b.streakDays - a.streakDays;
    if ((b.accuracy ?? -1) !== (a.accuracy ?? -1)) return (b.accuracy ?? -1) - (a.accuracy ?? -1);
    return a.name.localeCompare(b.name);
  });

  const entries: LeaderboardEntry[] = unsorted.map((entry, idx) => ({
    ...entry,
    rank: idx + 1,
  }));

  const selfEntry = entries.find((e) => e.isSelf) ?? null;

  return {
    scope,
    timeframe,
    self: {
      userId,
      name: selfProfile.user.name?.trim() || "Student",
      examCode: selfProfile.targetLevel.exam.code,
      examName: selfProfile.targetLevel.exam.name,
      levelCode: selfProfile.targetLevel.code,
      levelName: selfProfile.targetLevel.name,
      bio: selfProfile.bio ?? "",
      leaderboardVisible: selfProfile.leaderboardVisible,
      rank: selfEntry?.rank ?? null,
      points: selfEntry?.points ?? 0,
      streakDays: selfEntry?.streakDays ?? 0,
      totalParticipants: entries.length,
      pendingIncomingCount,
      connectedCount: acceptedPeerIds.size,
    },
    entries,
  };
}

export async function getPeerDirectoryData(
  userId: string,
  {
    filter = "recommended",
    query = "",
  }: { filter?: "recommended" | "same-level" | "same-exam" | "all"; query?: string } = {},
) {
  const selfProfile = await prisma.userProfile.findUnique({
    where: { userId },
    include: { targetLevel: { include: { exam: true } } },
  });
  if (!selfProfile?.targetLevel) return null;

  const { map: connectionMap } = await getConnectionLookup(userId);

  const whereFilter =
    filter === "same-level"
      ? { targetLevelId: selfProfile.targetLevel.id }
      : filter === "same-exam"
        ? { targetLevel: { examId: selfProfile.targetLevel.examId } }
        : {};

  const candidates = await prisma.userProfile.findMany({
    where: {
      userId: { not: userId },
      onboardingComplete: true,
      leaderboardVisible: true,
      targetLevelId: { not: null },
      ...whereFilter,
    },
    include: {
      user: { select: { id: true, name: true } },
      targetLevel: { include: { exam: true } },
    },
    take: 100,
  });

  const weekSince = new Date(Date.now() - 7 * 86_400_000);
  const metricsMap = await computeUserMetrics(
    candidates.map((c) => c.userId),
    { since: weekSince },
  );

  const now = new Date();
  const todayMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const searchTerm = query.trim().toLowerCase();

  const cards: PeerProfileCard[] = candidates
    .filter((c) => c.targetLevel !== null)
    .map((c) => {
      const level = c.targetLevel!;
      const displayName = c.user.name?.trim() || "Learner";
      const m = metricsMap.get(c.userId)!;
      const conn = connectionMap.get(c.userId);

      let matchScore = 0;
      const matchReasons: string[] = [];

      if (level.id === selfProfile.targetLevel!.id) {
        matchScore += 55;
        matchReasons.push(`Exact goal: ${level.name}`);
      } else if (level.examId === selfProfile.targetLevel!.examId) {
        matchScore += 30;
        matchReasons.push(`Same exam: ${level.exam.code}`);
      } else if (level.exam.language === selfProfile.targetLevel!.exam.language) {
        matchScore += 20;
        matchReasons.push(`Same language: ${level.exam.language}`);
      }

      if (selfProfile.examDate && c.examDate) {
        const diffDays = Math.abs(Math.round((c.examDate.getTime() - selfProfile.examDate.getTime()) / 86_400_000));
        if (diffDays <= 21) {
          matchScore += 20;
          matchReasons.push("Exam dates within 3 weeks");
        } else if (diffDays <= 45) {
          matchScore += 10;
          matchReasons.push("Similar exam timeline");
        }
      }

      if (
        selfProfile.dailyStudyMinutes &&
        c.dailyStudyMinutes &&
        Math.abs(selfProfile.dailyStudyMinutes - c.dailyStudyMinutes) <= 15
      ) {
        matchScore += 15;
        matchReasons.push(`Similar pace · ${c.dailyStudyMinutes} min/day`);
      }

      if (
        selfProfile.schedulePreference &&
        c.schedulePreference &&
        selfProfile.schedulePreference === c.schedulePreference
      ) {
        matchScore += 10;
        matchReasons.push(`Studies in the ${c.schedulePreference}`);
      }

      if (m.streakDays >= 3) {
        matchScore += 5;
      }

      const daysUntilExam = c.examDate
        ? Math.max(0, Math.ceil((c.examDate.getTime() - todayMs) / 86_400_000))
        : null;

      return {
        userId: c.userId,
        name: displayName,
        initials: getInitials(displayName),
        examCode: level.exam.code,
        examName: level.exam.name,
        levelCode: level.code,
        levelName: level.name,
        language: level.exam.language,
        bio: c.bio,
        dailyStudyMinutes: c.dailyStudyMinutes,
        schedulePreference: c.schedulePreference,
        daysUntilExam,
        matchScore: Math.min(100, matchScore),
        matchReasons,
        weeklyPoints: m.points,
        streakDays: m.streakDays,
        accuracy: m.accuracy,
        connectionState: conn?.state ?? "NONE",
        connectionId: conn?.connectionId ?? null,
        connectionNote: conn?.note ?? null,
      };
    })
    .filter((card) => {
      if (!searchTerm) return true;
      return (
        card.name.toLowerCase().includes(searchTerm) ||
        card.levelName.toLowerCase().includes(searchTerm) ||
        card.language.toLowerCase().includes(searchTerm) ||
        (card.bio ?? "").toLowerCase().includes(searchTerm)
      );
    });

  cards.sort((a, b) => {
    if (b.matchScore !== a.matchScore) return b.matchScore - a.matchScore;
    if (b.weeklyPoints !== a.weeklyPoints) return b.weeklyPoints - a.weeklyPoints;
    return a.name.localeCompare(b.name);
  });

  return cards;
}

export async function getMyCircleData(userId: string) {
  const now = new Date();

  // Complete expired active challenges first
  await prisma.studyChallenge.updateMany({
    where: {
      OR: [{ challengerId: userId }, { opponentId: userId }],
      status: "ACTIVE",
      endsAt: { lte: now },
    },
    data: { status: "COMPLETED" },
  });

  const [connections, challenges, cheers, notifications] = await Promise.all([
    prisma.studyConnection.findMany({
      where: {
        OR: [{ requesterId: userId }, { addresseeId: userId }],
        status: { in: ["PENDING", "ACCEPTED"] },
      },
      include: {
        requester: {
          select: {
            id: true,
            name: true,
            profile: {
              select: {
                bio: true,
                dailyStudyMinutes: true,
                examDate: true,
                targetLevel: { include: { exam: true } },
              },
            },
          },
        },
        addressee: {
          select: {
            id: true,
            name: true,
            profile: {
              select: {
                bio: true,
                dailyStudyMinutes: true,
                examDate: true,
                targetLevel: { include: { exam: true } },
              },
            },
          },
        },
      },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.studyChallenge.findMany({
      where: {
        OR: [{ challengerId: userId }, { opponentId: userId }],
        status: { in: ["PENDING", "ACTIVE", "COMPLETED"] },
      },
      include: {
        challenger: {
          select: {
            id: true,
            name: true,
            profile: { select: { targetLevel: { select: { name: true } } } },
          },
        },
        opponent: {
          select: {
            id: true,
            name: true,
            profile: { select: { targetLevel: { select: { name: true } } } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    prisma.studyCheer.findMany({
      where: { OR: [{ toUserId: userId }, { fromUserId: userId }] },
      include: {
        fromUser: { select: { id: true, name: true } },
        toUser: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 15,
    }),
    prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 15,
    }),
  ]);

  const peerIds = connections.map((c) => (c.requesterId === userId ? c.addresseeId : c.requesterId));
  const weekSince = new Date(now.getTime() - 7 * 86_400_000);
  const peerMetrics = await computeUserMetrics(peerIds, { since: weekSince });

  const todayMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());

  const accepted: PeerProfileCard[] = [];
  const incomingRequests: PeerProfileCard[] = [];
  const outgoingRequests: PeerProfileCard[] = [];

  for (const c of connections) {
    const isRequester = c.requesterId === userId;
    const peer = isRequester ? c.addressee : c.requester;
    const level = peer.profile?.targetLevel;
    const displayName = peer.name?.trim() || "Learner";
    const m = peerMetrics.get(peer.id) ?? {
      points: 0,
      streakDays: 0,
      accuracy: null,
      questionsAnswered: 0,
      correctAnswers: 0,
      tasksCompleted: 0,
      lessonsCompleted: 0,
      mocksCompleted: 0,
    };

    const card: PeerProfileCard = {
      userId: peer.id,
      name: displayName,
      initials: getInitials(displayName),
      examCode: level?.exam.code ?? "EXAM",
      examName: level?.exam.name ?? "Exam preparation",
      levelCode: level?.code ?? "",
      levelName: level?.name ?? "Learner",
      language: level?.exam.language ?? "",
      bio: peer.profile?.bio ?? null,
      dailyStudyMinutes: peer.profile?.dailyStudyMinutes ?? null,
      schedulePreference: null,
      daysUntilExam: peer.profile?.examDate
        ? Math.max(0, Math.ceil((peer.profile.examDate.getTime() - todayMs) / 86_400_000))
        : null,
      matchScore: 100,
      matchReasons: [],
      weeklyPoints: m.points,
      streakDays: m.streakDays,
      accuracy: m.accuracy,
      connectionState: c.status === "ACCEPTED" ? "CONNECTED" : isRequester ? "PENDING_OUT" : "PENDING_IN",
      connectionId: c.id,
      connectionNote: c.note,
    };

    if (c.status === "ACCEPTED") accepted.push(card);
    else if (isRequester) outgoingRequests.push(card);
    else incomingRequests.push(card);
  }

  // Compute live points for each active/completed challenge
  const challengeSummaries: ChallengeSummary[] = await Promise.all(
    challenges.map(async (ch) => {
      const isChallenger = ch.challengerId === userId;
      const other = isChallenger ? ch.opponent : ch.challenger;
      let myPoints = 0;
      let opponentPoints = 0;

      if ((ch.status === "ACTIVE" || ch.status === "COMPLETED") && ch.startsAt) {
        const chMetrics = await computeUserMetrics([ch.challengerId, ch.opponentId], {
          since: ch.startsAt,
          until: ch.endsAt ?? now,
        });
        myPoints = chMetrics.get(userId)?.points ?? 0;
        opponentPoints = chMetrics.get(other.id)?.points ?? 0;
      }

      const daysLeft =
        ch.status === "ACTIVE" && ch.endsAt
          ? Math.max(0, Math.ceil((ch.endsAt.getTime() - now.getTime()) / 86_400_000))
          : null;

      const otherName = other.name?.trim() || "Learner";
      return {
        id: ch.id,
        title: ch.title,
        status: ch.status,
        targetPoints: ch.targetPoints,
        durationDays: ch.durationDays,
        startsAt: ch.startsAt ? ch.startsAt.toISOString() : null,
        endsAt: ch.endsAt ? ch.endsAt.toISOString() : null,
        daysLeft,
        isChallenger,
        myPoints,
        opponentPoints,
        opponent: {
          userId: other.id,
          name: otherName,
          initials: getInitials(otherName),
          levelName: other.profile?.targetLevel?.name ?? "Learner",
        },
      };
    }),
  );

  const formattedCheers: CheerItem[] = cheers.map((item) => ({
    id: item.id,
    fromUserId: item.fromUserId,
    fromName: item.fromUser.name?.trim() || "Learner",
    toUserId: item.toUserId,
    toName: item.toUser.name?.trim() || "Learner",
    message: item.message,
    badge: item.badge,
    createdAt: item.createdAt.toISOString(),
    isIncoming: item.toUserId === userId,
  }));

  const formattedNotifications: NotificationItem[] = notifications.map((n) => ({
    id: n.id,
    title: n.title,
    body: n.body,
    read: Boolean(n.readAt),
    createdAt: n.createdAt.toISOString(),
  }));

  return {
    accepted,
    incomingRequests,
    outgoingRequests,
    challenges: challengeSummaries,
    cheers: formattedCheers,
    notifications: formattedNotifications,
    unreadNotifications: formattedNotifications.filter((n) => !n.read).length,
  };
}
