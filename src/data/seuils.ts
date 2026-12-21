/**
 * Seuils de criticité (Thomas, 2026-12-16) : 50 %, 70 % et 90 % (Chaos), pour la Peur et pour l'influence des factions.
 * Les effets en jeu de chaque palier restent à régler ; pour l'instant ils changent l'affichage.
 */
export const SEUILS = [50, 70, 90] as const;

/** Palier atteint : 0 (calme) à 3 (chaos). */
export function palier(v: number): number {
  return SEUILS.filter((s) => v >= s).length;
}

/**
 * Montée de la Peur (fiche d'équilibrage, carte de Thomas du 2026-12-20 20 h 31 : « la Peur doit monter plus vite »).
 * - terres ouvertes : la Peur recule de PEUR_PALIER_TERRES toutes les PALIER_TERRES cases explorées ou annexées ;
 * - lune de sang : PEUR_LUNE_SANG × le multiplicateur de l'année (1re année en tête, la dernière valeur vaut ensuite) ;
 * - pleine lune ordinaire : PEUR_PLEINE_LUNE à partir de l'année PLEINE_LUNE_DES (0 = 1re année).
 */
export const PALIER_TERRES = 10;
export const PEUR_PALIER_TERRES = 3;
/** C476 (Thomas, 2026-12-21 18 h 22 : « la Peur doit baisser en cas de victoire aussi ») : −1 de Peur par crâne vaincu. */
export const PEUR_VICTOIRE_CRANE = 1;
export const PEUR_LUNE_SANG = 8;
export const MULT_LUNE_SANG = [1, 1.2, 1.4];
export const PEUR_PLEINE_LUNE = 1;
export const PLEINE_LUNE_DES = 1;

export const PALIERS_PEUR = [
  { seuil: 50, nom: "Inquiétude", texte: "Les villageois murmurent, les rumeurs courent de case en case." },
  { seuil: 70, nom: "Terreur", texte: "On barricade les portes la nuit, des familles fuient la citadelle." },
  { seuil: 90, nom: "Chaos", texte: "Le royaume vacille : à 100 %, il sombre." },
];

export const PALIERS_INFLUENCE = [
  { seuil: 50, nom: "Ambition", texte: "La faction réclame des faveurs." },
  { seuil: 70, nom: "Pression", texte: "La faction menace de se soulever." },
  { seuil: 90, nom: "Chaos", texte: "Au-delà de 100 %, elle prend le pouvoir et la partie est perdue." },
];
