import { NextResponse } from "next/server";
import { updateMasterBookingStatus } from "@/server/admin-bookings";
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

    const updated = await updateMasterBookingStatus({
      masterId,
      bookingId: id,
      rawInput
    });
    return NextResponse.json(updated, { status: 200 });
  } catch (err) {
    return mapErrorToResponse(err);
  }
}
