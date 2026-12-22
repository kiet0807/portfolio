// @vitest-environment jsdom

import { expect, it } from 'vitest';
import source from '../../public/sitemap.xml?raw';
import { ARTICLES, articlePath } from '../content/articles';
import { resolveRoute } from '../lib/router';

it('lists the homepage variants and every published article route exactly once', () => {
  const site = 'https://kietnguyen.io.vn';
  const xml = new DOMParser().parseFromString(source.replace(/__SITE_URL__/g, site), 'application/xml');
  expect(xml.querySelector('parsererror')).toBeNull();
  expect(xml.documentElement.localName).toBe('urlset');

  const paths = [...xml.querySelectorAll('url > loc')].map((entry) => {
    const url = new URL(entry.textContent?.trim() ?? '');
    expect(url.origin).toBe(site);
    expect(url.search + url.hash).toBe('');
    expect(resolveRoute(url.pathname, 'en').kind).not.toBe('notFound');
    return url.pathname;
  });

  const articlePaths = ARTICLES.flatMap(({ slug }) => [articlePath('en', slug), articlePath('vi', slug)]);
  expect(paths.sort()).toEqual(['/', '/en', '/vi', ...articlePaths].sort());
});
