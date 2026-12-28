/**
 * Rythme des objectifs d'une partie libre (D68, Thomas, 2026-12-24 : « des objectifs plus long-termistes et qui permettent
 * au jeu de respirer », « moduler des objectifs plus ou moins complexes, plus ou moins long-termistes », puis « cimente-le
 * pour le moteur de création de scénario »). Chaque trame déclare son `rythme` et l'`ampleur` de chaque objectif ; ces
 * règles valent pour toutes les trames, présentes et à venir : tests/rythme_regles.ts refuse celle qui s'en écarte.
 */
/** Geste : une action, vite faite. Étape : plusieurs actions. Projet : le but d'une saison, que le joueur mène à sa façon. */
export type Ampleur = "geste" | "etape" | "projet";

export interface Rythme {
  /** Nombre d'objectifs « projet », et nombre d'objectifs en tout (sans la fin). */
  projets: number;
  objectifs: [min: number, max: number];
  /** Après le projet, il ne reste que des combats, fin comprise. */
  combatsApresProjet?: boolean;
}

export const RYTHMES: Record<string, Rythme> = {
  // un seul grand but, qui tient presque toute la partie
  grand_projet: { projets: 1, objectifs: [1, 3] },
  // deux buts de longue haleine, l'un après l'autre
  // jusqu'à 4 depuis « Garder 15 de nourriture » dans bouches (D239, accord de Thomas, 2026-12-28)
  deux_projets: { projets: 2, objectifs: [2, 4] },
  // une longue préparation, puis des combats de plus en plus durs
  crescendo: { projets: 1, objectifs: [2, 4], combatsApresProjet: true },
  // court et nerveux
  court: { projets: 0, objectifs: [1, 3] },
  // une enquête ou un voyage, d'étape en étape
  etapes: { projets: 0, objectifs: [4, 6] },
};

/** Remplissage : on attend, on amasse, ou on fait un petit geste sans rapport avec l'histoire. */
export const REMPLISSAGE = ["stock", "explorations", "escouade_postee", "lune", "tenir_lune"];
/** En dessous, « construire des braseros » n'est qu'un petit geste. */
export const BRASEROS_MIN = 4;
/** Jours (temps « bon » du sablier, mesuré au robot) : un projet dure au moins cela, un geste au plus cela. */
export const PROJET_JOURS_MIN = 90;
export const GESTE_JOURS_MAX = 60;
/** Au plus tant de trames du même rythme dans la bibliothèque (part). */
export const PART_MAX_RYTHME = 0.4;
