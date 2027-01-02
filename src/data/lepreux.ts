/** Campagne 2, « La maison à l'écart » (D441, Thomas, 02/01/2027, « Oui, les deux ») : les lépreux soigneurs et la foule en colère. */
export const LEPREUX = {
  /** Groupes de soigneurs, jours pour soigner une région, jours perdus par un groupe chassé. */
  groupes: 3, soin: 30, retard: 15,
  /** Jours qu'une région méfiante supporte les lépreux sans escouade. */
  patience: 6,
  /** Ils ne partent pas avant leur arrivée (événement `apres`), ou après tant de jours s'il tarde. */
  arrivee: 25,
  /** Trop peu de régions malades : la prochaine arrive au plus tard dans tant de jours. */
  prochaine: 8,
  /** Crânes de la bande finale au moins, quel que soit le nombre de régions qui vous soutiennent. */
  cranesMini: 1,
};
export const FOULE = {
  /** Habitants en colère, ceux qui rentrent à chaque arrêt, ceux qu'une région malade ajoute, et le plus qu'elle puisse compter. */
  gens: 12, rentrent: 4, malades: 3, maxi: 18,
  /** Jours avant le premier départ, jours d'arrêt dans chaque région, jours de marche vers la suivante. */
  depart: 18, sejour: 12, marche: 7,
  /** La charger : elle fuit aussitôt, mais des habitants meurent et la Peur monte. */
  morts: 3, peur: 8,
  /** Arrivée à la maison de soins : Peur, puis jours avant qu'une autre foule, plus petite, se mette en marche ; après tant de venues, les gens se lassent. */
  peurMaison: 5, retour: 12, gensRetour: 8, venues: 2,
};
