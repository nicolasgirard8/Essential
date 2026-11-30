/** Format des fichiers rules/<site>.json */
export interface Redirect {
  /** Expression régulière RE2 appliquée à l'URL complète. */
  regexFilter: string;
  /** Substitution declarativeNetRequest (\\1, \\2…). */
  regexSubstitution: string;
}

export interface ElementRule {
  id: string;
  label: string;
  description?: string;
  /** Masqué par défaut à l'installation. */
  default: boolean;
  /** Sélecteurs CSS masqués quand l'élément est actif. */
  selectors: string[];
  redirects?: Redirect[];
}

export interface SiteRules {
  id: string;
  name: string;
  hosts: string[];
  elements: ElementRule[];
}

/** Attributs posés sur <html> par le script de contenu. */
export const ATTR_SHOW = 'data-je-show';
export const ATTR_OFF = 'data-je-off';

/**
 * Génère la feuille de style d'un site.
 *
 * Tout est masqué par défaut : la feuille est appliquée par le navigateur
 * avant la construction du DOM, et le script de contenu ne fait que
 * « révéler » ce que l'utilisateur a choisi d'afficher (ou tout, en pause).
 * Un élément masqué ne peut donc jamais apparaître, même un instant.
 */
export function generateCss(site: SiteRules): string {
  const header = `/* Généré depuis rules/${site.id}.json — ne pas modifier à la main. */\n`;
  return (
    header +
    site.elements
      .map((el) => {
        const prefix = `html:not([${ATTR_OFF}]):not([${ATTR_SHOW}~="${el.id}"])`;
        // Une règle par sélecteur : un sélecteur non reconnu par le navigateur
        // n'invalide pas les autres.
        const rules = el.selectors.map((s) => `${prefix} ${s} { display: none !important; }`).join('\n');
        return `/* ${el.label} */\n${rules}\n`;
      })
      .join('\n')
  );
}
