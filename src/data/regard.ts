/**
 * D329 (Thomas, 2026-12-30 12 h 36 : « pour l'exploration, je veux la même animation de baisse de coût que pour
 * l'annexion, avec une lentille de longue vue qui se promène sur la tuile ») : une escouade au repos à côté d'une
 * région cachée fait baisser le prix de son exploration, comme pour revendiquer (D215). Chiffres proposés, à valider.
 */
export const REGARD = {
  /** Jours de présence pour 1 or de moins. */
  joursParOr: 6,
  /** Jamais moins que ce prix. D374 (Thomas, 31/12 : « les soldats continuent à explorer sans jamais réussir à descendre en
   *  dessous de 2 pièces d'or. Donc ça pourrait être une gratuité au bout d'un moment ») : 0, l'exploration finit gratuite
   *  (avant : 2, à cause de D76, où la patrouille rendait l'Éclaireur inutile). */
  plancherOr: 0,
  /** D375 (Thomas, 31/12 : « diluer ses recherches entre plusieurs zones autour, de manière imprévisible ») : l'escouade
   *  regarde une région voisine cachée pendant un nombre de jours tiré entre ces bornes, puis une autre. */
  joursParRegion: [3, 7] as [number, number],
  /** Lentille : celle des éclaireurs (20 % d'une case) à cette taille, cette opacité sur la brume ; tour complet (s). */
  taille: 0.6,
  opacite: 0.6,
  /** Terrain vu dans le verre (l'Éclaireur : 0,7 sur une fausse piste, 0,8 sur la bonne région). */
  net: 0.75,
  tour: 9,
  /** D333 (Thomas, 31/12 « Ok » pour la force 2) : lien en points d'or pâle de l'escouade touchée à sa lentille, qui ondule.
   *  courbe : creux de la grande courbe (part de la longueur) ; vague : hauteur (unités de carte), nombre sur le fil, vitesse (par s). */
  lien: { courbe: 0.34, respire: 0.1, vague: 9, vagues: 2, vitesse: 0.7, ecart: 5, epaisseur: 2.2, bord: 3.4 },
};

/** Prix pour revendiquer (Thomas, 2026-12-17) : une escouade postée sur la région lui fait perdre 1 or tous les `joursParOr` jours, jamais sous `plancherOr`. */
export const PRISE_ESCOUADE = { joursParOr: 3, plancherOr: 3 };
