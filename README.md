# Kiet Nguyen (Kai) — Interactive 3D Spatial Portfolio

[![CI](https://github.com/kiet0807/portfolio/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/kiet0807/portfolio/actions/workflows/ci.yml)

Live site: **https://kietnguyen.io.vn**

An interactive bilingual (**EN / VI**) 3D personal portfolio built with **React 18**, **TypeScript**, **Three.js / React Three Fiber**, **GSAP ScrollTrigger + Lenis**, **Tailwind CSS**, and a **Vercel Serverless Gemini AI Assistant (`/api/chat`)**.

## Features

- **Real-Time 3D Deep-Ocean Spatial Stage (`src/components/canvas/`):**
  - Dual-theme **Obsidian Aurora (Dark)** & **Luminous Pearl (Light)** spatial design system.
  - Translucent bioluminescent **Crystal Jellyfish** (`FlowCreature.tsx`) with viscoelastic tentacle physics & interactive click-and-hold refraction surge.
  - **Anatomical Mother & Baby Calf Humpback Whale Pod** (`DeepSeaWhalePod.tsx`) built with a strictly monotonic lofted body, low dorsal hump, hydrodynamic `Span × Chord` NACA-0014 horizontal butterfly tail flukes & pectoral flippers, and 2-pass `FrontSide` depth pre-pass (`EqualDepth`, zero X-ray).
  - Orbiting **MarineSchool** fish & real-time **Interactive Ocean Lab** shader optics presets (`Azure`, `Opal`, `Aurora`, `Diamond`).
- **Full Bilingual Content & Engineering Writing (`EN` / `VI`):**
  - 7 scroll-choreographed sections: Hero, About & Principles, AI-First Workflow, Selected Works & Archive, Interactive Ocean Lab, Career Timeline & Skills, and Writing & Contact.
  - One bilingual Markdown engineering article on Taiga MCP, lazy-loaded at `/en/writing/taiga-mcp` and `/vi/writing/taiga-mcp` with sticky Table of Contents, copyable code blocks, and a custom VisionOS 404 page for unknown routes.
- **Ask Kai AI Assistant & Command Palette (`⌘K` / `Ctrl+K`):**
  - Floating VisionOS spatial orb chatbot (`KaiAssistant.tsx`) backed by [`api/chat.js`](api/chat.js) + Google Gemini API (with instant built-in quick-topic fallback when no API key is configured).
  - Accent-insensitive Vietnamese/English **Command Palette** (`CommandPalette.tsx`) for quick navigation, optics presets, audio, theme, language, and CV downloads.
- **Deep-Ocean Soundscape (`src/audio/`):**
  - Gentle ambient piano soundtrack paired with subtle underwater ambience & whale song, auto-pausing when the tab is hidden.

## Local Development

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # TypeScript check (tsc -b) + Vite production bundle
npm run preview  # Serve dist/ locally on http://localhost:4173
```

## Checks

```bash
npm ci
npm run typecheck
npm run lint
npm test
npm run build
```

`npm run check` runs the four checks in order. `npm run test:watch` reruns tests as files change. GitHub Actions installs from the lockfile on Ubuntu with Node 22 and runs each check separately on pull requests and pushes to `main`.

## Environment Variables

Copy `.env.example` to `.env.local` (or configure in Vercel Project → Settings → Environment Variables):

- `VITE_SITE_URL` — Canonical site URL (defaults to `https://kietnguyen.io.vn` on production builds).
- `GEMINI_API_KEY` *(optional)* — Enables live Gemini AI replies in `/api/chat`. Without it, Ask Kai uses its built-in instant topic guide.
- `GEMINI_MODEL` *(optional)* — Defaults to `gemini-flash-lite-latest`.

## Credits

Background music: "Meditation Impromptu 01" by Kevin MacLeod ([incompetech.com](https://incompetech.com/)), licensed under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), filtered and looped.
