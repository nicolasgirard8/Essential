/// <reference types="chrome" />
import { test, expect, serveFixtures, setSettings } from './extension';
import type { Page } from '@playwright/test';

const YT = 'https://www.youtube.com';

let served: string[];

test.beforeEach(async ({ context, sw }) => {
  void sw; // garantit que l'extension est prête
  served = await serveFixtures(context, YT, 'youtube', {
    '/': 'home.html',
    '/test/home': 'home.html', // l'accueil sans redirection, pour tester le CSS seul
    '/feed/subscriptions': 'subscriptions.html',
    '/watch': 'watch.html',
    '/shorts/*': 'shorts.html',
  });
});

const first = (page: Page) => page.evaluate(() => (window as any).__first as Record<string, string>);

test.describe('YouTube', () => {
  test('masque les éléments dès le premier rendu, avant tout script de la page', async ({ page }) => {
    await page.goto(`${YT}/test/home`);
    expect(await first(page)).toMatchObject({ home: 'none', guideShorts: 'none' });

    await page.goto(`${YT}/feed/subscriptions`);
    expect(await first(page)).toMatchObject({ shortsSection: 'none', subShort: 'none' });

    await page.goto(`${YT}/watch?v=abc`);
    expect(await first(page)).toMatchObject({ related: 'none', comments: 'none', endscreen: 'none' });
  });

  test('garde la recherche, les abonnements et la vidéo en cours', async ({ page }) => {
    await page.goto(`${YT}/feed/subscriptions`);
    await expect(page.locator('#search')).toBeVisible();
    await expect(page.locator('#sub-video')).toBeVisible();
    expect((await first(page)).subs).not.toBe('none');

    await page.goto(`${YT}/watch?v=abc`);
    expect((await first(page)).video).not.toBe('none');
    await expect(page.locator('#search')).toBeVisible();
  });

  test('redirige l’accueil vers les abonnements et un Short vers la vidéo classique', async ({ page }) => {
    await page.goto(`${YT}/`);
    await expect(page).toHaveURL(`${YT}/feed/subscriptions`);

    await page.goto(`${YT}/shorts/abc123?feature=share`);
    await expect(page).toHaveURL(`${YT}/watch?v=abc123`);

    // Redirigé par declarativeNetRequest avant la requête : ni l'accueil ni le Short n'ont été chargés.
    expect(served).not.toContain('/');
    expect(served.filter((p) => p.startsWith('/shorts/'))).toEqual([]);
  });

  test('redirige aussi les navigations internes (application monopage)', async ({ page }) => {
    await page.goto(`${YT}/feed/subscriptions`);
    // Le lien est masqué : on le déclenche comme le ferait YouTube.
    await page.locator('#sub-short a').dispatchEvent('click', { button: 0 });
    await expect(page).toHaveURL(`${YT}/watch?v=short1`);
    await expect(page.locator('#related')).toBeHidden();
  });

  test('désactive la lecture automatique, même si YouTube la réactive', async ({ page }) => {
    await page.goto(`${YT}/watch?v=abc`);
    const toggle = page.locator('#autonav');
    await expect(toggle).toHaveAttribute('aria-checked', 'false');
    await page.waitForTimeout(500); // la page la remet sur « true » après 300 ms
    await expect(toggle).toHaveAttribute('aria-checked', 'false');
    await expect(page.locator('#next')).toBeHidden();
  });

  test('un interrupteur de la popup s’applique sans recharger la page', async ({ context, page, extensionId }) => {
    await page.goto(`${YT}/watch?v=abc`);
    await expect(page.locator('#comments')).toBeHidden();

    const popup = await context.newPage();
    await popup.goto(`chrome-extension://${extensionId}/popup.html`);
    const toggle = popup.locator('#el-youtube-comments');
    await expect(toggle).toBeChecked();
    await toggle.uncheck();

    await expect(page.locator('#comments')).toBeVisible();
    await expect(page.locator('#related')).toBeHidden();
  });

  test('l’interrupteur du site désactive tout, redirections comprises', async ({ page, sw }) => {
    await setSettings(sw, { sites: { youtube: { enabled: false } } });
    await page.goto(`${YT}/`);
    await expect(page).toHaveURL(`${YT}/`);
    await expect(page.locator('#home-grid')).toBeVisible();
    await page.goto(`${YT}/watch?v=abc`);
    await expect(page.locator('#related')).toBeVisible();
    await expect(page.locator('#autonav')).toHaveAttribute('aria-checked', 'true');
  });

  test('pause depuis la popup, puis réactivation automatique', async ({ context, page, sw, extensionId }) => {
    await page.goto(`${YT}/watch?v=abc`);
    const popup = await context.newPage();
    await popup.goto(`chrome-extension://${extensionId}/popup.html`);
    const before = Date.now();
    await popup.locator('button[data-minutes="5"]').click();
    await expect(popup.locator('.paused')).toContainText('réactivation dans 4 min');

    const pausedUntil = await sw.evaluate(async () => ((await chrome.storage.local.get('settings')).settings as any).pausedUntil);
    expect(pausedUntil - before).toBeGreaterThanOrEqual(5 * 60_000 - 1000);
    expect(pausedUntil - before).toBeLessThanOrEqual(5 * 60_000 + 5000);

    await expect(page.locator('#related')).toBeVisible();
    await expect.poll(() => sw.evaluate(async () => (await chrome.declarativeNetRequest.getDynamicRules()).length)).toBe(0);

    // On raccourcit la pause pour ne pas attendre 5 minutes.
    await setSettings(sw, { pausedUntil: Date.now() + 1500 });
    await expect(page.locator('#related')).toBeHidden({ timeout: 5000 });
    await expect(popup.locator('button[data-minutes="5"]')).toBeVisible({ timeout: 5000 });
  });

  test('surcoût du script de contenu inférieur à 5 ms', async ({ page }) => {
    await page.goto(`${YT}/watch?v=abc`);
    const ms = await page.evaluate(() => performance.getEntriesByName('je:content-script')[0]?.duration);
    expect(ms, 'mesure performance absente').toBeDefined();
    console.log(`  script de contenu : ${ms!.toFixed(2)} ms`);
    expect(ms!).toBeLessThan(5);
  });
});
