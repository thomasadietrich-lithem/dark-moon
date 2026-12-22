# Robot d'essai

Il joue de vraies parties, dans la vraie page du jeu, avec les mêmes règles et les mêmes prix qu'un joueur. Il ne force
aucun objectif et ne voit pas les bandes cachées. Il n'est jamais mis dans la version publiée.

```
npm run robot -- 1,2,3,4,5 --graines 3        # campagne, 3 parties par mission
npm run robot -- libre:12345                  # une partie libre
npm run robot -- 5 --premiere 11 --journal    # graine 11, avec tout ce qu'il décide
```

Options : `--profil habile|moyen|neutre`, `--paralleles N` (parties en même temps), `--jours N` (arrêt au plus tard).
Une ligne `TABLEAU {…}` par partie, puis un résumé par mission. Même version, même graine et même profil = même partie.
Il faut Playwright et son Chromium sur la machine.

- `horloge.js` : temps et hasard de la page, commandés par le robot (une partie dure 10 à 20 secondes).
- `brancher.mjs`, `prises.ts` : ce que le robot peut voir et toucher ; profils de joueur.
- `cerveau.ts` : ce qu'il veut, dans l'ordre ; `domaine.ts` : cases, bâtiments, recherches ; `armee.ts` : escouades ;
  `fenetres.ts` : événements et audiences.

Une défaite ne prouve pas qu'une mission est impossible. Une victoire prouve qu'elle est gagnable.
