"use client";

// Sends requests to our own API routes, adding the access code if there is one.

import { clearAccessCode, getAccessCode } from "./storage";

export async function apiPost(path: string, body: unknown): Promise<Response> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  const code = getAccessCode();
  if (code) headers["x-access-code"] = code;

  const res = await fetch(path, { method: "POST", headers, body: JSON.stringify(body) });

  // The code is missing or has been changed: forget it so the code screen shows again.
  if (res.status === 401) clearAccessCode();
  return res;
}
