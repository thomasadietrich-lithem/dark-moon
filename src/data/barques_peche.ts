/**
 * D352 (Thomas, 30/12 : « quand je construis les pêcheurs, je les vois absolument pas… il faudrait qu'on ait davantage
 * d'activité sur la flotte ») : barques animées sur les lacs des Pêcheurs. Réglages d'affichage seulement.
 */
export const BARQUES_PECHE = {
  /** barques par niveau de Pêcheurs (I, II, III) */
  parNiveau: [2, 4, 6],
  /** vitesse, en unités de carte par seconde */
  vitesse: 5,
  /** halte pour lever le filet, en secondes (entre min et max) */
  halteMin: 3,
  halteMax: 7,
  /** longueur et largeur d'une coque, en unités de carte */
  longueur: 7,
  largeur: 2.6,
  /** points de passage tirés dans l'eau de la région */
  points: 14,
};
