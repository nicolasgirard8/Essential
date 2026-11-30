# Juste l'essentiel — Cahier des charges

## Objectif
Masquer les parties addictives des grands sites (fil, recommandations, Shorts) tout en gardant la recherche, les abonnements et les messages.

## Technique
- Manifest V3, TypeScript, framework WXT (versions Chrome et Firefox)
- Popup et page d'options en HTML/CSS simple
- `chrome.storage.local` pour les réglages
- Tests : Playwright
- Aucune donnée ne quitte le navigateur. Permissions limitées aux 7 sites ci-dessous.

## Sites
Un fichier JSON de règles par site : sélecteurs CSS et redirections.

- **YouTube** : masquer l'accueil, les Shorts, les vidéos suggérées, l'écran de fin, les commentaires, la lecture auto. Garder la recherche, les abonnements, la vidéo en cours.
- **Instagram** : masquer le fil, les Reels, Explorer. Garder les messages et les profils.
- **Facebook** : masquer le fil, les Reels, Watch. Garder Messenger, les groupes, les événements.
- **X** : masquer « Pour vous » et les tendances. Garder les abonnements, la recherche, les messages.
- **LinkedIn** : masquer le fil. Garder les messages, les offres d'emploi, les profils.
- **Reddit** : masquer l'accueil et « Populaire ». Garder les subreddits et la recherche.
- **TikTok** : masquer « Pour toi ». Garder la recherche et les profils suivis.

## Fonctionnalités du MVP
1. Popup avec un interrupteur par élément et par site
2. CSS injecté à `document_start` : aucun élément masqué ne doit apparaître, même un instant
3. MutationObserver léger pour le contenu chargé en continu
4. Redirections (declarativeNetRequest) : accueil YouTube vers Abonnements, Short vers la vidéo classique
5. Pause de 5, 15 ou 30 minutes, puis réactivation automatique

## Plus tard (ne pas coder maintenant)
- **V2** : friction pour désactiver (taper une phrase ou attendre 10 s), plages horaires, statistiques locales.
- **V3** : verrou parental par mot de passe, `chrome.storage.sync`.

## Critères de réussite
- Aucun élément masqué visible sur YouTube et Instagram
- Moins de 5 ms de surcoût au chargement d'une page
- Un test Playwright par site

## Ordre de travail
Commencer par YouTube seul, de bout en bout (règles, popup, test), puis montrer comment le charger dans Chrome avant de passer aux autres sites.
