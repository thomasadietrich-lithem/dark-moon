/**
 * D382 (Thomas, 2026-12-31 : « ce serait bien d'avoir des petits feux qui se déclenchent dans la citadelle quand la peur est
 * vraiment haute, mais qui sont immédiatement éteints, enfin qui durent quelques temps ») : au-delà du seuil de Peur,
 * de petits feux prennent sur les toits de la citadelle, brûlent un moment puis s'éteignent en fumée. Pur dessin :
 * ils ne détruisent rien. Durées en secondes réelles.
 */
export const FEUX_PEUR = {
  /** Éteint tant que Thomas n'a pas vu la vidéo (essai : darkmoon.feuxPeur(true)). */
  actif: false,
  /** Peur à partir de laquelle un premier feu peut prendre. */
  seuil: 75,
  /** Un feu de plus tous les `pas` points de Peur au-delà du seuil, jusqu'à `max` à la fois. */
  pas: 8,
  max: 3,
  /** Un feu flambe `duree` secondes (dont `monte` pour prendre et `tombe` pour s'éteindre), puis le toit fume `fumee` s. */
  duree: 9,
  monte: 1.2,
  tombe: 2.5,
  fumee: 4,
  /** Temps calme moyen entre deux feux d'un même foyer possible. */
  repos: 6,
  /** Taille des flammes (1 = bâtiment en feu). */
  taille: 0.6,
};
