// GET  /api/access  -> { required: boolean }  (does this site need a code?)
// POST /api/access  { code } -> { ok: boolean } (is this code right?)

import { NextResponse } from "next/server";
import { accessRequired, isValidCode } from "@/lib/access";
import { isRecord } from "@/lib/validate";

export async function GET() {
  return NextResponse.json({ required: accessRequired() });
}

export async function POST(req: Request) {
  const body: unknown = await req.json().catch(() => null);
  const code = isRecord(body) && typeof body.code === "string" ? body.code.slice(0, 200) : "";
  const ok = isValidCode(code);
  if (!ok) await new Promise((r) => setTimeout(r, 700)); // slow down guessing
  return NextResponse.json({ ok }, { status: ok ? 200 : 401 });
}
