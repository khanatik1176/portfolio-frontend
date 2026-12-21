"use client";

import {
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type Ref,
} from "react";
import { cvBody, cvCss, cvHtml, PAPERS, type CvContent, type CvDesign } from "@/lib/cv";

const MM = 96 / 25.4;

/** Width of an element, kept current as it resizes. */
function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([entry]) =>
      setWidth(entry.contentRect.width),
    );
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

/** Small non-interactive picture of a template, showing the top of the page. */
export function CvThumbnail({
  content,
  design,
}: {
  content: CvContent;
  design: CvDesign;
}) {
  const [ref, width] = useWidth();
  const page = PAPERS[design.paper].width * MM;
  return (
    <div
      ref={ref}
      aria-hidden
      className="relative aspect-[4/5] overflow-hidden rounded-md bg-white"
    >
      {width > 0 && (
        <iframe
          title=""
          tabIndex={-1}
          sandbox="allow-same-origin"
          loading="lazy"
          srcDoc={cvHtml(content, design)}
          className="pointer-events-none absolute top-0 left-0 origin-top-left border-0"
          style={{
            width: page,
            height: page * 1.25,
            transform: `scale(${width / page})`,
          }}
        />
      )}
    </div>
  );
}

export interface CvPreviewHandle {
  /** Opens the browser's print window, where the CV can be saved as a PDF. */
  print: (fileName: string) => void;
}

/** The CV on paper, updated as it's edited. The same page is what gets printed. */
export function CvPreview({
  content,
  design,
  onPages,
  ref,
}: {
  content: CvContent;
  design: CvDesign;
  /** Estimated page count, reported after each change. */
  onPages: (pages: number) => void;
  ref?: Ref<CvPreviewHandle>;
}) {
  const [box, width] = useWidth();
  const frame = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(0);
  const paper = PAPERS[design.paper];
  const pageWidth = paper.width * MM;
  const pageHeight = paper.height * MM;
  const scale = width ? Math.min(1, width / pageWidth) : 0;
  const visible = scale > 0;

  // Written into the frame directly: reloading it on every keystroke would flicker.
  useEffect(() => {
    const doc = frame.current?.contentDocument;
    if (!doc) return;
    const style = doc.getElementById("cv-style");
    if (style) {
      // Only when it changed: resetting it would load the fonts again.
      const css = cvCss(design);
      if (style.textContent !== css) style.textContent = css;
      doc.body.innerHTML = cvBody(content, design);
    } else {
      doc.open();
      doc.write(cvHtml(content, design));
      doc.close();
    }
    let current = true;
    const measure = () => {
      if (!current) return;
      const body = doc.body.getBoundingClientRect().height;
      const margins = 2 * design.margin * MM;
      setHeight(Math.max(pageHeight, body));
      onPages(
        Math.max(1, Math.ceil((body - margins - 1) / (pageHeight - margins))),
      );
    };
    measure();
    // Line breaks move once a downloaded font arrives.
    void doc.fonts.ready.then(measure);
    return () => {
      current = false;
    };
  }, [content, design, pageHeight, onPages, visible]);

  useImperativeHandle(ref, () => ({
    async print(fileName) {
      const win = frame.current?.contentWindow;
      if (!win) return;
      // A photo or font that's still loading would be missing; a broken photo shouldn't block printing.
      await win.document.fonts.ready;
      await Promise.all(
        [...win.document.images].map((img) => img.decode().catch(() => {})),
      );
      // Browsers suggest the title as the file name, some from the frame and some from the page.
      const title = document.title;
      win.document.title = document.title = fileName;
      win.addEventListener("afterprint", () => (document.title = title), {
        once: true,
      });
      win.focus();
      win.print();
    },
  }));

  return (
    <div ref={box} className="overflow-hidden rounded-lg bg-white shadow-xl">
      {visible && (
        <div style={{ height: height * scale }}>
          <iframe
            ref={frame}
            title="CV preview"
            className="block origin-top-left border-0"
            style={{ width: pageWidth, height, transform: `scale(${scale})` }}
          />
        </div>
      )}
    </div>
  );
}
