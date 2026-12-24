/**
 * Writes one real HTML file per page, after `vite build`:
 *
 *   dist/en/index.html, dist/vi/index.html
 *   dist/<lang>/writing/<slug>/index.html
 *   dist/404.html                             served with status 404 by the host
 *
 * Each has its own language, title, description, preview image and alternates, plus its text in
 * <noscript>, for search engines and chat apps that do not run JavaScript. `dist/index.html`
 * (the page at `/`) stays as Vite wrote it.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { fromRoot, kb, loadModules } from './lib.mjs';

const template = await readFile(fromRoot('dist/index.html'), 'utf8');
const siteUrl = /<link rel="canonical" href="([^"]*)\/"/.exec(template)?.[1];
if (siteUrl === undefined) throw new Error('dist/index.html has no canonical link.');

const [{ pageHead }, { ARTICLES }, { PORTFOLIO_DATA }, { parseMarkdown }, { Prose }] = await loadModules(
  '/src/lib/pageHead.ts',
  '/src/content/articles.ts',
  '/src/data/portfolioData.ts',
  '/src/lib/markdown.ts',
  '/src/components/article/Prose.tsx',
);

const LANGS = ['en', 'vi'];
const LOCALE = { en: 'en_US', vi: 'vi_VN' };
const esc = (text) =>
  text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Replaces exactly one match, so a change to index.html that breaks a page also breaks the build. */
function replaceOne(html, pattern, value) {
  const found = html.match(new RegExp(pattern.source, `${pattern.flags}g`))?.length ?? 0;
  if (found !== 1) throw new Error(`Expected one ${pattern} in index.html, found ${found}.`);
  return html.replace(pattern, () => value);
}

const setMeta = (html, attribute, value) =>
  replaceOne(
    html,
    new RegExp(`<meta\\s+${attribute}\\s+content="[^"]*"\\s*/>`),
    `<meta ${attribute} content="${esc(value)}" />`,
  );

function fill(route, { body, jsonLd }) {
  const { lang } = route;
  const head = pageHead(route);
  const image = head.image ? `${siteUrl}${head.image}` : `${siteUrl}/og-image.jpg?v=2`;
  let html = replaceOne(template, /<html lang="en" data-lang="en"/, `<html lang="${lang}" data-lang="${lang}"`);

  html = replaceOne(html, /<title>[^<]*<\/title>/, `<title>${esc(head.title)}</title>`);
  html = setMeta(html, 'name="description"', head.description);
  for (const kind of ['property="og', 'name="twitter']) {
    html = setMeta(html, `${kind}:title"`, head.title);
    html = setMeta(html, `${kind}:description"`, head.shareDescription);
    html = setMeta(html, `${kind}:image"`, image);
    html = setMeta(html, `${kind}:image:alt"`, head.title);
  }
  html = setMeta(html, 'property="og:image:secure_url"', image);
  html = replaceOne(html, /<link rel="image_src" href="[^"]*" \/>/, `<link rel="image_src" href="${image}" />`);
  html = setMeta(html, 'property="og:locale"', LOCALE[lang]);
  html = setMeta(html, 'property="og:locale:alternate"', LOCALE[lang === 'en' ? 'vi' : 'en']);
  if (route.kind === 'article') {
    html = setMeta(html, 'property="og:type"', 'article');
    html = setMeta(html, 'property="og:image:type"', 'image/png');
  }

  // <link rel="canonical"> and the alternates that follow it are one block in index.html
  const links = head.alternates
    ? [
        `<link rel="canonical" href="${siteUrl}${head.alternates[lang]}" />`,
        ...LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${siteUrl}${head.alternates[l]}" />`),
        `<link rel="alternate" hreflang="x-default" href="${siteUrl}${
          route.kind === 'home' ? '/' : head.alternates.en
        }" />`,
      ].join('\n    ')
    : '';
  html = replaceOne(html, /<link rel="canonical"[^>]*>(\s*<link rel="alternate"[^>]*>)*/, links);
  if (head.alternates) html = setMeta(html, 'property="og:url"', `${siteUrl}${head.alternates[lang]}`);
  else {
    html = replaceOne(html, /<meta property="og:url"[^>]*>/, '');
    html = setMeta(html, 'name="robots"', 'noindex, follow');
  }

  if (jsonLd) {
    const json = JSON.stringify(jsonLd).replace(/</g, '\\u003c');
    html = replaceOne(html, /<\/head>/, `  <script type="application/ld+json">${json}</script>\n  </head>`);
  }
  return replaceOne(
    html,
    /(<noscript>\s*<main [^>]*>)[\s\S]*?(<\/main>\s*<\/noscript>)/,
    `${/<noscript>\s*<main [^>]*>/.exec(template)[0]}\n${body}\n      </main>\n    </noscript>`,
  );
}

