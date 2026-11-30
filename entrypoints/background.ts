import { SITES } from '../src/lib/sites';
import { isHidden, isPaused, loadSettings, onSettingsChanged, saveSettings, type Settings } from '../src/lib/settings';

const RESUME_ALARM = 'je-resume';

/** Construit les règles declarativeNetRequest correspondant aux réglages. */
function buildRules(s: Settings): Browser.declarativeNetRequest.Rule[] {
  const rules: Browser.declarativeNetRequest.Rule[] = [];
  for (const site of SITES) {
    for (const el of site.elements) {
      if (!el.redirects || !isHidden(s, site.id, el.id)) continue;
      for (const r of el.redirects) {
        rules.push({
          id: rules.length + 1,
          priority: 1,
          action: { type: 'redirect', redirect: { regexSubstitution: r.regexSubstitution } },
          condition: {
            regexFilter: r.regexFilter,
            requestDomains: site.hosts,
            resourceTypes: ['main_frame'],
          },
        });
      }
    }
  }
  return rules;
}

let syncing = Promise.resolve();

/** Applique les redirections et programme la fin de pause. Sérialisé pour éviter les doublons d'id. */
function sync(s: Settings): Promise<void> {
  syncing = syncing.then(async () => {
    const existing = await browser.declarativeNetRequest.getDynamicRules();
    await browser.declarativeNetRequest.updateDynamicRules({
      removeRuleIds: existing.map((r) => r.id),
      addRules: buildRules(s),
    });
    await browser.alarms.clear(RESUME_ALARM);
    if (isPaused(s)) await browser.alarms.create(RESUME_ALARM, { when: s.pausedUntil });
  }).catch((e) => console.error('[Juste l’essentiel]', e));
  return syncing;
}

/** Termine une pause échue, puis (re)applique les règles. */
async function resumeIfExpired() {
  const s = await loadSettings();
  if (s.pausedUntil && !isPaused(s)) s.pausedUntil = 0;
  // Enregistre toujours, pour compléter les réglages avec d'éventuels nouveaux éléments.
  await saveSettings(s);
  await sync(s);
}

export default defineBackground(() => {
  onSettingsChanged(sync);
  browser.runtime.onInstalled.addListener(resumeIfExpired);
  browser.runtime.onStartup.addListener(resumeIfExpired);
  browser.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === RESUME_ALARM) resumeIfExpired();
  });
});
