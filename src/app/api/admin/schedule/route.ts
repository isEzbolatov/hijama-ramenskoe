import { NextResponse } from "next/server";
import { getMasterSchedule, replaceMasterSchedule } from "@/server/admin-management";
import { requireMasterSession } from "@/server/auth";
import { mapErrorToResponse, parseJsonBody } from "@/server/http";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { masterId } = await requireMasterSession();
    const schedule = await getMasterSchedule(masterId);
    return NextResponse.json({ schedule }, { status: 200 });
  } catch (err) {
    return mapErrorToResponse(err);
  }
}

export async function PUT(req: Request) {
  try {
    const { masterId } = await requireMasterSession();
    const rawInput = await parseJsonBody(req);
    const schedule = await replaceMasterSchedule(masterId, rawInput);
    return NextResponse.json({ schedule }, { status: 200 });
  } catch (err) {
    return mapErrorToResponse(err);
  }
}
