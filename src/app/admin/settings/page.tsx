"use client";

import type { ReactNode } from "react";
import { PalettePicker } from "@/components/admin/PalettePicker";
import { PasswordForm } from "@/components/admin/PasswordForm";
import { SaveBar, useSettingsForm } from "@/components/admin/settingsForm";
import {
  Card,
  CardHeader,
  ErrorText,
  Field,
  inputClass,
  PageHeader,
  Skeleton,
  Switch,
} from "@/components/admin/ui";
import { COLOR_KEYS, type Colors, type Palette } from "@/lib/theme";
import type { Json, SeoSettings } from "@/lib/types";

const KEYS = ["siteName", "seo", "theme"] as const;

/** Drops empty values so the site falls back to its defaults. */
const compact = (o: object) =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v));

/** Site-wide settings: name, search and sharing, colors and the admin password. Personal details live in Profile. */
export default function SettingsPage() {
  const {
    settings,
    saved,
    set,
    dirty,
    saving,
    error,
    save,
    discard,
    storeNow,
  } = useSettingsForm(KEYS, "Settings saved, live on the site");

  if (!settings) {
    return error ? (
      <ErrorText error={error} />
    ) : (
      <div className="mx-auto grid max-w-[110rem] gap-6 xl:grid-cols-2">
        <Skeleton className="h-10 w-60 xl:col-span-2" />
        <Skeleton className="h-96" />
        <Skeleton className="h-96" />
      </div>
    );
  }

  const seo = settings.seo as SeoSettings;
  const setSeo = (patch: SeoSettings) =>
    set("seo", compact({ ...seo, ...patch }));
  /** Stores the palette list now, but leaves the colors in use for the Save bar. */
  const savePalettes = (list: Palette[], select?: Colors) => {
    const withList = (colors: Json | Colors): Json => ({
      ...Object.fromEntries(
        Object.entries(colors).filter(([k]) =>
          (COLOR_KEYS as readonly string[]).includes(k),
        ),
      ),
      ...(list.length ? { saved: list } : {}),
      // The media library's picture choices live beside the colors.
      ...(saved?.theme.images ? { images: saved.theme.images } : {}),
    });
    return storeNow(
      "theme",
      withList(saved?.theme ?? {}),
      withList(select ?? settings.theme),
    );
  };
  const siteHost = typeof window === "undefined" ? "" : window.location.host;

  return (
    <div className="mx-auto max-w-[110rem] pb-24">
      <PageHeader
        title="Site settings"
        description="How the website itself looks, gets found and stays secure."
      />
      {error && (
        <div className="mt-4">
          <ErrorText error={error} />
        </div>
      )}

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
        <div className="grid grid-cols-[minmax(0,1fr)] grid-rows-[auto_1fr] gap-6">
          <Panel title="General" description="The name of the website.">
            <Field
              label="Site name"
              className="sm:col-span-2"
              hint="Shown in the browser tab when no page title is set, and in link previews."
            >
              <input
                value={settings.siteName}
                placeholder="Jane Doe Portfolio"
                onChange={(e) => set("siteName", e.target.value)}
                className={inputClass}
              />
            </Field>
          </Panel>
          <Panel
            title="Search engines"
            description="How the site appears on Google and other search engines."
          >
            <Field
              label="Page title"
              className="sm:col-span-2"
              hint={<CharCount value={seo.title ?? ""} max={60} />}
            >
              <input
                value={seo.title ?? ""}
                placeholder={settings.siteName || "Jane Doe · Software Engineer"}
                onChange={(e) => setSeo({ title: e.target.value })}
                className={inputClass}
              />
            </Field>
            <Field
              label="Description"
              className="sm:col-span-2"
              hint={<CharCount value={seo.description ?? ""} max={160} />}
            >
              <textarea
                rows={3}
                value={seo.description ?? ""}
                placeholder={
                  settings.headline ||
                  "One or two sentences about you and your work."
                }
                onChange={(e) => setSeo({ description: e.target.value })}
                className={inputClass}
              />
            </Field>
            <div className="flex items-center justify-between gap-4 rounded-lg border border-border px-3 py-2.5 sm:col-span-2">
              <div>
                <p className="text-sm font-medium">Show in search results</p>
                <p className="text-xs text-muted-foreground">
                  Off asks search engines not to list the site. Anyone with the
                  link can still open it.
                </p>
              </div>
              <Switch
                label="Show in search results"
                checked={!seo.noindex}
                onChange={(on) => setSeo({ noindex: !on })}
              />
            </div>
            <div className="rounded-lg border border-border bg-background/60 p-4 sm:col-span-2">
              <p className="mb-2 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                Search preview
              </p>
              <p className="truncate text-xs text-muted-foreground">{siteHost}</p>
              <p className="mt-0.5 truncate text-lg text-[oklch(0.75_0.12_260)]">
                {seo.title || settings.siteName || "Your page title"}
              </p>
              <p className="line-clamp-2 text-sm text-muted-foreground">
                {seo.description ||
                  settings.headline ||
                  "Your description appears here."}
              </p>
            </div>
          </Panel>
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)] grid-rows-[auto_1fr] gap-6">
          <Panel
            title="Link sharing"
            description="The picture shown when your site is shared on LinkedIn, Facebook or WhatsApp."
          >
            <Field
              label="Share image URL"
              className="sm:col-span-2"
              hint="Starts with https://. 1200 × 630 pixels works best."
            >
              <input
                type="url"
                value={seo.ogImage ?? ""}
                placeholder="https://…/share.png"
                onChange={(e) => setSeo({ ogImage: e.target.value })}
                className={inputClass}
              />
            </Field>
            <div className="rounded-lg border border-border bg-background/60 p-4 sm:col-span-2">
              <p className="mb-3 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                Link preview
              </p>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                {seo.ogImage ? (
                  // eslint-disable-next-line @next/next/no-img-element -- arbitrary admin-provided URL
                  <img
                    src={seo.ogImage}
                    alt="Share image preview"
                    className="aspect-[1200/630] w-full rounded-lg border border-border object-cover sm:w-52"
                  />
                ) : (
                  <span className="grid aspect-[1200/630] w-full shrink-0 place-items-center rounded-lg border border-dashed border-border text-xs text-muted-foreground sm:w-52">
                    No image yet
                  </span>
                )}
                <div className="min-w-0">
                  <p className="truncate text-xs text-muted-foreground">
                    {siteHost}
                  </p>
                  <p className="mt-0.5 line-clamp-2 text-sm font-semibold">
                    {seo.title || settings.siteName || "Your page title"}
                  </p>
                  <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                    {seo.description ||
                      settings.headline ||
                      "Your description appears here."}
                  </p>
                </div>
              </div>
            </div>
          </Panel>
          <Panel
            title="Security"
            description="Change the password for this admin panel. It saves separately from the rest of the page."
          >
            <PasswordForm />
          </Panel>
        </div>
        <Panel
          className="xl:col-span-2"
          title="Colors"
          description="Pick a palette or create your own. It colors the public site and this admin panel once you press Save."
        >
          <PalettePicker
            theme={settings.theme}
            onChange={(theme) => set("theme", theme)}
            onSaveList={savePalettes}
          />
        </Panel>
      </div>

      <SaveBar
        dirty={dirty}
        saving={saving}
        onSave={save}
        onDiscard={discard}
      />
    </div>
  );
}

/** One settings card: heading on top, fields below in up to two columns. */
function Panel({
  title,
  description,
  className,
  children,
}: {
  title: string;
  description: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Card className={className}>
      <CardHeader title={title} description={description} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 p-5 sm:grid-cols-2">
        {children}
      </div>
    </Card>
  );
}

/** "42 / 60" that turns red past the recommended length. */
function CharCount({ value, max }: { value: string; max: number }) {
  return (
    <span className={value.length > max ? "text-destructive" : undefined}>
      {value.length} / {max} characters
      {value.length > max && " (search engines may cut it off)"}
    </span>
  );
}
