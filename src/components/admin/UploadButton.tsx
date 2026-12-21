"use client";

import { LoaderCircle, Upload } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { Button } from "./ui";

/** Opens the file picker and shows progress while `onFile` runs. */
export function UploadButton({
  accept,
  children,
  icon = <Upload />,
  className,
  onFile,
}: {
  accept: string;
  children: ReactNode;
  icon?: ReactNode;
  className?: string;
  onFile: (file: File) => Promise<unknown>;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function pick(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    try {
      await onFile(file);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        className={className}
        disabled={busy}
        onClick={() => input.current?.click()}
      >
        {busy ? <LoaderCircle className="animate-spin" /> : icon}
        {busy ? "Uploading…" : children}
      </Button>
      <input
        ref={input}
        type="file"
        accept={accept}
        aria-hidden
        tabIndex={-1}
        className="hidden"
        onChange={(e) => {
          void pick(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </>
  );
}
