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
  { seuil: 50, nom: "Inquiétude", texte: "Les villageois murmurent, les rumeurs courent de village en village." },
  { seuil: 70, nom: "Terreur", texte: "On barricade les portes la nuit, des familles fuient la citadelle." },
  { seuil: 90, nom: "Chaos", texte: "Le royaume vacille : à 100 %, il sombre." },
];

export const PALIERS_INFLUENCE = [
  { seuil: 50, nom: "Ambition", texte: "La faction réclame des faveurs." },
  { seuil: 70, nom: "Pression", texte: "La faction menace de se soulever." },
  { seuil: 90, nom: "Chaos", texte: "Au-delà de 100 %, elle prend le pouvoir et la partie est perdue." },
];

/**
 * Audit D42 (Thomas, carte « Oui, tout avec tes conseils », 2026-12-24) : l'influence d'une faction au-dessus de
 * `seuil` redescend de `parMois` chaque mois (elle ne passe jamais sous le seuil par ce biais), et une alerte nette
 * prévient quand une faction atteint `alerte` (à 100, elle prend le pouvoir).
 */
/** D419 (Thomas, 31/12) : l'influence ne redescend seule qu'au-dessus de 65 (avant : 50). */
export const INFLUENCE_DECLIN = { seuil: 65, parMois: 1, alerte: 75 };

/**
 * C544 (Thomas, 2026-12-22, par le fil TROUPES) : crânes d'une bande qui sort, selon l'année de jeu (an 1, an 2…) :
 * an 1 = 1 ; an 2 = 1 à 2 ; an 3 = 2 à 3 ; an 4 et plus = 3 à 4 ; +1 si le foyer a la force 3 ; +1 en lune de sang ;
 * 5 au plus. Les attaques écrites des scénarios gardent leurs crânes.
 */
export const CRESCENDO = { parAn: [[1, 1], [1, 2], [2, 3], [3, 4]] as [number, number][], foyerFort: 1, lune: 1, max: 5 };
/** Crânes d'une bande qui sort en `an` (1 = première année), d'un foyer de force `force`. `tirage` entre 0 et 1. */
export function cranesBande(an: number, force: number, lune: boolean, tirage: number): number {
  const [a, b] = CRESCENDO.parAn[Math.min(CRESCENDO.parAn.length, Math.max(1, an)) - 1];
  const base = a + Math.min(b - a, Math.floor(tirage * (b - a + 1)));
  return Math.min(CRESCENDO.max, base + (force >= 3 ? CRESCENDO.foyerFort : 0) + (lune ? CRESCENDO.lune : 0));
}

/**
 * D421 (Thomas, 31/12 17 h 52 : « qu'on n'ait pas de cartes qui se remplissent complètement sans limite […] une rotation
 * si le joueur devient puissant, qu'il n'y ait pas des squelettes de niveau 1 qui traînent ») :
 * - au plus `max` bandes vivantes sur la carte : au-delà, une sortie (hasard, foyer, lune, morts relevés) renforce la
 *   bande la plus faible au lieu d'en ajouter une ; les attaques écrites des scénarios sortent toujours ;
 * - rotation : une bande au repos depuis `jours` jours, plus faible que le niveau du moment (crânes de l'année, ou rang
 *   des escouades + 1), grossit jusqu'à ce niveau. Jamais les bandes écrites, gardiennes, attirées ou en combat.
 */
export const BANDES_CARTE = { max: 8, jours: 90 };
