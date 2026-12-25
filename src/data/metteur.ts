/**
 * C507 : réglages du metteur en scène (cadence des fenêtres d'événement). Validés par Thomas le 2026-12-21 21 h 25
 * (« Oui, avec les réglages proposés »). Un variateur de partie libre peut les changer ; un scénario aussi, par son champ metteur.reglages (s05, 2026-12-22).
 */
export const METTEUR = {
  /** Jamais deux fenêtres à moins de N jours (lunes, fiches « Nouveau » et annonces d'objectif hors écart). */
  ecartMin: 15,
  /** Écart tiré entre deux créneaux du calendrier, en jours. */
  ecart: [30, 45] as [number, number],
  /** Un événement de fond ne vient qu'après N jours sans fenêtre. */
  fondApres: 45,
  /** La suite d'un choix arrive entre N et M jours après lui. */
  suite: [20, 40] as [number, number],
  /** Au plus N aides par partie, jamais deux de suite, jamais pendant l'objectif final, coupées en partie classée. */
  aidesMax: 2,
  /** Longueur du calendrier bâti au lancement, en jours de jeu. */
  horizon: 2160,
} as const;

/** Difficulté : déplace seulement les seuils d'aide, une fois pour toute la partie. */
export const DIFFICULTE_SEUIL = { douce: -5, normale: 0, rude: 5 } as const;
export type Difficulte = keyof typeof DIFFICULTE_SEUIL;

/**
 * D121 (Thomas, 2026-12-25 17 h 58 : « 4 / 6 écran par partie c'est bcp. Dans ce cas faut réduire les autre événements ») :
 * dans les parties libres, les fenêtres « Conséquence » prennent la place d'événements ordinaires au lieu de s'y ajouter.
 */
export const METTEUR_LIBRE = { ecartMin: 20, ecart: [35, 50] as [number, number], fondApres: 90, fondMax: 1 };
