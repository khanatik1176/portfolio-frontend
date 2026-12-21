import type { ReactNode } from "react";
import { themeStyle } from "@/lib/theme";
import type { Json } from "@/lib/types";

/** Paints everything inside with the chosen palette. */
export function ThemeScope({ theme, children }: { theme: Json; children: ReactNode }) {
  return (
    <div style={themeStyle(theme)} className="theme-root isolate min-h-screen bg-background text-foreground">
      {children}
    </div>
  );
}
