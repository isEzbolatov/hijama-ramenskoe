import { NextResponse } from "next/server";
import { createPublicBooking } from "@/server/booking-service";
import { mapErrorToResponse, parseJsonBody } from "@/server/http";
import { checkRateLimit, getClientIp } from "@/server/rate-limit";

export async function POST(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const ip = getClientIp(req);
    await checkRateLimit(`book:${ip}`, 8, 5 * 60_000);

    const rawInput = await parseJsonBody(req);
    const result = await createPublicBooking({ slug, rawInput });
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return mapErrorToResponse(err);
  }
}
