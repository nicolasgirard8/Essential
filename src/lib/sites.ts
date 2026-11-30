import type { SiteRules } from './rules';
import youtube from '../../rules/youtube.json';

/** Registre des sites pris en charge. Ajouter un site = ajouter son JSON ici. */
export const SITES: SiteRules[] = [youtube as SiteRules];

export function siteById(id: string): SiteRules | undefined {
  return SITES.find((s) => s.id === id);
}

export function siteForUrl(url: string | undefined): SiteRules | undefined {
  if (!url) return undefined;
  try {
    const host = new URL(url).hostname;
    return SITES.find((s) => s.hosts.includes(host));
  } catch {
    return undefined;
  }
}
