"use client";

import { RotateCcw, Send, Sparkles } from "lucide-react";
import { useState, type FormEvent } from "react";
import { api, json } from "@/lib/api";
import type { ContactMessage } from "@/lib/types";
import { useFeedback } from "./feedback";
import { Button, ErrorText, inputClass } from "./ui";

/** Answers a contact message by email without leaving the admin, optionally starting from an AI draft. Remount with a new `key` per message. */
export function ReplyBox({ message }: { message: ContactMessage }) {
  const { toast, confirm } = useFeedback();
  const [body, setBody] = useState("");
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);
  const [drafting, setDrafting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function generate() {
    if (
      body.trim() &&
      !(await confirm({
        title: "Replace your reply?",
        description: "The new draft will replace the text in the reply box.",
        confirmLabel: "Replace",
      }))
    )
      return;
    setDrafting(true);
    setError(null);
    try {
      const { draft } = await api<{ draft: string }>(
        `/messages/${message.id}/reply/draft`,
        { method: "POST", body: json({ note: note.trim() || undefined }) },
      );
      setBody(draft);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setDrafting(false);
    }
  }

  async function send(e: FormEvent) {
    e.preventDefault();
    setSending(true);
    setError(null);
    try {
      await api(`/messages/${message.id}/reply`, {
        method: "POST",
        body: json({ body: body.trim() }),
      });
      setBody("");
      setNote("");
      toast(`Reply sent to ${message.email}`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSending(false);
    }
  }

  return (
    <form
      onSubmit={send}
      className="mt-8 grid max-w-2xl gap-3 border-t border-border pt-6"
    >
      <div className="flex flex-wrap gap-2">
        <input
          value={note}
          maxLength={1000}
          disabled={drafting || sending}
          onChange={(e) => setNote(e.target.value)}
          onKeyDown={(e) => {
            // Enter drafts; without this it would submit the form and send the email.
            if (e.key !== "Enter") return;
            e.preventDefault();
            if (!e.nativeEvent.isComposing) void generate();
          }}
          placeholder="Optional: what should the reply say?"
          aria-label="Note for the AI draft"
          className={`${inputClass} min-w-0 flex-1 basis-56`}
        />
        <Button
          type="button"
          variant="secondary"
          onClick={generate}
          disabled={drafting || sending}
        >
          <Sparkles /> {drafting ? "Writing…" : "Generate reply"}
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={() => setNote("")}
          disabled={drafting || sending || !note}
        >
          <RotateCcw /> Reset
        </Button>
      </div>
      <label className="grid gap-2 text-sm">
        <span className="font-medium">Reply to {message.name}</span>
        <textarea
          rows={10}
          maxLength={10000}
          value={body}
          disabled={sending || drafting}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Write your reply…"
          className={`${inputClass} h-auto resize-y py-2`}
        />
      </label>
      <ErrorText error={error} />
      <div>
        <Button type="submit" disabled={sending || drafting || !body.trim()}>
          <Send /> {sending ? "Sending…" : "Send reply"}
        </Button>
      </div>
    </form>
  );
}
