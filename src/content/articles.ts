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
    slug: 'multi-agent-workflow',
    date: '2026-12-22',
    title: {
      en: 'One coordinator, several coders: how I run AI agents on side projects',
      vi: 'Một người điều phối, nhiều người viết code: cách tôi chạy AI agent cho dự án cá nhân',
    },
    summary: {
      en: 'How I run Claude, Codex and Antigravity as a small team across my own products: a rule book above the repositories, a brief-implement-review loop where the coordinator reads logs against reports, a model chosen per step, clear rules for when quota runs out, and hard limits for a shared machine.',
      vi: 'Cách tôi vận hành Claude, Codex và Antigravity như một nhóm nhỏ cho các sản phẩm của mình: một bộ quy tắc đặt phía trên các repository, vòng lặp brief, làm, review với người điều phối đối chiếu log với báo cáo, chọn model theo từng bước, quy tắc rõ ràng khi hết quota, và giới hạn cứng cho một máy dùng chung.',
    },
    tags: ['AI agents', 'Claude Code', 'Codex', 'Workflow'],
    minutes: { en: 9, vi: 11 },
  },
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
  {
    slug: 'ai-agent-setup',
    date: '2026-11-12',
    updated: '2026-11-23',
    title: {
      en: 'Write the rules once, and four AI agents follow them',
      vi: 'Viết quy tắc một lần, bốn AI agent cùng làm theo',
    },
    summary: {
      en: 'How I set up a frontend repository so that Claude Code, Codex, Gemini CLI and Copilot all read one source of rules: AGENTS.md at the root, skills loaded on demand, three subagents with a model sized to each job, a hook that carries work across sessions, and a linter for the agent configuration itself.',
      vi: 'Cách tôi cấu hình một repository frontend để Claude Code, Codex, Gemini CLI và Copilot cùng đọc một nguồn quy tắc: AGENTS.md làm gốc, skill tải theo nhu cầu, ba subagent chọn model theo việc, hook nối các phiên với nhau, và một linter cho chính cấu hình agent.',
    },
    tags: ['AI agents', 'Claude Code', 'Developer experience', 'Tooling'],
    minutes: { en: 8, vi: 9 },
  },
  {
    slug: 'typescript-migration',
    date: '2026-11-12',
    title: {
      en: 'Moving 1,600+ JavaScript files to strict TypeScript in 10 days',
      vi: 'Chuyển hơn 1.600 file JavaScript sang TypeScript strict trong 10 ngày',
    },
    summary: {
      en: 'How a production order management frontend went from JavaScript to strict TypeScript in ten days: ten months of structure first, small batches, AI agents with guardrails, and the real bugs that typing the data layer uncovered.',
      vi: 'Cách frontend của một hệ thống quản lý đơn hàng đang chạy production chuyển từ JavaScript sang TypeScript strict trong mười ngày: mười tháng dựng cấu trúc trước, chia lô nhỏ, AI agent có kiểm soát, và những lỗi thật mà việc đặt type tìm ra.',
    },
    tags: ['TypeScript', 'React', 'Refactoring', 'AI agents'],
    minutes: { en: 5, vi: 6 },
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
