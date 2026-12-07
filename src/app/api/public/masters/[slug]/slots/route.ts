import { NextResponse } from "next/server";
import { DomainError } from "@/lib/errors";
import { getPublicSlots } from "@/server/booking-service";
import { mapErrorToResponse } from "@/server/http";

export const dynamic = "force-dynamic";

export async function GET(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const { searchParams } = new URL(req.url);
    const serviceId = searchParams.get("serviceId")?.trim() ?? "";
    if (!serviceId) {
      throw new DomainError("VALIDATION_ERROR", 400, "Параметр serviceId обязателен");
    }

    const fromDate = searchParams.get("from")?.trim() || undefined;
    const daysParam = searchParams.get("days")?.trim();
    const daysRaw = daysParam ? Number(daysParam) : 14;
    const days = Number.isFinite(daysRaw) ? Math.trunc(daysRaw) : 14;

    const data = await getPublicSlots({ slug, serviceId, fromDate, days });
    return NextResponse.json(data, { status: 200 });
  } catch (err) {
    return mapErrorToResponse(err);
  }
}
