import '../../src/ui/panel.css';
import './style.css';
import { mountPanel } from '../../src/ui/panel';
import { siteForUrl } from '../../src/lib/sites';

async function main() {
  // L'URL de l'onglet n'est lisible que pour les sites de nos host_permissions :
  // pas besoin de la permission « tabs ».
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  await mountPanel(document.getElementById('panel')!, { currentSiteId: siteForUrl(tab?.url)?.id });
  document.getElementById('options')!.addEventListener('click', (e) => {
    e.preventDefault();
    browser.runtime.openOptionsPage();
  });
}
main();
