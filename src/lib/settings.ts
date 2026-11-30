import { SITES } from './sites';

export interface SiteSettings {
  /** Interrupteur global du site. */
  enabled: boolean;
  /** true = élément masqué. */
  elements: Record<string, boolean>;
}

export interface Settings {
  sites: Record<string, SiteSettings>;
  /** Horodatage (ms) de fin de pause, 0 si aucune pause. */
  pausedUntil: number;
}

const KEY = 'settings';

export const PAUSE_DURATIONS = [5, 15, 30] as const;

export function defaultSettings(): Settings {
  const sites: Record<string, SiteSettings> = {};
  for (const site of SITES) {
    sites[site.id] = {
      enabled: true,
      elements: Object.fromEntries(site.elements.map((e) => [e.id, e.default])),
    };
  }
  return { sites, pausedUntil: 0 };
}

/** Complète des réglages stockés avec les valeurs par défaut (nouveaux sites ou éléments). */
export function normalize(stored: Partial<Settings> | undefined): Settings {
  const base = defaultSettings();
  if (!stored) return base;
  for (const [id, site] of Object.entries(base.sites)) {
    const s = stored.sites?.[id];
    if (!s) continue;
    site.enabled = s.enabled ?? site.enabled;
    for (const el of Object.keys(site.elements)) {
      if (typeof s.elements?.[el] === 'boolean') site.elements[el] = s.elements[el];
    }
  }
  base.pausedUntil = typeof stored.pausedUntil === 'number' ? stored.pausedUntil : 0;
  return base;
}

export async function loadSettings(): Promise<Settings> {
  const data = await browser.storage.local.get(KEY);
  return normalize(data[KEY] as Partial<Settings> | undefined);
}

export async function saveSettings(settings: Settings): Promise<void> {
  await browser.storage.local.set({ [KEY]: settings });
}

export async function updateSettings(fn: (s: Settings) => void): Promise<Settings> {
  const s = await loadSettings();
  fn(s);
  await saveSettings(s);
  return s;
}

export function onSettingsChanged(cb: (s: Settings) => void): void {
  browser.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && KEY in changes) cb(normalize(changes[KEY].newValue as Partial<Settings>));
  });
}

export function isPaused(s: Settings, now = Date.now()): boolean {
  return s.pausedUntil > now;
}

/** Vrai si l'élément doit être masqué maintenant. */
export function isHidden(s: Settings, siteId: string, elementId: string, now = Date.now()): boolean {
  const site = s.sites[siteId];
  return !!site && site.enabled && !isPaused(s, now) && site.elements[elementId] === true;
}
