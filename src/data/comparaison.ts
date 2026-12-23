/**
 * Comparaison anonyme entre joueurs, « Mieux que X % des joueurs » (Thomas, 2026-12-23) : ni nom, ni classement, ni nombre
 * de joueurs. Le score ne s'affiche jamais ; les minutes réelles n'y comptent pas.
 */
/** À augmenter quand les règles changent assez pour que d'anciennes parties ne se comparent plus : les repères repartent de zéro. */
export const BAREME = 1;

/** Points d'une victoire. */
export const POIDS = { jours: 350, peur: 300, morts: 250, factions: 100 };
/** Une défaite vaut la part d'objectifs remplis, toujours moins qu'une victoire. */
export const DEFAITE_MAX = 900, VICTOIRE_BASE = 1000;
/** Morts qui coûtent la moitié des points des morts. */
export const MORTS_MOITIE = 5;

/** Durée de référence en jours : médianes du robot moyen (missions 1 à 5, puis parties libres). */
export const JOURS_REFERENCE: Record<number, number> = { 1: 300, 2: 350, 3: 317, 4: 645, 5: 1120 };
export const JOURS_REFERENCE_LIBRE = 270;
