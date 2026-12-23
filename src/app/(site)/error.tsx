"use client";

/** Shown only when the content can't be loaded and there's no saved copy to fall back on. */
export default function SiteError({ retry }: { retry: () => void }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center text-muted-foreground">
      <p>Portfolio content is unavailable right now. Please check back soon.</p>
      <button
        type="button"
        onClick={() => retry()}
        className="rounded-lg border px-4 py-2 text-sm text-foreground transition-colors hover:bg-muted"
      >
        Try again
      </button>
    </main>
  );
}
