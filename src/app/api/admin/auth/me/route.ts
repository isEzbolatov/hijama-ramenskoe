import { NextResponse } from "next/server";
import { DomainError } from "@/lib/errors";
import { requireMasterSession } from "@/server/auth";
import { prisma } from "@/server/db";
import { mapErrorToResponse } from "@/server/http";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { masterId } = await requireMasterSession();
    const master = await prisma.master.findUnique({
      where: { id: masterId },
      select: {
        id: true,
        slug: true,
        displayName: true,
        city: true,
        timezone: true,
        adminLogin: true
      }
    });
    if (!master) throw new DomainError("UNAUTHORIZED", 401, "Сессия недействительна");
    return NextResponse.json(master, { status: 200 });
  } catch (err) {
    return mapErrorToResponse(err);
  }
}
