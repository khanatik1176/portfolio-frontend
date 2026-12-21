import { NextResponse, type NextRequest } from "next/server";
import { PASS_COOKIE, passIsValid } from "@/lib/adminGate";

/** Admin pages, including the login, open only after the PIN; typing the URL leads home. */
export function proxy(request: NextRequest) {
  if (passIsValid(request.cookies.get(PASS_COOKIE)?.value)) return NextResponse.next();
  return NextResponse.redirect(new URL("/", request.url));
}

export const config = { matcher: "/admin/:path*" };
