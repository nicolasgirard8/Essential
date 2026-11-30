import { ATTR_OFF, ATTR_SHOW, type SiteRules } from './rules';
import { isHidden, isPaused, loadSettings, onSettingsChanged, type Settings } from './settings';

export type HiddenCheck = (elementId: string) => boolean;

/**
 * Partie commune à tous les sites : synchronise les attributs de <html>
 * avec les réglages. Le CSS (injecté par le manifeste avant le DOM) fait le reste.
 *
 * `onChange` est appelé à chaque changement de réglages (et au démarrage)
 * pour les comportements propres au site (redirections SPA, lecture auto…).
 */
export function startSite(site: SiteRules, onChange: (hidden: HiddenCheck) => void): void {
  const root = document.documentElement;
  let resumeTimer: ReturnType<typeof setTimeout> | undefined;

  const apply = (s: Settings) => {
    const now = Date.now();
    const off = !s.sites[site.id]?.enabled || isPaused(s, now);
    if (off) root.setAttribute(ATTR_OFF, '');
    else root.removeAttribute(ATTR_OFF);

    const shown = site.elements.filter((e) => !isHidden(s, site.id, e.id, now)).map((e) => e.id);
    root.setAttribute(ATTR_SHOW, shown.join(' '));

    // Fin de pause : on réactive localement sans attendre le service worker.
    clearTimeout(resumeTimer);
    if (isPaused(s, now)) resumeTimer = setTimeout(() => apply(s), s.pausedUntil - now + 50);

    onChange((id) => isHidden(s, site.id, id));
  };

  loadSettings().then(apply);
  onSettingsChanged(apply);
}
