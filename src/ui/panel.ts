import { SITES } from '../lib/sites';
import type { SiteRules } from '../lib/rules';
import { isPaused, loadSettings, onSettingsChanged, PAUSE_DURATIONS, updateSettings, type Settings } from '../lib/settings';

function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Partial<HTMLElementTagNameMap[K]> & { dataset?: Record<string, string> } = {},
  ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  const { dataset, ...rest } = props;
  Object.assign(el, rest);
  if (dataset) Object.assign(el.dataset, dataset);
  el.append(...children);
  return el;
}

function toggle(id: string, checked: boolean, onChange: (v: boolean) => void): HTMLInputElement {
  const input = h('input', { type: 'checkbox', id, checked, className: 'switch' });
  input.addEventListener('change', () => onChange(input.checked));
  return input;
}

function renderSite(site: SiteRules, s: Settings, open: boolean): HTMLElement {
  const st = s.sites[site.id]!; // garanti par normalize()
  const siteToggle = toggle(`site-${site.id}`, st.enabled, (v) =>
    updateSettings((x) => (x.sites[site.id]!.enabled = v)),
  );

  const list = h('ul', { className: 'elements' });
  for (const el of site.elements) {
    const id = `el-${site.id}-${el.id}`;
    const input = toggle(id, st.elements[el.id] ?? el.default, (v) =>
      updateSettings((x) => (x.sites[site.id]!.elements[el.id] = v)),
    );
    input.disabled = !st.enabled;
    list.append(
      h(
        'li',
        {},
        h('label', { htmlFor: id }, h('span', { className: 'label' }, el.label), el.description ? h('small', {}, el.description) : ''),
        input,
      ),
    );
  }

  const details = h(
    'details',
    { className: 'site', open, dataset: { site: site.id } },
    h('summary', {}, h('span', { className: 'site-name' }, site.name), siteToggle),
    list,
  );
  // Un clic sur l'interrupteur ne doit pas replier la section.
  siteToggle.addEventListener('click', (e) => e.stopPropagation());
  return details;
}

function renderPause(s: Settings): HTMLElement {
  const box = h('section', { className: 'pause' });
  if (isPaused(s)) {
    const left = Math.max(0, s.pausedUntil - Date.now());
    const min = Math.floor(left / 60000);
    const sec = Math.floor((left % 60000) / 1000);
    const resume = h('button', { className: 'resume', textContent: 'Reprendre maintenant' });
    resume.addEventListener('click', () => updateSettings((x) => (x.pausedUntil = 0)));
    box.append(
      h('p', { className: 'paused' }, `En pause — réactivation dans ${min} min ${String(sec).padStart(2, '0')} s`),
      resume,
    );
  } else {
    box.append(h('p', {}, 'Faire une pause :'));
    const row = h('div', { className: 'pause-buttons' });
    for (const m of PAUSE_DURATIONS) {
      const b = h('button', { textContent: `${m} min`, dataset: { minutes: String(m) } });
      b.addEventListener('click', () => updateSettings((x) => (x.pausedUntil = Date.now() + m * 60000)));
      row.append(b);
    }
    box.append(row);
  }
  return box;
}

/**
 * Affiche le panneau de réglages dans `root`.
 * `currentSiteId` : site de l'onglet actif (mis en premier et déplié).
 */
export async function mountPanel(root: HTMLElement, opts: { currentSiteId?: string; expandAll?: boolean } = {}) {
  const render = (s: Settings) => {
    const sites = [...SITES].sort((a, b) => Number(b.id === opts.currentSiteId) - Number(a.id === opts.currentSiteId));
    const open = new Set(
      [...root.querySelectorAll<HTMLDetailsElement>('details.site[open]')].map((d) => d.dataset.site),
    );
    const first = root.childElementCount === 0;
    const focusedId = (document.activeElement as HTMLElement | null)?.id;
    root.replaceChildren(
      renderPause(s),
      ...sites.map((site) =>
        renderSite(site, s, opts.expandAll || (first ? site.id === opts.currentSiteId || SITES.length === 1 : open.has(site.id))),
      ),
    );
    if (focusedId) document.getElementById(focusedId)?.focus();
  };
  let current = await loadSettings();
  render(current);
  onSettingsChanged((s) => render((current = s)));
  // Rafraîchit le compte à rebours de la pause.
  setInterval(() => {
    if (current.pausedUntil) root.querySelector('.pause')?.replaceWith(renderPause(current));
  }, 1000);
}
