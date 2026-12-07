import { NextResponse } from "next/server";
import { updateMasterService } from "@/server/admin-management";
import { requireMasterSession } from "@/server/auth";
import { mapErrorToResponse, parseJsonBody } from "@/server/http";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { masterId } = await requireMasterSession();
    const { id } = await context.params;
    const rawInput = await parseJsonBody(req);
    const service = await updateMasterService(masterId, id, rawInput);
    return NextResponse.json(service, { status: 200 });
  } catch (err) {
    return mapErrorToResponse(err);
  }
}
