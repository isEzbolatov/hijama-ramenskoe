import { NextResponse } from "next/server";
import { getBookingByToken } from "@/server/booking-service";
import { mapErrorToResponse } from "@/server/http";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await context.params;
    const ticket = await getBookingByToken(token);
    return NextResponse.json(ticket, { status: 200 });
  } catch (err) {
    return mapErrorToResponse(err);
  }
}
