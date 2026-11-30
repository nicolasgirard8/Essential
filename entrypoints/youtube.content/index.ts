import '../../generated/youtube.css';
import youtube from '../../rules/youtube.json';
import { startSite, type HiddenCheck } from '../../src/lib/content';
import type { SiteRules } from '../../src/lib/rules';

const site = youtube as SiteRules;

export default defineContentScript({
  matches: site.hosts.map((h) => `*://${h}/*`),
  runAt: 'document_start',
  main() {
    performance.mark('je:start');
    let hidden: HiddenCheck = () => true;

    startSite(site, (h) => {
      hidden = h;
      redirectIfNeeded();
      syncAutoplayObserver();
    });

    // --- Redirections dans l'application monopage --------------------------
    // declarativeNetRequest ne voit que les chargements complets ; YouTube
    // navigue sans recharger, donc on intercepte aussi les clics et les
    // navigations internes.
    function targetFor(url: URL): string | undefined {
      if (url.hostname !== location.hostname) return undefined;
      if (hidden('shorts')) {
        const m = url.pathname.match(/^\/shorts\/([A-Za-z0-9_-]+)/);
        if (m) return `/watch?v=${m[1]}`;
      }
      if (hidden('home') && (url.pathname === '/' || url.pathname === '')) return '/feed/subscriptions';
      return undefined;
    }

    function redirectIfNeeded() {
      const target = targetFor(new URL(location.href));
      if (target) location.replace(target);
    }

    window.addEventListener(
      'click',
      (e) => {
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
        if (!a) return;
        const target = targetFor(new URL(a.href, location.href));
        if (!target) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        location.assign(target);
      },
      true,
    );
    document.addEventListener('yt-navigate-finish', redirectIfNeeded);
    window.addEventListener('popstate', redirectIfNeeded);

    // --- Lecture automatique -------------------------------------------------
    // Le CSS cache le bouton ; il faut en plus le remettre sur « off ».
    // Observateur léger : on ne lit pas les mutations, on planifie au plus
    // une vérification (un querySelector) par image.
    let observer: MutationObserver | undefined;
    let scheduled = false;

    function disableAutoplay() {
      scheduled = false;
      const btn = document.querySelector<HTMLElement>(
        '.ytp-autonav-toggle-button[aria-checked="true"], .ytm-autonav-toggle-button-container[aria-pressed="true"]',
      );
      btn?.click();
    }

    function syncAutoplayObserver() {
      if (hidden('autoplay')) {
        if (observer) return;
        observer = new MutationObserver(() => {
          if (scheduled) return;
          scheduled = true;
          requestAnimationFrame(disableAutoplay);
        });
        observer.observe(document.documentElement, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ['aria-checked', 'aria-pressed'],
        });
        disableAutoplay();
      } else {
        observer?.disconnect();
        observer = undefined;
      }
    }

    performance.mark('je:end');
    performance.measure('je:content-script', 'je:start', 'je:end');
  },
});
