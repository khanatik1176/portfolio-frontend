import { createHash, createHmac, timingSafeEqual } from "node:crypto";

/** Server-only: the PIN step in front of the admin. The real protection is still the password login. */

export const PASS_COOKIE = "admin_pass";
export const PASS_MAX_AGE = 12 * 60 * 60; // 12 hours

const digest = (s: string) => createHash("sha256").update(s).digest();
const same = (a: string, b: string) => timingSafeEqual(digest(a), digest(b));

/** Signed with the PIN too, so changing the PIN cancels passes already given out. */
const sign = (expires: string) =>
  createHmac("sha256", `${process.env.REVALIDATE_SECRET}:${process.env.ADMIN_PIN}`)
    .update(expires)
    .digest("hex");

/** Without both env vars the gate stays shut. */
export const gateConfigured = () =>
  Boolean(process.env.ADMIN_PIN && process.env.REVALIDATE_SECRET);

export const pinMatches = (pin: string) => same(pin, process.env.ADMIN_PIN ?? "");

export function createPass() {
  const expires = String(Date.now() + PASS_MAX_AGE * 1000);
  return `${expires}.${sign(expires)}`;
}

export function passIsValid(pass: string | undefined) {
  if (!pass || !gateConfigured()) return false;
  const [expires, signature] = pass.split(".");
  return Boolean(signature) && same(signature, sign(expires)) && Number(expires) > Date.now();
}
