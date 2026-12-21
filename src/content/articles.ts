import type { Block } from '../lib/markdown';
import type { Language } from '../store/useLabStore';

export interface ArticleMeta {
  readonly slug: string;
  readonly date: string;
  readonly updated?: string;
  readonly title: Record<Language, string>;
  readonly summary: Record<Language, string>;
  readonly tags: readonly string[];
  readonly minutes: Record<Language, number>;
}

export interface Article {
  readonly meta: ArticleMeta;
  readonly blocks: readonly Block[];
}

export const WRITING_SEGMENT = 'writing';

export const ARTICLES: readonly ArticleMeta[] = [
  {
    slug: 'taiga-mcp',
    date: '2026-11-13',
    title: {
      en: 'Letting Claude read and write Taiga: an MCP server from scratch',
      vi: 'Cho Claude đọc và ghi Taiga: dựng một server MCP từ đầu',
    },
    summary: {
      en: 'How I built taiga-mcp, an open-source MCP server for Taiga: tools designed for a model as the reader, attachments read as an overview first, a hosted server that stores nothing, and writing behind three locks, with no delete.',
      vi: 'Cách tôi xây taiga-mcp, server MCP mã nguồn mở cho Taiga: tool thiết kế cho người đọc là model, file đính kèm đọc theo bản tóm lược trước, bản hosted không lưu gì, và quyền ghi sau ba lớp khóa, không có xóa.',
    },
    tags: ['MCP', 'AI agents', 'OAuth', 'TypeScript'],
    minutes: { en: 10, vi: 11 },
  },
];

export function articlePath(lang: Language, slug: string): string {
  return `/${lang}/${WRITING_SEGMENT}/${slug}`;
}

export function articleOgPath(lang: Language, slug: string): string {
  return `/og/${slug}-${lang}.png`;
}

export function findArticle(slug: string | undefined): ArticleMeta | undefined {
  return ARTICLES.find((article) => article.slug === slug);
}

export function formatArticleDate(iso: string, lang: Language): string {
  const [year, month, day] = iso.split('-').map(Number);
  if (!year || !month || !day) return iso;
  const date = new Date(Date.UTC(year, month - 1, day));
  return new Intl.DateTimeFormat(lang === 'vi' ? 'vi-VN' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

// Each markdown text is split into its own lazy Vite chunk and fetched on demand.
const SOURCES = import.meta.glob<string>('./writing/*.md', { query: '?raw', import: 'default' });

export async function articleSource(slug: string, lang: Language): Promise<string> {
  const load = SOURCES[`./writing/${slug}.${lang}.md`];
  if (!load) throw new Error(`Missing ${lang} markdown for article "${slug}".`);
  return load();
}

export async function loadArticle(slug: string, lang: Language): Promise<Article> {
  const meta = findArticle(slug);
  if (!meta) throw new Error(`Unknown article "${slug}".`);
  const [source, { parseMarkdown }] = await Promise.all([
    articleSource(slug, lang),
    import('../lib/markdown'),
  ]);
  return { meta, blocks: parseMarkdown(source) };
}
