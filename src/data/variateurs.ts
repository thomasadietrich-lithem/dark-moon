/**
 * Variateurs des parties libres (fil MODE LIBRE, D12 ; choisis par Thomas le 2026-12-23) : une ou deux règles en plus,
 * tirées par la graine (src/world/variateurs.ts), montrées sur la fiche avant de jouer et au lancement. Une partie déjà
 * commencée garde les siennes (elles sont dans son scénario, donc dans la sauvegarde) ; la campagne n'en a jamais.
 */
export type IdVariateur =
  | "morts_relevent" | "dix_terres" | "portes_ouvertes" | "feu_faim" | "partir_hiver"
  | "hiver_long" | "pluies" | "lunes_rapprochees" | "exode" | "pas_impot" | "une_escouade";

export interface Variateur {
  id: IdVariateur;
  nom: string;
  /** Ce qui change, en une ou deux phrases courtes. */
  effet: string;
  /** Poids au tirage : les cinq règles choisies par Thomas sortent deux fois plus souvent. */
  poids: number;
}

export const VARIATEURS: Variateur[] = [
  { id: "morts_relevent", nom: "Les morts se relèvent", effet: "Chaque habitant perdu revient en squelette sur vos terres à la pleine lune.", poids: 2 },
  { id: "dix_terres", nom: "Dix terres, pas une de plus", effet: "Pour revendiquer une onzième terre, il faut d'abord en abandonner une.", poids: 2 },
  { id: "portes_ouvertes", nom: "Les portes ouvertes", effet: "Plus d'habitants arrivent, et il en vient même en hiver.", poids: 2 },
  { id: "feu_faim", nom: "Le feu a faim", effet: "Chaque brasero brûle du bois tous les mois. Sans bois, il s'éteint.", poids: 2 },
  { id: "partir_hiver", nom: "Partir en hiver", effet: "La partie commence en décembre, avec des réserves maigres.", poids: 2 },
  { id: "hiver_long", nom: "Hiver long", effet: "L'hiver dure un mois de plus.", poids: 1 },
  { id: "pluies", nom: "Saison des pluies", effet: "Les fortes pluies reviennent deux fois plus souvent : le bois et le grain se gâtent plus vite.", poids: 1 },
  { id: "lunes_rapprochees", nom: "Lunes de sang rapprochées", effet: "Une lune de sang de plus chaque année.", poids: 1 },
  { id: "exode", nom: "Exode", effet: "On part avec un tiers d'habitants en moins.", poids: 1 },
  { id: "pas_impot", nom: "Pas d'impôt exceptionnel", effet: "La taxe d'urgence est fermée pendant toute la partie.", poids: 1 },
  { id: "une_escouade", nom: "Une seule escouade", effet: "On ne peut pas recruter plus d'une escouade, quel que soit l'âge.", poids: 1 },
];

/** Nombre de variateurs selon le niveau de la partie (1 douce, 2 normale, 3 rude). */
export const VARIATEURS_PAR_NIVEAU: Record<number, number> = { 1: 1, 2: 1, 3: 2 };

/** Paires jamais tirées ensemble : deux règles sur le même sujet, ou trop dures à la fois. */
export const VARIATEURS_ENNEMIS: [IdVariateur, IdVariateur][] = [
  ["partir_hiver", "hiver_long"],
  ["partir_hiver", "exode"],
  ["partir_hiver", "feu_faim"],
  ["portes_ouvertes", "exode"],
  // 31/12 (robot) : sept habitants, et un mois de plus sans récolte
  ["exode", "hiver_long"],
  // D131 (audit) : peu d'habitants, et chaque mort revient en ennemi
  ["exode", "morts_relevent"],
  // robot, graine 50 : trop de bouches pour dix terres, la nourriture ne suit jamais
  ["portes_ouvertes", "dix_terres"],
];

/** « Dix terres » : cases tenues au plus, citadelle non comprise. */
export const TERRES_MAX = 10;
/** « Le feu a faim » : bois brûlé par brasero et par mois. */
export const BOIS_PAR_BRASERO = 1;
/** « Les portes ouvertes » : arrivées de D41 (ARRIVEES_SANS_PLACE) multipliées, et ce nombre par mois en hiver au lieu d'aucun. */
/** D392 (Thomas, « Ok tout », 31/12 16 h 22) : 2 puis 1 habitant un mois sur deux, 1 en hiver ; environ 16 par an au lieu de 21. */
export const PORTES_OUVERTES = { pair: 2, impair: 1, hiver: 1 };
/** « Partir en hiver » : 16 décembre (jour compté avant le 1er janvier de l'an 1), et part des réserves gardée. */
export const DEPART_HIVER = { jour: -15, stocks: 0.75 };
/** Îles où les deux règles d'hiver (« Partir en hiver », « Hiver long ») ne se tirent pas. */
export const SANS_HIVER = ["plaine_3_libre"];
/** « Exode » : part des habitants présents au départ. */
export const EXODE_PART = 2 / 3;
/**
 * « Saison des pluies » : fortes pluies permises par saison, multipliées ; et leur poids au tirage. Mesuré sur 300 ans
 * tirés : deux fois plus de fortes pluies par an avec ces deux chiffres.
 */
export const PLUIES_MULT = 2;
export const PLUIES_POIDS = 3;
