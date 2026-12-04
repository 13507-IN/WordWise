import { NextResponse } from "next/server";
import { auth } from "@/auth";
import {
  getLeaderboardData,
  type LeaderboardScope,
  type LeaderboardTimeframe,
} from "@/lib/community";

export const dynamic = "force-dynamic";

const VALID_SCOPES = new Set<LeaderboardScope>(["level", "exam", "circle", "global"]);
const VALID_TIMEFRAMES = new Set<LeaderboardTimeframe>(["week", "all"]);

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Sign in to view leaderboards." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const rawScope = searchParams.get("scope") as LeaderboardScope | null;
  const rawTimeframe = searchParams.get("timeframe") as LeaderboardTimeframe | null;

  const scope: LeaderboardScope = rawScope && VALID_SCOPES.has(rawScope) ? rawScope : "level";
  const timeframe: LeaderboardTimeframe =
    rawTimeframe && VALID_TIMEFRAMES.has(rawTimeframe) ? rawTimeframe : "week";

  const data = await getLeaderboardData(session.user.id, { scope, timeframe });
  if (!data) {
    return NextResponse.json({ error: "Finish onboarding to join the leaderboard." }, { status: 409 });
  }

  return NextResponse.json(data);
}
