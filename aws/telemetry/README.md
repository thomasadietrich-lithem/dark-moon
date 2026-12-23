# Statistiques de jeu de Moon Crown (AWS)

Demande de Thomas (2026-12-20) : suivre l'usage des quelques amis à qui il donne le jeu, avec la même logique de
numéro tiré au hasard que Cave Roller (rematché à la main par un prénom), puis en faire les fondations du suivi du
jeu une fois sur Google Play. Repris de `aws/telemetry/` de Cave Roller (dépôt Leutenheim), avec tout derrière CloudFront.

```
jeu ──(lots, en-tête x-amz-content-sha256)──▶ CloudFront /api/events ──▶ porte d'entrée (fonction CloudFront)
     ──▶ Lambda « mooncrown-stats » (appelable seulement par CloudFront) ──▶ S3 privé (un fichier par lot, par jour)
S3 ──(toutes les 10 min)──▶ Lambda « mooncrown-stats-bilan » ──▶ data.json ──▶ CloudFront / (mot de passe) ──▶ tableau de bord
```

Le bilan est incrémental : chaque fichier d'événements n'est lu qu'une seule fois, puis gardé dans `cache/bilan.json` (seau privé des événements, jamais servi par CloudFront). Sans nouveau fichier, il ne refait rien, sauf une fois par heure. Coût : une lecture et une liste toutes les 10 minutes, au lieu de relire tous les fichiers à chaque passage (erreur de Cave Roller : environ 900 000 lectures par mois).

## Fichiers

- `cloudformation.yaml` : toute la pile « mooncrown-stats » (vérifiée avec `cfn-lint`).
- `test-bilan.mjs` : essais sans AWS des quatre fonctions, lues dans le modèle (lancés par `npm test`).
- `dashboard/` : la page (`index.html`), `noms.json` (titres des missions, événements et objectifs, refait par
  `noms.mjs` à partir du jeu), les deux logos, et `exemple.mjs` qui fabrique des données d'exemple pour travailler la page.
- `../jeu.json` : la description du jeu pour la mise à jour commune LTH (voir `../plateforme/LISEZ-MOI.md`).

## Sécurité

- Rien n'est public sans CloudFront : la fonction qui reçoit les événements n'a pas d'adresse publique (Function URL
  `AWS_IAM`, appelable seulement par cette distribution) ; les deux buckets sont privés, chiffrés, HTTPS obligatoire.
- Porte d'entrée au bord de CloudFront : seules les pages du jeu (`AllowedOrigins` : GitHub Pages, appli Android
  `https://localhost`, iPhone `capacitor://localhost`) peuvent envoyer, en `POST`, avec l'empreinte du contenu.
- La fonction ne lit jamais l'adresse IP, garde des nombres et des textes courts (50 événements, 64 Ko par lot).
- Coupe-circuit : plus de 300 appels en 5 minutes ou 20 000 en un jour → la réception se ferme seule (les joueurs
  gardent leurs événements). La mise à jour GitHub rouvre. Budget du compte : dans le socle commun (`lth-compte-mensuel`).
- Tableau de bord : mot de passe (utilisateur `lth`) vérifié par CloudFront ; en-têtes de sécurité AWS.
- Toutes les ressources commencent par `mooncrown-` et portent `projet=mooncrown`. Le rôle de mise en ligne ne peut
  toucher qu'à elles (refus explicite sur toute autre distribution CloudFront, donc jamais celle de Cave Roller), et
  seulement avec le code du téléphone. Chaque fonction porte le plafond « mooncrown-limite-fonctions ».
- Événements effacés au bout de 2 ans ; journaux des fonctions gardés 14 à 90 jours.

## Ce qui part (seulement si le joueur a dit oui)

Avec chaque lot : un numéro d'appareil tiré au hasard, la version, la plateforme, la langue. Événements, chacun avec
le numéro de la partie (tiré au hasard, gardé quand on reprend une partie) :
`session` (lancement), `accord`, `partie_debut` (mode, mission), `objectif` (id, rang, jour), `evenement` (id, choix),
`age`, `releve` (chaque saison de jeu : Peur, population, or, âge, cases, factions, minutes),
`partie_fin` (victoire ou défaite, cause, étoiles, mêmes chiffres). Les parties de la version avec atelier sont
marquées `test` et écartées. Le code joueur (5 signes) est affiché dans Paramètres > Jeu.

## Ce qui revient au jeu : « Mieux que X % des joueurs »

Si le joueur a accepté le texte d'accord en cours, `partie_fin` porte aussi `cle` (mission ou graine, et version du
barème), `score` (caché) et `peurMax`. Le bilan en tire `api/reperes.json`, public et sans mot de passe : 99 centiles par
clé, seulement à partir de 50 appareils, sans nom, sans appareil et sans nombre de joueurs. Seule la première partie de
chaque appareil compte. Réglages : `src/data/comparaison.ts` ; augmenter `BAREME` remet les repères à zéro.

## Côté jeu

`src/telemetry/telemetry.ts` (module) et `src/data/telemetry.ts` (adresse). **Inactif tant que `url` est vide** :
aucune question, aucun envoi. Une fois la pile en ligne, coller la sortie `AdresseEvenements` dans `url`.

## Mettre en ligne

Automatique : après chaque fusion sur `main` qui touche `aws/`, GitHub lance « Mettre AWS a jour »
(`.github/workflows/aws.yml`), qui met à jour cette pile puis le tableau de bord commun LTH. Il faut d'abord le socle
(`../plateforme/installer.sh`, une fois, dans CloudShell). Pas encore déployé ni essayé en vrai au 2026-12-20.
