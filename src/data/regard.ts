/**
 * D329 (Thomas, 2026-12-30 12 h 36 : « pour l'exploration, je veux la même animation de baisse de coût que pour
 * l'annexion, avec une lentille de longue vue qui se promène sur la tuile ») : une escouade au repos à côté d'une
 * région cachée fait baisser le prix de son exploration, comme pour revendiquer (D215). Chiffres proposés, à valider.
 */
export const REGARD = {
  /** Jours de présence pour 1 or de moins. */
  joursParOr: 6,
  /** Jamais moins que ce prix (D76 : la patrouille allait jusqu'à la gratuité, l'Éclaireur ne servait plus). */
  plancherOr: 2,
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
