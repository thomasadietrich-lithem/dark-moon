/**
 * Rang des escouades : un seul endroit pour passer du rang de recherche (0 à 2) au rang affiché (1 à 3),
 * aux figurines et aux chiffres du rang.
 * D247 (Thomas, 2026-12-28 : « au moment du combat, mes troupes retombe au precedent design » puis « Mes soldats sont
 * niveau 2 par défaut ») : la carte prenait le rang affiché (1 à 3) comme rang de recherche, et montrait donc les
 * figurines et le nombre d'hommes du rang au-dessus ; le combat, lui, montrait le vrai rang.
 */
const TYPE_RANG = ["milice", "soldats", "chevaliers"];

/** Rang affiché (1 à 3) à partir du rang de recherche (0 à 2). */
export function rangDe(rangMilitaire: number): number {
  return Math.min(3, Math.max(1, rangMilitaire + 1));
}

/** Rang de recherche (0 à 2) à partir du rang affiché (1 à 3). */
export function rangRecherche(rangAffiche: number): number {
  return Math.min(2, Math.max(0, rangAffiche - 1));
}

/** Figurines d'un rang de recherche (0 à 2). */
export function typeAllie(rangMilitaire: number): string {
  return TYPE_RANG[rangRecherche(rangMilitaire + 1)];
}
