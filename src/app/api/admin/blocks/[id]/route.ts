import { NextResponse } from "next/server";
import { deleteMasterBlock } from "@/server/admin-management";
import { requireMasterSession } from "@/server/auth";
import { mapErrorToResponse } from "@/server/http";

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { masterId } = await requireMasterSession();
    const { id } = await context.params;
    const result = await deleteMasterBlock(masterId, id);
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    return mapErrorToResponse(err);
  }
}
