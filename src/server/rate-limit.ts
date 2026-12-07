import "server-only";
import { DomainError } from "@/lib/errors";
import { prisma } from "./db";

export function getClientIp(req: Request): string {
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 64);

  const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (forwarded) return forwarded.slice(0, 64);

  return "unknown";
}

export async function checkRateLimit(key: string, limit: number, windowMs: number): Promise<void> {
  const now = new Date();
  const cutoff = new Date(now.getTime() - windowMs);

  const rows = await prisma.$queryRaw<{ count: number }[]>`
    INSERT INTO "RateLimit" ("key", "count", "windowStart")
    VALUES (${key}, 1, ${now})
    ON CONFLICT ("key") DO UPDATE
    SET
      "count" = CASE WHEN "RateLimit"."windowStart" < ${cutoff} THEN 1 ELSE "RateLimit"."count" + 1 END,
      "windowStart" = CASE WHEN "RateLimit"."windowStart" < ${cutoff} THEN ${now} ELSE "RateLimit"."windowStart" END
    RETURNING "count"
  `;

  if (Number(rows[0]?.count ?? 0) > limit) {
    throw new DomainError(
      "RATE_LIMITED",
      429,
      "Слишком много запросов. Пожалуйста, повторите чуть позже."
    );
  }
}
