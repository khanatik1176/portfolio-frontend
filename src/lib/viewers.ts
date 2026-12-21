"use client";

import { useEffect, useState } from "react";
import { api } from "./api";

const EVERY = 15_000;
const ID_KEY = "portfolio_viewer";

/** A random id, so one person's tabs and reloads count once. It says nothing about them. */
function viewerId() {
  const fresh = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
  try {
    const saved = localStorage.getItem(ID_KEY);
    if (saved && /^[0-9a-f]{32}$/.test(saved)) return saved;
    localStorage.setItem(ID_KEY, fresh);
  } catch {
    // Storage is blocked: count this page view on its own.
  }
  return fresh;
}

/**
 * How many people have the landing page open; null until known. With `checkIn`, this page
 * counts too. Pauses while the tab is hidden, so forgotten tabs drop out of the count.
 */
export function useViewers(checkIn: boolean) {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    let id: string | null = null;
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;

    async function beat() {
      clearTimeout(timer);
      if (document.hidden) return;
      if (checkIn) id ??= viewerId();
      try {
        const res = await api<{ count: number }>(
          id ? `/presence/${id}` : "/presence",
          { method: id ? "POST" : "GET" },
        );
        if (!stopped) setCount(res.count);
      } catch {
        if (!stopped) setCount(null);
      }
      clearTimeout(timer);
      if (!stopped) timer = setTimeout(beat, EVERY);
    }

    beat();
    document.addEventListener("visibilitychange", beat);
    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", beat);
    };
  }, [checkIn]);

  return count;
}
