/**
 * D447 (Thomas, 2027-01-01 : « pour les scénarios qui parlent de route on devrait la voir », « Route A, mais pense à
 * faire passer des arbres devant et pas dessous. Mais on doit la voir ») : la route dont parle une histoire est
 * dessinée en pavés gris, abîmée au départ, entière une fois son objectif rempli.
 * Trajet = suite de régions ; le jeu le trace d'une région à la suivante, par les ponts, sans passer sur l'eau.
 */
export type RouteRecit = {
  regions: number[];
  objectif: string;
  /** points de passage posés à la main (unités de carte), pour une route qui courbe au milieu des régions ; sinon le
   *  jeu cherche le trajet lui-même */
  passages?: [number, number][];
};

/** Chapitres de campagne dont l'histoire suit une route (id du scénario → trajet et objectif qui la rend entière). */
export const ROUTES_RECIT: Record<string, RouteRecit> = {
  // « La route du seigle » : citadelle 29, pont 31-42, grenier du duc 42, puis les trois régions des squelettes
  s12: {
    regions: [29, 31, 42, 43, 44, 46], objectif: "purifier_route",
    passages: [[447, 508], [505, 522], [548, 548], [561, 566], [561, 577], [561, 590], [578, 622], [625, 640], [680, 626], [735, 585], [790, 560], [850, 566], [905, 595], [948, 612], [985, 622]],
  },
  // « Rouvrir la route de la tour » : citadelle 37, puis 29, jusqu'à la tour de Malbuisson (6)
  // passages au milieu de la forêt 29 (pas le long de la brume, coordinateur 1/1)
  s04: { regions: [37, 29, 6], objectif: "route", passages: [[1068, 160], [1022, 138], [965, 150], [905, 120], [845, 108]] },
};

/** Dessin (unités de carte 1280 × 720), style A : pavés gris cerclés de sombre sur une chaussée grise. */
export const ROUTE_PIERRE = {
  bord: 7.6, bordCouleur: "rgba(30,28,27,0.82)",
  chaussee: 6.4, couleur: "rgb(118,116,112)",
  /** bord irrégulier : écart de largeur (part), longueur d'onde (unités) */
  bosses: 0.16, onde: 2.2,
  /** pavés : rayon (min, max), teinte claire (min, max), pas entre deux rangs, écart entre pavés d'un rang */
  pave: [0.95, 1.35], paveTeinte: [165, 210], pas: 2.3, rang: 2.35, paveBord: "rgba(38,36,34,0.9)",
  /** route abîmée : longueurs des tronçons et des trous (min, max, unités), bouts cassés (unités), herbe et pierres */
  abimee: { plein: [8, 26], trou: [5, 12], casse: 6, opacite: 1, herbe: ["rgb(104,122,60)", "rgb(138,146,76)"] },
  /** trouée en forêt : largeur (unités) où la route se voit entre les houppiers, bord mordu par les cimes */
  trouee: 3.4, troueeBosses: 0.45,
  /** rayon laissé libre autour d'un pont, pour que le pont peint reste visible */
  pont: 11,
};
