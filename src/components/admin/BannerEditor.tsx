"use client";

import { useEffect, useRef, useState } from "react";
import { clsx } from "clsx";
import { BannerPicture } from "@/components/fx/BannerPicture";
import { JokerCard } from "@/components/fx/JokerCard";
import { drawThumbnails } from "@/components/fx/painter";
import { LOOK_GROUPS, type Banner, type Effect } from "@/lib/images";
import type { SiteSettings } from "@/lib/types";
import { Button, Field } from "./ui";

const PLACES = [
  { key: "banner", label: "Full banner", hint: "Across the top of the page" },
  { key: "card", label: "Inside the card", hint: "Framed in the Joker card" },
] as const;

const choice = (on: boolean) =>
  clsx(
    "rounded-lg border text-left transition-colors",
    on
      ? "border-primary bg-primary/10"
      : "border-border hover:border-primary/50",
  );

/** Live preview of the hero picture with its place, look and framing. Nothing changes on the site until saved. */
export function BannerEditor({
  banner,
  settings,
  busy,
  onSave,
  onRemove,
}: {
  banner: Banner;
  settings: SiteSettings;
  busy: boolean;
  onSave: (banner: Banner) => void;
  onRemove: () => void;
}) {
  const [draft, setDraft] = useState(banner);
  const [thumbs, setThumbs] = useState<Partial<Record<Effect, string>>>({});
  const root = useRef<HTMLDivElement>(null);
  const opened = useRef(banner);
  const dirty = JSON.stringify(draft) !== JSON.stringify(banner);

  useEffect(() => {
    const stop = new AbortController();
    drawThumbnails(opened.current, root.current!, stop.signal, (effect, src) =>
      setThumbs((all) => ({ ...all, [effect]: src })),
    ).catch(() => {}); // the names alone are still usable
    return () => stop.abort();
  }, []);

  const slider = (
    key: keyof Banner["crop"],
    label: string,
    min: number,
    max: number,
    step: number,
  ) => (
    <Field label={label}>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={draft.crop[key]}
        onChange={(e) => {
          const value = Number(e.target.value);
          setDraft((d) => ({ ...d, crop: { ...d.crop, [key]: value } }));
        }}
        className="w-full accent-primary"
      />
    </Field>
  );

  const picture = <BannerPicture banner={draft} alt="Hero picture preview" />;

  return (
    <div
      ref={root}
      className="grid grid-cols-[minmax(0,1fr)] gap-6 p-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]"
    >
      <div className="flex flex-col gap-5 self-start xl:sticky xl:top-20">
        {draft.place === "card" ? (
          <div className="overflow-hidden rounded-xl border border-border bg-muted/40 px-4 py-14">
            <JokerCard
              name={settings.ownerName || settings.siteName}
              role={settings.headline}
              avatarUrl={null}
              picture={picture}
              chips={[]}
            />
          </div>
        ) : (
          // About the shape of the banner on a laptop screen.
          <div className="relative aspect-[21/20] max-h-[34rem] w-full overflow-hidden rounded-xl border border-border bg-muted">
            {picture}
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-3">
          {slider("zoom", "Zoom", 1, 4, 0.05)}
          {slider("x", "Left to right", 0, 100, 1)}
          {slider("y", "Up and down", 0, 100, 1)}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button disabled={!dirty || busy} onClick={() => onSave(draft)}>
            {dirty ? "Save to site" : "Saved"}
          </Button>
          <Button variant="ghost" disabled={busy} onClick={onRemove}>
            Back to profile photo
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-5">
        <div>
          <p className="mb-2 text-sm font-medium text-foreground/85">
            Where it shows
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {PLACES.map(({ key, label, hint }) => (
              <button
                key={key}
                type="button"
                aria-pressed={draft.place === key}
                onClick={() => setDraft((d) => ({ ...d, place: key }))}
                className={clsx("px-3 py-2.5", choice(draft.place === key))}
              >
                <span className="block text-sm font-medium">{label}</span>
                <span className="block text-xs text-muted-foreground">
                  {hint}
                </span>
              </button>
            ))}
          </div>
        </div>
        {Object.entries(LOOK_GROUPS).map(([group, looks]) => (
          <div key={group}>
            <p className="mb-2 text-sm font-medium text-foreground/85">
              {group}
            </p>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(7rem,1fr))] gap-2">
              {(Object.entries(looks) as [Effect, string][]).map(
                ([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={draft.effect === key}
                    onClick={() => setDraft((d) => ({ ...d, effect: key }))}
                    className={clsx(
                      "overflow-hidden",
                      choice(draft.effect === key),
                    )}
                  >
                    <span className="block aspect-[4/3] bg-muted">
                      {thumbs[key] && (
                        // eslint-disable-next-line @next/next/no-img-element -- drawn in the browser
                        <img
                          src={thumbs[key]}
                          alt=""
                          className="h-full w-full object-cover object-top"
                        />
                      )}
                    </span>
                    <span className="block truncate px-2 py-1.5 text-xs font-medium">
                      {label}
                    </span>
                  </button>
                ),
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
