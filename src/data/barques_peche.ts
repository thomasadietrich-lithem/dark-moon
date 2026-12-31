/**
 * D352 (Thomas, 30/12 : « quand je construis les pêcheurs, je les vois absolument pas… il faudrait qu'on ait davantage
 * d'activité sur la flotte ») : barques animées sur les lacs des Pêcheurs. Réglages d'affichage seulement.
 */
export type SchemaBarques = "va_et_vient" | "ponton" | "filet_a_deux" | "mouillage";
export const BARQUES_PECHE = {
  /**
   * D366 (Thomas, 31/12 : « propose des nouveaux schémas pour les barques ») : façon de naviguer, à choisir.
   * va_et_vient : d'un point à l'autre, halte au filet ; ponton : départ du hameau, pêche au large, retour décharger ;
   * filet_a_deux : deux barques tendent un long filet entre elles puis le referment ; mouillage : à l'ancre, à la ligne.
   */
  // D366 (Thomas, 31/12 14 h 41 : « Barques B mais attention aux Collision et améliore les vagues »)
  schema: "ponton" as SchemaBarques,
  /** ponton : temps de pêche au large et de déchargement (s) */
  peche: 10, decharge: 3,
  /** filet à deux : écart entre les deux barques filet tendu (unités de carte), temps tendu (s) */
  ecart: 16, tendu: 7,
  /** mouillage : temps moyen entre deux prises (s) */
  prise: 8,
  /** D369 : rides du sillage (nombre) et vitesse à laquelle elles défilent vers l'arrière (tours par seconde) */
  rides: 5, defile: 0.55,
  /** D366 : trace dans l'eau, une ride toutes les `pasSillage` s, `ridesSillage` rides visibles */
  pasSillage: 0.32, ridesSillage: 11,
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
