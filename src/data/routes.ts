/**
 * D318 (Thomas, 2026-12-30 : « des routes de différentes couleurs alors que ça fait une vingtaine de fois que je t'ai
 * demandé d'uniformiser ça ») : un seul trait pour toutes les routes que le jeu dessine, sur toutes les cartes. Couleur
 * de la terre battue des routes peintes telle qu'elle sort du peintre (art/carte_v15.py, rc_ après texture et lumière), mesurée sur l'image rendue par scripts/controle_routes.cjs, par saison ; le jeu mêle les saisons comme le sol.
 * D317 : une piste ne passe que sur nos terres (et les ponts), jamais par une région qui n'est pas à nous.
 */
export const ROUTE_TERRE: Record<"printemps" | "ete" | "automne" | "hiver", [number, number, number]> = {
  printemps: [146, 118, 84],
  ete: [150, 118, 82],
  automne: [140, 108, 74],
  hiver: [132, 116, 108],
};
/** Largeur du trait (unités de carte 1280 × 720) et opacité, bord sombre puis terre. */
// copie du peintre (art/carte_v15.py) : route de 3 unités floutée (0,7), terre rc_ × 0,8 posée à 80 %, bord assombri
// de 60 % sur un flou plus large (1,2) ; le jeu reprend ces chiffres pour que sa piste et la route peinte soient la même
export const ROUTE_TRAIT = { bord: 4.2, bordCouleur: "rgba(0,0,0,.06)", terre: 3.0, opacite: 0.6, teinte: 1, flou: 0.7 };
/** Tronçon le plus court dessiné au milieu d'une piste (unités) : en dessous, c'est la route peinte elle-même. */
export const ROUTE_TRONCON_MIN = 40;
