import { NextResponse } from "next/server";
import {
  authenticateMaster,
  createAdminSession,
  getOptionalMasterSession,
  setAdminSessionCookie
} from "@/server/auth";
import { mapErrorToResponse } from "@/server/http";

export const dynamic = "force-dynamic";

function isLoopbackHost(host: string | null): boolean {
  if (!host) return false;
  const hostname = host.replace(/^\[([^\]]+)\](?::\d+)?$/, "$1").split(":")[0]?.toLowerCase();
  return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1";
}

export async function POST(req: Request) {
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Not found" } }, { status: 404 });
  }
  if (!isLoopbackHost(req.headers.get("host"))) {
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "Localhost only" } }, { status: 403 });
  }

  try {
    const existing = await getOptionalMasterSession();
    if (existing) {
      return NextResponse.json({ ok: true }, { status: 200 });
    }

    const login = process.env.SEED_ADMIN_LOGIN?.trim() || "master";
    const password = process.env.SEED_ADMIN_PASSWORD?.trim();
    if (!password) {
      return NextResponse.json(
        { error: { code: "DEV_CONFIG_MISSING", message: "Задайте SEED_ADMIN_PASSWORD в локальном .env" } },
        { status: 500 }
      );
    }

    const master = await authenticateMaster({ login, password });
    const { rawToken, expiresAt } = await createAdminSession(master.masterId);
    const res = NextResponse.json({ ok: true, slug: master.slug }, { status: 200 });
    setAdminSessionCookie(res, rawToken, expiresAt);
    return res;
  } catch (err) {
    return mapErrorToResponse(err);
  }
}
