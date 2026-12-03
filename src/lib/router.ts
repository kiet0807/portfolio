import {
  articlePath,
  findArticle,
  WRITING_SEGMENT,
  type ArticleMeta,
} from '../content/articles';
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

  const name = lang === 'vi' ? 'Kiệt Nguyễn (Kai)' : 'Kiet Nguyen (Kai)';
  let title =
    lang === 'en'
      ? 'Kiet Nguyen (Kai) — Frontend & AI-Native Developer'
      : 'Kiệt Nguyễn (Kai) — Lập Trình Viên Frontend & AI-Native';
  let description =
    lang === 'en'
      ? 'Kiet Nguyen (Kai) — Frontend & AI-Native Developer with 6+ years of experience in Ho Chi Minh City specializing in E-commerce, Order Management Systems (OMS), and large-scale React & TypeScript architecture.'
      : 'Kiệt Nguyễn (Kai) — Lập trình viên Frontend & AI-Native với hơn 6 năm kinh nghiệm tại TP. Hồ Chí Minh, chuyên sâu E-commerce, hệ thống OMS và kiến trúc React & TypeScript quy mô lớn.';
  let canonicalPath = route.kind === 'home' && route.explicitLangPrefix ? `/${lang}` : '/';

  if (route.kind === 'article') {
    title = `${route.article.title[lang]} · ${name}`;
    description = route.article.summary[lang];
    canonicalPath = articlePath(lang, route.slug);
  } else if (route.kind === 'notFound') {
    title = lang === 'en' ? `Page not found · ${name}` : `Không tìm thấy trang · ${name}`;
  }

  document.title = title;

  const descMeta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
  if (descMeta) descMeta.content = description;

  const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (canonical && route.kind !== 'notFound') {
    canonical.href = `${SITE_ORIGIN}${canonicalPath}`;
  }
}
