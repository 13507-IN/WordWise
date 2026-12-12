import { prisma } from "@/lib/prisma";

type MemoryBucket = { count: number; resetAt: number };

const memoryBuckets = new Map<string, MemoryBucket>();

function allowInMemory(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const current = memoryBuckets.get(key);
  if (!current || current.resetAt <= now) {
    memoryBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (current.count >= limit) return false;
  current.count += 1;
  return true;
}

async function allowWithUpstash(
  key: string,
  limit: number,
  windowMs: number,
): Promise<boolean | null> {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;

  try {
    const namespaced = `rl:${key}`;
    const response = await fetch(`${url.replace(/\/+$/, "")}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([
        ["INCR", namespaced],
        ["PEXPIRE", namespaced, windowMs, "NX"],
      ]),
      cache: "no-store",
      signal: AbortSignal.timeout(2500),
    });
    if (!response.ok) return null;
    const payload = (await response.json()) as Array<{ result?: unknown }>;
    const count = Number(payload?.[0]?.result ?? 1);
    return Number.isFinite(count) ? count <= limit : true;
  } catch {
    return null;
  }
}

async function allowWithPostgres(
  key: string,
  limit: number,
  windowMs: number,
): Promise<boolean | null> {
  try {
    const now = new Date();
    const nextExpiry = new Date(now.getTime() + windowMs);

    const rows = await prisma.$queryRaw<{ count: number }[]>`
      INSERT INTO "RateLimitBucket" ("key", "count", "expiresAt")
      VALUES (${key}, 1, ${nextExpiry})
      ON CONFLICT ("key") DO UPDATE SET
        "count" = CASE
          WHEN "RateLimitBucket"."expiresAt" <= ${now} THEN 1
          ELSE "RateLimitBucket"."count" + 1
        END,
        "expiresAt" = CASE
          WHEN "RateLimitBucket"."expiresAt" <= ${now} THEN ${nextExpiry}
          ELSE "RateLimitBucket"."expiresAt"
        END
      RETURNING "count"
    `;

    // Opportunistically prune expired rows ~2% of requests
    if (Math.random() < 0.02) {
      void prisma.rateLimitBucket
        .deleteMany({ where: { expiresAt: { lt: now } } })
        .catch(() => {});
    }

    const currentCount = rows[0]?.count ?? 1;
    return currentCount <= limit;
  } catch {
    return null;
  }
}

/**
 * Distributed rate limiter backed by Upstash Redis (when configured) or
 * PostgreSQL atomic buckets, falling back to in-memory only if unavailable.
 */
export async function allowRequest(
  key: string,
  limit: number,
  windowMs: number,
): Promise<boolean> {
  const upstashDecision = await allowWithUpstash(key, limit, windowMs);
  if (upstashDecision !== null) return upstashDecision;

  const pgDecision = await allowWithPostgres(key, limit, windowMs);
  if (pgDecision !== null) return pgDecision;

  return allowInMemory(key, limit, windowMs);
}

export function getRequestAddress(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  return realIp || "unknown";
}
