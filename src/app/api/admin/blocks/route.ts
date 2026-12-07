import { NextResponse } from "next/server";
import { createMasterBlock, listMasterBlocks } from "@/server/admin-management";
import { requireMasterSession } from "@/server/auth";
import { mapErrorToResponse, parseJsonBody } from "@/server/http";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { masterId } = await requireMasterSession();
    const blocks = await listMasterBlocks(masterId);
    return NextResponse.json({ blocks }, { status: 200 });
  } catch (err) {
    return mapErrorToResponse(err);
  }
}

export async function POST(req: Request) {
  try {
    const { masterId } = await requireMasterSession();
    const rawInput = await parseJsonBody(req);
    const block = await createMasterBlock(masterId, rawInput);
    return NextResponse.json(block, { status: 201 });
  } catch (err) {
    return mapErrorToResponse(err);
  }
}
