// Génère public/icon/{16,32,48,128}.png (à relancer seulement si le logo change).
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
mkdirSync('public/icon', { recursive: true });
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
  <rect width="128" height="128" rx="28" fill="#2f6f4f"/>
  <circle cx="64" cy="64" r="22" fill="#fbfaf7"/>
  <circle cx="64" cy="64" r="40" fill="none" stroke="#fbfaf7" stroke-width="8" stroke-dasharray="14 12" opacity=".45"/>
</svg>`;
const browser = await chromium.launch();
const page = await browser.newPage();
for (const size of [16, 32, 48, 128]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>html,body{margin:0;background:transparent}</style><img src="data:image/svg+xml,${encodeURIComponent(svg)}" width="${size}" height="${size}">`);
  await page.locator('img').screenshot({ path: `public/icon/${size}.png`, omitBackground: true });
}
await browser.close();
