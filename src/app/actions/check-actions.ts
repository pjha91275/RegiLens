"use server";

import { z } from "zod";
import { saveCheckBatch } from "@/lib/history-store";
import { parseIdentifierBatch, type BatchCheckResult } from "@/lib/parser";

const CheckInputSchema = z.object({
  input: z.string().max(350_000, "Input is too large (max ~350 KB)."),
  persist: z.boolean().optional().default(true),
});

export interface CheckActionResponse {
  ok: boolean;
  error?: string;
  data?: BatchCheckResult;
}

export async function checkIdentifiersAction(
  rawInput: string,
  options?: { persist?: boolean }
): Promise<CheckActionResponse> {
  const parsed = CheckInputSchema.safeParse({
    input: rawInput,
    persist: options?.persist ?? true,
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid input provided.",
    };
  }

  const trimmed = parsed.data.input.trim();
  if (!trimmed) {
    return {
      ok: false,
      error: "Paste at least one CIN or LLPIN to check.",
    };
  }

  const batch = parseIdentifierBatch(parsed.data.input);

  if (batch.summary.totalLines === 0) {
    return {
      ok: false,
      error: "No identifiers found. Paste one CIN or LLPIN per line.",
    };
  }

  if (parsed.data.persist) {
    const saved = await saveCheckBatch(parsed.data.input, batch);
    if (saved.persisted && saved.id) {
      batch.id = saved.id;
      batch.persisted = true;
    } else {
      batch.persisted = false;
    }
  }

  return { ok: true, data: batch };
}
