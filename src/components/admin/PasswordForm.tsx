"use client";

import { Mail } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { api, json } from "@/lib/api";
import { useFeedback } from "./feedback";
import { Button, ErrorText, Field, inputClass } from "./ui";

const MIN_LENGTH = 8;
const EMPTY = { code: "", next: "", repeat: "" };

/** Changes the admin login password, confirmed with a code sent by email. */
export function PasswordForm() {
  const { toast } = useFeedback();
  const [step, setStep] = useState<"start" | "code">("start");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [wait, setWait] = useState(0);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"send" | "save" | null>(null);

  useEffect(() => {
    if (!wait) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  async function sendCode() {
    setBusy("send");
    setError(null);
    try {
      const res = await api<{ sentTo: string; resendIn: number }>(
        "/auth/password/code",
        { method: "POST" },
      );
      setSentTo(res.sentTo);
      setWait(res.resendIn);
      setForm((f) => ({ ...f, code: "" }));
      setStep("code");
      toast("Code sent. Check your email");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (form.next !== form.repeat) {
      setError("The new passwords don't match.");
      return;
    }
    setBusy("save");
    setError(null);
    try {
      await api("/auth/password", {
        method: "PATCH",
        body: json({ code: form.code, newPassword: form.next }),
      });
      reset();
      toast("Password changed");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
    }
  }

  function reset() {
    setForm(EMPTY);
    setSentTo(null);
    setError(null);
    setStep("start");
  }

  if (step === "start")
    return (
      <div className="grid gap-3 sm:col-span-2">
        <p className="text-sm text-muted-foreground">
          We&apos;ll email you a 6-digit code. You don&apos;t need your current
          password.
        </p>
        <ErrorText error={error} />
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="secondary"
            onClick={sendCode}
            disabled={!!busy || wait > 0}
          >
            <Mail />
            {busy
              ? "Sending…"
              : wait
                ? `Email me a code (${wait}s)`
                : "Email me a code"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setError(null);
              setStep("code");
            }}
            disabled={!!busy}
          >
            I already have a code
          </Button>
        </div>
      </div>
    );

  const password = (key: "next" | "repeat", label: string, hint?: string) => (
    <Field label={label} hint={hint}>
      <input
        required
        type="password"
        autoComplete="new-password"
        minLength={MIN_LENGTH}
        maxLength={72}
        value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        className={inputClass}
      />
    </Field>
  );

  return (
    <form onSubmit={submit} className="grid gap-4 sm:col-span-2 sm:grid-cols-2">
      <Field
        label="Code from the email"
        hint={
          sentTo
            ? `Sent to ${sentTo}. It works for 10 minutes; check spam if you don't see it.`
            : "Codes work for 10 minutes. Use the newest one."
        }
        className="sm:col-span-2"
      >
        <input
          required
          autoFocus
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="\d{6}"
          title="The 6 digits from the email"
          placeholder="000000"
          value={form.code}
          onChange={(e) =>
            setForm({
              ...form,
              code: e.target.value.replace(/\D/g, "").slice(0, 6),
            })
          }
          className={`${inputClass} font-mono tracking-[0.4em]`}
        />
      </Field>
      {password("next", "New password", `At least ${MIN_LENGTH} characters.`)}
      {password("repeat", "Repeat new password")}
      <div className="grid gap-3 sm:col-span-2">
        <ErrorText error={error} />
        <div className="flex flex-wrap gap-2">
          <Button type="submit" variant="secondary" disabled={!!busy}>
            {busy === "save" ? "Changing…" : "Change password"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={sendCode}
            disabled={!!busy || wait > 0}
          >
            {busy === "send"
              ? "Sending…"
              : wait
                ? `Send a new code (${wait}s)`
                : "Send a new code"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={reset}
            disabled={!!busy}
          >
            Cancel
          </Button>
        </div>
      </div>
    </form>
  );
}
