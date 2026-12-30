/**
 * Campagne 2 (D297, D325) : ordre d'ouverture des dix chapitres, numérotés de 0 à 9. Après le chapitre 5, deux branches
 * (6 puis 8, 7 puis 9) restent ouvertes en même temps, sans route à choisir ; le chapitre 10 s'ouvre dès qu'une est finie.
 */
export const TRONC = 5;
export const AVANT: number[][] = [[], [0], [1], [2], [3], [4], [4], [5], [6], [7, 8]];
/** Chapitre ouvert : le premier, ou celui dont au moins un chapitre d'avant est gagné. */
export const chapitreOuvert = (i: number, gagne: (i: number) => boolean): boolean => gagne(i) || !AVANT[i].length || AVANT[i].some(gagne);
