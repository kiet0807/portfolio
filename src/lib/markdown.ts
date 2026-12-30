/**
 * Safe, zero-dependency Markdown AST parser for engineering articles in `src/content/writing`.
 * Produces typed React-renderable AST nodes (never raw HTML) and validates link protocols.
 */

export type Inline =
  | { readonly kind: 'text'; readonly text: string }
  | { readonly kind: 'code'; readonly text: string }
  | { readonly kind: 'strong' | 'em'; readonly children: readonly Inline[] }
  | { readonly kind: 'link'; readonly href: string; readonly children: readonly Inline[] };

export type Block =
  | {
      readonly kind: 'heading';
      readonly level: 2 | 3;
      readonly id: string;
      readonly text: string;
      readonly content: readonly Inline[];
    }
  | { readonly kind: 'paragraph'; readonly content: readonly Inline[] }
  | { readonly kind: 'list'; readonly ordered: boolean; readonly items: readonly (readonly Inline[])[] }
  | { readonly kind: 'quote'; readonly content: readonly Inline[] }
  | { readonly kind: 'code'; readonly lang: string; readonly text: string }
  | {
      readonly kind: 'table';
      readonly head: readonly (readonly Inline[])[];
      readonly rows: readonly (readonly (readonly Inline[])[])[];
    };

const FENCE = /^```(\w*)\s*$/;
const HEADING = /^(#{2,3})\s+(.+)$/;
const BULLET = /^[-*]\s+/;
const NUMBERED = /^\d+\.\s+/;
const TABLE_ROW = /^\|.*\|\s*$/;
const TABLE_RULE = /^\|(\s*:?-{3,}:?\s*\|)+\s*$/;

function startsBlock(line: string): boolean {
  return (
    FENCE.test(line) ||
    HEADING.test(line) ||
    BULLET.test(line) ||
    NUMBERED.test(line) ||
    line.startsWith('>') ||
    TABLE_ROW.test(line)
  );
}

function tableCells(line: string): string[] {
  const inner = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  const cells: string[] = [];
  let cell = '';
  let inCode = false;
  for (let i = 0; i < inner.length; i++) {
    const ch = inner[i] ?? '';
    if (ch === '\\' && inner[i + 1] === '|') {
      cell += '|';
      i++;
    } else if (ch === '`') {
      inCode = !inCode;
      cell += ch;
    } else if (ch === '|' && !inCode) {
      cells.push(cell.trim());
      cell = '';
    } else {
      cell += ch;
    }
  }
  cells.push(cell.trim());
  return cells;
}

const WORD = /[\p{L}\p{N}_]/u;

function findClosing(source: string, marker: '**' | '*' | '_', from: number): number {
  for (let i = from; i < source.length; i++) {
    const ch = source[i];
    if (ch === '\\') {
      i++;
      continue;
    }
    if (ch === '`') {
      const end = source.indexOf('`', i + 1);
      if (end > -1) i = end;
      continue;
    }
    if (marker === '*' && source.startsWith('**', i)) {
      i++;
      continue;
    }
    // snake_case is a word, not emphasis
    if (marker === '_' && WORD.test(source[i + 1] ?? '')) continue;
    if (source.startsWith(marker, i) && source[i - 1] !== ' ') return i;
  }
  return -1;
}

