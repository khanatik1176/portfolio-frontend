"use client";

import { AnimatePresence, motion } from "motion/react";
import { useViewers } from "@/lib/viewers";

/** Small badge in the corner of the landing page: how many people are looking at it now. */
export function LiveViewers() {
  const count = useViewers(true);
  return (
    <AnimatePresence>
      {!!count && (
        <motion.div
          className="pointer-events-none fixed right-4 bottom-4 z-30 flex items-center gap-2 rounded-full border bg-background/75 px-3 py-1.5 text-xs text-muted-foreground shadow-lg backdrop-blur-xl"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
        >
          <span className="relative flex size-2" aria-hidden>
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-70 motion-reduce:hidden" />
            <span className="relative inline-flex size-2 rounded-full bg-primary" />
          </span>
          <span>
            <span className="font-semibold text-foreground tabular-nums">
              {count}
            </span>{" "}
            {count === 1 ? "person" : "people"} viewing now
          </span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
