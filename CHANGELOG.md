# Journal des versions

## 0.0.5 — 2026-12-16

- Carte v10 : la case sans ressource devient une catégorie à part, la friche ; chaque autre biome a toujours sa ressource ; landes maudites sans ressource.
- Argilières redessinées (carrière à gradins, flaque au fond, déblais, chemin) ; fer redessiné (roches de minerai, sol rouillé, coulures sur la falaise).
- Plateaux sur un seul étage, avec une ou deux rampes et un sentier (pas d'effet mur).
- Quatre saisons (printemps, été, automne, hiver) qui se fondent l'une dans l'autre : couleurs, feuillages, neige, lacs gelés sauf aux bords, fleurs ; teinte de l'écran ; feuilles, neige et pétales qui tombent.
- Frise du temps en haut à droite : mois, saisons, pleines lunes, jour en cours et lune du jour.
- Pictos redessinés (silhouettes pleines) ; à la sélection, le même picto, plus grand, dans un cercle.
- Zoom amorti, élan au lâcher ; effet de profondeur des calques selon la vitesse de la caméra.
- On n'explore qu'une case voisine d'une case découverte ; seules ces voisines montrent leurs frontières sous le nuage.
- Atelier rangé en groupes (Carte, Temps, Saison, Affichage, Vue).

## 0.0.1 — 2026-12-15
- Démarrage : écran du studio, puis écran vide « Dark Moon ». Français et anglais.

## 0.0.2 — 2026-12-15
- Le jeu passe en format paysage.
- Carte v2 (`art/carte_v2.py`) : une région par biome, transitions naturelles, fleuve et affluents, ponts.

## 0.0.3 — 2026-12-16
- La démo montre la carte (v8, crépuscule) et l'anime : l'eau scintille, des voiles de nuages très fins passent avec leur ombre, des oiseaux traversent, seuls ou en groupe.
- Arbres variés (feuillus, conifères, bouleaux), nuages au cœur dense et aux bords translucides.

## 0.0.4 — 2026-12-16
- Carte v9 : argilières au bord des lacs, filons de fer visibles, friches pour les cases vides, lumière (occlusion, clair de lune, éclaircies).
- Brouillard calculé en direct : aussi opaque sur une case cachée qu'au large, sans bord entre les deux.
- Zoom (molette, pincement, boutons) et déplacement ; sélection d'une zone avec son picto et son nom.
- Ruban d'outils de l'atelier (absent de la version publique) : sélection, explorer / cacher, tout révéler / cacher, affichages.
