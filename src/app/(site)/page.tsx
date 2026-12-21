import type { Metadata } from "next";
import { Suspense } from "react";
import { CommandPalette } from "@/components/fx/CommandPalette";
import { LiveViewers } from "@/components/fx/LiveViewers";
import { MotionProvider } from "@/components/fx/MotionProvider";
import { ScrollProgress } from "@/components/fx/ScrollProgress";
import { ThemeScope } from "@/components/fx/ThemeScope";
import { SiteFooter } from "@/components/fx/SiteFooter";
import { TopNav } from "@/components/fx/TopNav";
import { SectionRenderer } from "@/components/sections/SectionRenderer";
import { cvFileName, labelFromSlug } from "@/components/sections/types";
import { getPortfolio } from "@/lib/portfolio";
import type { SeoSettings } from "@/lib/types";

export async function generateMetadata(): Promise<Metadata> {
  const data = await getPortfolio();
  if (!data) return {};
  const { settings } = data;
  const seo = settings.seo as SeoSettings;
  const title = seo.title || settings.siteName;
  const description = seo.description || settings.headline;
  // Skip anything that isn't a full web address, since sharing sites can't load it.
  const images =
    seo.ogImage && /^https?:/i.test(seo.ogImage) && URL.canParse(seo.ogImage)
      ? [seo.ogImage]
      : undefined;
  return {
    title,
    description,
    openGraph: { type: "website", siteName: settings.siteName, title, description, images },
    twitter: { card: images ? "summary_large_image" : "summary", title, description, images },
    robots: seo.noindex ? { index: false, follow: false } : undefined,
  };
}

export default function HomePage() {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <Portfolio />
    </Suspense>
  );
}

async function Portfolio() {
  const data = await getPortfolio();

  if (!data) {
    return (
      <main className="flex min-h-screen items-center justify-center px-6 text-center text-muted-foreground">
        Portfolio content is unavailable right now. Please check back soon.
      </main>
    );
  }

  const { settings, sections } = data;
  const name = settings.ownerName || settings.siteName;
  const navLinks = sections
    .filter((s) => s.type !== "HERO")
    .map((s) => ({ slug: s.slug, label: labelFromSlug(s.slug) }));
  const papers = sections
    .filter((s) => s.content.layout === "publications")
    .flatMap((s) => s.items.filter((i) => i.link).map((i) => ({ title: i.title, url: i.link! })));

  const heroContent = (sections.find((s) => s.type === "HERO")?.content ?? {}) as { badge?: string; availability?: string; timeZone?: string };
  const cv = settings.resumeUrl ? { url: settings.resumeUrl, fileName: cvFileName(name) } : null;

  let index = 0;
  return (
    <ThemeScope theme={settings.theme}>
      <MotionProvider>
        <CommandPalette
          data={{ sections: navLinks, email: settings.email, resumeUrl: settings.resumeUrl, cvFileName: cv?.fileName, socials: settings.socials, papers }}
        />
        <ScrollProgress />
        <TopNav name={name} links={navLinks} cv={cv} />
        {/* Clips full-bleed bands (tapes, tickers, the project gallery) without breaking sticky positioning. */}
        <div className="overflow-x-clip">
          <main className="mx-auto max-w-[110rem] px-4 lg:px-8">
            {sections.map((section) => (
              <SectionRenderer
                key={section.id}
                section={section}
                settings={settings}
                sections={sections}
                index={section.type === "HERO" ? 0 : ++index}
              />
            ))}
          </main>
          <SiteFooter
            name={name}
            headline={heroContent.badge ?? settings.headline}
            availability={heroContent.availability ?? null}
            location={settings.location}
            timeZone={heroContent.timeZone ?? null}
            email={settings.email}
            socials={settings.socials}
            links={navLinks}
          />
        </div>
        <LiveViewers />
      </MotionProvider>
    </ThemeScope>
  );
}
