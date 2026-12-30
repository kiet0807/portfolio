import { expect, it } from 'vitest';
import { parseInline, parseMarkdown, plainText } from '../lib/markdown';

it('parses nested formatting and extracts readable text', () => {
  const nodes = parseInline('**Run `npm test`** then *review*.');
  expect(nodes).toEqual([
    { kind: 'strong', children: [{ kind: 'text', text: 'Run ' }, { kind: 'code', text: 'npm test' }] },
    { kind: 'text', text: ' then ' },
    { kind: 'em', children: [{ kind: 'text', text: 'review' }] },
    { kind: 'text', text: '.' },
  ]);
  expect(plainText(nodes)).toBe('Run npm test then review.');
});

it('keeps unsupported destinations and escaped formatting as text', () => {
  for (const href of ['http://example.test', '//example.test', 'ftp://example.test']) {
    const source = `[example](${href})`;
    expect(parseInline(source)).toEqual([{ kind: 'text', text: source }]);
  }
  expect(plainText(parseInline('\\*literal\\*'))).toBe('*literal*');
});

it('accepts HTTPS, internal paths and fragment links', () => {
  for (const href of ['https://example.test/docs', '/vi', '#doi-moi']) {
    expect(parseInline(`[Read](${href})`)).toEqual([
      { kind: 'link', href, children: [{ kind: 'text', text: 'Read' }] },
    ]);
  }
});

it('reads _underscores_ as emphasis and leaves snake_case alone', () => {
  expect(parseInline('checked _before_ anything')).toEqual([
    { kind: 'text', text: 'checked ' },
    { kind: 'em', children: [{ kind: 'text', text: 'before' }] },
    { kind: 'text', text: ' anything' },
  ]);
  expect(parseInline('_"Còn gì?"_, rồi')[0]).toEqual({
    kind: 'em',
    children: [{ kind: 'text', text: '"Còn gì?"' }],
  });
  for (const plain of ['user_story_id', '_private', 'a _ b', '_open snake_case']) {
    expect(parseInline(plain)).toEqual([{ kind: 'text', text: plain }]);
  }
});

it('normalizes Vietnamese heading IDs and keeps them unique when a suffix is already taken', () => {
  const blocks = parseMarkdown('## Đổi mới\r\n### Đổi mới 2\r\n## Đổi *mới*\r\n## Đổi mới');
  expect(blocks).toMatchObject([
    { kind: 'heading', level: 2, id: 'doi-moi', text: 'Đổi mới' },
    { kind: 'heading', level: 3, id: 'doi-moi-2', text: 'Đổi mới 2' },
    { kind: 'heading', level: 2, id: 'doi-moi-3', text: 'Đổi mới' },
    { kind: 'heading', level: 2, id: 'doi-moi-4', text: 'Đổi mới' },
  ]);
});

it('keeps list continuations, grouped quotes and fenced code in their respective blocks', () => {
  const blocks = parseMarkdown([
    'First line', 'continues here.', '', '1. One', '2. Two', '   continues.', '',
    '- Unordered', '', '> First quote line', '> Second quote line', '',
    '```ts', '## stays inside the fence', '```',
  ].join('\n'));
  expect(blocks).toMatchObject([
    { kind: 'paragraph', content: [{ text: 'First line continues here.' }] },
    { kind: 'list', ordered: true, items: [[{ text: 'One' }], [{ text: 'Two continues.' }]] },
    { kind: 'list', ordered: false, items: [[{ text: 'Unordered' }]] },
    { kind: 'quote', content: [{ text: 'First quote line Second quote line' }] },
    { kind: 'code', lang: 'ts', text: '## stays inside the fence' },
  ]);
});

it('keeps pipes inside table code cells and pads short rows', () => {
  const [table] = parseMarkdown('| Input | Output |\n| --- | :---: |\n| `a|b` | a\\|b |\n| short |');
  expect(table).toEqual({
    kind: 'table',
    head: [[{ kind: 'text', text: 'Input' }], [{ kind: 'text', text: 'Output' }]],
    rows: [
      [[{ kind: 'code', text: 'a|b' }], [{ kind: 'text', text: 'a|b' }]],
      [[{ kind: 'text', text: 'short' }], []],
    ],
  });
});
