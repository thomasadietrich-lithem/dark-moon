/**
 * D329 (Thomas, 2026-12-30 12 h 36 : « pour l'exploration, je veux la même animation de baisse de coût que pour
 * l'annexion, avec une lentille de longue vue qui se promène sur la tuile ») : une escouade au repos à côté d'une
 * région cachée fait baisser le prix de son exploration, comme pour revendiquer (D215). Chiffres proposés, à valider.
 */
export const REGARD = {
  /** Jours de présence pour 1 or de moins. */
  joursParOr: 3,
  /** Jamais moins que ce prix (D76 : la patrouille allait jusqu'à la gratuité, l'Éclaireur ne servait plus). */
  plancherOr: 2,
  /** Lentille : rayon (px de carte), tour complet de sa promenade (s). */
  rayon: 15,
  tour: 9,
};
