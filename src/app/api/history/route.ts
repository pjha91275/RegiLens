import { NextRequest, NextResponse } from "next/server";
import { listRecentChecks } from "@/lib/history-store";

export async function GET(request: NextRequest) {
  const limitParam = request.nextUrl.searchParams.get("limit");
  const limit = Math.min(50, Math.max(1, Number(limitParam) || 15));
  const data = await listRecentChecks(limit);
  return NextResponse.json({ ok: true, ...data });
}
