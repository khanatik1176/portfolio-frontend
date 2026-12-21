"use client";

import { ArrowDown, ArrowUp, ChevronRight, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import {
  isInline,
  KIND_KEYS,
  KINDS,
  newItem,
  newSection,
  type CvContent,
  type CvItem,
  type CvSection,
  type SectionKind,
} from "@/lib/cv";
import { Button, Field, IconButton, inputClass } from "../ui";
import { PhotoField } from "./PhotoField";

/** Field labels per kind; sections not listed use the defaults. */
const LABELS: Partial<
  Record<SectionKind, { title: string; subtitle: string; noun: string }>
> = {
  experience: { title: "Job title", subtitle: "Company", noun: "job" },
  projects: { title: "Project name", subtitle: "Role or client", noun: "project" },
  education: { title: "Degree", subtitle: "School", noun: "degree" },
  publications: { title: "Title", subtitle: "Published in", noun: "publication" },
  awards: { title: "Award", subtitle: "Given by", noun: "award" },
  certifications: { title: "Certificate", subtitle: "Issued by", noun: "certificate" },
  skills: { title: "Group", subtitle: "", noun: "skill group" },
  languages: { title: "Language", subtitle: "", noun: "language" },
};
const DEFAULT_LABELS = { title: "Title", subtitle: "Subtitle", noun: "entry" };

const moved = <T,>(list: T[], index: number, delta: number) => {
  const next = [...list];
  const [x] = next.splice(index, 1);
  next.splice(index + delta, 0, x);
  return next;
};

/** Edits the words of a CV: contact details, summary and every section. */
export function ContentEditor({
  content,
  showsPhoto,
  onChange,
}: {
  content: CvContent;
  /** Whether the current design has a place for the photo. */
  showsPhoto: boolean;
  onChange: (content: CvContent) => void;
}) {
  const set = (patch: Partial<CvContent>) => onChange({ ...content, ...patch });
  const setSection = (id: string, patch: Partial<CvSection>) =>
    set({
      sections: content.sections.map((s) =>
        s.id === id ? { ...s, ...patch } : s,
      ),
    });
  // One of each standard section is enough; custom ones can repeat.
  const addable = KIND_KEYS.filter(
    (k): k is SectionKind =>
      k !== "summary" &&
      (k === "custom" || !content.sections.some((s) => s.kind === k)),
  );

  const text = (
    key: "name" | "title" | "email" | "phone" | "location",
    label: string,
    placeholder: string,
  ) => (
    <Field label={label}>
      <input
        value={content[key]}
        placeholder={placeholder}
        onChange={(e) => set({ [key]: e.target.value })}
        className={inputClass}
      />
    </Field>
  );

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <PhotoField
        photo={content.photo}
        crop={content.photoCrop}
        shown={showsPhoto}
        onChange={set}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        {text("name", "Full name", "Jane Doe")}
        {text("title", "Job title", "Software Engineer")}
        {text("email", "Email", "you@example.com")}
        {text("phone", "Phone", "+880 1XXX XXXXXX")}
        {text("location", "Location", "Dhaka, Bangladesh")}
        <Field label="Links" hint="One address per line.">
          <textarea
            rows={2}
            value={content.links}
            placeholder="https://linkedin.com/in/…"
            onChange={(e) => set({ links: e.target.value })}
            className={inputClass}
          />
        </Field>
        <Field label="Summary" className="sm:col-span-2">
          <textarea
            rows={4}
            value={content.summary}
            placeholder="Two or three sentences about what you do best."
            onChange={(e) => set({ summary: e.target.value })}
            className={inputClass}
          />
        </Field>
      </div>

      <div className="grid gap-3">
        {content.sections.map((section) => (
          <SectionBlock
            key={section.id}
            section={section}
            onChange={(patch) => setSection(section.id, patch)}
            onRemove={() =>
              set({
                sections: content.sections.filter((s) => s.id !== section.id),
              })
            }
          />
        ))}
      </div>

      <label className="flex flex-wrap items-center gap-3 text-sm">
        <span className="font-medium text-foreground/85">Add a section</span>
        <select
          value=""
          onChange={(e) =>
            set({
              sections: [
                ...content.sections,
                newSection(e.target.value as SectionKind),
              ],
            })
          }
          className={`${inputClass} w-auto`}
        >
          <option value="" disabled className="bg-popover">
            Choose…
          </option>
          {addable.map((k) => (
            <option key={k} value={k} className="bg-popover">
              {KINDS[k]}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

function SectionBlock({
  section,
  onChange,
  onRemove,
}: {
  section: CvSection;
  onChange: (patch: Partial<CvSection>) => void;
  onRemove: () => void;
}) {
  const labels = LABELS[section.kind] ?? DEFAULT_LABELS;
  const name = section.title || KINDS[section.kind];
  const setItem = (id: string, patch: Partial<CvItem>) =>
    onChange({
      items: section.items.map((i) => (i.id === id ? { ...i, ...patch } : i)),
    });

  return (
    <details className="group/section rounded-xl border border-border bg-background/40">
      <summary className="flex list-none items-center gap-2 px-4 py-3 select-none">
        <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-open/section:rotate-90" />
        <span className="flex-1 truncate text-sm font-semibold">{name}</span>
        <span className="text-xs text-muted-foreground">
          {section.items.length}
        </span>
      </summary>
      <div className="grid gap-3 border-t border-border p-4">
        <div className="flex items-end gap-2">
          <Field label="Heading" className="flex-1">
            <input
              value={section.title}
              placeholder={
                section.kind === "custom"
                  ? "e.g. Volunteering"
                  : KINDS[section.kind]
              }
              onChange={(e) => onChange({ title: e.target.value })}
              className={inputClass}
            />
          </Field>
          <IconButton
            label={`Remove ${name} section`}
            tone="danger"
            className="mb-0.5"
            onClick={onRemove}
          >
            <Trash2 />
          </IconButton>
        </div>
        {section.items.map((item, i) => (
          <ItemBlock
            key={item.id}
            item={item}
            labels={labels}
            inline={isInline(section.kind)}
            first={i === 0}
            last={i === section.items.length - 1}
            onChange={(patch) => setItem(item.id, patch)}
            onMove={(delta) =>
              onChange({ items: moved(section.items, i, delta) })
            }
            onRemove={() =>
              onChange({
                items: section.items.filter((x) => x.id !== item.id),
              })
            }
          />
        ))}
        <Button
          variant="secondary"
          size="sm"
          className="w-fit"
          onClick={() => onChange({ items: [...section.items, newItem()] })}
        >
          <Plus /> Add {labels.noun}
        </Button>
      </div>
    </details>
  );
}

function ItemBlock({
  item,
  labels,
  inline,
  first,
  last,
  onChange,
  onMove,
  onRemove,
}: {
  item: CvItem;
  labels: { title: string; subtitle: string; noun: string };
  /** Skills and languages only have a label and a list. */
  inline: boolean;
  first: boolean;
  last: boolean;
  onChange: (patch: Partial<CvItem>) => void;
  onMove: (delta: number) => void;
  onRemove: () => void;
}) {
  // New entries start open, ready to fill in.
  const [startOpen] = useState(!item.title);
  const text = (
    key: Exclude<keyof CvItem, "id" | "text">,
    label: string,
    placeholder = "",
    className?: string,
  ) => (
    <Field label={label} className={className}>
      <input
        value={item[key]}
        placeholder={placeholder}
        onChange={(e) => onChange({ [key]: e.target.value })}
        className={inputClass}
      />
    </Field>
  );
  const name = item.title || `New ${labels.noun}`;

  return (
    <details
      open={startOpen}
      className="group/item rounded-lg border border-border bg-card/60"
    >
      <summary className="flex list-none items-center gap-1 py-1.5 pr-2 pl-3 select-none">
        <ChevronRight className="mr-1 size-3.5 shrink-0 text-muted-foreground transition-transform group-open/item:rotate-90" />
        <span className="min-w-0 flex-1 truncate text-sm">{name}</span>
        {/* Buttons inside a summary would also open it. */}
        <span className="flex" onClick={(e) => e.preventDefault()}>
          <IconButton
            label={`Move ${name} up`}
            disabled={first}
            onClick={() => onMove(-1)}
          >
            <ArrowUp />
          </IconButton>
          <IconButton
            label={`Move ${name} down`}
            disabled={last}
            onClick={() => onMove(1)}
          >
            <ArrowDown />
          </IconButton>
          <IconButton
            label={`Remove ${name}`}
            tone="danger"
            onClick={onRemove}
          >
            <Trash2 />
          </IconButton>
        </span>
      </summary>
      <div className="grid gap-3 border-t border-border p-3 sm:grid-cols-2">
        {inline ? (
          <>
            {text("title", labels.title)}
            {text2(item, onChange)}
          </>
        ) : (
          <>
            {text("title", labels.title)}
            {text("subtitle", labels.subtitle)}
            {text("start", "Start", "Oct 2025")}
            {text("end", "End", "Present")}
            {text("location", "Location")}
            {text("link", "Link", "https://…")}
            <Field
              label="Details"
              className="sm:col-span-2"
              hint="Start a line with - to make it a bullet point."
            >
              <textarea
                rows={5}
                value={item.text}
                onChange={(e) => onChange({ text: e.target.value })}
                className={inputClass}
              />
            </Field>
          </>
        )}
      </div>
    </details>
  );
}

/** The comma-separated list of a skill group, or the level of a language. */
const text2 = (item: CvItem, onChange: (patch: Partial<CvItem>) => void) => (
  <Field label="Details" hint="Separate with commas.">
    <input
      value={item.text}
      onChange={(e) => onChange({ text: e.target.value })}
      className={inputClass}
    />
  </Field>
);
