"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { cropStyle, type Banner } from "@/lib/images";
import { createPainter, pictureSrc } from "./painter";

/** Draws the animated picture until the returned function is called. Returns null when WebGL can't be used. */
function animate(
  canvas: HTMLCanvasElement,
  image: HTMLImageElement,
  live: { current: Banner },
  still: boolean,
  onFrame: (ok: boolean) => void,
) {
  const painter = createPainter(canvas, image, canvas.parentElement!);
  if (!painter) return null;

  const target = { x: 0, y: 0 };
  const mouse = { x: 0, y: 0 };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    target.x = (e.clientX / innerWidth) * 2 - 1;
    target.y = (e.clientY / innerHeight) * 2 - 1;
  };

  let frame = 0;
  let clock = 0;
  let last = 0;
  let shown = false;
  const draw = (now: number) => {
    // Time only advances while drawing, so nothing jumps after scrolling back.
    clock += Math.min(0.05, (now - last) / 1000);
    last = now;
    mouse.x += (target.x - mouse.x) * 0.06;
    mouse.y += (target.y - mouse.y) * 0.06;
    const ok = painter.paint(live.current, still ? 0 : clock, mouse);
    if (ok !== shown) onFrame((shown = ok));
    frame = requestAnimationFrame(draw);
  };

  const resize = new ResizeObserver(([{ contentRect: r }]) => {
    const scale = Math.min(devicePixelRatio, 1.5);
    canvas.width = Math.max(1, Math.round(r.width * scale));
    canvas.height = Math.max(1, Math.round(r.height * scale));
  });
  resize.observe(canvas);
  // Rests while scrolled out of view; browsers already pause hidden tabs.
  const seen = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame);
    if (entry.isIntersecting) {
      last = performance.now();
      frame = requestAnimationFrame(draw);
    }
  });
  seen.observe(canvas);
  const onLost = () => onFrame(false);
  canvas.addEventListener("webglcontextlost", onLost);
  if (!still) window.addEventListener("pointermove", onMove);

  return () => {
    cancelAnimationFrame(frame);
    resize.disconnect();
    seen.disconnect();
    canvas.removeEventListener("webglcontextlost", onLost);
    window.removeEventListener("pointermove", onMove);
    painter.dispose();
  };
}

/**
 * A still picture brought to life with one of the looks. The plain
 * photo shows first, and stays if the browser can't animate it. Visitors who
 * ask for less motion get a still frame. Fills its positioned parent.
 */
export function BannerPicture({
  banner,
  alt,
}: {
  banner: Banner;
  alt: string;
}) {
  const still = useReducedMotion() ?? false;
  const canvas = useRef<HTMLCanvasElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const live = useRef(banner);
  const [ready, setReady] = useState(false);

  // Read on every frame, so position and effect change without a restart.
  useEffect(() => {
    live.current = banner;
  }, [banner]);

  useEffect(() => {
    const img = image.current;
    const el = canvas.current;
    if (!img || !el) return;
    let stop: (() => void) | null = null;
    const start = () => {
      stop?.();
      stop = animate(el, img, live, still, setReady);
    };
    if (img.complete && img.naturalWidth) start();
    img.addEventListener("load", start);
    return () => {
      img.removeEventListener("load", start);
      stop?.();
      setReady(false);
    };
  }, [still]);

  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element -- also the WebGL texture */}
      <img
        ref={image}
        src={pictureSrc(banner.url)}
        alt={alt}
        crossOrigin="anonymous"
        fetchPriority="high"
        className="absolute inset-0 h-full w-full object-cover"
        style={cropStyle(banner.crop)}
      />
      <canvas
        ref={canvas}
        aria-hidden
        className={`absolute inset-0 h-full w-full transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`}
      />
    </>
  );
}
