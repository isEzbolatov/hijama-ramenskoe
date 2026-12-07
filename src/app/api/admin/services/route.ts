import { NextResponse } from "next/server";
import { createMasterService, listMasterServices } from "@/server/admin-management";
import { requireMasterSession } from "@/server/auth";
import { mapErrorToResponse, parseJsonBody } from "@/server/http";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { masterId } = await requireMasterSession();
    const services = await listMasterServices(masterId);
    return NextResponse.json({ services }, { status: 200 });
  } catch (err) {
    return mapErrorToResponse(err);
  }
}

export async function POST(req: Request) {
  try {
    const { masterId } = await requireMasterSession();
    const rawInput = await parseJsonBody(req);
    const service = await createMasterService(masterId, rawInput);
    return NextResponse.json(service, { status: 201 });
  } catch (err) {
    return mapErrorToResponse(err);
  }
}
