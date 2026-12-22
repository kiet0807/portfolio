import { expect, it } from 'vitest';
import { PORTFOLIO_DATA } from '../data/portfolioData';
import { isInternalRouteHref, resolveRoute } from '../lib/router';

function shape(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(shape);
  if (value === null) return null;
  if (typeof value !== 'object') return typeof value;
  return Object.fromEntries(
    Object.entries(value).map(([key, child]) => [key, key === 'id' || key === 'kind' ? child : shape(child)]),
  );
}

function collectIds(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(collectIds);
  if (value === null || typeof value !== 'object') return [];
  return Object.entries(value).flatMap(([key, child]) =>
    key === 'id' && typeof child === 'string' ? [child] : collectIds(child),
  );
}

function expectHttps(href: string) {
  const url = new URL(href);
  expect(url.protocol, href).toBe('https:');
  expect(url.hostname, href).not.toBe('');
}

it('keeps English and Vietnamese fields, item counts, IDs, and link kinds aligned', () => {
  expect(shape(PORTFOLIO_DATA.vi)).toEqual(shape(PORTFOLIO_DATA.en));
});

it.each(['en', 'vi'] as const)('uses unique IDs throughout the %s data', (lang) => {
  const ids = collectIds(PORTFOLIO_DATA[lang]);
  expect(ids.length).toBeGreaterThan(0);
  expect(new Set(ids).size).toBe(ids.length);
});

it.each(['en', 'vi'] as const)('uses HTTPS project URLs and valid localized article routes in %s', (lang) => {
  const { featured, archive } = PORTFOLIO_DATA[lang].works;
  expect(featured.flatMap((project) => project.links).length).toBeGreaterThan(0);
  for (const project of featured) {
    for (const link of project.links) {
      if (link.kind === 'article' && isInternalRouteHref(link.href)) {
        const url = new URL(link.href, 'https://kietnguyen.io.vn');
        expect(url.origin).toBe('https://kietnguyen.io.vn');
        expect(resolveRoute(url.pathname, lang)).toMatchObject({ kind: 'article', lang });
      } else {
        expectHttps(link.href);
      }
    }
  }
  for (const project of archive) {
    if (project.href !== undefined) expectHttps(project.href);
  }
});
