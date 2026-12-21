"use client";

import {
  Check,
  Download,
  FileText,
  ImagePlus,
  Images,
  Trash2,
} from "lucide-react";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { clsx } from "clsx";
import { BannerEditor } from "@/components/admin/BannerEditor";
import { useFeedback } from "@/components/admin/feedback";
import { SETTINGS_CHANGED, timeAgo } from "@/components/admin/meta";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  ErrorText,
  IconButton,
  PageHeader,
  Skeleton,
} from "@/components/admin/ui";
import { UploadButton } from "@/components/admin/UploadButton";
import { api, json } from "@/lib/api";
import { shrinkPhoto } from "@/lib/image";
import {
  cvPhotoOf,
  NEW_BANNER,
  readImages,
  type Banner,
  type MediaFile,
  type MediaLibrary,
  type SiteImages,
} from "@/lib/images";
import type { SiteSettings } from "@/lib/types";

/** Files that ship with the site rather than being uploaded; they can be used but not deleted. */
const BUNDLED: MediaLibrary = {
  photos: [
    {
      url: "/images/profile.jpg",
      name: "Original photo",
      size: 0,
      uploadedAt: "",
    },
  ],
  cvs: [
    {
      url: "/cv/khanatikfaisal-cv.pdf",
      name: "Original CV",
      size: 0,
      uploadedAt: "",
    },
  ],
};

const MAX_CV_MB = 10;

const fileSize = (bytes: number) =>
  bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

const details = (f: MediaFile) =>
  f.uploadedAt
    ? `${fileSize(f.size)} · ${timeAgo(f.uploadedAt)}`
    : "Came with the site";