const SAFE_HREF = /^(https:\/\/|\/(?!\/)|#)/;

export function parseInline(source: string): Inline[] {
  const out: Inline[] = [];
  let text = '';
  const flush = () => {
    if (text !== '') out.push({ kind: 'text', text });
    text = '';
  };

  let i = 0;
  while (i < source.length) {
    const ch = source[i] ?? '';
    const next = source[i + 1] ?? '';

    if (ch === '\\' && next !== '') {
      text += next;
      i += 2;
      continue;
    }
    if (ch === '`') {
      const end = source.indexOf('`', i + 1);
      if (end > i + 1) {
        flush();
        out.push({ kind: 'code', text: source.slice(i + 1, end) });
        i = end + 1;
        continue;
      }
    }
    if (ch === '*' && next === '*' && !/\s/.test(source[i + 2] ?? ' ')) {
      const end = findClosing(source, '**', i + 2);
      if (end > i + 2) {
        flush();
        out.push({ kind: 'strong', children: parseInline(source.slice(i + 2, end)) });
        i = end + 2;
        continue;
      }
    }
    const opensEmphasis =
      (ch === '*' && next !== '*') || (ch === '_' && !WORD.test(source[i - 1] ?? '') && next !== '_');
    if (opensEmphasis && !/\s/.test(next || ' ')) {
      const end = findClosing(source, ch === '_' ? '_' : '*', i + 1);
      if (end > i + 1) {
        flush();
        out.push({ kind: 'em', children: parseInline(source.slice(i + 1, end)) });
        i = end + 1;
        continue;
      }
    }
    if (ch === '[') {
      const middle = source.indexOf('](', i + 1);
      const end = middle > -1 ? source.indexOf(')', middle + 2) : -1;
      const href = end > -1 ? source.slice(middle + 2, end) : '';
      if (middle > i + 1 && SAFE_HREF.test(href)) {
        flush();
        out.push({ kind: 'link', href, children: parseInline(source.slice(i + 1, middle)) });
        i = end + 1;
        continue;
      }
    }
    text += ch;
    i += 1;
  }
  flush();
  return out;
}

export function plainText(nodes: readonly Inline[]): string {
  return nodes.map((node) => ('children' in node ? plainText(node.children) : node.text)).join('');
}

export function slugify(text: string): string {
  const slug = text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'section';
}

export function parseMarkdown(source: string): Block[] {
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  const blocks: Block[] = [];
  const used = new Set<string>();
  const nextSuffix = new Map<string, number>();
  const uniqueId = (base: string) => {
    let id = base;
    let suffix = nextSuffix.get(base) ?? 2;
    while (used.has(id)) {
      id = `${base}-${suffix++}`;
    }
    used.add(id);
    nextSuffix.set(base, suffix);
    return id;
  };

  let i = 0;
  while (i < lines.length) {
    const line = lines[i] ?? '';
    if (line.trim() === '') {
      i++;
      continue;
    }

    const fence = FENCE.exec(line);
    if (fence) {
      const body: string[] = [];
      i++;
      while (i < lines.length && !/^```\s*$/.test(lines[i] ?? '')) body.push(lines[i++] ?? '');
      i++;
      blocks.push({ kind: 'code', lang: fence[1] ?? '', text: body.join('\n') });
      continue;
    }

    const heading = HEADING.exec(line);
    if (heading) {
      const content = parseInline((heading[2] ?? '').trim());
      const text = plainText(content);
      blocks.push({
        kind: 'heading',
        level: heading[1] === '##' ? 2 : 3,
        id: uniqueId(slugify(text)),
        text,
        content,
      });
      i++;
      continue;
    }

    if (BULLET.test(line) || NUMBERED.test(line)) {
      const ordered = NUMBERED.test(line);
      const marker = ordered ? NUMBERED : BULLET;
      const items: Inline[][] = [];
      while (i < lines.length && marker.test(lines[i] ?? '')) {
        let item = (lines[i] ?? '').replace(marker, '');
        i++;
        while (i < lines.length && /^\s{2,}\S/.test(lines[i] ?? '')) item += ` ${(lines[i++] ?? '').trim()}`;
        items.push(parseInline(item));
      }
      blocks.push({ kind: 'list', ordered, items });
      continue;
    }

    if (TABLE_ROW.test(line) && TABLE_RULE.test(lines[i + 1] ?? '')) {
      const head = tableCells(line);
      i += 2;
      const rows: Inline[][][] = [];
      while (i < lines.length && TABLE_ROW.test(lines[i] ?? '')) {
        const cells = tableCells(lines[i++] ?? '');
        rows.push(head.map((_, c) => parseInline(cells[c] ?? '')));
      }
      blocks.push({ kind: 'table', head: head.map((cell) => parseInline(cell)), rows });
      continue;
    }

    if (line.startsWith('>')) {
      const parts: string[] = [];
      while (i < lines.length && (lines[i] ?? '').startsWith('>'))
        parts.push((lines[i++] ?? '').replace(/^>\s?/, ''));
      blocks.push({ kind: 'quote', content: parseInline(parts.join(' ')) });
      continue;
    }

    const parts: string[] = [];
    while (
      i < lines.length &&
      (lines[i] ?? '').trim() !== '' &&
      (parts.length === 0 || !startsBlock(lines[i] ?? ''))
    ) {
      parts.push((lines[i++] ?? '').trim());
    }
    blocks.push({ kind: 'paragraph', content: parseInline(parts.join(' ')) });
  }
  return blocks;
}
