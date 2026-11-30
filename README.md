# Juste l'essentiel

Extension de navigateur (Chrome et Firefox, Manifest V3) qui masque les parties addictives des grands sites — fil, recommandations, Shorts — en gardant la recherche, les abonnements et les messages. Cahier des charges : [SPEC.md](SPEC.md).

**État actuel : YouTube.** Les six autres sites viendront ensuite.

Aucune donnée ne quitte le navigateur : pas de requête réseau, réglages dans `chrome.storage.local`, permissions limitées aux sites pris en charge.

## Charger l'extension dans Chrome

1. Installer les dépendances et construire :
   ```sh
   npm install
   npm run build
   ```
   Le résultat est dans `.output/chrome-mv3/`.
2. Ouvrir `chrome://extensions`.
3. Activer **Mode développeur** (en haut à droite).
4. Cliquer sur **Charger l'extension non empaquetée** et choisir le dossier `.output/chrome-mv3`.
5. Épingler l'extension (icône puzzle → punaise) pour accéder à la popup.
6. Ouvrir <https://www.youtube.com> : vous arrivez sur vos abonnements.

Après une modification du code : `npm run build`, puis le bouton ↻ de l'extension dans `chrome://extensions`, puis recharger l'onglet YouTube.

Pour développer avec rechargement automatique : `npm run dev` (ouvre un Chrome dédié avec l'extension).

## Charger dans Firefox

```sh
npm run build:firefox
```

Ouvrir `about:debugging#/runtime/this-firefox` → **Charger un module temporaire** → choisir `.output/firefox-mv3/manifest.json`.
Dans Firefox, les permissions de site d'une extension MV3 sont facultatives : dans `about:addons` → Juste l'essentiel → **Permissions**, autoriser l'accès à youtube.com.

## Utilisation

- **Popup** : un interrupteur pour le site, un par élément (activé = masqué), et une pause de 5, 15 ou 30 minutes avec réactivation automatique.
- **Réglages** (lien en bas de la popup) : tous les sites sur une page.

| Élément YouTube | Effet |
|---|---|
| Accueil | Redirigé vers les abonnements |
| Shorts | Masqués ; un lien de Short ouvre la vidéo classique |
| Vidéos suggérées | Colonne de droite masquée |
| Écran de fin | Vignettes de fin et cartes masquées |
| Commentaires | Section masquée |
| Lecture automatique | Désactivée, bouton « suivant » masqué |

Toujours disponibles : recherche, abonnements, chaînes, playlists, vidéo en cours.

## Fonctionnement

- `rules/youtube.json` : sélecteurs CSS et redirections, par élément.
- Au build, `src/lib/rules.ts` en génère une feuille CSS déclarée dans le manifeste. Le navigateur l'applique **avant de construire la page**. Tout y est masqué par défaut ; le script de contenu ne fait que révéler ce que vous avez choisi d'afficher, via des attributs sur `<html>`. Un élément masqué ne peut donc jamais apparaître, même un instant.
- Redirections : `declarativeNetRequest` pour les chargements de page, plus une interception des clics et des navigations internes (YouTube navigue sans recharger).
- Lecture auto : un `MutationObserver` léger (au plus une vérification par image) remet le bouton sur « off ».
- Pause : `pausedUntil` dans le stockage + `chrome.alarms` pour la réactivation.

## Tests

```sh
npm test            # build + tests Playwright sur des pages de démonstration (hors ligne)
npm run test:live   # test sur le vrai youtube.com (réseau requis, à lancer à la main)
npm run typecheck
```

Les tests automatiques servent des pages qui imitent la structure de YouTube à l'adresse `https://www.youtube.com`, avec l'extension chargée dans Chromium. Ils vérifient l'absence d'affichage au premier rendu, les redirections, la lecture auto, la popup, la pause et le surcoût du script (< 5 ms). Le test « live » détecte les sélecteurs cassés quand YouTube change son code.
