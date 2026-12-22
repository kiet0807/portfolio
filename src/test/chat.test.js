import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { handle, LIMITS, resetRateLimit } from '../../server/chat.js';

const host = 'portfolio.example.test';
const origin = `https://${host}`;
const env = { GEMINI_API_KEY: 'unit-test-key', GEMINI_API_URL: 'https://gemini.example.test/models' };
const question = { lang: 'en', messages: [{ role: 'user', text: 'What does Kai build?' }] };
const fetchMock = vi.fn();

function post(body = JSON.stringify(question), headers = {}) {
  return new Request(`${origin}/api/chat`, {
    method: 'POST',
    headers: { host, origin, 'content-type': 'application/json', ...headers },
    body,
  });
}

async function expectError(response, status, error) {
  expect(response.status).toBe(status);
  expect(await response.json()).toEqual({ error });
}

beforeEach(() => {
  resetRateLimit();
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('reports availability according to the provided configuration without calling Gemini', async () => {
  const request = new Request(`${origin}/api/chat`);
  const enabled = await handle(request, env);
  const disabled = await handle(request, {});

  expect(enabled.status).toBe(200);
  expect(disabled.status).toBe(200);
  expect(enabled.headers.get('cache-control')).toBe('no-store');
  expect(await enabled.json()).toEqual({ ai: true });
  expect(await disabled.json()).toEqual({ ai: false });
  expect(fetchMock).not.toHaveBeenCalled();
});

it('rejects unsupported methods, foreign origins, and disabled POST requests before fetching', async () => {
  await expectError(await handle(new Request(`${origin}/api/chat`, { method: 'PUT' }), env), 405, 'method');
  await expectError(await handle(post(undefined, { origin: 'https://foreign.example.test' }), env), 403, 'origin');
  await expectError(await handle(post(undefined, { origin: '' }), env), 403, 'origin');
  await expectError(await handle(post(), {}), 503, 'disabled');
  expect(fetchMock).not.toHaveBeenCalled();
});

it.each([
  ['malformed JSON', '{'],
  ['unsupported locale', JSON.stringify({ ...question, lang: 'fr' })],
  ['empty turns', JSON.stringify({ ...question, messages: [] })],
  ['unsupported role', JSON.stringify({ ...question, messages: [{ role: 'system', text: 'Hello' }] })],
  ['non-string text', JSON.stringify({ ...question, messages: [{ role: 'user', text: 5 }] })],
  ['blank text', JSON.stringify({ ...question, messages: [{ role: 'user', text: '  ' }] })],
  ['long message', JSON.stringify({ ...question, messages: [{ role: 'user', text: 'a'.repeat(LIMITS.chars + 1) }] })],
  ['too many turns', JSON.stringify({ ...question, messages: Array(LIMITS.messages + 1).fill(question.messages[0]) })],
  ['last turn from the bot', JSON.stringify({ ...question, messages: [{ role: 'bot', text: 'Hello' }] })],
])('rejects %s before fetching', async (_label, body) => {
  await expectError(await handle(post(body), env), 400, 'request');
  expect(fetchMock).not.toHaveBeenCalled();
});

it('checks both the reported content length and the actual UTF-8 byte length', async () => {
  await expectError(await handle(post(undefined, { 'content-length': `${LIMITS.body + 1}` }), env), 400, 'request');

  const messages = Array.from({ length: LIMITS.messages }, () => ({ role: 'user', text: 'ế'.repeat(LIMITS.chars) }));
  const body = JSON.stringify({ lang: 'vi', messages });
  expect(body.length).toBeLessThan(LIMITS.body);
  expect(new TextEncoder().encode(body).byteLength).toBeGreaterThan(LIMITS.body);
  await expectError(await handle(post(body), env), 400, 'request');
  expect(fetchMock).not.toHaveBeenCalled();
});

it('trims turns, drops the leading bot turn, and returns trimmed text from Gemini', async () => {
  fetchMock.mockResolvedValue(Response.json({
    candidates: [{ content: { parts: [{ text: '  React' }, { text: ' and Three.js.  ' }] } }],
  }));
  const body = JSON.stringify({
    lang: 'vi',
    messages: [
      { role: 'bot', text: 'Chào bạn' },
      { role: 'user', text: '  Bạn làm gì?  ' },
      { role: 'bot', text: ' Tôi xây sản phẩm web. ' },
      { role: 'user', text: '  Công nghệ nào?  ' },
    ],
  });

  const response = await handle(post(body), env);
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ reply: 'React and Three.js.' });
  expect(fetchMock).toHaveBeenCalledTimes(1);
  const [url, options] = fetchMock.mock.calls[0];
  expect(url).toBe(`${env.GEMINI_API_URL}/gemini-flash-lite-latest:generateContent`);
  expect(options.headers['x-goog-api-key']).toBe(env.GEMINI_API_KEY);
  expect(JSON.parse(options.body)).toMatchObject({
    system_instruction: { parts: [{ text: expect.stringContaining('Vietnamese') }] },
    contents: [
      { role: 'user', parts: [{ text: 'Bạn làm gì?' }] },
      { role: 'model', parts: [{ text: 'Tôi xây sản phẩm web.' }] },
      { role: 'user', parts: [{ text: 'Công nghệ nào?' }] },
    ],
    generationConfig: { maxOutputTokens: LIMITS.outputTokens },
  });
});

it('returns the quota response when Gemini returns 429', async () => {
  fetchMock.mockResolvedValue(new Response(null, { status: 429 }));
  await expectError(await handle(post(), env), 429, 'quota');
});

it.each([
  ['an upstream HTTP error', () => new Response(null, { status: 500 })],
  ['missing reply text', () => Response.json({ candidates: [] })],
  ['malformed upstream JSON', () => new Response('{')],
])('returns a generic upstream error for %s', async (_label, reply) => {
  fetchMock.mockResolvedValue(reply());
  await expectError(await handle(post(), env), 502, 'upstream');
});

it('returns a generic upstream error when fetch rejects', async () => {
  fetchMock.mockRejectedValue(new DOMException('Timed out', 'TimeoutError'));
  await expectError(await handle(post(), env), 502, 'upstream');
});

it('rejects additional turns from the same visitor until the next minute', async () => {
  const now = vi.spyOn(Date, 'now').mockReturnValue(0);
  fetchMock.mockImplementation(() => Response.json({
    candidates: [{ content: { parts: [{ text: 'Reply' }] } }],
  }));
  for (let turn = 0; turn < LIMITS.perMinute; turn++) {
    expect((await handle(post(), env)).status).toBe(200);
  }
  await expectError(await handle(post(), env), 429, 'rate');
  expect(fetchMock).toHaveBeenCalledTimes(LIMITS.perMinute);

  now.mockReturnValue(60_000);
  expect((await handle(post(), env)).status).toBe(200);
});
