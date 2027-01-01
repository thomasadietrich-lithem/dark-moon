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
  /** Après le projet, la menace monte : au moins deux objectifs, puis un combat pour finir. */
  finEnCombat?: boolean;
}

/**
 * D243 (Thomas, 2026-12-28, « Personne ne dort » : « Pas assez d'objectifs », « objectif 3 et 4 identiques », puis « applique
 * les reco sur toutes les parties libres ») : au moins cinq objectifs avant la fin, quel que soit le rythme.
 */
export const RYTHMES: Record<string, Rythme> = {
  // un seul grand but, entouré d'étapes
  grand_projet: { projets: 1, objectifs: [5, 7] },
  // deux buts de longue haleine, l'un après l'autre
  deux_projets: { projets: 2, objectifs: [5, 7] },
  // une longue préparation, puis une menace de plus en plus dure
  crescendo: { projets: 1, objectifs: [5, 7], finEnCombat: true },
  // pas de grand but : des étapes nerveuses
  court: { projets: 0, objectifs: [5, 6] },
  // une enquête ou un voyage, d'étape en étape
  etapes: { projets: 0, objectifs: [5, 7] },
};
/** D243 : une même tâche (revendiquer, se battre, explorer…) au plus tant de fois par partie, fin comprise, jamais deux de suite. */
export const MEME_TACHE_MAX = 2;
/** D243 : une même tâche dans au plus cette part des trames, sauf explorer, revendiquer et se battre. */
export const PART_MAX_TACHE = 0.5;
export const TACHES_DE_BASE = ["lieu", "possede", "attaque_detruite"];
/** D243 (« J'ai démarré avec trop de ressources ») : stocks de départ au plus, au niveau normal ; aucune autre ressource. */
export const DEPART_STOCKS_MAX: Record<string, number> = { or: 40, bois: 25, nourriture: 30 };
/** D241 (carte de Thomas, 2026-12-28) : départ à l'Âge IV, où tout coûte plus cher. */
export const DEPART_STOCKS_MAX_AGE4: Record<string, number> = { or: 60, bois: 25, nourriture: 30, argile: 10, pierre: 5, fer: 3 };

/** Remplissage : on attend, on amasse, ou on fait un petit geste sans rapport avec l'histoire. */
export const REMPLISSAGE = ["stock", "explorations", "escouade_postee", "lune", "tenir_lune"];
/** En dessous, « construire des braseros » n'est qu'un petit geste. */
export const BRASEROS_MIN = 4;
/** Jours (temps « bon » du sablier, mesuré au robot) : un projet dure au moins cela, un geste au plus cela. */
export const PROJET_JOURS_MIN = 90;
export const GESTE_JOURS_MAX = 60;
/** Au plus tant de trames du même rythme dans la bibliothèque (part). */
export const PART_MAX_RYTHME = 0.4;
