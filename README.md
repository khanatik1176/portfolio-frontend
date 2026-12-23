# Portfolio Frontend

The personal portfolio website and admin panel of **Khan Atik Faisal**, Software Engineer.

| | |
|---|---|
| **Live website** | [portfolio-frontend-livid-rho.vercel.app](https://portfolio-frontend-livid-rho.vercel.app/) |
| **Live API** | [khanatik-api.onrender.com/api/ping](https://khanatik-api.onrender.com/api/ping) |
| **Backend repository** | [portfolio-backend](https://github.com/khanatik1176/portfolio-backend) |

---

## 1. Overview

This repository holds two applications in one Next.js project:

1. **The public portfolio:** a single, animated landing page presenting the owner's profile, skills, experience, projects, education, publications and a contact form.
2. **The admin panel ("Backstage"):** a private content management system where every part of the site can be edited, published, hidden or reordered without changing code.

All content comes from the [NestJS backend](https://github.com/khanatik1176/portfolio-backend). Pages are cached, and the backend signals a refresh whenever something is edited, so changes appear within seconds.

## 2. Features

### Public website
- **Animated hero:** kinetic typography, a playing-card profile and a choice of 18 picture effects (cinematic, comic, anime, glitch, neon, halftone and more), drawn live with WebGL.
- **Content sections:** about, skills with technology icons, experience timeline, education, research and publications, awards and custom sections.
- **Project gallery:** each card shows a real screenshot of the project's live website.
- **Contact form:** with preset or custom topics. Messages arrive in the owner's admin inbox and by email.
- **Command palette (⌘K / Ctrl K):** jump to any section, download the CV, copy the email or open social links.
- **Live visitor badge:** shows how many people are viewing the page right now.
- **Polish:** scroll progress, live local clock, animated signature and a footer with a back-to-top control.
- **Colour themes:** 20 preset palettes plus your own named custom palettes, chosen in the admin.
- **SEO:** Open Graph and Twitter cards, and a setting to hide the site from search engines.
- **Responsive and accessible:** works from phones to wide screens, and respects "reduce motion" settings.

### Admin panel
- **Two-step access:** a PIN gate (locked after three wrong tries), then login by password or by a one-time code emailed to the registered address. The code has a visible countdown and a 5-minute lock if it isn't used in time.
- **Account recovery:** forgotten-password reset and password change, both confirmed by an emailed code.
- **Overview dashboard:** live visitor count, publishing statistics, recent messages, profile completeness and a page outline.
- **Section editor:** create, edit, reorder, show or hide sections and their items, with a live preview.
- **AI project writer:** turns a short description into a project title, description, highlights and tags, with undo.
- **Automatic project screenshots:** taken from the Live URL, or replaced with your own picture.
- **Inbox:** read, reply and delete messages, with AI-drafted replies that can be tuned before sending.
- **Media library:** every uploaded photo and CV, with a choice of which picture appears in the hero, the admin and the CV.
- **Hero banner editor:** placement, crop and visual effect.
- **CV builder:** ATS-friendly templates, with or without a photo, plus custom templates and an import of the existing CV.
- **Profile and site settings:** identity, social links, SEO, colour palettes and security.

## 3. Technology

| Area | Technology |
|---|---|
| Framework | Next.js 16 (App Router, Cache Components, Turbopack) |
| UI | React 19, TypeScript |
| Styling | Tailwind CSS 4 |
| Animation | Motion (Framer Motion), WebGL shaders for the hero effects |
| Icons | Lucide, Simple Icons |
| Hosting | Vercel |
| Data | REST API from the NestJS backend |

## 4. Architecture

```
Visitor ──► Vercel (Next.js)
              │  cached page with all public content
              │
              ├── server: GET /api/portfolio ─────────────┐
              │   cached under the "portfolio" tag        │
              │                                            ▼
              └── browser: contact form, visitor count ► NestJS API (Render)
                                                           │
   Admin ──► /admin (PIN gate ► login) ──── JWT ──────────┘
                                                           │
           POST /api/revalidate ◄── after every edit ──────┘
```

- **Caching:** public content is fetched on the server with `"use cache"` and the `portfolio` tag, and kept until the backend reports an edit through `/api/revalidate`. The page is served from cache instead of calling the API on every visit.
- **Resilience:** a saved copy never runs out by time. If the API is asleep or unreachable, visitors still see the last good copy, and it refreshes by itself once the API is back.
- **Admin access:** `src/proxy.ts` sends anyone without a valid PIN pass back to the home page. The pass is a signed, HTTP-only cookie. The admin panel itself talks to the API with a JWT.
- **Theme:** the colour palette chosen in the admin is applied to the public site and the admin panel through CSS variables.

## 5. Getting started

**Requirements:** Node.js 24 and the [backend](https://github.com/khanatik1176/portfolio-backend) running locally, or the live API.

```bash
git clone https://github.com/khanatik1176/portfolio-frontend.git
cd portfolio-frontend
npm install
# create .env.local (see below)
npm run dev        # http://localhost:3000
```

## 6. Configuration

Create `.env.local` with:

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_API_URL` | Backend address including `/api`, e.g. `http://localhost:4000/api` or `https://khanatik-api.onrender.com/api` |
| `REVALIDATE_SECRET` | Shared secret for cache refresh. Must match the backend |
| `ADMIN_PIN` | PIN for the admin gate. Without it, the admin stays closed |

## 7. Scripts

| Command | Description |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint |

## 8. Deployment

The site is hosted on **Vercel**'s free plan and deploys automatically on every push to `main`.

1. Import the repository in Vercel. The Next.js framework is detected automatically.
2. Add the three environment variables from section 6, with `NEXT_PUBLIC_API_URL` pointing to the live API.
3. Deploy. The backend must be running, because the first build loads the portfolio content.
4. Add the Vercel address to the backend's `FRONTEND_URL`, so it accepts the site's requests and can refresh its cache.

## 9. Project structure

```
src/
├── app/
│   ├── (site)/              public landing page and its error fallback
│   ├── admin/               admin panel: overview, sections, CV builder,
│   │                        media, messages, profile, settings, login, preview
│   ├── api/admin-pin/       PIN check that issues the admin pass
│   ├── api/revalidate/      cache refresh called by the backend
│   └── layout.tsx           fonts and root layout
├── components/
│   ├── sections/            public sections: hero, about, skills, projects…
│   ├── fx/                  effects: WebGL looks, navigation, footer,
│   │                        command palette, visitor badge, counters
│   └── admin/               admin editors, forms, CV builder, UI kit
├── lib/                     API client, caching, themes, CV and image helpers
└── proxy.ts                 PIN gate for /admin
public/                      fonts, logos and images
```

## 10. License

Private project, all rights reserved. The code is shared for reference and may not be reused without permission.
