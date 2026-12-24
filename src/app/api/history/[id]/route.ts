import { NextRequest, NextResponse } from "next/server";
import { deleteCheckById, getCheckById } from "@/lib/history-store";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const doc = await getCheckById(id);
  if (!doc) {
    return NextResponse.json(
      { ok: false, error: "Saved check not found or database is not connected." },
      { status: 404 }
    );
  }
  return NextResponse.json({ ok: true, data: doc });
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const deleted = await deleteCheckById(id);
  if (!deleted) {
    return NextResponse.json(
      { ok: false, error: "Saved check could not be deleted." },
      { status: 404 }
    );
  }
  return NextResponse.json({ ok: true });
}
