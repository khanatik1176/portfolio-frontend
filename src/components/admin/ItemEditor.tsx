"use client";

import { ChevronRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { api, json } from "@/lib/api";
import { shrinkPhoto } from "@/lib/image";
import type { MediaFile } from "@/lib/images";
import type { SectionItem } from "@/lib/types";
import { useFeedback } from "./feedback";
import { JsonField } from "./JsonField";
import { ProjectWriter, type ProjectText } from "./ProjectWriter";
import { setField, type ItemShape } from "./schema";
import { SitePreview } from "./SitePreview";
import { SchemaForm, TagInput } from "./SchemaForm";
import { Button, Drawer, ErrorText, Field, inputClass, Switch } from "./ui";

export type ItemDraft = Omit<SectionItem, "id" | "sectionId" | "order">;

const EMPTY: ItemDraft = {
  title: "",
  subtitle: null,
  description: null,
  imageUrl: null,
  link: null,
  tags: [],
  startDate: null,
  endDate: null,
  data: {},
  isVisible: true,
};

// Dates are picked by month; stored as the first of that month (UTC).
const toMonth = (d: string | null) => (d ? d.slice(0, 7) : "");
const fromMonth = (m: string) => (m ? `${m}-01T00:00:00.000Z` : null);

/** A complete web address from what was typed, or "" when it isn't one yet. */
function siteUrl(typed: string | null) {
  const text = typed?.trim() ?? "";
  const url = /^https?:\/\//i.test(text) ? text : `https://${text}`;
  return URL.canParse(url) && new URL(url).hostname.includes(".") ? url : "";
}
/** Pictures taken of a site are replaced along with its address; uploaded ones are the owner's choice. */
const isCaptured = (imageUrl: string | null) =>
  !!imageUrl?.includes("/previews/");

/**
 * Drawer that creates (no `item`) or edits a section item. Fields and labels
 * follow the section's layout (`shape`), so a job asks for Role and Company
 * while a paper asks for Venue. Every change is reported through `onDraft` so
 * the live preview shows it before saving. Remount with a new `key` per item.
 */
export function ItemEditor({
  open,
  sectionId,
  item,
  shape,
  onDraft,
  onClose,
  onSaved,
}: {
  open: boolean;
  sectionId: string;
  item?: SectionItem;
  shape: ItemShape;
  onDraft: (draft: ItemDraft) => void;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { toast } = useFeedback();
  const [draft, setDraft] = useState<ItemDraft>(item ?? EMPTY);
  const [ongoing, setOngoing] = useState(!!item?.startDate && !item.endDate);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formRev, setFormRev] = useState(0);
  const [jsonRev, setJsonRev] = useState(0);
  const [shooting, setShooting] = useState(false);
  const [shotError, setShotError] = useState<string | null>(null);
  const shot = useRef<Promise<string | null> | null>(null);
  /** The address the picture was last taken for, or that needs none. */
  const shotOf = useRef(siteUrl(item?.link ?? null));
  const set = (patch: Partial<ItemDraft>) =>
    setDraft((d) => ({ ...d, ...patch }));

  useEffect(() => {
    if (open) onDraft(draft);
  }, [open, draft, onDraft]);

  /** Takes a picture of the live site for the card. Resolves to null when that fails. */
  function capture(link: string) {
    shotOf.current = link;
    setShooting(true);
    setShotError(null);
    const taking = api<{ url: string }>("/sections/items/preview", {
      method: "POST",
      body: json({ url: link }),
    })
      .then(
        ({ url }) => {
          // A newer picture, or the owner's own, has taken over.
          if (shot.current !== taking) return null;
          set({ imageUrl: url });
          return url;
        },
        (e: Error) => {
          if (shot.current === taking) setShotError(e.message);
          return null;
        },
      )
      .finally(() => {
        if (shot.current !== taking) return;
        shot.current = null;
        setShooting(false);
      });
    shot.current = taking;
    return taking;
  }

  /** Drops a picture that is still being taken. */
  function stopCapture() {
    shot.current = null;
    shotOf.current = siteUrl(draft.link);
    setShooting(false);
    setShotError(null);
  }

  /** Completes the address and, when it changed, takes its picture. */
  function finishLink() {
    if (!shape.sitePreview) return;
    const link = siteUrl(draft.link);
    if (link && link !== draft.link) set({ link });
    if (link === shotOf.current) return;
    if (!link && draft.link?.trim()) return; // still being typed
    stopCapture();
    if (draft.imageUrl && !isCaptured(draft.imageUrl)) return;
    set({ imageUrl: null }); // it showed the old address
    if (link) void capture(link);
  }

  async function uploadPicture(file: File) {
    stopCapture();
    try {
      const form = new FormData();
      form.append("file", await shrinkPhoto(file), file.name);
      const { url } = await api<MediaFile>("/media/photos", {
        method: "POST",
        body: form,
      });
      set({ imageUrl: url });
    } catch (e) {
      setShotError((e as Error).message);
    }
  }

  /** Puts AI text in the form, keeping a name and context that were already typed. */
  function fill(text: ProjectText) {
    const before = draft;
    const have = new Set(draft.tags.map((t) => t.toLowerCase()));
    const refresh = () => {
      setFormRev((r) => r + 1);
      setJsonRev((r) => r + 1);
    };
    set({
      title: draft.title.trim() || text.title,
      subtitle: draft.subtitle?.trim() || text.subtitle || null,
      description: text.description,
      tags: [
        ...draft.tags,
        ...text.tags.filter((t) => !have.has(t.toLowerCase())),
      ],
      data: setField(draft.data, "highlights", text.highlights),
    });
    refresh();
    return () => {
      // Only the written fields go back; later edits elsewhere stay.
      set({
        title: before.title,
        subtitle: before.subtitle,
        description: before.description,
        tags: before.tags,
      });
      setDraft((d) => ({
        ...d,
        data: setField(d.data, "highlights", before.data.highlights),
      }));
      refresh();
    };
  }

  async function save() {
    setSaving(true);
    setError(null);
    // `draft` starts as the full record when editing, but the API rejects
    // read-only fields (id, sectionId, timestamps), so send only editable ones.
    // Emptied fields are sent as null, which clears them; a new item just leaves them out.
    const pictured = shotOf.current;
    finishLink();
    const moved = shotOf.current !== pictured;
    const taking = shot.current;
    const picture = await taking;
    const kept = moved && isCaptured(draft.imageUrl) ? null : draft.imageUrl;
    const ready = {
      ...draft,
      link: (shape.sitePreview && siteUrl(draft.link)) || draft.link,
      imageUrl: picture ?? kept,
    };
    const body = Object.fromEntries(
      (Object.keys(EMPTY) as (keyof ItemDraft)[])
        .map((key) => [key, ready[key] === "" ? null : ready[key]] as const)
        .filter(([, v]) => item || v !== null),
    );
    try {
      await api(
        item ? `/sections/items/${item.id}` : `/sections/${sectionId}/items`,
        {
          method: item ? "PATCH" : "POST",
          body: json(body),
        },
      );
      if (taking && !picture)
        toast("Saved, but the website picture couldn't be taken.", "error");
      else toast(item ? `Saved “${draft.title}”` : `Added “${draft.title}”`);
      onSaved();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  const text = (
    key: "title" | "subtitle" | "link",
    label: string,
    placeholder?: string,
  ) => (
    <Field label={label}>
      <input
        type={key === "link" ? "url" : "text"}
        value={draft[key] ?? ""}
        placeholder={placeholder}
        onChange={(e) => set({ [key]: e.target.value })}
        onBlur={key === "link" ? finishLink : undefined}
        className={inputClass}
      />
    </Field>
  );

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={item ? `Edit ${shape.noun}` : `New ${shape.noun}`}
      description="Changes show in the live preview as you type."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save} disabled={!draft.title || saving}>
            {saving
              ? shooting
                ? "Taking a picture…"
                : "Saving…"
              : item
                ? "Save"
                : `Add ${shape.noun}`}
          </Button>
        </>
      }
    >
      <form
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        {shape.writer && <ProjectWriter known={draft} onWritten={fill} />}
        <div className="grid gap-4 sm:grid-cols-2">
          {text("title", shape.title)}
          {shape.subtitle && text("subtitle", shape.subtitle)}
          {shape.link && (
            <div className="sm:col-span-2">
              {text("link", shape.link, "https://…")}
            </div>
          )}
        </div>

        {shape.sitePreview && (
          <SitePreview
            item={draft}
            canCapture={!!siteUrl(draft.link)}
            busy={shooting}
            error={shotError}
            onCapture={() => void capture(siteUrl(draft.link))}
            onUpload={uploadPicture}
            onRemove={() => {
              stopCapture();
              set({ imageUrl: null });
            }}
          />
        )}

        {shape.dates && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={shape.dates.start}>
              <input
                type="month"
                value={toMonth(draft.startDate)}
                onChange={(e) => set({ startDate: fromMonth(e.target.value) })}
                className={inputClass}
              />
            </Field>
            {shape.dates.end && (
              <Field label={shape.dates.end}>
                {ongoing ? (
                  <input disabled value="Present" className={inputClass} />
                ) : (
                  <input
                    type="month"
                    value={toMonth(draft.endDate)}
                    onChange={(e) =>
                      set({ endDate: fromMonth(e.target.value) })
                    }
                    className={inputClass}
                  />
                )}
              </Field>
            )}
            {shape.dates.end && (
              <label className="flex items-center gap-2.5 text-sm sm:col-span-2">
                <Switch
                  label="Still here"
                  checked={ongoing}
                  onChange={(v) => {
                    setOngoing(v);
                    if (v) set({ endDate: null });
                  }}
                />
                {shape.noun === "degree"
                  ? "I'm still studying here"
                  : "I currently work here"}
              </label>
            )}
          </div>
        )}

        {shape.description && (
          <Field label={shape.description}>
            <textarea
              rows={4}
              value={draft.description ?? ""}
              onChange={(e) => set({ description: e.target.value })}
              className={inputClass}
            />
          </Field>
        )}

        {shape.tags && (
          <Field
            label={shape.tags}
            hint="Type and press Enter (or a comma) after each one."
          >
            <TagInput
              value={draft.tags}
              onChange={(tags) => set({ tags })}
              placeholder="e.g. React"
            />
          </Field>
        )}

        {shape.data.length > 0 && (
          <SchemaForm
            key={jsonRev}
            fields={shape.data}
            value={draft.data}
            onChange={(data) => {
              set({ data });
              setFormRev((r) => r + 1);
            }}
          />
        )}

        <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2.5">
          <div>
            <p className="text-sm font-medium">Visible on site</p>
            <p className="text-xs text-muted-foreground">
              Hidden {shape.noun}s stay saved but don&apos;t appear publicly.
            </p>
          </div>
          <Switch
            label="Visible on site"
            checked={draft.isVisible}
            onChange={(isVisible) => set({ isVisible })}
          />
        </div>

        <details className="group rounded-lg border border-border">
          <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2.5 text-sm text-muted-foreground select-none hover:text-foreground">
            <ChevronRight className="size-4 transition-transform group-open:rotate-90" />
            Advanced: extra data as JSON
          </summary>
          <div className="border-t border-border p-3">
            <JsonField
              key={formRev}
              label="Raw extra data"
              hint="For developers. The fields above stay in sync."
              value={draft.data}
              onChange={(data) => {
                set({ data });
                setJsonRev((r) => r + 1);
              }}
              rows={6}
            />
          </div>
        </details>

        <ErrorText error={error} />
        <button type="submit" hidden />
      </form>
    </Drawer>
  );
}
