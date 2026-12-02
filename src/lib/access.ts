// SERVER ONLY: the access code that protects the live site.
//
// If ACCESS_CODE is set (on the hosted site), every AI request must include it
// in the "x-access-code" header, so strangers can't spend the API credit.
// If it isn't set (running on your own computer), nothing is locked.

import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";

export const ACCESS_HEADER = "x-access-code";

export const accessRequired = () => Boolean(process.env.ACCESS_CODE);

/**
 * Compares codes in constant time (hashing first so lengths match), so an
 * attacker can't guess the code from how long the check takes.
 */
export function isValidCode(code: string | null | undefined): boolean {
  const expected = process.env.ACCESS_CODE;
  if (!expected) return true;
  if (!code) return false;
  const a = createHash("sha256").update(code.trim()).digest();
  const b = createHash("sha256").update(expected.trim()).digest();
  return timingSafeEqual(a, b);
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Returns an error response if the request lacks a valid access code,
 * or null if it may continue. Wrong codes are slowed down to deter guessing.
 */
export async function requireAccess(req: Request): Promise<Response | null> {
  if (isValidCode(req.headers.get(ACCESS_HEADER))) return null;
  await sleep(700);
  return NextResponse.json(
    { error: "This site needs an access code.", needsCode: true },
    { status: 401 },
  );
}
