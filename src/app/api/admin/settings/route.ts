import { NextResponse } from "next/server";
import { getMasterSettings, updateMasterSettings } from "@/server/admin-management";
import { requireMasterSession } from "@/server/auth";
import { mapErrorToResponse, parseJsonBody } from "@/server/http";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { masterId } = await requireMasterSession();
    const settings = await getMasterSettings(masterId);
    return NextResponse.json(settings, { status: 200 });
  } catch (err) {
    return mapErrorToResponse(err);
  }
}

export async function PATCH(req: Request) {
  try {
    const { masterId } = await requireMasterSession();
    const rawInput = await parseJsonBody(req);
    const settings = await updateMasterSettings(masterId, rawInput);
    return NextResponse.json(settings, { status: 200 });
  } catch (err) {
    return mapErrorToResponse(err);
  }
}
