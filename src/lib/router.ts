import {
  articlePath,
  findArticle,
  WRITING_SEGMENT,
  type ArticleMeta,
} from '../content/articles';
import { pageHead } from './pageHead';
import type { Language } from '../store/useLabStore';

export type AppRoute =
  | { kind: 'home'; lang: Language; explicitLangPrefix: boolean }
  | { kind: 'article'; lang: Language; slug: string; article: ArticleMeta }
  | { kind: 'notFound'; lang: Language };

export const NAVIGATE_EVENT = 'kai:navigate';
const SITE_ORIGIN = 'https://kietnguyen.io.vn';

function isLang(value: string | undefined): value is Language {
  return value === 'en' || value === 'vi';
}

export function resolveRoute(pathname: string, fallbackLang: Language): AppRoute {
  const segments = pathname.split('/').filter(Boolean);

  if (segments.length === 0) {
    return { kind: 'home', lang: fallbackLang, explicitLangPrefix: false };
  }

  const [first, second, third] = segments;

  if (isLang(first)) {
    if (segments.length === 1) {
      return { kind: 'home', lang: first, explicitLangPrefix: true };
    }
    if (segments.length === 3 && second === WRITING_SEGMENT) {
      const article = findArticle(third);
      if (article) {
        return { kind: 'article', lang: first, slug: article.slug, article };
      }
    }
    return { kind: 'notFound', lang: first };
  }

  return { kind: 'notFound', lang: fallbackLang };
}

export function routePathForLang(route: AppRoute, nextLang: Language): string {
  if (route.kind === 'article') {
    return articlePath(nextLang, route.slug);
  }
  if (route.kind === 'home') {
    return route.explicitLangPrefix ? `/${nextLang}` : '/';
  }
  return `/${nextLang}`;
}

/**
 * Checks whether a link href points to an internal SPA route (e.g. `/en/writing/taiga-mcp`).
 */
export function isInternalRouteHref(href: string): boolean {
  return href.startsWith('/') && !href.startsWith('//') && !href.endsWith('.pdf');
}

/**
 * Performs smooth client-side SPA navigation without reloading the WebGL canvas or audio engine.
 */
export function navigateTo(target: string, options?: { replace?: boolean }): void {
  if (typeof window === 'undefined') return;
  const url = new URL(target, window.location.origin);
  const nextUrl = `${url.pathname}${url.search}${url.hash}`;
  const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;

  if (nextUrl !== currentUrl) {
    if (options?.replace) {
      window.history.replaceState(null, '', nextUrl);
    } else {
      window.history.pushState(null, '', nextUrl);
    }
  }
  window.dispatchEvent(new CustomEvent(NAVIGATE_EVENT, { detail: { hash: url.hash } }));
}

export function syncDocumentHeadForRoute(route: AppRoute, activeLang: Language): void {
  if (typeof document === 'undefined') return;
  const lang = route.kind === 'article' ? route.lang : activeLang;
  document.documentElement.lang = lang;
  document.documentElement.dataset.lang = lang;

  const head = pageHead(route.kind === 'article' ? route : { kind: route.kind, lang });
  document.title = head.title;

  const descMeta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
  if (descMeta) descMeta.content = head.description;

  if (!head.alternates) return;
  const canonicalPath =
    route.kind === 'home' && !route.explicitLangPrefix ? '/' : head.alternates[lang];
  const hrefs: Record<string, string> = {
    'link[rel="canonical"]': canonicalPath,
    'link[hreflang="en"]': head.alternates.en,
    'link[hreflang="vi"]': head.alternates.vi,
    'link[hreflang="x-default"]': route.kind === 'home' ? '/' : head.alternates.en,
  };
  for (const [selector, path] of Object.entries(hrefs)) {
    const link = document.querySelector<HTMLLinkElement>(selector);
    if (link) link.href = `${SITE_ORIGIN}${path}`;
  }
}
