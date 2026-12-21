"use client";

import { ArrowLeft, Check, Download, LayoutTemplate, TriangleAlert } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cvFileName } from "@/components/sections/types";
import {
  atsChecks,
  TEMPLATES,
  type CvContent,
  type CvDesign,
  type CvTemplate,
} from "@/lib/cv";
import { MY_CV } from "@/lib/myCv";
import { useFeedback } from "../feedback";
import { Badge, Button, Card, Field, IconButton, inputClass, Tabs } from "../ui";
import { ContentEditor } from "./ContentEditor";
import { CvPreview, type CvPreviewHandle } from "./CvPreview";
import { DesignEditor } from "./DesignEditor";

/** A CV or template being edited; `id` is null until it's first saved. */
export interface Draft {
  kind: "cv" | "template";
  id: string | null;
  name: string;
  content: CvContent;
  design: CvDesign;
}

type Tab = "content" | "design" | "check";

/**
 * Full-page editor with the controls on the left and the paper on the right.
 * Editing a template only offers the design; its content is sample text.
 */
export function CvEditor({
  initial,
  templates,
  onSave,
  onSaveTemplate,
  onClose,
}: {
  initial: Draft;
  templates: CvTemplate[];
  /** Resolves to the saved record's id, or null if it failed. */
  onSave: (draft: Draft) => Promise<string | null>;
  onSaveTemplate: (name: string, design: CvDesign) => Promise<boolean>;
  onClose: () => void;
}) {
  const { confirm } = useFeedback();
  const isCv = initial.kind === "cv";
  const [draft, setDraft] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [tab, setTab] = useState<Tab>(isCv ? "content" : "design");
  const [pages, setPages] = useState(1);
  const [busy, setBusy] = useState(false);
  const [templateName, setTemplateName] = useState("");
  const preview = useRef<CvPreviewHandle>(null);
  const choices = [MY_CV, ...templates, ...TEMPLATES];

  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));
  const dirty =
    draft.id === null || JSON.stringify(draft) !== JSON.stringify(saved);
  const checks = atsChecks(draft.content, draft.design, pages);
  const open = checks.filter((c) => !c.ok);

  // The browser asks before closing or reloading with unsaved work.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  async function save() {
    setBusy(true);
    const id = await onSave({ ...draft, name: draft.name.trim() });
    setBusy(false);
    if (!id) return;
    setDraft((d) => ({ ...d, id }));
    setSaved({ ...draft, id });
  }

  async function close() {
    if (
      dirty &&
      !(await confirm({
        title: "Leave without saving?",
        description: "Your unsaved changes will be lost.",
        confirmLabel: "Leave",
        danger: true,
      }))
    )
      return;
    onClose();
  }

  return (
    <div className="mx-auto max-w-[110rem] pb-10">
      <div className="flex flex-wrap items-end gap-3">
        <IconButton label="Back to CV builder" className="mb-0.5" onClick={close}>
          <ArrowLeft />
        </IconButton>
        <Field
          label={isCv ? "CV name (only you see this)" : "Template name"}
          className="min-w-0 flex-1 basis-56 sm:max-w-sm"
        >
          <input
            value={draft.name}
            maxLength={isCv ? 80 : 40}
            placeholder={isCv ? "e.g. Backend roles" : "e.g. My template"}
            onChange={(e) => set({ name: e.target.value })}
            className={inputClass}
          />
        </Field>
        <div className="ml-auto flex flex-wrap gap-2">
          {isCv && (
            <Button
              variant="secondary"
              onClick={() =>
                preview.current?.print(
                  cvFileName(draft.content.name || "My").replace(/\.pdf$/, ""),
                )
              }
            >
              <Download /> Download PDF
            </Button>
          )}
          <Button
            onClick={save}
            disabled={busy || !dirty || !draft.name.trim()}
          >
            {busy ? "Saving…" : dirty ? "Save" : "Saved"}
          </Button>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-2">
        <Card className="p-5">
          {isCv && (
            <div className="mb-5">
              <Tabs
                value={tab}
                onChange={setTab}
                layoutId="cv-tab"
                tabs={[
                  { value: "content", label: "Content" },
                  { value: "design", label: "Design" },
                  {
                    value: "check",
                    label: (
                      <>
                        ATS check
                        <Badge tone={open.length ? "primary" : "success"}>
                          {open.length ? `${open.length} to improve` : "Good"}
                        </Badge>
                      </>
                    ),
                  },
                ]}
              />
            </div>
          )}

          {tab === "content" && (
            <ContentEditor
              content={draft.content}
              showsPhoto={draft.design.photo !== "none"}
              onChange={(content) => set({ content })}
            />
          )}

          {tab === "design" && (
            <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
              <Field
                label={isCv ? "Template" : "Start from"}
                hint="Choosing one replaces the design below. Your text stays."
              >
                <select
                  value=""
                  onChange={(e) => {
                    const picked = choices.find(
                      (t) => t.id === e.target.value,
                    );
                    if (picked) set({ design: picked.design });
                  }}
                  className={inputClass}
                >
                  <option value="" disabled className="bg-popover">
                    Choose a template…
                  </option>
                  {choices.map((t) => (
                    <option key={t.id} value={t.id} className="bg-popover">
                      {t.name}
                    </option>
                  ))}
                </select>
              </Field>
              <DesignEditor
                design={draft.design}
                onChange={(design) => set({ design })}
              />
              {isCv && (
                <form
                  className="flex flex-wrap items-end gap-2 border-t border-border pt-5"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (await onSaveTemplate(templateName.trim(), draft.design))
                      setTemplateName("");
                  }}
                >
                  <Field
                    label="Keep this design as your own template"
                    className="min-w-0 flex-1 basis-56"
                  >
                    <input
                      value={templateName}
                      maxLength={40}
                      placeholder="Template name"
                      onChange={(e) => setTemplateName(e.target.value)}
                      className={inputClass}
                    />
                  </Field>
                  <Button
                    type="submit"
                    variant="secondary"
                    disabled={!templateName.trim()}
                  >
                    <LayoutTemplate /> Save as template
                  </Button>
                </form>
              )}
            </div>
          )}

          {tab === "check" && (
            <div>
              <p className="text-sm text-muted-foreground">
                Employers use different software, so no check can promise a
                result. These are the things most often misread or marked down.
              </p>
              <ul className="mt-4 divide-y divide-border">
                {[...open, ...checks.filter((c) => c.ok)].map((c) => (
                  <li key={c.label} className="flex items-start gap-3 py-2.5">
                    {c.ok ? (
                      <Check className="mt-0.5 size-4 shrink-0 text-chart-3" aria-label="Good" />
                    ) : (
                      <TriangleAlert className="mt-0.5 size-4 shrink-0 text-chart-4" aria-label="To improve" />
                    )}
                    <div className="text-sm">
                      <p className={c.ok ? "text-muted-foreground" : "font-medium"}>
                        {c.label}
                      </p>
                      {!c.ok && (
                        <p className="text-muted-foreground">{c.fix}</p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Card>

        <div className="xl:sticky xl:top-20 xl:max-h-[calc(100vh-6rem)] xl:overflow-y-auto">
          <p className="mb-2 text-xs text-muted-foreground">
            {isCv ? "Live preview" : "Preview with your portfolio content"} ·
            about {pages} {pages === 1 ? "page" : "pages"}
          </p>
          <CvPreview
            ref={preview}
            content={draft.content}
            design={draft.design}
            onPages={setPages}
          />
        </div>
      </div>
    </div>
  );
}
