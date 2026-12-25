/**
 * Récompenses du jeu (audit de l'expérience du joueur, lot 2, Thomas, 2026-12-25) : le moteur choisit l'animation,
 * le scénario peut choisir le gain d'un objectif (champ « gain »), sinon c'est un peu d'or selon l'âge.
 */
/** Or donné pour un objectif atteint, par âge (I à V). */
export const OR_OBJECTIF = [3, 4, 6, 8, 10];
/** Secondes : jauge pleine avant la fête, durée de la fête, arrivée du gain dans la réserve. */
export const FETE = { avant: 0.95, duree: 2.1, arrivee: 1.35 };
/** Secondes que dure la fin d'un chantier sur la carte (poussière, puis reflet). */
export const FIN_CHANTIER = 1.6;
/** Cloche : au-delà de ce nombre de jours, un danger passé pâlit. */
export const DANGER_RECENT = 45;
