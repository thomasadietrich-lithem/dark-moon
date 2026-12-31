/**
 * D426, D427 (Thomas, 31/12 : règle validée à 23 h 18) : les brigands ont leur propre jeu. Ils pillent la nourriture (jamais
 * l'or), reculent quand le combat tourne mal, puis fuient en lâchant une caisse. Ils ne corrompent rien : une région qu'on
 * leur laisse brûle, puis devient leur camp.
 */
export const BRIGANDS = {
  /** Part de vie sous laquelle une bande recule. */
  seuil: 0.5,
  /** Au dernier combat, elle tient plus longtemps avant de fuir pour de bon. */
  seuilFuite: 0.25,
  /** Reculs avant la fuite (le champ `replis_brigands` d'un chapitre l'emporte). */
  replis: 2,
  /** Jours de repos avant de revenir, et part de vie retrouvée. */
  repos: 10,
  soin: 0.25,
  /** Durée de la course, en part de la marche ordinaire. */
  course: 0.3,
  /** Nourriture volée par crâne et par jour. */
  vol: 0.8,
  /** Caisse lâchée : nourriture de base, plus tant par crâne. */
  caisse: { base: 5, parCrane: 3 },
};

/** D427 : camps de brigands. Un raid vole quelques jours, puis rentre ; il ne prend pas la région. */
export const CAMPS = {
  /** Jours entre deux raids d'un camp né d'une région perdue, et avant le premier. */
  raids: 60,
  /** Jours de pillage d'un raid avant de rentrer (moins que la perte d'une région sans défense, 15 jours). */
  pillage: 12,
  /** Force la plus haute qu'atteint un camp né d'une région perdue, en crânes. */
  forceMax: 3,
  /** Crânes de la dernière bande qui sort d'un camp rendu. */
  derniere: 2,
  /** D425 : part de vie que la garde retrouve chaque jour sans combat ; un assaut manqué se recommence presque de zéro. */
  soinGarde: 0.02,
};
/** Camp posé par un chapitre (champ `camps` du scénario). */
export interface CampEcrit { id: string; region: number; force: number; force_max?: number; premier_raid?: number; raids_jours?: number; /** D425 : crânes de moins que le camp pour une bande de raid (1 au moins reste). */ /** D432 : un raid chassé fait perdre un crâne au camp, sans descendre sous sa force de départ. */ raid_perdu?: boolean; raid_moins?: number }
