/**
 * D447 (Thomas, 2027-01-01 : « pour les scénarios qui parlent de route on devrait la voir », « Route A, mais pense à
 * faire passer des arbres devant et pas dessous. Mais on doit la voir ») : la route dont parle une histoire est
 * dessinée en pavés gris, abîmée au départ, entière une fois son objectif rempli.
 * Trajet = suite de régions ; le jeu le trace d'une région à la suivante, par les ponts, sans passer sur l'eau.
 */
export type RouteRecit = { regions: number[]; objectif: string };

/** Chapitres de campagne dont l'histoire suit une route (id du scénario → trajet et objectif qui la rend entière). */
export const ROUTES_RECIT: Record<string, RouteRecit> = {
  // « La route du seigle » : citadelle 29, pont 31-42, grenier du duc 42, puis les trois régions des squelettes
  s12: { regions: [29, 31, 42, 43, 44, 46], objectif: "route" },
  // « Rouvrir la route de la tour » : citadelle 37, puis 29, jusqu'à la tour de Malbuisson (6)
  s04: { regions: [37, 29, 6], objectif: "route" },
};

/** Dessin (unités de carte 1280 × 720). */
export const ROUTE_PIERRE = {
  bord: 8, bordCouleur: "rgba(34,30,28,0.85)",
  chaussee: 6, couleur: "rgb(112,108,102)",
  /** chaussée redessinée sous les houppiers : la trouée où l'on voit la route entre les arbres */
  trouee: 4.2, troueeOpacite: 0.9,
  /** pavés : rayon, teinte claire (min, max), pas le long de la route */
  pave: [0.7, 1.25], paveTeinte: [150, 190], pas: 1.4,
  /** route abîmée : tronçons et trous (unités), opacité, pierres éparses dans les trous */
  abimee: { plein: 22, trou: 8, opacite: 0.95 },
  /** rayon laissé libre autour d'un pont, pour que le pont peint reste visible */
  pont: 11,
};
