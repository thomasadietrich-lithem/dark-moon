/**
 * Réglages du bouton « Provoquer » (D14, D84, D214).
 * D214 (Thomas, 2026-12-27 14 h 50 : « On doit pouvoir provoquer plus souvent, ça accélère significativement la vitesse
 * des mobs ») : l'attente entre deux provocations d'une même bande passe de 10 à 3 jours ; départ et marche inchangés.
 */
/** Attente entre deux provocations d'une même bande (jours). */
export const PROVOCATION_ATTENTE = 3;
/** Départ d'une bande provoquée (jours). */
export const PROVOCATION_ANNONCE = 1;
/** Durée de sa marche (fraction de la marche ordinaire). */
export const PROVOCATION_MARCHE = 0.5;
