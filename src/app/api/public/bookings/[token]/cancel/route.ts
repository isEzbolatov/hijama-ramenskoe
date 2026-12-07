import { NextResponse } from "next/server";
import { cancelBookingByToken } from "@/server/booking-service";
import { mapErrorToResponse } from "@/server/http";
import { checkRateLimit, getClientIp } from "@/server/rate-limit";

export async function POST(
  req: Request,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await context.params;
    const ip = getClientIp(req);
    await checkRateLimit(`cancel:${ip}`, 12, 5 * 60_000);

    const ticket = await cancelBookingByToken(token);
    return NextResponse.json(ticket, { status: 200 });
  } catch (err) {
    return mapErrorToResponse(err);
  }
}
