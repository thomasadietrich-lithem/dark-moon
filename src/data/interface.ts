/**
 * Réglages de l'interface « téléphone » (proposition C, validée par Thomas le 2026-12-17 ; fil INTERFACE TÉLÉPHONE
 * ADAPTATIVE). Elle s'applique sur un écran tactile dont le petit côté (écran réel, pas la fenêtre) fait moins de `petitCote` pixels CSS ; tablette et PC
 * gardent l'interface habituelle.
 */
export const TELEPHONE = {
  /** En dessous (petit côté de l'écran, pixels CSS) : interface téléphone. */
  petitCote: 500,
  /** Ligne du haut : part de la hauteur de l'écran, bornée. */
  bande: { part: 0.1, min: 36, max: 42 },
  /** Marge au bord de l'écran (en plus de l'encoche ou de la caméra). */
  marge: 6,
  /** Espace entre la ligne du haut et les colonnes des côtés (Thomas : « il faut un peu d'espace »). */
  ecart: 16,
  /** Textes de la lune et du calendrier : un peu plus grands que la simple mise à l'échelle. */
  texte: 1.35,
  /** Hauteur des jauges d'influence : part de la hauteur de l'écran, au plus. */
  influence: 0.42,
  /** Colonne des ressources : hauteur d'une ligne, bornée. */
  ligne: { min: 26, max: 34 },
  /** Objectif d'une ligne, en bas : largeur au plus. */
  objectif: 440,
  /**
   * Cloche des notifications dans le coin bas gauche, l'objectif collé à sa droite (version A, Thomas, 2026-12-18) :
   * taille de la cloche et écart avec l'objectif.
   */
  cloche: { l: 40, h: 36, ecart: 8 },
};
