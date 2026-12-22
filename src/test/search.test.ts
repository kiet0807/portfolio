import { expect, it } from 'vitest';
import { matchesQuery, normalizeText } from '../lib/search';

it('normalizes Vietnamese accents, letter đ, case, and surrounding whitespace', () => {
  expect(normalizeText('  ĐỔI giao diện  ')).toBe('doi giao dien');
});

it('matches every search term in any order, regardless of accents or spacing', () => {
  expect(matchesQuery('TAIGA \t dự  án', 'Dự án Taiga MCP')).toBe(true);
  expect(matchesQuery('liên hệ', 'lien he email')).toBe(true);
  expect(matchesQuery('taiga react', 'Dự án Taiga MCP')).toBe(false);
});

it('matches every entry for a blank query', () => {
  expect(matchesQuery('', 'Selected works')).toBe(true);
  expect(matchesQuery(' \t\n', '')).toBe(true);
});
