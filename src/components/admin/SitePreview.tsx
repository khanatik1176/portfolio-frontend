"use client";

import { Camera, ImagePlus, Trash2 } from "lucide-react";
import { ProjectPreview } from "@/components/fx/ProjectPreview";
import type { ItemDraft } from "./ItemEditor";
import { UploadButton } from "./UploadButton";
import { Button, ErrorText } from "./ui";

/** The picture on a project's card: taken from its live site, or uploaded. Without one the card shows a drawing. */
export function SitePreview({
  item,
  canCapture,
  busy,
  error,
  onCapture,
  onUpload,
  onRemove,
}: {
  item: ItemDraft;
  canCapture: boolean;
  busy: boolean;
  error: string | null;
  onCapture: () => void;
  onUpload: (file: File) => Promise<void>;
  onRemove: () => void;
}) {
  return (
    <div className="grid gap-3">
      <div>
        <p className="text-sm font-medium text-foreground/85">Card preview</p>
        <p className="mt-1 text-xs text-muted-foreground">
          {item.imageUrl
            ? "This picture shows on the project's card."
            : "Add a live URL above to show the real website here. Until then, the card shows a drawing."}
        </p>
      </div>
      <div
        aria-busy={busy}
        className={`relative max-w-md ${busy ? "animate-pulse motion-reduce:animate-none" : ""}`}
      >
        <ProjectPreview item={item} />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={!canCapture || busy}
          onClick={onCapture}
        >
          <Camera />
          {busy
            ? "Taking a picture…"
            : item.imageUrl
              ? "Take a new one"
              : "Get it from the live URL"}
        </Button>
        <UploadButton accept="image/*" icon={<ImagePlus />} onFile={onUpload}>
          Upload my own
        </UploadButton>
        {item.imageUrl && !busy && (
          <Button type="button" variant="ghost" size="sm" onClick={onRemove}>
            <Trash2 /> Remove
          </Button>
        )}
      </div>
      {busy && (
        <p role="status" className="text-xs text-muted-foreground">
          Opening your website. This can take up to a minute.
        </p>
      )}
      <ErrorText error={error} />
    </div>
  );
}
