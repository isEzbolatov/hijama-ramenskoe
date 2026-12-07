import { NextResponse } from "next/server";
import { createMasterBooking, listMasterBookings } from "@/server/admin-bookings";
import { requireMasterSession } from "@/server/auth";
import { mapErrorToResponse, parseJsonBody } from "@/server/http";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { masterId } = await requireMasterSession();
    const { searchParams } = new URL(req.url);
    const date = searchParams.get("date")?.trim() || undefined;
    const status = searchParams.get("status")?.trim() || undefined;

    const data = await listMasterBookings({ masterId, date, status });
    return NextResponse.json(data, { status: 200 });
  } catch (err) {
    return mapErrorToResponse(err);
  }
}

export async function POST(req: Request) {
  try {
    const { masterId } = await requireMasterSession();
    const body = await parseJsonBody(req);
    const booking = await createMasterBooking({ masterId, rawInput: body });
    return NextResponse.json({ booking }, { status: 201 });
  } catch (err) {
    return mapErrorToResponse(err);
  }
}
