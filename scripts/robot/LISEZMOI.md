# Robot d'essai

Il joue de vraies parties, dans la vraie page du jeu, avec les mêmes règles et les mêmes prix qu'un joueur. Il ne force
aucun objectif et ne voit pas les bandes cachées. Il n'est jamais mis dans la version publiée.

```
npm run robot -- 1,2,3,4,5 --graines 3        # campagne, 3 parties par mission
npm run robot -- libre:12345                  # une partie libre
npm run robot -- 5 --premiere 11 --journal    # graine 11, avec tout ce qu'il décide
```

Options : `--profil debutant|moyen|habile|neutre|honnete`, `--paralleles N` (parties en même temps), `--jours N` (arrêt au plus tard).
Une ligne `TABLEAU {…}` par partie, puis un résumé par mission. Même version, même graine et même profil = même partie sur une même machine ; entre deux machines (GitHub), quelques jours peuvent changer.
Il faut Playwright et son Chromium sur la machine.

- `horloge.js` : temps et hasard de la page, commandés par le robot (une partie dure 10 à 20 secondes).
- `brancher.mjs`, `prises.ts` : ce que le robot peut voir et toucher ; profils de joueur.
- `choix.ts` : le poids de chaque envie (survie, défense, objectif, placement…), pour choisir la plus utile.
- `chrono.ts` : durée en minutes réelles pour un joueur, avec toutes les hypothèses (vitesse, lecture, réflexion). Résultat
  à la fin du passage et dans `dist/durees_<profil>.json`. Ce sont des estimations, à recaler sur de vrais joueurs.
- `cerveau.ts` : ce qu'il veut, pesé ; `domaine.ts` : cases, bâtiments, recherches ; `armee.ts` : escouades ;
  `fenetres.ts` : événements et audiences.

## Le contrôle

`npm run controle` joue une partie de chaque mission et de chaque intrigue, en 25 minutes environ chez GitHub, avec un joueur
« honnête » : il ne sait que ce que l'écran montre (texte de l'objectif, chevron, cases visibles). Pendant la partie, des
règles sont vérifiées à chaque image. Résultat dans `dist/controle/` : `rapport.md`, `defauts.json`, une capture par défaut.

- `regles.ts` : les règles, une par défaut signalé par Thomas. **À chaque nouveau défaut, en ajouter une.**
- `rythme.ts` : premier contact avec l'ennemi et temps morts, missions 3 à 5.
- `lecture.ts` : ce qu'un joueur comprend du texte d'un objectif.
- `espion*.ts` : ce qui est vraiment peint à l'écran.
- `connus.json` : défauts déjà signalés, qui ne bloquent pas. **Retirer la ligne dès que le défaut est corrigé.**

