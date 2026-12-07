import { NextResponse } from "next/server";
import {
  authenticateMaster,
  createAdminSession,
  setAdminSessionCookie
} from "@/server/auth";
import { mapErrorToResponse, parseJsonBody } from "@/server/http";
import { checkRateLimit, getClientIp } from "@/server/rate-limit";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    await checkRateLimit(`login:${ip}`, 10, 15 * 60_000);

    const rawInput = await parseJsonBody(req);
    const master = await authenticateMaster(rawInput);
    const { rawToken, expiresAt } = await createAdminSession(master.masterId);

    const res = NextResponse.json(
      { slug: master.slug, displayName: master.displayName },
      { status: 200 }
    );
    setAdminSessionCookie(res, rawToken, expiresAt);
    return res;
  } catch (err) {
    return mapErrorToResponse(err);
  }
}
