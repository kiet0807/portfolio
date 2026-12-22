import { expect, it } from 'vitest';
import {
  ARTICLES, articleOgPath, articlePath, articleSource, findArticle, formatArticleDate, loadArticle,
} from '../content/articles';

const shareImages = import.meta.glob('../../public/og/*.png', { query: '?url' });

it('indexes Taiga MCP by a unique slug', () => {
  const slugs = ARTICLES.map((article) => article.slug);
  expect(slugs).toContain('taiga-mcp');
  expect(new Set(slugs).size).toBe(slugs.length);
  for (const article of ARTICLES) expect(findArticle(article.slug)).toBe(article);
  expect(findArticle(undefined)).toBeUndefined();
  expect(findArticle('missing')).toBeUndefined();
});

it.each(['en', 'vi'] as const)('loads and parses the %s Markdown for every published article', async (lang) => {
  for (const meta of ARTICLES) {
    const article = await loadArticle(meta.slug, lang);
    expect(article.meta).toBe(meta);
    expect(meta.title[lang].trim()).not.toBe('');
    expect(meta.summary[lang].trim()).not.toBe('');
    expect(meta.minutes[lang]).toBeGreaterThan(0);
    expect(article.blocks.some((block) => block.kind === 'heading')).toBe(true);
    expect(article.blocks.some((block) => block.kind === 'paragraph')).toBe(true);
    const headings = article.blocks.flatMap((block) => block.kind === 'heading' ? [block.id] : []);
    expect(new Set(headings).size).toBe(headings.length);
    expect(Object.keys(shareImages)).toContain(`../../public${articleOgPath(lang, meta.slug)}`);
  }
});

it('keeps distinct localized article text and stable paths', async () => {
  const [english, vietnamese] = await Promise.all([
    articleSource('taiga-mcp', 'en'), articleSource('taiga-mcp', 'vi'),
  ]);
  expect(english).not.toBe(vietnamese);
  expect(articlePath('en', 'taiga-mcp')).toBe('/en/writing/taiga-mcp');
  expect(articlePath('vi', 'taiga-mcp')).toBe('/vi/writing/taiga-mcp');
  expect(articleOgPath('vi', 'taiga-mcp')).toBe('/og/taiga-mcp-vi.png');
});

it('reports unknown slugs and missing Markdown sources', async () => {
  await expect(loadArticle('missing', 'en')).rejects.toThrow('Unknown article "missing".');
  await expect(articleSource('missing', 'vi')).rejects.toThrow('Missing vi markdown for article "missing".');
});

it('formats dates for the requested language and returns an incomplete date as given', () => {
  expect(formatArticleDate('2026-11-13', 'en')).toBe('Nov 13, 2026');
  expect(formatArticleDate('2026-11-13', 'vi')).toMatch(/^13\D+11\D+2026$/);
  expect(formatArticleDate('2026-11', 'vi')).toBe('2026-11');
});
