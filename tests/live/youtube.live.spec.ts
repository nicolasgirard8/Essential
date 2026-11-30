/**
 * Test manuel sur le vrai YouTube : `npm run test:live`.
 * Dépend du réseau et du code de YouTube ; sert à repérer les sélecteurs cassés.
 */
import { test, expect } from '../extension';

test('YouTube réel : accueil redirigé, suggestions et commentaires masqués', async ({ context, page }) => {
  // Évite la bannière de consentement aux cookies (UE).
  await context.addCookies([{ name: 'SOCS', value: 'CAI', domain: '.youtube.com', path: '/' }]);

  await page.goto('https://www.youtube.com/');
  await expect(page).toHaveURL(/\/feed\/subscriptions/);

  await page.goto('https://www.youtube.com/watch?v=jNQXAC9IVRw');
  await page.locator('#movie_player').waitFor();
  await page.waitForTimeout(3000);
  for (const sel of ['#related', 'ytd-comments#comments', '.ytp-autonav-toggle-button-container']) {
    const el = page.locator(sel).first();
    if (await el.count()) await expect(el, sel).toBeHidden();
  }
  await expect(page.locator('input[name="search_query"]').first()).toBeVisible();

  await page.goto('https://www.youtube.com/shorts/jNQXAC9IVRw');
  await expect(page).toHaveURL(/\/watch\?v=jNQXAC9IVRw/);
});
