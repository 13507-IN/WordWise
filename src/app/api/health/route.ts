import { NextResponse } from "next/server";
import { logError } from "@/lib/logger";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const timestamp = new Date().toISOString();

  try {
    await prisma.$queryRaw`SELECT 1`;

    return NextResponse.json(
      {
        ok: true,
        status: "healthy",
        database: "connected",
        services: {
          auth: Boolean(process.env.AUTH_SECRET),
          googleOAuth: Boolean(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET),
          email: Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM),
          aiTutor: Boolean(process.env.AI_API_KEY),
          redisRateLimit: Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN),
        },
        timestamp,
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      },
    );
  } catch (error) {
    logError("health_check_failed", error);
    return NextResponse.json(
      {
        ok: false,
        status: "degraded",
        database: "unreachable",
        timestamp,
      },
      {
        status: 503,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }
}
