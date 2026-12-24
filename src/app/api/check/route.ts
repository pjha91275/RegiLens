import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { saveCheckBatch } from "@/lib/history-store";
import { parseIdentifierBatch } from "@/lib/parser";

const RequestSchema = z.object({
  input: z.string().max(350_000).optional(),
  identifiers: z.array(z.string()).max(5000).optional(),
  persist: z.boolean().optional().default(true),
});

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const parsed = RequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid payload." },
      { status: 400 }
    );
  }

  const rawText =
    parsed.data.input !== undefined
      ? parsed.data.input
      : parsed.data.identifiers?.join("\n") ?? "";

  if (!rawText.trim()) {
    return NextResponse.json(
      {
        ok: false,
        error: 'Provide either "input" (newline-separated string) or "identifiers" (string array).',
      },
      { status: 400 }
    );
  }

  const batch = parseIdentifierBatch(rawText);

  if (parsed.data.persist) {
    const saved = await saveCheckBatch(rawText, batch);
    if (saved.persisted && saved.id) {
      batch.id = saved.id;
      batch.persisted = true;
    } else {
      batch.persisted = false;
    }
  }

  return NextResponse.json({ ok: true, data: batch });
}
