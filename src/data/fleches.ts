/** D332 (Thomas, 2026-12-30, carte : « Oui, cette règle ») : ce que vaut une flèche dans les choix d'événements.
 *  Le nombre de flèches est la valeur écrite (1, 2, 3 et plus). Une baisse de faction se sent vraiment ;
 *  les hausses et la Peur gardent 3,5 points par cran. */
export const POINTS_CRAN = 3.5;
/** Points perdus par une faction, par valeur écrite (0 à 6). */
export const BAISSE_FACTION = [0, 5, 12, 20, 24, 28, 32];
/** D419 (Thomas, « Ok tout », 31/12 16 h 22) : points gagnés par une faction, par valeur écrite (avant : 3,5 par cran). */
export const HAUSSE_FACTION = [0, 5, 9, 14, 18, 22, 26];
export const FLECHES_MAX = 3;
