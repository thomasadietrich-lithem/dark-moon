/**
 * D308 (Thomas, 2026-12-30 : « Il n'y a pas d'animation pour le feu de brûler la région ») : une région infectée qu'on
 * brûle s'embrase depuis son centre, flambe en grand, puis retombe en braises avant de laisser ses cendres.
 * Durées en secondes réelles (l'animation se joue même temps arrêté).
 */
export const BRULAGE = {
  /** Le feu gagne toute la région. */
  embrasement: 1.2,
  /** Pleine flambée. */
  flambee: 2.6,
  /** Le feu retombe en braises et en fumée. */
  extinction: 2.2,
  /** Nombre de foyers répartis dans la région, et leur taille (1 = bâtiment en feu). */
  foyers: 9,
  taille: 1.25,
  /** Rayon de la colonne de fumée au centre (unités de carte). */
  fumee: 52,
};
export const BRULAGE_DUREE = BRULAGE.embrasement + BRULAGE.flambee + BRULAGE.extinction;
