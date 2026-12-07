import { NextResponse } from "next/server";
import { clearAdminSessionCookie, destroyCurrentSession } from "@/server/auth";
import { mapErrorToResponse } from "@/server/http";

export async function POST() {
  try {
    await destroyCurrentSession();
    const res = NextResponse.json({ ok: true }, { status: 200 });
    clearAdminSessionCookie(res);
    return res;
  } catch (err) {
    return mapErrorToResponse(err);
  }
}
