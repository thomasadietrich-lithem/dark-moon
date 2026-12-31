/**
 * Dessin de l'Herboristerie bâtie sur sa lande (D345, variante B v2 : cabane, grandes fioles vertes, plantations en
 * cercles irréguliers ; Thomas, 2026-12-30 : « Ok pour la taille »). Images : art/export/herboristerie/.
 */
export const HERBORISTERIE_VISUEL = {
  /** Unités de carte par point de l'image (taille validée sur l'image B v2). */
  echelle: 0.325,
  /** Sur une lande à tas d'os, le tas garde le centre : la cabane descend d'autant (unités de carte). */
  decalageFoyer: 40,
  /** Clairière où les racines maudites reculent autour de la cabane (demi-axes, décalage vers le bas). */
  clairiere: { rx: 56, ry: 40, dy: 6 },
  /** Lueur des fioles : de jour, puis en plus la nuit. */
  lueurJour: 0.45,
  lueurNuit: 0.55,
} as const;
