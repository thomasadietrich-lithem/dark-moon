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
  /** Jours de repos avant de revenir, et part de vie retrouvée. */
  repos: 10,
  soin: 0.25,
  /** Durée de la course, en part de la marche ordinaire. */
  course: 0.3,
  /** Caisse lâchée : nourriture de base, plus tant par crâne. */
  caisse: { base: 5, parCrane: 3 },
};

/**
 * D431 (« Ok » de Thomas, 31/12 à 23 h 45) : trois niveaux, selon les crânes : affamés (1 ou 2), brigands (3), pillards (4 ou 5).
 * Vie et dégâts par homme, nourriture volée par crâne et par jour, reculs avant la fuite.
 */
export const NIVEAUX_BRIGANDS = [
  { pv: 9, degats: 0.9, vol: 0.5, replis: 1 }, // affamés
  { pv: 11, degats: 1.1, vol: 0.8, replis: 2 }, // brigands
  { pv: 13, degats: 1.3, vol: 1.2, replis: 2 }, // pillards
];
export const niveauBrigands = (cranes: number): 1 | 2 | 3 => (cranes <= 2 ? 1 : cranes === 3 ? 2 : 3);
export const reglageBrigands = (cranes: number) => NIVEAUX_BRIGANDS[niveauBrigands(cranes) - 1];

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
/** D441 : bande retranchée : ses dégâts, et la part des nôtres qu'elle subit, tant qu'elle tient sa place. */
export const RETRANCHEE = { degats: 1.6, subis: 0.45 };
/** Camp posé par un chapitre (champ `camps` du scénario). */
export interface CampEcrit {
  /** D441 : posé au début de cet objectif, pas au départ. */
  des?: string;
  /** D441 : sa région est tirée parmi celles-ci (`region` est alors la première). */
  regions?: number[];
  /** D441 : crânes en plus si l'une de ces options a été prise. */
  force_si?: { evenement: string; options: number[]; plus: number };
  /** D441 : le camp pris, son chef s'échappe avec une dernière bande de ces crânes, qui va piller : il faut encore la chasser. */
  derniere?: number;
  /** D441 : au premier assaut, ces bandes sortent vers nos champs. */
  assaut?: { bandes: number; cranes: number };
  id: string; region: number; force: number; force_max?: number; premier_raid?: number; raids_jours?: number; /** D425 : crânes de moins que le camp pour une bande de raid (1 au moins reste). */ /** D432 : un raid chassé fait perdre un crâne au camp, sans descendre sous cette force. */ force_min?: number; raid_moins?: number }
/** Campagne 2, « Le jour des rechutes » : jours pour arracher un sac de racine, avant qu'un voleur parte, et avant que d'autres reviennent. */
export const RACINE = { arrachage: 10, depart: 5, retour: 15, cranes: 2, remedes: 1 };
