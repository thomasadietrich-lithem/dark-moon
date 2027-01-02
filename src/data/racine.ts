/** Campagne 2, « La racine » : réglages de la récolte de nuit, des routes à fermer et de la terre rendue à la lande. */
export const RECOLTE = {
  /** Jours avant la première nuit, entre deux nuits, et au plus tard si des squelettes sont encore debout. */
  premiere: 4, entre: 20, patience: 45,
  /** Crânes réveillés si l'on s'arrête après 1, 2, 3, 4 ou 5 racines ; l'ordre des nuits est tiré au sort. */
  nuits: [
    { texte: "La lande est calme.", cranes: [0, 0, 1, 2, 4] },
    { texte: "Le vent couvre le cri de la racine.", cranes: [0, 0, 0, 1, 2] },
    { texte: "Aucun vent cette nuit : le cri porte loin.", cranes: [0, 1, 2, 3, 4] },
  ],
  racinesParRemede: 3, parBande: 2,
};
export const ROUTES_MAL = {
  /** Jours pour passer d'une région à sa voisine, jours perdus devant une route fermée, jours où elle reste fermée. */
  pas: 9, detour: 6, tenue: 6,
  /** Routes fermées à la fois ; jour où un autre malade arrive ; jours perdus quand le mal atteint la citadelle. */
  max: 3, nouvelle: 14, perdus: 10, peur: 4,
};
/** Terre rendue à la lande : jours que met la corruption, crânes de la bande qui en sort ; jours où la jeune racine doit être gardée, jour où des squelettes marchent sur elle, puis des voleurs. */
export const SACRIFICE = { jours: 15, cranes: 2, garde: 36, assaut: 3, voleurs: 14, cranesVoleurs: 3 };
