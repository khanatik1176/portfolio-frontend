import { NextResponse, type NextRequest } from "next/server";
import { createPass, gateConfigured, PASS_COOKIE, PASS_MAX_AGE, pinMatches } from "@/lib/adminGate";
import { FAILS_COOKIE, MAX_PIN_FAILS } from "@/lib/adminPin";

const LOCK_MAX_AGE = 24 * 60 * 60; // 24 hours
const secure = process.env.NODE_ENV === "production";

/** Checks the admin PIN. A right one hands out the pass that proxy.ts asks for. */
export async function POST(request: NextRequest) {
  if (!gateConfigured()) {
    return NextResponse.json({ message: "Admin PIN is not set up on the server" }, { status: 503 });
  }

  const fails = Number(request.cookies.get(FAILS_COOKIE)?.value) || 0;
  if (fails >= MAX_PIN_FAILS) {
    return NextResponse.json({ message: "Admin access is disabled", remaining: 0 }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  if (typeof body?.pin === "string" && pinMatches(body.pin)) {
    const res = NextResponse.json({ ok: true });
    res.cookies.set(PASS_COOKIE, createPass(), {
      httpOnly: true,
      sameSite: "lax",
      secure,
      path: "/",
      maxAge: PASS_MAX_AGE,
    });
    res.cookies.delete(FAILS_COOKIE);
    return res;
  }

  const remaining = MAX_PIN_FAILS - fails - 1;
  const res = NextResponse.json({ message: "Wrong PIN", remaining }, { status: 401 });
  // Readable by the page, so the icon can show itself as disabled.
  res.cookies.set(FAILS_COOKIE, String(fails + 1), {
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: LOCK_MAX_AGE,
  });
  if (remaining === 0) res.cookies.delete(PASS_COOKIE);
  return res;
}
