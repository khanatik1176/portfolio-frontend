"use client";

import { Copy, FileText, Pencil, Plus, Trash2 } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { CvEditor, type Draft } from "@/components/admin/cv/CvEditor";
import { CvThumbnail } from "@/components/admin/cv/CvPreview";
import { useFeedback } from "@/components/admin/feedback";
import { timeAgo } from "@/components/admin/meta";
import {
  Button,
  Card,
  EmptyState,
  ErrorText,
  IconButton,
  PageHeader,
  Skeleton,
} from "@/components/admin/ui";
import { api, ApiError, json } from "@/lib/api";
import {
  fromPortfolio,
  readContent,
  readCv,
  readTemplate,
  TEMPLATES,
  type Cv,
  type CvContent,
  type CvDesign,
  type CvTemplate,
} from "@/lib/cv";
import { MY_CV } from "@/lib/myCv";
import type { Json, Portfolio } from "@/lib/types";

const errorText = (e: unknown) =>
  e instanceof ApiError && e.status >= 500
    ? "The backend couldn't reach CV storage. If you've just added the CV builder, run “npm run db:deploy” in the backend first."
    : (e as Error).message;

const byNewest = (a: Cv, b: Cv) => b.updatedAt.localeCompare(a.updatedAt);

/** CV builder: saved CVs, ready-made and own templates, and the editor they open in. */
export default function CvPage() {
  const { toast, confirm } = useFeedback();
  const [cvs, setCvs] = useState<Cv[] | null>(null);
  const [templates, setTemplates] = useState<CvTemplate[]>([]);
  const [base, setBase] = useState<CvContent | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);

  useEffect(() => {
    // Templates can still be browsed and printed when the saved ones can't load.
    api<Portfolio>("/portfolio").then(
      (p) => setBase(fromPortfolio(p)),
      () => setBase(readContent(null)),
    );
    Promise.all([api<Json[]>("/cvs"), api<Json[]>("/cvs/templates")]).then(
      ([c, t]) => {
        setCvs(c.map(readCv));
        setTemplates(t.map(readTemplate));
      },
      (e) => {
        setCvs([]);
        setError(errorText(e));
      },
    );
  }, []);

  async function storeTemplate(id: string | null, name: string, design: CvDesign) {
    const row = readTemplate(
      await api<Json>(id ? `/cvs/templates/${id}` : "/cvs/templates", {
        method: id ? "PATCH" : "POST",
        body: json({ name, design }),
      }),
    );
    setTemplates((list) =>
      id ? list.map((t) => (t.id === id ? row : t)) : [...list, row],
    );
    toast(`Saved template “${name}”`);
    return row.id;
  }

  async function storeCv({ id, name, content, design }: Omit<Draft, "kind">) {
    const row = readCv(
      await api<Json>(id ? `/cvs/${id}` : "/cvs", {
        method: id ? "PATCH" : "POST",
        body: json({ name, content, design }),
      }),
    );
    setCvs((list) =>
      [row, ...(list ?? []).filter((c) => c.id !== row.id)].sort(byNewest),
    );
    toast(`Saved “${name}”`);
    return row.id;
  }

  /** Runs a request, showing its error as a toast; null means it failed. */
  async function attempt<T>(run: () => Promise<T>): Promise<T | null> {
    try {
      return await run();
    } catch (e) {
      toast(errorText(e), "error");
      return null;
    }
  }

  async function remove(what: "CV" | "template", row: CvTemplate) {
    if (
      !(await confirm({
        title: `Delete “${row.name}”?`,
        description:
          what === "CV"
            ? "This can't be undone."
            : "CVs that already use this design keep it.",
        confirmLabel: "Delete",
        danger: true,
      }))
    )
      return;
    await attempt(async () => {
      await api(what === "CV" ? `/cvs/${row.id}` : `/cvs/templates/${row.id}`, {
        method: "DELETE",
      });
      if (what === "CV")
        setCvs((list) => list?.filter((c) => c.id !== row.id) ?? null);
      else setTemplates((list) => list.filter((t) => t.id !== row.id));
      toast(`Deleted “${row.name}”`);
    });
  }

  if (draft)
    return (
      <CvEditor
        initial={draft}
        templates={templates}
        onSave={(d) =>
          attempt(() =>
            d.kind === "cv" ? storeCv(d) : storeTemplate(d.id, d.name, d.design),
          )
        }
        onSaveTemplate={async (name, design) =>
          (await attempt(() => storeTemplate(null, name, design))) !== null
        }
        onClose={() => setDraft(null)}
      />
    );

  const startCv = (
    template: string,
    design: CvDesign,
    content: CvContent | null = base,
  ) =>
    content &&
    setDraft({
      kind: "cv",
      id: null,
      name: template.endsWith("CV") ? template : `${template} CV`,
      content,
      design,
    });
  // Follows the profile photo, so a newly uploaded one shows here too.
  const myCv = {
    ...MY_CV.content,
    photo: base?.photo || MY_CV.content.photo,
  };
  const editTemplate = (t: CvTemplate | null) =>
    base &&
    setDraft({
      kind: "template",
      id: t?.id ?? null,
      name: t?.name ?? "",
      content: base,
      design: t?.design ?? TEMPLATES[0].design,
    });

  return (
    <div className="mx-auto max-w-[110rem] pb-10">
      <PageHeader
        title="CV builder"
        description="Pick a template and your portfolio fills it in. Edit it for the job, then download it as a PDF."
      />
      {error && (
        <div className="mt-4">
          <ErrorText error={error} />
        </div>
      )}

      <Heading>Your CVs</Heading>
      {!cvs ? (
        <Skeleton className="h-24" />
      ) : cvs.length === 0 ? (
        <Card>
          <EmptyState
            icon={<FileText />}
            title="No CVs yet"
            description="Choose a template below to make your first one."
          />
        </Card>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
          {cvs.map((cv) => (
            <li key={cv.id}>
              <Card className="flex items-center gap-2 p-3">
                <button
                  type="button"
                  onClick={() => setDraft({ kind: "cv", ...cv })}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-border bg-muted text-primary">
                    <FileText className="size-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">
                      {cv.name}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      Edited {timeAgo(cv.updatedAt)}
                    </span>
                  </span>
                </button>
                <IconButton
                  label={`Duplicate ${cv.name}`}
                  onClick={() =>
                    attempt(() =>
                      storeCv({
                        ...cv,
                        id: null,
                        name: `${cv.name.slice(0, 73)} (copy)`,
                      }),
                    )
                  }
                >
                  <Copy />
                </IconButton>
                <IconButton
                  label={`Delete ${cv.name}`}
                  tone="danger"
                  onClick={() => remove("CV", cv)}
                >
                  <Trash2 />
                </IconButton>
              </Card>
            </li>
          ))}
        </ul>
      )}

      <Heading>Your templates</Heading>
      <div className={GRID}>
        <TemplateCard
          name={MY_CV.name}
          description={MY_CV.description}
          content={myCv}
          design={MY_CV.design}
          onUse={() => startCv(MY_CV.name, MY_CV.design, myCv)}
        />
        {base &&
          templates.map((t) => (
            <TemplateCard
              key={t.id}
              name={t.name}
              content={base}
              design={t.design}
              onUse={() => startCv(t.name, t.design)}
            >
              <IconButton
                label={`Edit ${t.name}`}
                onClick={() => editTemplate(t)}
              >
                <Pencil />
              </IconButton>
              <IconButton
                label={`Delete ${t.name}`}
                tone="danger"
                onClick={() => remove("template", t)}
              >
                <Trash2 />
              </IconButton>
            </TemplateCard>
          ))}
        <button
          type="button"
          disabled={!base}
          onClick={() => editTemplate(null)}
          className="grid min-h-48 place-content-center justify-items-center gap-2 rounded-xl border border-dashed border-border p-4 text-center text-sm font-medium text-muted-foreground transition-colors hover:border-primary/60 hover:text-foreground"
        >
          <Plus className="size-6" aria-hidden />
          Create template
        </button>
      </div>

      {[
        { title: "Ready-made ATS templates", photo: false },
        { title: "Ready-made templates with your photo", photo: true },
      ].map(({ title, photo }) => (
        <section key={title}>
          <Heading>{title}</Heading>
          <div className={GRID}>
            {TEMPLATES.filter(
              (t) => (t.design.photo !== "none") === photo,
            ).map((t) =>
              base ? (
                <TemplateCard
                  key={t.id}
                  name={t.name}
                  description={t.description}
                  content={base}
                  design={t.design}
                  onUse={() => startCv(t.name, t.design)}
                />
              ) : (
                <Skeleton key={t.id} className="h-80" />
              ),
            )}
          </div>
        </section>
      ))}
    </div>
  );
}

const GRID =
  "grid grid-cols-[repeat(auto-fill,minmax(min(100%,13rem),1fr))] gap-4";

const Heading = ({ children }: { children: ReactNode }) => (
  <h2 className="mt-8 mb-3 font-semibold">{children}</h2>
);

function TemplateCard({
  name,
  description,
  content,
  design,
  onUse,
  children,
}: {
  name: string;
  description?: string;
  content: CvContent;
  design: CvDesign;
  onUse: () => void;
  /** Extra buttons beside "Use template". */
  children?: ReactNode;
}) {
  return (
    <Card className="flex flex-col gap-3 p-3">
      <CvThumbnail content={content} design={design} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{name}</p>
        {description && (
          <p className="text-xs text-muted-foreground">{description}</p>
        )}
      </div>
      <div className="flex items-center gap-1">
        <Button
          variant="secondary"
          size="sm"
          className="flex-1"
          aria-label={`Use ${name} template`}
          onClick={onUse}
        >
          Use template
        </Button>
        {children}
      </div>
    </Card>
  );
}
