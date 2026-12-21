"use client";

import { ImagePlus, Images } from "lucide-react";
import { useRef, useState } from "react";
import { NEW_PHOTO_CROP, type CvContent } from "@/lib/cv";
import { api } from "@/lib/api";
import { toJpegCanvas } from "@/lib/image";
import {
  cropStyle,
  type MediaFile,
  type MediaLibrary,
  type PhotoCrop,
} from "@/lib/images";
import { Button, ErrorText, Field } from "../ui";

/** The photo is saved inside the CV, and the API accepts about 100 KB per request. */
const MAX_LENGTH = 60_000;

/** Shrinks a picture to a JPEG data URL small enough to save with the CV. */
async function shrink(file: File) {
  for (const side of [640, 480, 360, 240]) {
    const url = (await toJpegCanvas(file, side)).toDataURL("image/jpeg", 0.82);
    if (url.length <= MAX_LENGTH) return url;
  }
  throw new Error("Too large");
}

/** Chooses the CV photo and which part of it shows. */
export function PhotoField({
  photo,
  crop,
  shown,
  onChange,
}: {
  photo: string;
  crop: PhotoCrop;
  shown: boolean;
  onChange: (patch: Partial<CvContent>) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  // Uploaded pictures to choose from; null while closed.
  const [choices, setChoices] = useState<MediaFile[] | null>(null);

  async function browse() {
    if (choices) {
      setChoices(null);
      return;
    }
    try {
      setChoices((await api<MediaLibrary>("/media")).photos);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function pick(file: File | undefined) {
    if (!file) return;
    try {
      const url = await shrink(file);
      setError(null);
      onChange({ photo: url, photoCrop: NEW_PHOTO_CROP });
    } catch {
      setError("That picture couldn't be opened. Try a JPG or PNG.");
    }
  }

  const slider = (
    key: keyof PhotoCrop,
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
        value={crop[key]}
        onChange={(e) =>
          onChange({ photoCrop: { ...crop, [key]: Number(e.target.value) } })
        }
        className="w-full accent-primary"
      />
    </Field>
  );

  return (
    <div className="rounded-xl border border-border bg-background/40 p-4">
      <div className="flex flex-wrap items-center gap-4">
        {photo && (
          <div className="size-20 shrink-0 overflow-hidden rounded-full border border-border">
            {/* eslint-disable-next-line @next/next/no-img-element -- may be an uploaded data URL */}
            <img
              src={photo}
              alt="CV photo"
              className="size-full object-cover"
              style={cropStyle(crop)}
            />
          </div>
        )}
        <div className="min-w-0 flex-1 basis-40">
          <p className="text-sm font-medium">Photo</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {shown
              ? "Used only in this CV; your portfolio photo stays the same."
              : "This design doesn't show a photo. Turn it on under Design."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            size="sm"
            aria-expanded={!!choices}
            onClick={browse}
          >
            <Images /> From library
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => input.current?.click()}
          >
            <ImagePlus /> {photo ? "Change photo" : "Upload photo"}
          </Button>
        </div>
        <input
          ref={input}
          type="file"
          accept="image/*"
          aria-label="Upload CV photo"
          className="hidden"
          onChange={(e) => {
            void pick(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>
      {choices && (
        <div className="mt-4 flex flex-wrap gap-2">
          {choices.length === 0 && (
            <p className="text-sm text-muted-foreground">
              No uploaded pictures yet. Add some in the Media library.
            </p>
          )}
          {choices.map((f) => (
            <button
              key={f.url}
              type="button"
              aria-pressed={photo === f.url}
              aria-label={`Use ${f.name || "this picture"}`}
              onClick={() => {
                onChange({ photo: f.url, photoCrop: NEW_PHOTO_CROP });
                setChoices(null);
              }}
              className="size-16 overflow-hidden rounded-lg border-2 border-border transition-colors hover:border-primary aria-pressed:border-primary"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- uploaded file */}
              <img
                src={f.url}
                alt=""
                className="size-full object-cover object-top"
              />
            </button>
          ))}
        </div>
      )}
      {error && (
        <div className="mt-3">
          <ErrorText error={error} />
        </div>
      )}
      {photo && shown && (
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          {slider("zoom", "Zoom", 1, 4, 0.05)}
          {slider("x", "Left to right", 0, 100, 1)}
          {slider("y", "Up and down", 0, 100, 1)}
        </div>
      )}
    </div>
  );
}
