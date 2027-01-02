/** Campagne 2 (D465, Thomas, 01/01/2027, « Oui, les deux chapitres ») : le village à déplacer, et la cloche de Colin. */
export const DEPLACER = {
  /** Jours de marche du village, puis jours à garder sans ennemi chez lui. */
  marche: 10, garde: 30,
  /** Jours gardés avant que les deux bandes sortent, et leurs crânes : maisons neuves, ancien village. */
  attaque: 4, cranes: 2, cranesPillards: 2,
  /** Pendant tant de jours, le mal ne revient pas chez ceux qui sont partis. */
  protege: 400,
};
export const CLOCHE = {
  /** Malades cachés dans chaque famille, et jours avant qu'une famille en perde un (il en reste toujours un). */
  malades: 3, mort: 45, peur: 2,
  /** Une seule fois dans la partie, une famille qui vous voit venir par un pont change de cachette : la surprise, pas la corvée. */
  fuites: 1,
  /** Jours sans rien trouver avant que le jeu montre où chercher. */
  aide: 40,
  /** Distance, en régions : « tout près », puis « près » ; plus loin, la cloche dit « loin ». */
  toutPres: 1, pres: 2,
};
