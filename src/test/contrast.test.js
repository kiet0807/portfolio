import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrastRatio } from '../lib/contrast';

// Read from disk: Vitest replaces imported CSS with an empty module.
const css = readFileSync('src/index.css', 'utf8');

function token(selector, name) {
  const start = css.indexOf(selector);
  const block = css.slice(start, css.indexOf('\n}', start));
  const match = new RegExp(`--c-${name}:\\s*(\\d+) (\\d+) (\\d+);`).exec(block);
  if (start === -1 || !match) throw new Error(`--c-${name} not found in ${selector}`);
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

// Text sits on the canvas and on the glass cards, whose lightest tint in the dark theme is --c-iris.
const themes = [
  { name: 'dark', selector: "html[data-theme='dark'] {", backgrounds: ['bg', 'iris'] },
  { name: 'light', selector: "html[data-theme='light'] {", backgrounds: ['bg'] },
];

describe.each(themes)('$name theme', ({ selector, backgrounds }) => {
  for (const background of backgrounds) {
    it.each(['ink', 'body', 'steel', 'cyan'])(`%s text is readable on ${background}`, (text) => {
      expect(contrastRatio(token(selector, text), token(selector, background))).toBeGreaterThanOrEqual(4.5);
    });
  }
});
