import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getPeerDirectoryData } from "@/lib/community";

export const dynamic = "force-dynamic";

const VALID_FILTERS = new Set(["recommended", "same-level", "same-exam", "all"]);

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Sign in to discover study partners." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const rawFilter = searchParams.get("filter") ?? "recommended";
  const filter = VALID_FILTERS.has(rawFilter)
    ? (rawFilter as "recommended" | "same-level" | "same-exam" | "all")
    : "recommended";
  const query = searchParams.get("q") ?? "";

  const peers = await getPeerDirectoryData(session.user.id, { filter, query });
  if (!peers) {
    return NextResponse.json({ error: "Finish onboarding to match with study partners." }, { status: 409 });
  }

  return NextResponse.json({ peers });
}
