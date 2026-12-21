"use client";

import {
  Camera,
  FileText,
  Link2,
  Mail,
  MapPin,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { SaveBar, useSettingsForm } from "@/components/admin/settingsForm";
import {
  Badge,
  Button,
  buttonClass,
  Card,
  CardHeader,
  ErrorText,
  Field,
  IconButton,
  inputClass,
  Skeleton,
} from "@/components/admin/ui";
import { UploadButton } from "@/components/admin/UploadButton";
import { SocialIcon } from "@/components/fx/SocialIcon";
import { fmtMonth } from "@/components/sections/types";
import { api } from "@/lib/api";
import type { Portfolio, Section, SiteSettings, SocialLink } from "@/lib/types";

const KEYS = [
  "ownerName",
  "headline",
  "bio",
  "avatarUrl",
  "email",
  "location",
  "resumeUrl",
  "socials",
] as const;

/** The owner's profile: a cover with photo and name, then details that switch to a form when editing. */
export default function ProfilePage() {
  const { settings, set, upload, dirty, saving, error, save, discard } =
    useSettingsForm(KEYS, "Profile saved, live on the site");
  const [editing, setEditing] = useState(false);
  const [sections, setSections] = useState<Section[]>([]);

  // Background from the live site; without it the page just shows the profile.
  useEffect(() => {
    api<Portfolio>("/portfolio").then(
      (p) => setSections(p.sections),
      () => {},
    );
  }, []);

  if (!settings) {
    return error ? (
      <ErrorText error={error} />
    ) : (
      <div className="mx-auto grid max-w-[110rem] gap-6">
        <Skeleton className="h-64" />
        <Skeleton className="h-48" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[110rem] pb-24">
      <Card className="overflow-hidden">
        <div
          aria-hidden
          className="h-32 bg-[linear-gradient(120deg,var(--secondary),var(--accent)_55%,color-mix(in_oklch,var(--primary)_45%,var(--card)))] sm:h-40"
        />
        <div className="px-5 pb-6 sm:px-8">
          <div className="-mt-14 flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-wrap items-end gap-3">
              <Avatar settings={settings} />
              <UploadButton
                accept="image/*"
                icon={<Camera />}
                className="mb-1"
                onFile={(file) => upload("avatarUrl", file)}
              >
                {settings.avatarUrl ? "Change photo" : "Upload photo"}
              </UploadButton>
            </div>
            <Button
              variant="secondary"
              disabled={saving}
              onClick={() => {
                if (editing) discard();
                setEditing(!editing);
              }}
            >
              {!editing && <Pencil />}
              {!editing ? "Edit profile" : dirty ? "Cancel" : "Done"}
            </Button>
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold tracking-tight break-words sm:text-3xl">
            {settings.ownerName || "Your name"}
          </h1>
          <p className="mt-1 text-muted-foreground">
            {settings.headline || "Add a headline that says what you do."}
          </p>
        </div>
      </Card>

      {error && (
        <div className="mt-4">
          <ErrorText error={error} />
        </div>
      )}

      {editing ? (
        <EditForm settings={settings} set={set} upload={upload} />
      ) : (
        <Details settings={settings} sections={sections} upload={upload} />
      )}

      <SaveBar
        dirty={dirty}
        saving={saving}
        onDiscard={discard}
        onSave={async () => {
          if (await save()) setEditing(false);
        }}
      />
    </div>
  );
}

function Avatar({ settings }: { settings: SiteSettings }) {
  const shape = "size-28 shrink-0 rounded-full border-4 border-card";
  return settings.avatarUrl ? (
    // eslint-disable-next-line @next/next/no-img-element -- arbitrary admin-provided URL
    <img
      src={settings.avatarUrl}
      alt="Your photo"
      className={`${shape} bg-muted object-cover`}
    />
  ) : (
    <span
      className={`${shape} grid place-items-center bg-secondary font-display text-4xl font-bold text-secondary-foreground`}
    >
      {(settings.ownerName || "A").slice(0, 1).toUpperCase()}
    </span>
  );
}

type Upload = ReturnType<typeof useSettingsForm>["upload"];

const UploadCv = ({ has, upload }: { has: boolean; upload: Upload }) => (
  <UploadButton
    accept="application/pdf,.pdf"
    onFile={(file) => upload("resumeUrl", file)}
  >
    {has ? "Upload a new CV" : "Upload CV"}
  </UploadButton>
);

function Details({
  settings,
  sections,
  upload,
}: {
  settings: SiteSettings;
  sections: Section[];
  upload: Upload;
}) {
  const filled = (type: Section["type"]) =>
    sections.filter((s) => s.type === type && s.items.length > 0);
  const skills = filled("SKILLS").flatMap((s) => s.items);

  return (
    <div className="mt-6 grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
        <Card>
          <CardHeader title="About" />
          <p className="p-5 text-sm leading-relaxed break-words whitespace-pre-line text-foreground/90">
            {settings.bio || (
              <span className="text-muted-foreground">No bio yet.</span>
            )}
          </p>
        </Card>
        {[
          ...filled("EXPERIENCE"),
          ...filled("PROJECTS"),
          ...filled("EDUCATION"),
        ].map((section) => (
          <Card key={section.id}>
            <CardHeader title={section.title}>
              <EditSections of={section.title} />
            </CardHeader>
            <ol className="divide-y divide-border px-5">
              {section.items.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-4 text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-medium break-words">{item.title}</p>
                    {item.subtitle && (
                      <p className="break-words text-muted-foreground">
                        {item.subtitle}
                      </p>
                    )}
                  </div>
                  {item.startDate && (
                    <p className="text-xs text-muted-foreground">
                      {fmtMonth(item.startDate)} –{" "}
                      {item.endDate ? fmtMonth(item.endDate) : "Present"}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          </Card>
        ))}
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
        <Card>
          <CardHeader title="Contact" />
          <dl className="grid gap-4 p-5 text-sm">
            <Detail icon={<Mail />} label="Public email">
              {settings.email}
            </Detail>
            <Detail icon={<MapPin />} label="Location">
              {settings.location}
            </Detail>
            <Detail icon={<FileText />} label="CV">
              {settings.resumeUrl && (
                <a
                  href={settings.resumeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-primary hover:underline"
                >
                  Open CV
                </a>
              )}
            </Detail>
          </dl>
          <div className="flex flex-wrap items-center gap-3 border-t border-border px-5 py-4">
            <UploadCv has={!!settings.resumeUrl} upload={upload} />
            <span className="text-xs text-muted-foreground">
              PDF, up to 10 MB. Goes live right away.
            </span>
          </div>
        </Card>
        <Card>
          <CardHeader title="Social links" />
          <ul className="grid gap-3 p-5 text-sm">
            {settings.socials.length === 0 && (
              <li className="text-muted-foreground">No links yet.</li>
            )}
            {settings.socials.map((s, i) => (
              <li key={i}>
                <a
                  href={s.url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex min-w-0 items-center gap-2.5 text-muted-foreground hover:text-foreground"
                >
                  <SocialIcon
                    platform={s.platform}
                    className="size-4 shrink-0"
                  />
                  <span className="shrink-0 font-medium text-foreground capitalize">
                    {s.platform || "Link"}
                  </span>
                  <span className="truncate">
                    {s.url.replace(/^https?:\/\/(www\.)?/, "")}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </Card>
        {skills.length > 0 && (
          <Card>
            <CardHeader title="Skills">
              <EditSections of="Skills" />
            </CardHeader>
            <dl className="grid gap-4 p-5 text-sm">
              {skills.map((group) => (
                <div key={group.id}>
                  <dt className="text-xs text-muted-foreground">
                    {group.title}
                  </dt>
                  <dd className="mt-1.5 flex flex-wrap gap-1.5">
                    {group.tags.map((tag) => (
                      <Badge key={tag}>{tag}</Badge>
                    ))}
                  </dd>
                </div>
              ))}
            </dl>
          </Card>
        )}
      </div>
    </div>
  );
}

/** These cards come from the site's sections, which are edited on their own page. */
const EditSections = ({ of }: { of: string }) => (
  <Link
    href="/admin/sections"
    aria-label={`Edit ${of} in Sections`}
    className={buttonClass("ghost", "sm")}
  >
    Edit in Sections
  </Link>
);

/** A titled card of form fields. */
function Panel({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <Card>
      <CardHeader title={title} description={description} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 p-5 sm:grid-cols-2">
        {children}
      </div>
    </Card>
  );
}

function Detail({
  icon,
  label,
  children,
}: {
  icon: ReactNode;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 text-muted-foreground [&_svg]:size-4">
        {icon}
      </span>
      <div className="min-w-0">
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <dd className="break-words">
          {children || <span className="text-muted-foreground">Not set</span>}
        </dd>
      </div>
    </div>
  );
}

function EditForm({
  settings,
  set,
  upload,
}: {
  settings: SiteSettings;
  upload: Upload;
  set: <K extends keyof SiteSettings>(key: K, value: SiteSettings[K]) => void;
}) {
  const text = (
    key:
      | "ownerName"
      | "headline"
      | "avatarUrl"
      | "email"
      | "location"
      | "resumeUrl",
    label: string,
    placeholder: string,
    hint?: string,
  ) => (
    <Field label={label} hint={hint}>
      <input
        value={settings[key] ?? ""}
        placeholder={placeholder}
        onChange={(e) => set(key, e.target.value)}
        className={inputClass}
      />
    </Field>
  );
  const updateSocial = (i: number, patch: Partial<SocialLink>) =>
    set(
      "socials",
      settings.socials.map((s, j) => (j === i ? { ...s, ...patch } : s)),
    );

  return (
    <div className="mt-6 grid grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-2">
      <Panel
        title="Identity"
        description="Your name and headline lead the site; the photo appears on the Joker card."
      >
        {text("ownerName", "Your name", "Jane Doe")}
        {text(
          "avatarUrl",
          "Photo link",
          "https://…",
          "Filled in by Change photo above, or paste a link.",
        )}
        <div className="sm:col-span-2">
          {text("headline", "Headline", "Full-stack engineer building…")}
        </div>
        <Field
          label="Bio"
          className="sm:col-span-2"
          hint="Used when AI drafts your replies. The site's About text is edited under Sections."
        >
          <textarea
            rows={10}
            value={settings.bio}
            onChange={(e) => set("bio", e.target.value)}
            className={inputClass}
          />
        </Field>
      </Panel>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
        <Panel
          title="Contact"
          description="How visitors reach you. Shown in the contact section and footer."
        >
          {text(
            "email",
            "Public email",
            "you@example.com",
            "This doesn't change your admin login.",
          )}
          {text("location", "Location", "Dhaka, Bangladesh")}
          <div className="grid justify-items-start gap-3 sm:col-span-2">
            <div className="w-full">
              {text(
                "resumeUrl",
                "CV link",
                "https://…/cv.pdf",
                "Powers the “Download CV” buttons. Upload a PDF, or paste a link.",
              )}
            </div>
            <UploadCv has={!!settings.resumeUrl} upload={upload} />
          </div>
        </Panel>

        <Panel
          title="Social links"
          description="The platform name picks the icon, e.g. github, linkedin, x. Links without a URL aren't saved."
        >
          <div className="grid gap-2 sm:col-span-2">
            {settings.socials.map((s, i) => (
              <div key={i} className="flex items-center gap-2">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-border bg-muted text-muted-foreground">
                  {s.platform ? (
                    <SocialIcon platform={s.platform} className="size-4" />
                  ) : (
                    <Link2 className="size-4" />
                  )}
                </span>
                <input
                  placeholder="platform"
                  aria-label="Platform"
                  value={s.platform}
                  onChange={(e) =>
                    updateSocial(i, { platform: e.target.value })
                  }
                  className={`${inputClass} w-28 sm:w-36`}
                />
                <input
                  placeholder="https://"
                  aria-label="URL"
                  value={s.url}
                  onChange={(e) => updateSocial(i, { url: e.target.value })}
                  className={inputClass}
                />
                <IconButton
                  label="Remove link"
                  tone="danger"
                  onClick={() =>
                    set(
                      "socials",
                      settings.socials.filter((_, j) => j !== i),
                    )
                  }
                >
                  <Trash2 />
                </IconButton>
              </div>
            ))}
            <Button
              variant="secondary"
              size="sm"
              className="mt-1 w-fit"
              onClick={() =>
                set("socials", [...settings.socials, { platform: "", url: "" }])
              }
            >
              <Plus /> Add link
            </Button>
          </div>
        </Panel>
      </div>
    </div>
  );
}
