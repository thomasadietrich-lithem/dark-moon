/**
 * D336 (Thomas, 30/12, « un effet sur l'écran global, sur le bord », choix « L'ombre qui bat ») : une ombre noire se
 * resserre au bord de l'écran quand la Peur est haute, et bat comme un cœur. Noire et jamais rouge : le bord rouge est
 * déjà celui de la lune de sang (C366).
 */
export const BORD_PEUR = {
  /** Paliers de la Peur (les mêmes que la jauge) : l'ombre apparaît, puis se renforce. */
  seuil: 70,
  fort: 90,
  /** Durée d'un battement en secondes, à chaque palier. */
  battement: 1.9,
  battementFort: 1.15,
  /** Voiles peints une fois : largeur depuis le bord (en part de la hauteur de l'écran) et noirceur au bord. */
  voile: { largeur: 0.165, force: 0.75 },
  voileFort: { largeur: 0.26, force: 0.8 },
  pouls: { largeur: 0.235, force: 0.5 },
  /** Force du battement au premier palier (1 = celle du second). */
  poulsDoux: 0.45,
} as const;

/** 0 : rien ; 1 : l'ombre ; 2 : l'ombre forte. */
export function niveauBord(peur: number): 0 | 1 | 2 {
  return peur >= BORD_PEUR.fort ? 2 : peur >= BORD_PEUR.seuil ? 1 : 0;
}
