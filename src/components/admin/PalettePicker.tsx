"use client";

import { Check, Pencil, Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { clsx } from "clsx";
import {
  COLOR_KEYS,
  colorsOf,
  FOUNDING,
  isFounding,
  PALETTES,
  savedPalettes,
  themeStyle,
  type Colors,
  type Palette,
} from "@/lib/theme";
import type { Json } from "@/lib/types";
import { useFeedback } from "./feedback";
import { Button, Field, IconButton, inputClass } from "./ui";

const PICKERS: { key: keyof Colors; label: string; hint: string }[] = [
  { key: "primary", label: "Main color", hint: "Buttons, highlights and links" },
  { key: "accent", label: "Second color", hint: "Glows and the contact panel" },
  { key: "background", label: "Background tint", hint: "Always kept dark for reading" },
];

const GRID = "grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-3";

const sameColors = (a: Colors, b: Colors) =>
  COLOR_KEYS.every((key) => a[key].toLowerCase() === b[key].toLowerCase());
const sameName = (a: string, b: string) =>
  a.trim().toLowerCase() === b.trim().toLowerCase();

/** `name` of the palette being edited, or null for a new one. */
interface Editing {
  name: string | null;
  start: Palette;
}

/**
 * Chooses the colors of the site and admin: the founding palette, a ready-made
 * one, or the owner's own. Picking one goes through the page's Save bar, while
 * the owner's list of palettes is stored right away through `onSaveList`.
 */
export function PalettePicker({
  theme,
  onChange,
  onSaveList,
}: {
  theme: Json;
  onChange: (theme: Json) => void;
  /** Stores the owner's palettes; `select` also picks those colors in the form. Resolves to whether it worked. */
  onSaveList: (list: Palette[], select?: Colors) => Promise<boolean>;
}) {
  const { toast, confirm } = useFeedback();
  const [editing, setEditing] = useState<Editing | null>(null);
  const [busy, setBusy] = useState(false);
  const founding = isFounding(theme);
  const colors = colorsOf(theme);
  const saved = savedPalettes(theme);
  const isActive = (p: Colors) => !founding && sameColors(p, colors);

  const apply = (next: Colors | null) =>
    onChange({
      ...(saved.length ? { saved } : {}),
      ...(theme.images ? { images: theme.images } : {}),
      ...(next && {
        primary: next.primary,
        accent: next.accent,
        background: next.background,
      }),
    });

  async function savePalette(palette: Palette) {
    const original = editing?.name;
    const list = original
      ? saved.map((p) => (p.name === original ? palette : p))
      : [...saved, palette];
    setBusy(true);
    const ok = await onSaveList(list, palette);
    setBusy(false);
    if (!ok) return;
    setEditing(null);
    toast(`“${palette.name}” saved to your palettes`);
  }

  async function remove(palette: Palette) {
    if (
      !(await confirm({
        title: `Delete “${palette.name}”?`,
        description:
          "It's removed from your palettes. If your site uses it, the colors stay until you pick another.",
        confirmLabel: "Delete",
        danger: true,
      }))
    )
      return;
    setBusy(true);
    const ok = await onSaveList(saved.filter((p) => p.name !== palette.name));
    setBusy(false);
    if (!ok) return;
    if (editing?.name === palette.name) setEditing(null);
    toast(`Deleted “${palette.name}”`);
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 sm:col-span-2">
      <section>
        <Heading>Your palettes</Heading>
        <div className={GRID}>
          {saved.map((p) => (
            <div key={p.name}>
              <PaletteCard
                palette={p}
                active={isActive(p)}
                onPick={() => apply(p)}
              />
              <div className="mt-1 flex justify-end gap-1">
                <IconButton
                  label={`Edit ${p.name}`}
                  disabled={busy}
                  onClick={() => setEditing({ name: p.name, start: p })}
                >
                  <Pencil />
                </IconButton>
                <IconButton
                  label={`Delete ${p.name}`}
                  tone="danger"
                  disabled={busy}
                  onClick={() => remove(p)}
                >
                  <Trash2 />
                </IconButton>
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              setEditing({ name: null, start: { name: "", ...colors } })
            }
            className="grid h-[5.75rem] place-content-center justify-items-center gap-1.5 rounded-lg border border-dashed border-border p-2 text-sm font-medium text-muted-foreground transition-colors hover:border-primary/60 hover:text-foreground"
          >
            <Plus className="size-5" aria-hidden />
            Create palette
          </button>
        </div>
      </section>

      {editing && (
        <PaletteForm
          key={editing.name ?? "new"}
          start={editing.start}
          isNew={editing.name === null}
          busy={busy}
          takenNames={[FOUNDING, ...PALETTES, ...saved]
            .map((p) => p.name)
            .filter((n) => n !== editing.name)}
          onSave={savePalette}
          onCancel={() => setEditing(null)}
        />
      )}

      <section>
        <Heading>Ready-made palettes</Heading>
        <div className={GRID}>
          <PaletteCard
            palette={FOUNDING}
            active={founding}
            onPick={() => apply(null)}
            tag="Founding"
          />
          {PALETTES.map((p) => (
            <PaletteCard
              key={p.name}
              palette={p}
              active={isActive(p)}
              onPick={() => apply(p)}
            />
          ))}
        </div>
      </section>

      {!editing && <Preview theme={theme} />}
    </div>
  );
}

function Heading({ children }: { children: ReactNode }) {
  return (
    <h3 className="mb-2.5 text-sm font-medium text-foreground/85">
      {children}
    </h3>
  );
}

function PaletteCard({
  palette,
  active,
  onPick,
  tag,
}: {
  palette: Palette;
  active: boolean;
  onPick: () => void;
  tag?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onPick}
      className={clsx(
        "grid w-full grid-cols-[minmax(0,1fr)] gap-2 rounded-lg border p-2 text-left transition-colors",
        active
          ? "border-primary bg-primary/5"
          : "border-border hover:bg-muted/50",
      )}
    >
      <span className="flex h-12 overflow-hidden rounded-md" aria-hidden>
        <span className="flex-[2]" style={{ background: palette.background }} />
        <span className="flex-1" style={{ background: palette.accent }} />
        <span className="flex-1" style={{ background: palette.primary }} />
      </span>
      <span className="flex min-h-5 items-center gap-1.5 text-sm">
        <span className="truncate font-medium">{palette.name}</span>
        {tag && (
          <span className="rounded-md border border-border px-1.5 text-[11px] text-muted-foreground">
            {tag}
          </span>
        )}
        {active && (
          <Check className="ml-auto size-4 shrink-0 text-primary" aria-hidden />
        )}
      </span>
    </button>
  );
}

/** Names and colors one of the owner's palettes, with a live preview beside it. */
function PaletteForm({
  start,
  isNew,
  busy,
  takenNames,
  onSave,
  onCancel,
}: {
  start: Palette;
  isNew: boolean;
  busy: boolean;
  takenNames: string[];
  onSave: (palette: Palette) => void;
  onCancel: () => void;
}) {
  const [draft, setDraft] = useState(start);
  const name = draft.name.trim();
  const taken = takenNames.some((n) => sameName(n, name));

  function submit(e: FormEvent) {
    e.preventDefault();
    if (name && !taken && !busy) onSave({ ...draft, name });
  }

  return (
    <form
      onSubmit={submit}
      className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 rounded-xl border border-primary/40 bg-background/40 p-4 sm:p-5 xl:grid-cols-2"
    >
      <div className="grid gap-5">
        <h3 className="font-semibold">
          {isNew ? "Create a palette" : `Edit “${start.name}”`}
        </h3>
        <Field
          label="Palette name"
          hint={
            taken ? (
              <span className="text-destructive">
                That name is already used.
              </span>
            ) : undefined
          }
        >
          <input
            autoFocus
            required
            value={draft.name}
            maxLength={30}
            placeholder="e.g. My evening look"
            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            className={inputClass}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-3">
          {PICKERS.map(({ key, label, hint }) => (
            <Field key={key} label={label} hint={hint}>
              <span className="flex items-center gap-2.5">
                <input
                  type="color"
                  value={draft[key]}
                  onChange={(e) =>
                    setDraft({ ...draft, [key]: e.target.value })
                  }
                  className="h-9 w-14 cursor-pointer rounded-lg border border-border bg-background/70 p-1"
                />
                <span className="font-mono text-xs text-muted-foreground">
                  {draft[key]}
                </span>
              </span>
            </Field>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={!name || taken || busy}>
            {busy ? "Saving…" : "Save palette"}
          </Button>
          <Button type="button" variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
        </div>
      </div>
      <Preview theme={{ ...draft }} />
    </form>
  );
}

/** A small sample painted with the same variables the site gets. */
function Preview({ theme }: { theme: Json }) {
  return (
    <div
      style={themeStyle(theme)}
      className="theme-root rounded-xl border border-border bg-background p-5 text-foreground"
    >
      <p className="font-mono text-xs tracking-[0.2em] text-primary uppercase">
        Preview
      </p>
      <p className="text-joker mt-2 w-fit font-display text-2xl font-bold">
        Your portfolio
      </p>
      <p className="mt-1 text-sm text-muted-foreground">
        This is how text reads on your site and in this panel.
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
        <span className="rounded-full bg-primary px-4 py-1.5 font-semibold text-primary-foreground">
          Button
        </span>
        <span className="rounded-full bg-secondary px-4 py-1.5 text-secondary-foreground">
          Second color
        </span>
        <span className="rounded-lg border border-border bg-card px-4 py-1.5">
          Card
        </span>
      </div>
    </div>
  );
}
