// @vitest-environment jsdom

import { expect, it } from 'vitest';
import html from '../../index.html?raw';

const page = new DOMParser().parseFromString(html, 'text/html');
const shareText = 'Frontend developer in Ho Chi Minh City. I build and run web and 3D products with React, TypeScript and Three.js.';
const internalMetrics = /(?:-50\s*%|1\.6\s*k|800\s*\+|release cycle|strict ts files|test files)/i;

it('has a title and standard page description in the static head', () => {
  expect(page.title).toContain('Kiet Nguyen (Kai)');
  expect(page.head.querySelector('meta[name="description"]')?.getAttribute('content')).toMatch(/\S/);
});

it('includes populated Open Graph and Twitter card tags', () => {
  for (const property of ['type', 'site_name', 'title', 'description', 'url', 'image', 'image:alt', 'locale']) {
    expect(page.head.querySelector(`meta[property="og:${property}"]`)?.getAttribute('content')).toMatch(/\S/);
  }
  for (const name of ['card', 'title', 'description', 'image', 'image:alt']) {
    expect(page.head.querySelector(`meta[name="twitter:${name}"]`)?.getAttribute('content')).toMatch(/\S/);
  }
});

it.each(['property="og:description"', 'name="twitter:description"'])('uses the public share text for %s', (attribute) => {
  const content = page.head.querySelector(`meta[${attribute}]`)?.getAttribute('content');
  expect(content).toBe(shareText);
  expect(content).not.toMatch(internalMetrics);
});

it('shows the three project and role highlights in the static fallback', () => {
  const items = [...page.querySelectorAll('noscript li')].map((item) => item.textContent?.trim());
  expect(items).toEqual(expect.arrayContaining([
    'Primary frontend developer of Onflow OMS: feature-based modules, redesigned UI/UX, strict TypeScript',
    'Built the Onflow Fulfillment Connect console from an empty repository to production',
    'Builds and runs own products: Seek to Know, Song Duyên, MiniClass, Taiga MCP',
  ]));
  expect(items.join(' ')).not.toMatch(internalMetrics);
});
