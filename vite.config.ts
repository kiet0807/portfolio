import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

interface MinimalFs {
  existsSync(filePath: string): boolean;
  readFileSync(filePath: string, encoding: 'utf8'): string;
  writeFileSync(filePath: string, data: string, encoding: 'utf8'): void;
}

interface MinimalReq {
  url?: string;
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  on(event: string, listener: (chunk?: unknown) => void): void;
}

interface MinimalRes {
  statusCode: number;
  setHeader(name: string, value: string): void;
  end(body?: string): void;
}

interface WebResponseLike {
  status: number;
  headers: {
    forEach(cb: (value: string, key: string) => void): void;
  };
  text(): Promise<string>;
}

interface ChatModule {
  handle(request: unknown): Promise<WebResponseLike>;
}

interface GlobalFetchCtors {
  Request: new (
    input: string,
    init?: { method?: string; headers?: Record<string, string>; body?: string }
  ) => unknown;
}

const DEFAULT_PROD_SITE_URL = 'https://kietnguyen.io.vn';

function normalizeSiteUrl(raw: string | undefined): string {
  if (!raw) return '';
  return raw.trim().replace(/\/+$/, '');
}

async function loadFs(): Promise<MinimalFs> {
  const spec = 'node:fs';
  return (await import(/* @vite-ignore */ spec)) as MinimalFs;
}

async function readBodyText(req: MinimalReq): Promise<string> {
  return new Promise((resolve) => {
    let body = '';
    req.on('data', (chunk) => {
      body += String(chunk ?? '');
    });
    req.on('end', () => resolve(body));
  });
}

async function handleLocalChatApi(req: MinimalReq, res: MinimalRes): Promise<boolean> {
  const pathOnly = (req.url ?? '').split('?')[0];
  if (pathOnly !== '/api/chat') return false;

  try {
    const spec = './server/chat.js';
    const mod = (await import(/* @vite-ignore */ spec)) as ChatModule;
    const host = String(req.headers.host ?? 'localhost:4173');
    const method = req.method ?? 'GET';
    const headers: Record<string, string> = {};
    for (const [key, val] of Object.entries(req.headers)) {
      if (typeof val === 'string') headers[key] = val;
      else if (Array.isArray(val)) headers[key] = val.join(', ');
    }
    const body = method === 'POST' ? await readBodyText(req) : undefined;
    const { Request: RequestCtor } = globalThis as unknown as GlobalFetchCtors;
    const webReq = new RequestCtor(`http://${host}${req.url ?? '/api/chat'}`, {
      method,
      headers,
      body,
    });
    const webRes = await mod.handle(webReq);
    res.statusCode = webRes.status;
    webRes.headers.forEach((value, key) => res.setHeader(key, value));
    res.end(await webRes.text());
  } catch {
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ ai: false }));
  }
  return true;
}

/**
 * Injects `VITE_SITE_URL` (defaulting to `https://kietnguyen.io.vn` in production)
 * into `index.html`, `robots.txt`, and `sitemap.xml`, and mounts `/api/chat` locally
 * during `vite dev` and `vite preview`.
 */
function siteAndChatPlugin(siteUrl: string): Plugin {
  const replaceTokens = (source: string): string => source.replace(/__SITE_URL__/g, siteUrl);

  return {
    name: 'site-url-and-chat-api',
    transformIndexHtml(html) {
      return replaceTokens(html);
    },
    configureServer(server) {
      server.middlewares.use(async (rawReq, rawRes, next) => {
        const req = rawReq as unknown as MinimalReq;
        const res = rawRes as unknown as MinimalRes;
        if (await handleLocalChatApi(req, res)) return;
        if (req.url === '/robots.txt' || req.url === '/sitemap.xml') {
          const fs = await loadFs();
          const publicFile = `public${req.url}`;
          if (fs.existsSync(publicFile)) {
            const content = replaceTokens(fs.readFileSync(publicFile, 'utf8'));
            res.setHeader(
              'Content-Type',
              req.url.endsWith('.xml')
                ? 'application/xml; charset=utf-8'
                : 'text/plain; charset=utf-8'
            );
            res.end(content);
            return;
          }
        }
        next();
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use(async (rawReq, rawRes, next) => {
        const req = rawReq as unknown as MinimalReq;
        const res = rawRes as unknown as MinimalRes;
        if (await handleLocalChatApi(req, res)) return;
        next();
      });
    },
    async closeBundle() {
      const fs = await loadFs();
      for (const fileName of ['robots.txt', 'sitemap.xml']) {
        const target = `dist/${fileName}`;
        if (fs.existsSync(target)) {
          const raw = fs.readFileSync(target, 'utf8');
          fs.writeFileSync(target, replaceTokens(raw), 'utf8');
        }
      }
    },
  };
}

export default defineConfig(({ mode }) => {
  const allEnv = loadEnv(mode, '.', '');
  const nodeEnv = (globalThis as unknown as { process?: { env?: Record<string, string | undefined> } })
    .process?.env;
  if (allEnv.GEMINI_API_KEY && nodeEnv && !nodeEnv.GEMINI_API_KEY) {
    nodeEnv.GEMINI_API_KEY = allEnv.GEMINI_API_KEY;
  }
  const env = loadEnv(mode, '.', 'VITE_');
  const siteUrl =
    normalizeSiteUrl(env.VITE_SITE_URL) ||
    (mode === 'production' ? DEFAULT_PROD_SITE_URL : '');

  return {
    plugins: [react(), siteAndChatPlugin(siteUrl)],
    build: {
      target: 'es2020',
      chunkSizeWarningLimit: 1200,
      rollupOptions: {
        output: {
          // React goes first: react-three-fiber shares its scheduler, and a shared module placed in
          // the Three.js chunk would pull all of Three.js into the first load.
          manualChunks(id: string) {
            if (id.includes('vite/preload-helper')) return 'react-vendor';
            if (!id.includes('/node_modules/')) return undefined;
            if (/\/node_modules\/(react|react-dom|scheduler|zustand|use-sync-external-store)\//.test(id)) {
              return 'react-vendor';
            }
            if (/\/node_modules\/(gsap|lenis)\//.test(id)) return 'gsap-vendor';
            if (/\/node_modules\/(three|three-stdlib|postprocessing|@react-three)\//.test(id)) {
              return 'three-vendor';
            }
            return undefined;
          },
        },
      },
    },
  };
});
