"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import {
  FONTS,
  KINDS,
  PAPERS,
  type CvDesign,
  type Font,
  type Kind,
} from "@/lib/cv";
import { Field, IconButton, inputClass, Segmented, Switch } from "../ui";

const HEADINGS: Record<CvDesign["heading"], string> = {
  line: "Underline",
  above: "Line above",
  bar: "Side bar",
  shade: "Shaded",
  plain: "Plain",
};

/** Controls for every layout choice; all of them keep the CV ATS-friendly. */
export function DesignEditor({
  design,
  onChange,
}: {
  design: CvDesign;
  onChange: (design: CvDesign) => void;
}) {
  const set = (patch: Partial<CvDesign>) => onChange({ ...design, ...patch });

  const slider = (
    key: "size" | "lineHeight" | "margin" | "spacing" | "photoSize",
    label: string,
    min: number,
    max: number,
    step: number,
    show: (v: number) => string,
  ) => (
    <Field label={label} hint={show(design[key])}>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={design[key]}
        onChange={(e) => set({ [key]: Number(e.target.value) })}
        className="w-full accent-primary"
      />
    </Field>
  );

  const choice = <
    K extends "paper" | "header" | "dates" | "lead" | "photo" | "photoShape",
  >(
    key: K,
    label: string,
    options: { value: CvDesign[K]; label: string }[],
  ) => (
    <div className="grid content-start justify-items-start gap-1.5 text-sm">
      <span className="font-medium text-foreground/85">{label}</span>
      <Segmented
        value={design[key] as string}
        onChange={(value) => set({ [key]: value })}
        options={options as { value: string; label: string }[]}
      />
    </div>
  );

  const move = (index: number, delta: number) => {
    const order = [...design.order];
    const [kind] = order.splice(index, 1);
    order.splice(index + delta, 0, kind);
    set({ order });
  };
  const toggle = (kind: Kind, show: boolean) =>
    set({
      hidden: show
        ? design.hidden.filter((k) => k !== kind)
        : [...design.hidden, kind],
    });

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Font">
          <select
            value={design.font}
            onChange={(e) => set({ font: e.target.value as Font })}
            className={inputClass}
          >
            {Object.keys(FONTS).map((f) => (
              <option key={f} className="bg-popover">
                {f}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Heading color" hint="Dark colors read best on paper.">
          <span className="flex items-center gap-2.5">
            <input
              type="color"
              value={design.color}
              onChange={(e) => set({ color: e.target.value })}
              className="h-9 w-14 cursor-pointer rounded-lg border border-border bg-background/70 p-1"
            />
            <span className="font-mono text-xs text-muted-foreground">
              {design.color}
            </span>
          </span>
        </Field>
        {slider("size", "Text size", 9, 13, 0.5, (v) => `${v} pt`)}
        {slider("lineHeight", "Line height", 1.1, 1.7, 0.05, (v) =>
          v.toFixed(2),
        )}
        {slider("margin", "Page margin", 10, 28, 1, (v) => `${v} mm`)}
        {slider(
          "spacing",
          "Section spacing",
          0.5,
          1.6,
          0.05,
          (v) => `${Math.round(v * 100)}%`,
        )}
        {choice("photo", "Photo", [
          { value: "none", label: "None" },
          { value: "left", label: "Left" },
          { value: "right", label: "Right" },
          { value: "top", label: "Above" },
        ])}
        {design.photo !== "none" &&
          choice("photoShape", "Photo shape", [
            { value: "circle", label: "Circle" },
            { value: "rounded", label: "Rounded" },
            { value: "square", label: "Square" },
            { value: "passport", label: "Passport" },
          ])}
        {design.photo !== "none" &&
          slider("photoSize", "Photo size", 18, 45, 1, (v) => `${v} mm`)}
        {choice("header", "Name and contact", [
          { value: "left", label: "Left" },
          { value: "center", label: "Center" },
        ])}
        <Field label="Heading style">
          <select
            value={design.heading}
            onChange={(e) =>
              set({ heading: e.target.value as CvDesign["heading"] })
            }
            className={inputClass}
          >
            {Object.entries(HEADINGS).map(([value, label]) => (
              <option key={value} value={value} className="bg-popover">
                {label}
              </option>
            ))}
          </select>
        </Field>
        {choice("lead", "Jobs and degrees start with", [
          { value: "title", label: "Job title" },
          { value: "company", label: "Company" },
        ])}
        {choice("dates", "Dates", [
          { value: "inline", label: "Beside company" },
          { value: "right", label: "On the right" },
        ])}
        {choice(
          "paper",
          "Paper",
          (["a4", "letter"] as const).map((value) => ({
            value,
            label: PAPERS[value].label,
          })),
        )}
        <div className="flex items-center justify-between gap-4 rounded-lg border border-border px-3 py-2.5 text-sm sm:col-span-2">
          <span>Colored banner behind your name</span>
          <Switch
            label="Colored banner behind your name"
            checked={design.band}
            onChange={(band) => set({ band })}
          />
        </div>
        <div className="flex items-center gap-4 rounded-lg border border-border px-3 py-2.5 text-sm sm:col-span-2">
          <span className="flex-1">Colored line at the top of each page</span>
          {design.stripe && (
            <input
              type="color"
              aria-label="Line color"
              value={design.stripeColor}
              onChange={(e) => set({ stripeColor: e.target.value })}
              className="h-7 w-10 cursor-pointer rounded-md border border-border bg-background/70 p-0.5"
            />
          )}
          <Switch
            label="Colored line at the top of each page"
            checked={design.stripe}
            onChange={(stripe) => set({ stripe })}
          />
        </div>
        <div className="flex items-center justify-between gap-4 rounded-lg border border-border px-3 py-2.5 text-sm sm:col-span-2">
          <span>Headings in capital letters</span>
          <Switch
            label="Headings in capital letters"
            checked={design.uppercase}
            onChange={(uppercase) => set({ uppercase })}
          />
        </div>
      </div>

      <div>
        <p className="text-sm font-medium text-foreground/85">Section order</p>
        <p className="mt-0.5 mb-2.5 text-xs text-muted-foreground">
          Sections you haven&apos;t filled in are left out automatically.
        </p>
        <ul className="divide-y divide-border rounded-lg border border-border">
          {design.order.map((kind, i) => {
            const shown = !design.hidden.includes(kind);
            return (
              <li key={kind} className="flex items-center gap-1 px-3 py-1.5">
                <span
                  className={`flex-1 text-sm ${shown ? "" : "text-muted-foreground line-through"}`}
                >
                  {kind === "custom" ? "Custom sections" : KINDS[kind]}
                </span>
                <IconButton
                  label={`Move ${KINDS[kind]} up`}
                  disabled={i === 0}
                  onClick={() => move(i, -1)}
                >
                  <ArrowUp />
                </IconButton>
                <IconButton
                  label={`Move ${KINDS[kind]} down`}
                  disabled={i === design.order.length - 1}
                  onClick={() => move(i, 1)}
                >
                  <ArrowDown />
                </IconButton>
                <Switch
                  label={`Show ${KINDS[kind]}`}
                  checked={shown}
                  onChange={(on) => toggle(kind, on)}
                />
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
