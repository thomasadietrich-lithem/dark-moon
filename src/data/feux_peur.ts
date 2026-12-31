/**
 * D382 (Thomas, 2026-12-31 : « ce serait bien d'avoir des petits feux qui se déclenchent dans la citadelle quand la peur est
 * vraiment haute, mais qui sont immédiatement éteints, enfin qui durent quelques temps ») : au-delà du seuil de Peur,
 * de petits feux prennent sur les toits de la citadelle, brûlent un moment puis s'éteignent en fumée. Pur dessin :
 * ils ne détruisent rien. Durées en secondes réelles.
 * v2 (Thomas, 31/12 16 h 38 : « plus petit, et plusieurs, à des endroits au hasard ») : flammes deux fois plus petites,
 * jusqu'à 8 à la fois, chacun sur un toit tiré au hasard et à son propre rythme.
 */
export const FEUX_PEUR = {
  /** Éteint tant que Thomas n'a pas vu la vidéo (essai : darkmoon.feuxPeur(true)). */
  actif: false,
  /** Peur à partir de laquelle un premier feu peut prendre. */
  seuil: 75,
  /** Un feu de plus tous les `pas` points de Peur au-delà du seuil, jusqu'à `max` à la fois. */
  pas: 3,
  max: 8,
  /** Un feu flambe `duree` secondes (dont `monte` pour prendre et `tombe` pour s'éteindre), puis le toit fume `fumee` s. */
  duree: 7,
  monte: 0.9,
  tombe: 2,
  fumee: 3.5,
  /** Temps calme moyen entre deux feux d'un même foyer possible. */
  repos: 2,
  /** Taille des flammes (1 = bâtiment en feu). */
  taille: 0.36,
};
