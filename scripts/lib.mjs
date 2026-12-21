import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

/** Absolute path of the project root (parent of /scripts). */
export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export const fromRoot = (...segments) => resolve(ROOT, ...segments);

/** The canonical public address of the site (see index.html and the sitemap). */
export const SITE_URL = 'https://kietnguyen.io.vn';

export const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;

/**
 * Loads TypeScript modules of the project (e.g. '/src/data/portfolioData.ts') through
 * Vite's SSR module loader, which understands TypeScript and the project's aliases.
 * (Vite 5 has no `runnerImport`; `createServer` + `ssrLoadModule` is its equivalent.)
 * `files` are root-relative URLs; the result is the list of their exports, in order.
 */
export async function loadModules(...files) {
  const server = await createServer({
    root: ROOT,
    configFile: false,
    logLevel: 'error',
    appType: 'custom',
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  });
  try {
    const modules = [];
    for (const file of files) modules.push(await server.ssrLoadModule(file));
    return modules;
  } finally {
    await server.close();
  }
}
