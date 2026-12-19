/**
 * Habillage des widgets en jeu : « C2 · Veines de pierre sur verre », choisi par Thomas le 2026-12-18 (fil INTERFACE
 * TÉLÉPHONE ADAPTATIVE, planches /mnt/project-files/widgets_pierre/v3/). Le fond reste transparent comme avant ; on y
 * ajoute des veines de pierre claires, un relief et des coins biseautés, pour faire moins « site internet ».
 */
export const HABILLAGE = {
  /** Taille d'affichage de la texture des veines (pixels CSS ; l'image fait 512 px). */
  texture: 290,
  /** Voile sous les veines des petits widgets (transparent, comme avant). */
  voile: "rgba(38,33,34,.62)",
  /**
   * Grands panneaux (économie, fiches) : voile posé sur les veines pour qu'elles restent discrètes derrière le texte.
   */
  voilePanneau: "rgba(12,10,22,.72)",
  /** Biseau des coins (pixels CSS). */
  biseau: 6,
  /** Flou de la carte derrière les widgets (pixels CSS). */
  flou: 3,
  /**
   * Décalage des veines tiré pour chaque widget, pour que deux widgets n'aient pas les veines au même endroit
   * (Thomas, 2026-12-18). Plage en pixels CSS, sur la largeur de la texture affichée.
   */
  decalage: 290,
};
