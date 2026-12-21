---
name: cv
description: Reprint the downloadable CVs (public and private, English and Vietnamese) and the chat knowledge after a change to src/data/portfolioData.ts or scripts/cv-template.mjs, and keep every PDF on two A4 pages. Use when the profile, experience, projects or CV layout change, or when the user asks for a new CV.
---

# Reprint the CVs

`scripts/cv.mjs` renders `scripts/cv-template.mjs` from `PORTFOLIO_DATA` (`src/data/portfolioData.ts`) in Chrome (`puppeteer-core`) and lowers the text size step by step (9.2pt down to 8pt) until the CV fits on two pages. Below 8pt it fails and writes nothing. The fonts are the site's own (Be Vietnam Pro, Space Grotesk), loaded from Google Fonts, so the machine needs network access; the script stops if they do not load.

## 1. Print

1. `npm run cv` writes `public/cv-en.pdf` and `public/cv-vi.pdf` (and `dist/cv-*.pdf` when a build exists).
2. `npm run cv:private` adds the phone number from `private/contact.json` and writes `private/cv-en.pdf` and `private/cv-vi.pdf` only (git-ignored, never committed or deployed).
3. Each line of output gives size, pages and text size, e.g. `cv-en.pdf <size> KB, 2 pages, text 8.2pt`. All four must say 2 pages.
4. Chrome is found at `/Applications/Google Chrome.app`, or set `CHROME_PATH`. `CV_KEEP_HTML=1` keeps `.cv/cv-<lang>.html` to inspect.

## 2. What goes on the CV

- Page 1: header band (name, title, tagline, contacts), summary (first About paragraph), experience. Page 2: featured projects as cards, the archive as one-liners (first sentence), the AI workflow, skills (names only), education and recognition, what is being learned.
- The CV carries few numbers on purpose: no hero stats, no project metrics, no skill years, no experience `impact` line. Do not add statistics that are not already in `portfolioData.ts`.
- Not on the CV: testimonials, principles, articles.

## 3. When it does not fit

- The Vietnamese CV is usually the longer one. Shorten a highlight or a project description in `portfolioData.ts` rather than dropping a section.
- Never fake brevity by cutting facts that make a claim true.

## 4. Look at the result

- Open both public PDFs (Preview): header band, avatar, name accent, no orphaned heading at the top of page 2.
- The Vietnamese PDFs may extract with stray spaces around accented letters in some tools; that is how Chrome stores the Vietnamese font subset, not a missing text.

## 5. The chat knowledge and the plain CV

- `npm run knowledge` rewrites `server/knowledge.js` (the text Ask Kai may talk about) from the same data; `npm run build` runs it first. Commit the result: the chat function is deployed with it.
- `../cv-plain` (outside this repo) prints a one-column, ATS-friendly CV from the same `portfolioData.ts` (`node build.mjs` there; `PORTFOLIO_ROOT` and `CV_PLAIN_OUT` are optional). Reprint it when contact details, titles or experience change, and tell the user, who uploads it to job sites by hand.
