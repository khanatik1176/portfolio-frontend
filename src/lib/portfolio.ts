import { cacheLife, cacheTag } from "next/cache";
import type { Portfolio } from "./types";

export const PORTFOLIO_TAG = "portfolio";

/**
 * Public portfolio content. Cached and tagged so the backend can invalidate it
 * through /api/revalidate whenever something is edited in the admin panel.
 *
 * A saved copy never runs out by time: it changes only when the backend says
 * so, so the site keeps working while the backend is asleep or down.
 */
export async function getPortfolio(): Promise<Portfolio | null> {
  "use cache";
  cacheTag(PORTFOLIO_TAG);

  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/portfolio`, {
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) throw new Error(`API responded ${res.status}`);
    cacheLife("max");
    return (await res.json()) as Portfolio;
  } catch (err) {
    console.error("Failed to load portfolio:", err);
    // Building without the backend: render an empty state and retry soon.
    if (process.env.NEXT_PHASE === "phase-production-build") {
      cacheLife("seconds");
      return null;
    }
    // Live: failing keeps the last good copy on show while Next retries later.
    throw err;
  }
}
