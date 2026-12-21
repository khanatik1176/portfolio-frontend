"use client";

import Link from "next/link";
import { ChevronDown, LogOut, UserRound } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { clsx } from "clsx";
import type { SiteSettings } from "@/lib/types";

type Owner = Pick<SiteSettings, "ownerName" | "email" | "avatarUrl">;

const rowClass =
  "flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-sm transition-colors [&_svg]:size-4";

function Avatar({ owner }: { owner: Owner | null }) {
  return owner?.avatarUrl ? (
    // eslint-disable-next-line @next/next/no-img-element -- arbitrary admin-provided URL
    <img
      src={owner.avatarUrl}
      alt=""
      className="size-8 shrink-0 rounded-full object-cover"
    />
  ) : (
    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground">
      {(owner?.ownerName || "A").slice(0, 1).toUpperCase()}
    </span>
  );
}

/** Avatar button in the admin header that opens the profile link and log out. */
export function ProfileMenu({
  owner,
  onLogOut,
}: {
  owner: Owner | null;
  onLogOut: () => void;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      trigger.current?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      <button
        ref={trigger}
        type="button"
        aria-label="Profile menu"
        aria-expanded={open}
        aria-controls="profile-menu"
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1 rounded-full p-0.5 pr-1.5 transition-colors hover:bg-muted"
      >
        <Avatar owner={owner} />
        <ChevronDown
          className={clsx(
            "size-3.5 text-muted-foreground transition-transform",
            open && "rotate-180",
          )}
          aria-hidden
        />
      </button>

      {open && (
        <div
          id="profile-menu"
          className="absolute top-full right-0 mt-2 w-60 rounded-xl border border-border bg-popover p-1.5 shadow-xl"
        >
          <div className="flex items-center gap-2.5 px-2.5 py-2">
            <Avatar owner={owner} />
            <div className="min-w-0 leading-tight">
              <p className="truncate text-sm font-medium">
                {owner?.ownerName || "Admin"}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {owner?.email || "Signed in"}
              </p>
            </div>
          </div>
          <div className="my-1.5 h-px bg-border" />
          <Link
            href="/admin/profile"
            onClick={() => setOpen(false)}
            className={clsx(rowClass, "hover:bg-muted")}
          >
            <UserRound /> View profile
          </Link>
          <button
            type="button"
            onClick={onLogOut}
            className={clsx(rowClass, "text-destructive hover:bg-destructive/10")}
          >
            <LogOut /> Log out
          </button>
        </div>
      )}
    </div>
  );
}
