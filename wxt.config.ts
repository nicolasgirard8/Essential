import { defineConfig } from 'wxt';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { generateCss, type SiteRules } from './src/lib/rules';

/** Génère generated/<site>.css à partir de rules/<site>.json. */
function generateSiteCss() {
  mkdirSync('generated', { recursive: true });
  for (const id of ['youtube']) {
    const rules = JSON.parse(readFileSync(`rules/${id}.json`, 'utf8')) as SiteRules;
    writeFileSync(`generated/${id}.css`, generateCss(rules));
  }
}
generateSiteCss();

const HOSTS = ['*://www.youtube.com/*', '*://m.youtube.com/*'];

export default defineConfig({
  srcDir: '.',
  entrypointsDir: 'entrypoints',
  hooks: {
    'build:before': generateSiteCss,
  },
  manifest: ({ browser }) => ({
    name: "Juste l'essentiel",
    description: 'Masque le fil, les recommandations et les Shorts. Garde la recherche, les abonnements et les messages.',
    // Aucune donnée ne quitte le navigateur : pas de requêtes réseau, réglages en local.
    permissions: ['storage', 'alarms', 'declarativeNetRequest'],
    host_permissions: HOSTS,
    action: { default_title: "Juste l'essentiel" },
    ...(browser === 'firefox' && {
      browser_specific_settings: {
        gecko: {
          id: 'juste-l-essentiel@local',
          strict_min_version: '128.0',
          data_collection_permissions: { required: ['none'] },
        },
      },
    }),
  }),
});
