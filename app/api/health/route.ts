import { NextResponse } from "next/server";
import { storageDescription } from "@/lib/server/store";
import { llmConfigured } from "@/lib/intake/client";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    ok: true,
    storage: storageDescription(),
    intakeConfigured: llmConfigured(),
    emailConfigured: Boolean(process.env.RESEND_API_KEY),
    time: new Date().toISOString(),
  });
}
