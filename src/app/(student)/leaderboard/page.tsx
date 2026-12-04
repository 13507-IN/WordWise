import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { LeaderboardView } from "@/components/leaderboard-view";
import {
  getLeaderboardData,
  type LeaderboardScope,
  type LeaderboardTimeframe,
} from "@/lib/community";

export const dynamic = "force-dynamic";

type Props = {
  searchParams: Promise<{ scope?: string; timeframe?: string }>;
};

const VALID_SCOPES = new Set<LeaderboardScope>(["level", "exam", "circle", "global"]);
const VALID_TIMEFRAMES = new Set<LeaderboardTimeframe>(["week", "all"]);

export default async function LeaderboardPage({ searchParams }: Props) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const params = await searchParams;
  const scope: LeaderboardScope =
    params.scope && VALID_SCOPES.has(params.scope as LeaderboardScope)
      ? (params.scope as LeaderboardScope)
      : "level";
  const timeframe: LeaderboardTimeframe =
    params.timeframe && VALID_TIMEFRAMES.has(params.timeframe as LeaderboardTimeframe)
      ? (params.timeframe as LeaderboardTimeframe)
      : "week";

  const data = await getLeaderboardData(session.user.id, { scope, timeframe });
  if (!data) redirect("/onboarding");

  return <LeaderboardView initial={data} />;
}
