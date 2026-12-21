"use client";

import { Loader2, Lock, ShieldUser } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { FAILS_COOKIE, MAX_PIN_FAILS } from "@/lib/adminPin";

const subscribeNoop = () => () => {};

const isLocked = () => {
  const match = document.cookie.match(new RegExp(`(?:^|; )${FAILS_COOKIE}=(\\d+)`));
  return Number(match?.[1] ?? 0) >= MAX_PIN_FAILS;
};

/** Top-bar admin icon: asks for the PIN, then opens the login page. Three wrong PINs disable it. */
export function AdminAccess() {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const locked = useSyncExternalStore(subscribeNoop, isLocked, () => false);
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setChecking(true);
    setError(null);
    const res = await fetch("/api/admin-pin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin }),
    }).catch(() => null);
    const body = await res?.json().catch(() => null);
    setChecking(false);
    setPin("");

    if (res?.ok) {
      dialog.current?.close();
      router.push("/admin/login");
    } else if (body?.remaining === 0) {
      dialog.current?.close();
    } else if (body?.remaining) {
      setError(`Wrong PIN. ${body.remaining} ${body.remaining === 1 ? "try" : "tries"} left.`);
    } else {
      setError(body?.message ?? "Couldn't check the PIN. Please try again.");
    }
  }

  const label = locked ? "Admin access disabled" : "Admin";
  return (
    <>
      <button
        type="button"
        disabled={locked}
        onClick={() => dialog.current?.showModal()}
        aria-label={label}
        title={label}
        className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
      >
        {locked ? <Lock className="h-4 w-4" aria-hidden /> : <ShieldUser className="h-4 w-4" aria-hidden />}
      </button>

      <dialog
        ref={dialog}
        aria-labelledby="admin-pin-title"
        onClose={() => {
          setPin("");
          setError(null);
        }}
        onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
        className="m-auto w-[min(22rem,calc(100vw-2rem))] rounded-2xl border bg-popover text-foreground shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm"
      >
        <form onSubmit={submit} className="grid gap-4 p-6">
          <h2 id="admin-pin-title" className="font-display text-lg font-bold">
            Enter admin PIN
          </h2>
          <input
            autoFocus
            required
            type="password"
            inputMode="numeric"
            autoComplete="off"
            maxLength={12}
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            aria-label="PIN"
            className="w-full rounded-lg border bg-background px-3.5 py-2.5 text-center font-mono text-lg tracking-[0.5em] outline-none focus:border-primary"
          />
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              className="h-9 rounded-lg border px-4 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={checking || !pin}
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-50"
            >
              {checking && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
              Continue
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