const link = (href, text) => `<a href="${esc(href)}" style="color:#60a5fa">${esc(text)}</a>`;

function homeBody(lang) {
  const { hero, about, works, contact } = PORTFOLIO_DATA[lang];
  return [
    `<h1>${esc(hero.name)} — ${esc(hero.title)}</h1>`,
    `<p>${esc(hero.tagline)}</p>`,
    ...about.paragraphs.map((text) => `<p>${esc(text)}</p>`),
    `<h2>${esc(works.heading)}</h2>`,
    `<ul>${works.featured
      .map((project) => `<li><strong>${esc(project.name)}</strong>: ${esc(project.description)}</li>`)
      .join('')}</ul>`,
    `<ul>${ARTICLES.map(
      (article) => `<li>${link(pageHead({ kind: 'article', lang, article }).alternates[lang], article.title[lang])}</li>`,
    ).join('')}</ul>`,
    `<p>${link(`mailto:${contact.email}`, contact.email)} · ${link(contact.cvUrl, contact.cvLabel)} · ${contact.socials
      .map((social) => link(social.href, social.label))
      .join(' · ')}</p>`,
  ].join('\n');
}

async function emit(path, html) {
  const file = fromRoot('dist', path);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, html);
  console.log(`  dist/${path.padEnd(38)} ${kb(Buffer.byteLength(html))}`);
}

console.log('Pages:');
for (const lang of LANGS) {
  await emit(`${lang}/index.html`, fill({ kind: 'home', lang }, { body: homeBody(lang) }));

  for (const article of ARTICLES) {
    const route = { kind: 'article', lang, article };
    const path = pageHead(route).alternates[lang];
    const source = await readFile(fromRoot('src/content/writing', `${article.slug}.${lang}.md`), 'utf8');
    const labels = { external: '', table: article.title[lang], copy: '', copied: '' };
    // "Copy" buttons do nothing without JavaScript
    const prose = renderToStaticMarkup(createElement(Prose, { blocks: parseMarkdown(source), labels })).replace(
      /<button[\s\S]*?<\/button>/g,
      '',
    );
    const body = `<h1>${esc(article.title[lang])}</h1>\n<p>${esc(article.summary[lang])}</p>\n${prose}`;
    const jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: article.title[lang],
      description: article.summary[lang],
      inLanguage: lang,
      datePublished: article.date,
      dateModified: article.updated ?? article.date,
      keywords: article.tags.join(', '),
      image: `${siteUrl}${pageHead(route).image}`,
      url: `${siteUrl}${path}`,
      author: { '@id': `${siteUrl}/#person` },
    };
    await emit(`${path.slice(1)}/index.html`, fill(route, { body, jsonLd }));
  }
}

const [lost, lostVi] = LANGS.map((lang) => pageHead({ kind: 'notFound', lang }).title);
await emit(
  '404.html',
  fill({ kind: 'notFound', lang: 'en' }, { body: `<h1>${esc(lost)}</h1>\n<p>${esc(lostVi)}</p>\n<p>${link('/en', 'English')} · ${link('/vi', 'Tiếng Việt')}</p>` }),
);
