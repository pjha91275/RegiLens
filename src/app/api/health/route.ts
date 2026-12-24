import { NextResponse } from "next/server";
import { getDatabase, isMongoConfigured } from "@/lib/mongodb";

export async function GET() {
  const configured = isMongoConfigured();
  let connected = false;

  if (configured) {
    try {
      const db = await getDatabase();
      if (db) {
        await db.command({ ping: 1 });
        connected = true;
      }
    } catch {
      connected = false;
    }
  }

  return NextResponse.json({
    ok: true,
    service: "RegiLens",
    database: {
      provider: "MongoDB Atlas",
      configured,
      connected,
    },
    timestamp: new Date().toISOString(),
  });
}
