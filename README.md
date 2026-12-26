# Magic Colour Filler

*Your Art. Your Colours. Your Imagination.*

A full-stack digital colouring studio and Progressive Web App built with React 19, Vite, Tailwind CSS, and Express.

## Features

- **Colouring Library:** 46 categories, search, filters, favourites, and lazy pagination
- **Dual-Layer Colouring Engine:** Tap-to-fill flood-fill with protected black outlines, gap closing, freehand brushes, gradients, patterns, undo/redo, zoom & pan
- **Unlimited Colour Picker:** Interactive wheel, HEX/RGB/HSL inputs, custom palettes, recents, and favourites
- **Upload & Colour Converter:** On-device photo-to-line-art conversion (8 styles, live sliders, before/after split) plus optional consent-gated Gemini AI enhancement
- **Name Art & Custom Drawing:** English & Hindi outlined typography, blank drawing canvas with shapes & layers
- **Challenges & Local Gallery:** Daily challenges, streaks, badges, and IndexedDB-backed **My Creations**
- **PWA, Themes & i18n:** Installable PWA, Light/Dark mode, English & Hindi UI, Child-Safe Mode, and Web Audio SFX
- **Adsterra Monetization:** Isolated sandboxed iframe placements (`728×90` desktop footer, `320×50` mobile footer, `300×250` completion modal) respecting user consent and Child-Safe Mode
- **Admin Dashboard:** First-run passcode claim / `ADMIN_PASSCODE` login, ad snippet manager, daily challenge editor, and sanitized SVG design uploads

## Requirements

- Node.js 22+ (recommended) or Node.js 20+
- npm (or Bun)

## Local Setup

```bash
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:3000`.

### Production Build & Start

```bash
npm run build
NODE_ENV=production npm start
```

> Note: `server.ts` is TypeScript (`"start": "node server.ts"` runs natively on Node 22.6+ / Node 23+, or use `npx tsx server.ts` on older Node versions).

## Environment Variables (`.env`)

| Variable | Required | Description |
| --- | --- | --- |
| `GEMINI_API_KEY` | Optional | Server-side Gemini API key (required only for AI drawing generation and AI photo conversion) |
| `APP_URL` | Optional | Public URL where the app is hosted |
| `ADMIN_PASSCODE` | Optional | Admin Dashboard passcode (if empty, a one-time setup form appears on first visit) |
| `ADSTERRA_FOOTER_BANNER_CODE` | Optional | Overrides default `728×90` desktop footer banner unit |
| `ADSTERRA_MOBILE_BANNER_CODE` | Optional | Overrides default `320×50` mobile footer banner unit |
| `ADSTERRA_COMPLETION_AD_CODE` | Optional | Overrides default `300×250` completion modal banner unit |

Never commit `.env` files to GitHub. Configure secrets directly in your hosting provider's dashboard.

## Deploying from GitHub

### Option 1: Full-Stack Host (Recommended — Render / Railway / Cloud Run)

Supports everything including server-side Gemini AI routes, Admin Dashboard, and PWA root paths:

- **Build command:** `npm install && npm run build`
- **Start command:** `NODE_ENV=production node server.ts` (or `npx tsx server.ts`)
- Add your environment variables (`GEMINI_API_KEY`, `ADMIN_PASSCODE`, etc.) in the host dashboard.

### Option 2: GitHub Pages (Static Frontend Only)

This repository includes `.github/workflows/pages.yml`. In your GitHub repo:

1. Go to **Settings → Pages → Source** and select **GitHub Actions**.
2. Push to `main` — GitHub will automatically build `dist/` and publish the static app.
3. Note: GitHub Pages only hosts static files, so backend routes (Gemini AI studio, server-backed Admin Dashboard) require Option 1.

## License

Apache-2.0
