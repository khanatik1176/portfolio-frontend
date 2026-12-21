"use client";

import { Sparkles, Undo2 } from "lucide-react";
import { useState } from "react";
import { api, json } from "@/lib/api";
import { Button, ErrorText, Field, inputClass } from "./ui";

/** What the AI suggests for a project; empty when it couldn't tell. */
export interface ProjectText {
  title: string;
  subtitle: string;
  description: string;
  highlights: string[];
  tags: string[];
}

/** Turns a rough explanation of a project into its public text. It fills the form; saving stays with the owner. */
export function ProjectWriter({
  known,
  onWritten,
}: {
  /** What the form already holds, so the text fits it. */
  known: { title: string; subtitle: string | null; tags: string[] };
  /** Fills the form and returns a function that puts the old text back. */
  onWritten: (text: ProjectText) => () => void;
}) {
  const [about, setAbout] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [undo, setUndo] = useState<(() => void) | null>(null);

  async function write() {
    setBusy(true);
    setError(null);
    try {
      const text = await api<ProjectText>("/sections/items/draft", {
        method: "POST",
        body: json({
          about: about.trim(),
          title: known.title.trim() || undefined,
          subtitle: known.subtitle?.trim() || undefined,
          tags: known.tags,
        }),
      });
      const back = onWritten(text);
      setUndo(() => back);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-3 rounded-lg border border-primary/40 bg-primary/5 p-3">
      <Field
        label="Write it with AI"
        hint="Mention what it does, who it's for, what you built and the tech. Rough words are fine."
      >
        <textarea
          rows={4}
          maxLength={3000}
          value={about}
          disabled={busy}
          onChange={(e) => setAbout(e.target.value)}
          placeholder="e.g. An app for our sales team to track visits. I built the mobile app in React Native and the API in NestJS…"
          className={`${inputClass} h-auto resize-y py-2`}
        />
      </Field>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="secondary"
          disabled={busy || !about.trim()}
          onClick={write}
        >
          <Sparkles />
          {busy ? "Writing…" : undo ? "Write again" : "Write project"}
        </Button>
        {undo && !busy && (
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              undo();
              setUndo(null);
            }}
          >
            <Undo2 /> Undo
          </Button>
        )}
      </div>
      {undo && !busy && !error && (
        <p role="status" className="text-xs text-muted-foreground">
          Filled in below. Check the facts, then save.
        </p>
      )}
      <ErrorText error={error} />
    </div>
  );
}
