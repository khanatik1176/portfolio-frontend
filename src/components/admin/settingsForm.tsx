"use client";

import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useState } from "react";
import { api, json } from "@/lib/api";
import { shrinkPhoto } from "@/lib/image";
import type { SiteSettings } from "@/lib/types";
import { useFeedback } from "./feedback";
import { SETTINGS_CHANGED } from "./meta";
import { Button, Kbd } from "./ui";

// Cleared, these are stored as null; the other text fields keep an empty string.
const NULLABLE = new Set<keyof SiteSettings>([
  "avatarUrl",
  "resumeUrl",
  "email",
  "location",
]);

const UPLOADS = {
  avatarUrl: { path: "/settings/avatar", maxMb: 25, done: "New photo is live" },
  resumeUrl: { path: "/settings/resume", maxMb: 10, done: "New CV is live" },
} as const;

/** JSON with sorted keys: the database returns objects with their keys reordered. */
const stable = (value: unknown) =>
  JSON.stringify(value, (_, v) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(
          Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1)),
        )
      : v,
  );

/**
 * Loads the site settings and saves only `keys`, so the profile and settings
 * pages never overwrite each other. `keys` must be a module-level constant.
 */
export function useSettingsForm(
  keys: readonly (keyof SiteSettings)[],
  savedMessage: string,
) {
  const { toast } = useFeedback();
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [saved, setSaved] = useState<SiteSettings | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api<SiteSettings>("/settings").then(
      (s) => {
        setSettings(s);
        setSaved(s);
      },
      (e) => setError(e.message),
    );
  }, []);

  const dirty = !!settings && stable(settings) !== stable(saved);

  const save = useCallback(async () => {
    if (!settings) return false;
    setSaving(true);
    setError(null);
    const body = Object.fromEntries(
      keys.map((key) => {
        if (key === "socials")
          return [key, settings.socials.filter((s) => s.url.trim())];
        return [key, NULLABLE.has(key) ? settings[key] || null : settings[key]];
      }),
    );
    try {
      const next = await api<SiteSettings>("/settings", {
        method: "PATCH",
        body: json(body),
      });
      setSettings(next);
      setSaved(next);
      window.dispatchEvent(new Event(SETTINGS_CHANGED));
      toast(savedMessage);
      return true;
    } catch (e) {
      setError((e as Error).message);
      toast("Couldn't save your changes", "error");
      return false;
    } finally {
      setSaving(false);
    }
  }, [settings, keys, savedMessage, toast]);

  // ⌘S / Ctrl+S saves.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (dirty && !saving) void save();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dirty, saving, save]);

  const set = <K extends keyof SiteSettings>(key: K, value: SiteSettings[K]) =>
    setSettings((s) => (s ? { ...s, [key]: value } : s));
  const discard = () => setSettings(saved);

  /** Stores one field right away, leaving other unsaved edits alone; the form then shows `draft`. */
  async function storeNow<K extends keyof SiteSettings>(
    key: K,
    stored: SiteSettings[K],
    draft: SiteSettings[K],
  ) {
    try {
      const next = await api<SiteSettings>("/settings", {
        method: "PATCH",
        body: json({ [key]: stored }),
      });
      setSaved(next);
      setSettings((s) =>
        s ? { ...s, updatedAt: next.updatedAt, [key]: draft } : s,
      );
      return true;
    } catch (e) {
      toast((e as Error).message, "error");
      return false;
    }
  }

  /** Uploads the photo or CV and puts it live right away, leaving other unsaved edits alone. */
  async function upload(key: keyof typeof UPLOADS, file: File) {
    const { path, maxMb, done } = UPLOADS[key];
    if (file.size > maxMb * 1024 * 1024) {
      toast(`That file is too big. The limit is ${maxMb} MB.`, "error");
      return;
    }
    let body: Blob = file;
    if (key === "avatarUrl") {
      try {
        body = await shrinkPhoto(file);
      } catch {
        toast("That picture couldn't be opened. Try a JPG or PNG.", "error");
        return;
      }
    }
    const form = new FormData();
    form.append("file", body, file.name);
    try {
      const next = await api<SiteSettings>(path, {
        method: "POST",
        body: form,
      });
      setSaved(next);
      setSettings((s) =>
        s ? { ...s, updatedAt: next.updatedAt, [key]: next[key] } : s,
      );
      window.dispatchEvent(new Event(SETTINGS_CHANGED));
      toast(done);
    } catch (e) {
      toast((e as Error).message, "error");
    }
  }

  return {
    settings,
    saved,
    upload,
    set,
    dirty,
    saving,
    error,
    save,
    discard,
    storeNow,
  };
}

/** Slides up while there are unsaved changes. */
export function SaveBar({
  dirty,
  saving,
  onSave,
  onDiscard,
}: {
  dirty: boolean;
  saving: boolean;
  onSave: () => void;
  onDiscard: () => void;
}) {
  return (
    <AnimatePresence>
      {dirty && (
        <motion.div
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 80, opacity: 0 }}
          transition={{ type: "spring", stiffness: 400, damping: 34 }}
          className="fixed inset-x-4 bottom-4 z-30 mx-auto flex max-w-xl items-center gap-3 rounded-xl border border-border bg-popover/95 p-2 pl-4 shadow-xl backdrop-blur-xl lg:left-64"
        >
          <span className="size-2 shrink-0 rounded-full bg-primary" />
          <p className="flex-1 text-sm">Unsaved changes</p>
          <Button variant="ghost" onClick={onDiscard} disabled={saving}>
            Discard
          </Button>
          <Button onClick={onSave} disabled={saving}>
            {saving ? "Saving…" : "Save"}
            {!saving && (
              <span className="hidden opacity-70 sm:inline">
                <Kbd>⌘S</Kbd>
              </span>
            )}
          </Button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
