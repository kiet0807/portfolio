/* global document, window, getComputedStyle */
/**
 * Opens the built site in a real browser, served the way the host serves it (the headers of
 * vercel.json, 404.html with status 404), and checks what unit tests cannot see.
 *
 *   npm run build && npm run check:browser
 *
 * Environment: CHROME_PATH (browser binary), SHOTS=<folder> (also save screenshots there).
 */
import { existsSync } from 'node:fs';
import { mkdir, readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';
import puppeteer from 'puppeteer-core';
import { fromRoot } from './lib.mjs';

const CHROME =
  process.env.CHROME_PATH ??
  [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ].find((path) => existsSync(path));
if (!CHROME) {
  console.error('Chrome not found. Set CHROME_PATH to a Chrome/Chromium binary.');
  process.exit(1);
}

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.pdf': 'application/pdf',
};
const { headers } = JSON.parse(await readFile(fromRoot('vercel.json'), 'utf8'));
const siteHeaders = headers
  .find((rule) => rule.source === '/(.*)')
  .headers.filter(({ key }) => key !== 'Strict-Transport-Security');

const server = createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  for (const { key, value } of siteHeaders) res.setHeader(key, value);
  if (path.startsWith('/api/')) return res.setHeader('Content-Type', 'application/json').end('{"ai":false}');
  const file = [path, join(path, 'index.html')]
    .map((p) => fromRoot('dist', `.${p}`))
    .find((p) => extname(p) && existsSync(p));
  res.statusCode = file ? 200 : 404;
  res.setHeader('Content-Type', TYPES[extname(file ?? '.html')] ?? 'application/octet-stream');
  res.end(await readFile(file ?? fromRoot('dist/404.html')));
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;