/** Every uploaded picture and CV, and which of them the site, admin and CVs use. */
export default function MediaPage() {
  const { toast, confirm } = useFeedback();
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [library, setLibrary] = useState<MediaLibrary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(
    () =>
      api<MediaLibrary>("/media").then(setLibrary, (e) => {
        setError(e.message);
        setLibrary({ photos: [], cvs: [] });
      }),
    [],
  );
  useEffect(() => {
    void load();
    api<SiteSettings>("/settings").then(setSettings, (e) =>
      setError(e.message),
    );
  }, [load]);

  /** Saves a choice; `patch` gets the latest settings, so other pages' changes aren't undone. */
  async function choose(
    patch: (now: SiteSettings) => Partial<SiteSettings>,
    done: string,
  ) {
    setBusy(true);
    try {
      const now = await api<SiteSettings>("/settings");
      setSettings(
        await api<SiteSettings>("/settings", {
          method: "PATCH",
          body: json(patch(now)),
        }),
      );
      window.dispatchEvent(new Event(SETTINGS_CHANGED));
      toast(done);
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }
  const chooseImages = (patch: Partial<SiteImages>, done: string) =>
    choose(
      ({ theme }) => ({
        theme: { ...theme, images: { ...readImages(theme), ...patch } },
      }),
      done,
    );

  async function upload(kind: "photos" | "cvs", file: File) {
    if (kind === "cvs" && file.size > MAX_CV_MB * 1024 * 1024) {
      toast(`That file is too big. The limit is ${MAX_CV_MB} MB.`, "error");
      return;
    }
    let body: Blob = file;
    if (kind === "photos") {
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
      const added = await api<MediaFile>(`/media/${kind}`, {
        method: "POST",
        body: form,
      });
      setLibrary((l) => l && { ...l, [kind]: [added, ...l[kind]] });
      toast(
        kind === "photos"
          ? "Picture added. Choose where to show it."
          : "CV added. Choose “Use on site” to publish it.",
      );
    } catch (e) {
      toast((e as Error).message, "error");
    }
  }

  async function remove(file: MediaFile) {
    if (
      !(await confirm({
        title: "Delete this file?",
        description: "Links to it will stop working. This can't be undone.",
        confirmLabel: "Delete",
        danger: true,
      }))
    )
      return;
    try {
      await api("/media", { method: "DELETE", body: json({ url: file.url }) });
      const keep = (f: MediaFile) => f.url !== file.url;
      setLibrary(
        (l) => l && { photos: l.photos.filter(keep), cvs: l.cvs.filter(keep) },
      );
      toast("File deleted");
    } catch (e) {
      toast((e as Error).message, "error");
    }
  }

  if (!settings || !library)
    return error && !settings ? (
      <ErrorText error={error} />
    ) : (
      <div className="mx-auto grid max-w-[110rem] gap-6">
        <Skeleton className="h-10 w-60" />
        <Skeleton className="h-80" />
        <Skeleton className="h-80" />
      </div>
    );

  const { banner } = readImages(settings.theme);
  const photos = [...library.photos, ...BUNDLED.photos];
  const cvs = [...library.cvs, ...BUNDLED.cvs];
  const saveBanner = (next: Banner | null, done: string) =>
    chooseImages({ banner: next }, done);

  return (
    <div className="mx-auto max-w-[110rem] pb-10">
      <PageHeader
        title="Media library"
        description="All your pictures and CVs. Choose where each one is used."
      />
      {error && (
        <div className="mt-4">
          <ErrorText error={error} />
        </div>
      )}

      <Card className="mt-6">
        <CardHeader
          title="Hero picture"
          description="Animated on your landing page, as a full banner or inside the card."
        />
        {banner ? (
          <BannerEditor
            key={JSON.stringify(banner)}
            banner={banner}
            settings={settings}
            busy={busy}
            onSave={(b) => saveBanner(b, "Hero picture updated on the site")}
            onRemove={() =>
              saveBanner(null, "Your profile photo is back in the card")
            }
          />
        ) : (
          <EmptyState
            icon={<Images />}
            title="No hero picture yet"
            description="Choose “Hero picture” on a picture below. Until then, the card shows your profile photo."
          />
        )}
      </Card>

      <Card className="mt-6">
        <CardHeader
          title="Pictures"
          description="JPG, PNG or WebP. Large ones are shrunk for you."
        >
          <UploadButton
            accept="image/*"
            icon={<ImagePlus />}
            onFile={(f) => upload("photos", f)}
          >
            Upload picture
          </UploadButton>
        </CardHeader>
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,13rem),1fr))] gap-4 p-5">
          {photos.map((f) => {
            const uses = [
              {
                label: "Hero picture",
                on: banner?.url === f.url,
                pick: () =>
                  saveBanner(
                    { ...(banner ?? NEW_BANNER), url: f.url },
                    "This is now your hero picture",
                  ),
              },
              {
                label: "Profile photo",
                on: settings.avatarUrl === f.url,
                pick: () =>
                  choose(() => ({ avatarUrl: f.url }), "Profile photo changed"),
              },
              {
                label: "CV photo",
                on: cvPhotoOf(settings) === f.url,
                pick: () =>
                  chooseImages(
                    { cvPhoto: f.url },
                    "New CVs will use this photo",
                  ),
              },
            ];
            const used = uses.some((u) => u.on);
            return (
              <li
                key={f.url}
                className={clsx(
                  "flex flex-col overflow-hidden rounded-xl border bg-background/40",
                  used ? "border-primary/60" : "border-border",
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- uploaded file */}
                <img
                  src={f.url}
                  alt={f.name || "Uploaded picture"}
                  loading="lazy"
                  className="aspect-square w-full bg-muted object-cover object-top"
                />
                <div className="flex flex-1 flex-col gap-3 p-3">
                  <FileName
                    file={f}
                    onDelete={used ? undefined : remove}
                    fallback="Picture"
                  />
                  <div className="mt-auto grid gap-1">
                    {uses.map((u) => (
                      <button
                        key={u.label}
                        type="button"
                        aria-pressed={u.on}
                        disabled={busy || u.on}
                        onClick={u.pick}
                        className={clsx(
                          "flex h-8 items-center justify-between rounded-lg border px-2.5 text-xs font-medium transition-colors",
                          u.on
                            ? "border-primary/50 bg-primary/10 text-primary"
                            : "border-border text-muted-foreground hover:border-primary/50 hover:text-foreground disabled:opacity-50",
                        )}
                      >
                        {u.label}
                        {u.on && <Check className="size-3.5" aria-hidden />}
                      </button>
                    ))}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </Card>

      <Card className="mt-6">
        <CardHeader
          title="CVs"
          description={`PDF, up to ${MAX_CV_MB} MB. The one in use is what visitors download.`}
        >
          <UploadButton
            accept="application/pdf,.pdf"
            onFile={(f) => upload("cvs", f)}
          >
            Upload CV
          </UploadButton>
        </CardHeader>
        <ul className="divide-y divide-border px-5">
          {cvs.map((f) => {
            const on = settings.resumeUrl === f.url;
            return (
              <li
                key={f.url}
                className="flex flex-wrap items-center gap-3 py-3"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-border bg-muted text-primary">
                  <FileText className="size-4" />
                </span>
                <div className="min-w-0 flex-1 basis-40">
                  <FileName file={f} fallback="CV" />
                </div>
                <div className="flex items-center gap-1">
                  {on ? (
                    <Badge tone="success">On your site</Badge>
                  ) : (
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={busy}
                      onClick={() =>
                        choose(
                          () => ({ resumeUrl: f.url }),
                          "This CV is now on your site",
                        )
                      }
                    >
                      Use on site
                    </Button>
                  )}
                  <a
                    href={f.url}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Download ${f.name || "CV"}`}
                    title="Download"
                    className="inline-grid size-8 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    <Download className="size-4" />
                  </a>
                  {!on && f.uploadedAt && (
                    <IconButton
                      label={`Delete ${f.name || "CV"}`}
                      tone="danger"
                      onClick={() => remove(f)}
                    >
                      <Trash2 />
                    </IconButton>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </Card>
    </div>
  );
}

function FileName({
  file,
  fallback,
  onDelete,
}: {
  file: MediaFile;
  /** Shown for files uploaded before names were kept. */
  fallback: ReactNode;
  onDelete?: (file: MediaFile) => void;
}) {
  return (
    <div className="flex items-start gap-1">
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium" title={file.name}>
          {file.name || fallback}
        </p>
        <p className="text-xs text-muted-foreground">{details(file)}</p>
      </div>
      {onDelete && file.uploadedAt && (
        <IconButton
          label={`Delete ${file.name || "picture"}`}
          tone="danger"
          className="-mt-1 -mr-1"
          onClick={() => onDelete(file)}
        >
          <Trash2 />
        </IconButton>
      )}
    </div>
  );
}
