# Dark Moon — consignes pour Claude

Jeu de stratégie et de gestion, fantasy médiévale, LTH Studio (TypeScript + canevas, paysage uniquement).

- La source de vérité est `claude/DIRECTEUR.md` dans le Projet claude.ai « LTH STUDIO | DARK MOON ». Le lire avant d'agir, le réécrire après chaque changement réel. Seule la conversation « build » le réécrit.
- La logique (`src/core`, `src/world`, `src/sim`) n'importe jamais `src/render` ni `src/ui`, et n'utilise jamais `Math.random` : tout le hasard passe par `src/core/rng.ts`.
- Le contenu et les réglages (chiffres, listes, textes de contenu) vivent dans `src/data`.
- La simulation avance par pas fixes, indépendants de l'affichage.
- Bilingue : textes en français dans le code ; tout texte visible a son anglais dans `src/i18n/en.ts` (ou `src/i18n/ignore.json` s'il n'est pas du texte). Le test « i18n » échoue sinon.
- Sauvegarde versionnée (`SAVE_VERSION` dans `src/data/version.ts`).
- Découper un fichier avant 800 lignes.
- `npm test` (types, traductions, simulations) doit passer avant tout envoi ; `npm run build` produit `demo/index.html`.
- Éléments animés d'un objectif : déduits de sa `mesure` et de la partie dans `src/core/guide.ts`, jamais listés à la main. Tout objectif ajouté ou changé se vérifie dans les deux sens (l'objectif anime le bon élément ; tout ce qui s'anime sert l'objectif) : `npm test` (`tests/guide.test.ts`) puis `npm run controle`.
- Ne reprendre ni code ni image d'After Inc.
- Thomas ne code pas : lui expliquer en français simple.