let failures = 0;
function check(name, ok, detail = '') {
  if (!ok) failures += 1;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || !detail ? '' : `: ${detail}`}`);
}
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/* ----------------------------- Pages without JavaScript ----------------------------- */
const PAGES = [
  ['/', 200, 'en', 'Kiet Nguyen'],
  ['/en', 200, 'en', 'Kiet Nguyen'],
  ['/vi', 200, 'vi', 'Lập Trình Viên'],
  ['/en/writing/taiga-mcp', 200, 'en', 'Letting Claude read and write Taiga'],
  ['/vi/writing/taiga-mcp', 200, 'vi', 'Cho Claude đọc và ghi Taiga'],
  ['/en/no-such-page', 404, 'en', 'Page not found'],
];
for (const [path, status, lang, title] of PAGES) {
  const response = await fetch(origin + path);
  const html = await response.text();
  const got = /<title>([^<]*)/.exec(html)?.[1] ?? '';
  check(
    `${path} answers ${status} in ${lang} with its own title`,
    response.status === status && html.includes(`<html lang="${lang}"`) && got.includes(title),
    `${response.status}, "${got}"`,
  );
}

/* ----------------------------------- In the browser ---------------------------------- */
const shots = process.env.SHOTS;
if (shots) await mkdir(shots, { recursive: true });
const browser = await puppeteer.launch({ executablePath: CHROME, args: ['--mute-audio'] });

async function open(path, { width, height, reduced = false, mobile = false }) {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  const seen = { errors: [], audio: [] };
  page.on('console', (message) => {
    if (message.type() === 'error') seen.errors.push(message.text());
  });
  page.on('pageerror', (error) => seen.errors.push(String(error)));
  page.on('request', (request) => {
    if (request.url().includes('/audio/')) seen.audio.push(request.url());
  });
  await page.setViewport({ width, height, isMobile: mobile, hasTouch: mobile });
  await page.emulateMediaFeatures([
    { name: 'prefers-reduced-motion', value: reduced ? 'reduce' : 'no-preference' },
  ]);
  await page.goto(origin + path, { waitUntil: 'load' });
  return { page, seen, close: () => context.close() };
}
const shoot = (page, name) => (shots ? page.screenshot({ path: join(shots, `${name}.png`) }) : null);
const pressLabel = (page, label) =>
  page.evaluate((text) => {
    const visible = [...document.querySelectorAll('button, a')].filter((el) => el.offsetParent !== null);
    visible.find((el) => (el.getAttribute('aria-label') ?? el.textContent).trim() === text)?.click();
  }, label);
/** Two pictures of the page, a moment apart: equal means nothing moves by itself. */
async function isStill(page) {
  // A picture taken "beyond the viewport" resizes the page, and a resize redraws the scene
  const options = {
    encoding: 'base64',
    captureBeyondViewport: false,
    clip: { x: 300, y: 80, width: 960, height: 560 },
  };
  const before = await page.screenshot(options);
  await wait(700);
  return before === (await page.screenshot(options));
}

try {
  {
    const { page, seen, close } = await open('/en', { width: 1440, height: 900 });
    await page.waitForSelector('canvas', { timeout: 20000 });
    await page.waitForFunction(() => !document.querySelector('[aria-label="Cinematic spatial intro"]'), {
      timeout: 20000,
    });
    await wait(600);
    await shoot(page, 'home');
    await page.mouse.click(1000, 450);
    await wait(800);
    check('no sound is downloaded or played by clicking the page', seen.audio.length === 0, seen.audio[0]);

    check('the scene moves', !(await isStill(page)));
    await pressLabel(page, 'Pause motion');
    await wait(300);
    check('"Pause motion" stops everything', await isStill(page));
    await shoot(page, 'home-paused');
    await pressLabel(page, 'Resume motion');
    await wait(300);
    check('"Resume motion" starts it again', !(await isStill(page)));

    await pressLabel(page, 'Get in touch');
    await wait(3200);
    const contact = await page.evaluate(() => {
      const heading = document.querySelector('#contact h2').getBoundingClientRect();
      return { top: heading.top, bottom: heading.bottom, height: window.innerHeight };
    });
    check('"Get in touch" arrives at the contact card', contact.top > 0 && contact.bottom < contact.height, JSON.stringify(contact));
    await shoot(page, 'contact');
    check('no errors on the home page', seen.errors.length === 0, seen.errors.join(' | '));
    await close();
  }
  {
    const { page, seen, close } = await open('/vi', { width: 1440, height: 900, reduced: true });
    await page.waitForSelector('canvas', { timeout: 20000 });
    await wait(4500);
    check('with "reduce motion" the page is still, without the intro', await isStill(page));
    check('no errors with "reduce motion"', seen.errors.length === 0, seen.errors.join(' | '));
    await shoot(page, 'home-reduced');

    await page.keyboard.press('Tab');
    await shoot(page, 'skip-link');
    const first = await page.evaluate(() => document.activeElement?.textContent);
    await page.keyboard.press('Enter');
    const landed = await page.evaluate(() => document.activeElement?.id);
    check('the first Tab stop skips to the content', first === 'Bỏ qua, tới nội dung' && landed === 'main', `${first}, ${landed}`);
    const outline = await page.evaluate(() => {
      const slider = document.querySelector('#lab .pearl-slider, main .pearl-slider');
      slider.focus();
      return getComputedStyle(slider).outlineStyle;
    });
    check('a focused slider shows its outline', outline === 'solid', outline);
    await close();
  }
  {
    const { page, seen, close } = await open('/vi/writing/taiga-mcp', { width: 390, height: 844, mobile: true });
    await page.waitForFunction(() => document.querySelectorAll('main h2').length > 3, { timeout: 20000 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    check('the article fits a phone', overflow <= 0, `${overflow}px too wide`);
    check('no errors on the article', seen.errors.length === 0, seen.errors.join(' | '));
    await shoot(page, 'article-phone');
    await close();
  }
  {
    const { page, close } = await open('/en', { width: 390, height: 844, mobile: true });
    await page.waitForFunction(() => !document.querySelector('[aria-label="Cinematic spatial intro"]'), {
      timeout: 20000,
    });
    await wait(600);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    check('the home page fits a phone', overflow <= 0, `${overflow}px too wide`);
    const touch = await page.evaluate(() => getComputedStyle(document.body).touchAction);
    check('a phone can pinch to zoom', touch.includes('pinch-zoom'), touch);
    await pressLabel(page, 'Toggle section menu');
    await wait(200);
    await shoot(page, 'menu-phone');
    await close();
  }
} finally {
  await browser.close();
  server.close();
}

if (failures > 0) {
  console.error(`${failures} check(s) failed.`);
  process.exit(1);
}