Un défaut nouveau bloque la mise en ligne. Cinq règles sont seulement « à relire », parce qu'elles dépendent aussi de la
façon de jouer du robot : objectif rempli d'avance, objectif sans progrès, ennemis trop tardifs, temps trop calme,
durée médiane, textes lus, hors de la cible de `cibles.json` (le passage rapide s'arrête à 450 jours : missions 4 et 5 jugées la nuit).

Une défaite ne prouve pas qu'une mission est impossible. Une victoire prouve qu'elle est gagnable.
- **Parties libres perdues** (D420, accord de Thomas du 31/12) : une partie libre perdue au contrôle est rejouée trois fois par le même joueur, avec de petites hésitations. Encore perdue au moins deux fois : elle bloque. Sinon elle va en « À relire ». Un chapitre de campagne perdu bloque toujours.
- **Contrôle fait une seule fois** (D420) : `pages.yml` ne refait pas le contrôle si la pull request fusionnée contient exactement les mêmes fichiers et l'a déjà passé. Il faut donc une pull request par export, à jour avec main.
- **Trajets (C576)** : `npm run controle` vérifie aussi, sur les missions 1 à 5 et 6 parties libres, que les trajets d'escouade ne passent ni sur l'eau hors d'un pont, ni en barque sans la recherche, ni sous la brume, et suivent l'axe des ponts (4 px au plus). Un défaut bloque la mise en ligne. Code : scripts/robot/trajets.mjs.
- **Tirages** (D190) : `npm run controle` lance 18 parties libres depuis le mode admin et l'écran des parties du jour ; la partie et le parchemin doivent être ceux de l'intrigue choisie.
- **Croisements** (Thomas, 23/12 18 h 06) : `npm run controle` lance aussi des centaines de rencontres entre une escouade et une bande (face à face, case traversée, sens inverse, bande qui entre pendant le départ). Deux troupes qui se touchent sans combat bloquent la mise en ligne ; seul le repli d'un combat engagé est permis. Code : scripts/robot/croisements.mjs.

- **Durée de chaque chapitre (D444)** : `npm run controle:durees` joue chaque chapitre écrit, campagne 2 comprise, trois fois en joueur moyen et trois fois en habile. La durée jugée est celle d'un joueur qui connaît les textes. Sous 85 % de la cible (`connus` dans `cibles.json`), la mise en ligne est bloquée. Un chapitre tout juste écrit sans cible fait échouer `npm test`. Dérogation : `derogations` dans `cibles.json`, accordée par Thomas seulement, avec une version de fin ; elle est écrite dans chaque rapport. On ne rallonge jamais un chapitre par une attente ou un objectif de remplissage. Un chapitre perdu une fois sur trois, sur neuf parties, bloque aussi. Code : durees.mjs. Un chapitre qui bloquerait, ou qui passe à moins de 7 % du plancher, est rejoué jusqu'à neuf parties avant d'être jugé.
- **Règles de contenu (D444)** : `tests/regles_thomas.test.ts` refuse les mots interdits par Thomas et tout nouvel objectif de remplissage en campagne.
- **Campagne 2 (D444)** : `npm run controle:c2` la joue avec les mêmes règles que la campagne 1. Ne pas refaire ici les essais communs (trajets, rencontres, tirages) : le contrôle de la campagne 1 les fait.

## Ce qui est frustrant (D321)

Gagner ne prouve pas qu'un chapitre est agréable. `frustration.ts` relève à chaque partie, sans rien changer au jeu : le premier
mort, les morts dont la cause n'est pas écrite à l'écran, celles qui arrivent avant qu'on puisse soigner, la courbe du mal mois par
mois, le nombre de choix et la longueur de leurs textes, les nouveautés des dix premiers jours et celles que rien n'explique, les
objectifs réussis derrière une fenêtre, l'attente sans geste, les ressources montrées avant l'âge qui les exploite. Chaque point
sort sur une ligne « FRUSTRANT ». Trois règles bloquent (D444, `graves`) : mort sans cause écrite à l'écran, mort du mal avant qu'on
puisse soigner, objectif réussi dès qu'il s'affiche ou derrière une fenêtre. Les seuils (`SEUILS_FRUSTRATION`) sont des hypothèses.

Trois seuils de plus, acceptés par Thomas le 1er janvier 2027, sont dans `frustration` de `cibles.json`. Plus de trois nouveautés
dans les dix premiers jours d'un chapitre bloque, dans les deux campagnes : `nouveautes.ts` note tout ce que la partie montre
(ce que le jeu dévoile, bâtiments, ennemis visibles, genres de fenêtre), et `controle:durees` ne garde que ce qu'aucun chapitre
plus tôt n'a montré. Il faut donc jouer les chapitres dans l'ordre ; les compteurs visibles dès la première seconde du jeu (or,
bois, nourriture) ne comptent pas. Une mécanique neuve se compte seule si elle est dans `devoilement` ; sinon l'ajouter dans
`nouveautes.ts`. Un objectif de plus de 200 jours (médiane du joueur moyen, Lune Noire à part) bloque aussi. Plus de la moitié
des régions bâties malades en même temps aussi.

Le robot ne voit ni la laideur ni les collisions peintes sur la carte (étiquettes, ponts, couleur des routes, vitesse d'une
animation) : `telephone.mjs` photographie la partie au format téléphone, et quelqu'un doit regarder ces images.
