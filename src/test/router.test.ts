// @vitest-environment jsdom

import { afterEach, expect, it, vi } from 'vitest';
import { findArticle } from '../content/articles';
import {
  isInternalRouteHref,
  NAVIGATE_EVENT,
  navigateTo,
  resolveRoute,
  routePathForLang,
  syncDocumentHeadForRoute,
} from '../lib/router';

afterEach(() => {
  vi.restoreAllMocks();
  window.history.replaceState(null, '', '/');
  document.head.replaceChildren();
  document.documentElement.removeAttribute('lang');
  delete document.documentElement.dataset.lang;
});

it('uses the fallback language for the root and the prefix for localized home routes', () => {
  expect(resolveRoute('/', 'vi')).toEqual({ kind: 'home', lang: 'vi', explicitLangPrefix: false });
  expect(resolveRoute('/en/', 'vi')).toEqual({ kind: 'home', lang: 'en', explicitLangPrefix: true });
});

it('looks up article metadata and rejects unknown or extra route segments', () => {
  expect(resolveRoute('/vi/writing/taiga-mcp', 'en')).toEqual({
    kind: 'article', lang: 'vi', slug: 'taiga-mcp', article: findArticle('taiga-mcp'),
  });
  expect(resolveRoute('/vi/writing/missing', 'en')).toEqual({ kind: 'notFound', lang: 'vi' });
  expect(resolveRoute('/en/writing/taiga-mcp/extra', 'vi')).toEqual({ kind: 'notFound', lang: 'en' });
  expect(resolveRoute('/fr/writing/taiga-mcp', 'vi')).toEqual({ kind: 'notFound', lang: 'vi' });
});

it('keeps the article slug or home prefix when switching language', () => {
  expect(routePathForLang(resolveRoute('/en/writing/taiga-mcp', 'en'), 'vi')).toBe('/vi/writing/taiga-mcp');
  expect(routePathForLang(resolveRoute('/en', 'en'), 'vi')).toBe('/vi');
  expect(routePathForLang(resolveRoute('/', 'en'), 'vi')).toBe('/');
  expect(routePathForLang(resolveRoute('/missing', 'en'), 'vi')).toBe('/vi');
});

it('recognizes SPA links while leaving PDF downloads and external links to the browser', () => {
  expect(isInternalRouteHref('/vi/writing/taiga-mcp')).toBe(true);
  expect(isInternalRouteHref('/cv-en.pdf')).toBe(false);
  expect(isInternalRouteHref('https://example.test/docs')).toBe(false);
  expect(isInternalRouteHref('//example.test/docs')).toBe(false);
});

it('pushes or replaces history and delivers the hash on every navigation', () => {
  const push = vi.spyOn(window.history, 'pushState');
  const replace = vi.spyOn(window.history, 'replaceState');
  const onNavigate = vi.fn<(event: Event) => void>();
  window.addEventListener(NAVIGATE_EVENT, onNavigate);

  try {
    navigateTo('/en?from=palette#works');
    navigateTo('/en?from=palette#works');
    navigateTo('/vi#contact', { replace: true });

    expect(push).toHaveBeenCalledExactlyOnceWith(null, '', '/en?from=palette#works');
    expect(replace).toHaveBeenCalledExactlyOnceWith(null, '', '/vi#contact');
    expect(window.location.pathname).toBe('/vi');
    expect(onNavigate.mock.calls).toEqual(['#works', '#works', '#contact'].map((hash) => [
      expect.objectContaining({ detail: { hash } }),
    ]));
  } finally {
    window.removeEventListener(NAVIGATE_EVENT, onNavigate);
  }
});

it('sets article metadata in the language of the route and leaves canonical intact on a 404', () => {
  const description = document.createElement('meta');
  description.name = 'description';
  const canonical = document.createElement('link');
  canonical.rel = 'canonical';
  document.head.append(description, canonical);

  const route = resolveRoute('/vi/writing/taiga-mcp', 'en');
  syncDocumentHeadForRoute(route, 'en');

  expect(document.documentElement.lang).toBe('vi');
  expect(document.documentElement.dataset.lang).toBe('vi');
  expect(document.title).toContain('Cho Claude đọc và ghi Taiga');
  expect(description.content).toBe(findArticle('taiga-mcp')?.summary.vi);
  expect(canonical.href).toBe('https://kietnguyen.io.vn/vi/writing/taiga-mcp');

  syncDocumentHeadForRoute(resolveRoute('/vi/missing', 'vi'), 'vi');
  expect(document.title).toContain('Không tìm thấy trang');
  expect(canonical.href).toBe('https://kietnguyen.io.vn/vi/writing/taiga-mcp');
});
