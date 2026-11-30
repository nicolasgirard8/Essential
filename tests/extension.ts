/// <reference types="chrome" />
import { test as base, chromium, type BrowserContext, type Worker } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const EXT = path.resolve('.output/chrome-mv3');
const FIXTURES = path.resolve('tests/fixtures');

/**
 * Sert les pages de démonstration à la place du vrai site, pour des tests
 * rapides, hors ligne et déterministes. `pages` associe un chemin à un fichier.
 */
export async function serveFixtures(context: BrowserContext, origin: string, dir: string, pages: Record<string, string>) {
  /** Chemins réellement servis (une redirection declarativeNetRequest évite la requête d'origine). */
  const served: string[] = [];
  await context.route(`${origin}/**`, (route) => {
    const url = new URL(route.request().url());
    served.push(url.pathname);
    if (url.pathname === '/_record.js') {
      return route.fulfill({ contentType: 'text/javascript', body: readFileSync(path.join(FIXTURES, dir, '_record.js')) });
    }
    const match = Object.entries(pages).find(([prefix]) =>
      prefix.endsWith('*') ? url.pathname.startsWith(prefix.slice(0, -1)) : url.pathname === prefix,
    );
    if (!match) return route.fulfill({ status: 404, body: 'not found' });
    return route.fulfill({ contentType: 'text/html; charset=utf-8', body: readFileSync(path.join(FIXTURES, dir, match[1])) });
  });
  return served;
}

export const test = base.extend<{ context: BrowserContext; sw: Worker; extensionId: string }>({
  context: async ({}, use) => {
    const context = await chromium.launchPersistentContext('', {
      channel: 'chromium',
      args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`],
    });
    await use(context);
    await context.close();
  },
  sw: async ({ context }, use) => {
    let [sw] = context.serviceWorkers();
    sw ??= await context.waitForEvent('serviceworker');
    // Attend l'installation des règles de redirection.
    await sw.evaluate(async () => {
      for (let i = 0; i < 50; i++) {
        const { settings } = await chrome.storage.local.get('settings');
        if (settings && (await chrome.declarativeNetRequest.getDynamicRules()).length) return;
        await new Promise((r) => setTimeout(r, 100));
      }
      throw new Error('règles de redirection absentes');
    });
    await use(sw);
  },
  extensionId: async ({ sw }, use) => {
    await use(new URL(sw.url()).host);
  },
});

type DeepPartial<T> = { [K in keyof T]?: DeepPartial<T[K]> };
type Settings = import('../src/lib/settings').Settings;

/** Fusionne `patch` dans les réglages stockés, comme le ferait la popup. */
export async function setSettings(sw: Worker, patch: DeepPartial<Settings>) {
  await sw.evaluate(async (patch) => {
    const merge = (a: any, b: any) => {
      for (const [k, v] of Object.entries(b)) {
        if (v && typeof v === 'object') merge((a[k] ??= {}), v);
        else a[k] = v;
      }
      return a;
    };
    const { settings } = await chrome.storage.local.get('settings');
    await chrome.storage.local.set({ settings: merge(settings, patch) });
  }, patch);
  // Laisse le service worker mettre à jour les redirections.
  await new Promise((r) => setTimeout(r, 300));
}

export { expect } from '@playwright/test';
