/**
 * Réglages du moteur de génération des parties libres (fil MODE LIBRE, Thomas 2026-12-20 : « placer les ressources
 * dont on a besoin dans un certain rayon selon le niveau de développement ; démarrer avec des cases qui tournent,
 * généralement au niveau 1 »). Le moteur est dans src/world/generation.ts ; la règle illustrée :
 * https://claude.ai/artifact/G87czjc4G1Kn9YEwJamkyb. Les chiffres sont des exemples à régler par Thomas.
 */
import TERRAINS_JSON from "./terrains.json";

/** Une case d'une carte peinte : biome, ressource, centre (carte 1280 × 720). */
export interface CaseTerrain { b: string; r: string | null; x: number; y: number }
/** Une carte peinte (carte de base ou variation) et les voisines de chaque case : par la terre ou un pont, et la rive d'un lac (C471, plus de barques). */
export interface Terrain {
  cle: string;
  /** Île de la campagne 2 (art/export/iles) ; absente pour Avalune. */
  ile?: string;
  cases: CaseTerrain[]; voisins: number[][];
}

/** Cartes peintes où l'on peut tirer une partie (scripts/terrains.py). */
export const TERRAINS = (TERRAINS_JSON as unknown as { terrains: Terrain[] }).terrains;

/** Une exigence de la règle : au moins une case de l'une de ces ressources à `anneau` cases de la citadelle, au plus. */
export interface Exigence { ressources: string[]; anneau: number }

/**
 * Règle des anneaux (anneau 1 = voisine de la citadelle) : ce qu'il faut à portée selon l'âge de départ.
 * Ressource de l'âge en cours tout près, celle de l'âge suivant un peu plus loin, la suivante encore plus loin.
 * Version assouplie le 2026-12-20 : les cartes peintes n'ont qu'un filon de fer, la règle stricte ne laissait
 * qu'un départ possible à l'âge II.
 */
export const EXIGENCES: Record<number, Exigence[]> = {
  1: [{ ressources: ["bois"], anneau: 1 }, { ressources: ["nourriture", "elevage"], anneau: 1 }, { ressources: ["argile"], anneau: 2 }],
  2: [{ ressources: ["bois"], anneau: 1 }, { ressources: ["nourriture", "elevage"], anneau: 1 }, { ressources: ["argile"], anneau: 2 }, { ressources: ["pierre"], anneau: 3 }],
  3: [{ ressources: ["bois"], anneau: 1 }, { ressources: ["nourriture", "elevage"], anneau: 1 }, { ressources: ["argile"], anneau: 1 }, { ressources: ["pierre"], anneau: 2 }, { ressources: ["fer"], anneau: 4 }],
  4: [{ ressources: ["bois"], anneau: 1 }, { ressources: ["nourriture", "elevage"], anneau: 1 }, { ressources: ["argile"], anneau: 1 }, { ressources: ["pierre"], anneau: 2 }, { ressources: ["fer"], anneau: 3 }],
};

/**
 * D389, D394 (Thomas, 2026-12-31 : « on commence très souvent au même endroit ») : la règle entière ne laissait que trois à
 * sept places, presque toutes à l'ouest. Ces régions-ci restent bonnes avec UN seul écart, d'une région seulement : le robot
 * moyen y gagne autant qu'ailleurs (40 sur 42, contre 41 sur 42 règle entière). Écartées, trop dures : 3 (6 sur 11), 13 (9 sur 13).
 */
export const DEPARTS_TOLERES: Record<string, number[]> = {
  "": [25, 28, 38, 42],
  // D379 (Thomas, 2026-12-31 : « on peut augmenter à 10 les départs de la carte 2 »)
  plaine_3_libre: [6, 48],
};
/**
 * Îles où l'on ne garde que ces places : D379 (Thomas, 2026-12-31 : « pourquoi ne pas avoir une distribution plus homogène
 * sur la carte ? »), dix places réparties sur toute la plaine. Les autres places permises se serraient au milieu.
 */
export const DEPARTS_ILE: Record<string, number[]> = { plaine_3_libre: [1, 2, 6, 12, 15, 25, 30, 40, 42, 48] };
export const ECART_REGLE = { exigence: 1, landes: 1 };

/** Plafonds de l'anneau 1, pour que l'exploration garde son intérêt. */
export const PLAFONDS = { memeRessource: 2, friches: 2, landesAvant: 3 };

/** Biomes où la citadelle peut se poser : friche ou pré, pour ne pas recouvrir une forêt ou une argilière (2026-12-20). */
export const BIOMES_CITADELLE = ["friche", "pre"];

/** Chance de tirer chaque âge de départ (seuls les âges possibles sur une carte peinte restent dans le tirage). */
export const POIDS_AGE: Record<number, number> = { 1: 50, 2: 35, 3: 10, 4: 5 };

/** Bâtiment posé sur une case déjà à vous au départ : une ressource (ou l'une de plusieurs), niveau I. */
export interface CaseDepart { ressources: string[]; niveau?: number }

/** Départ déjà développé selon l'âge (règle, section 3). */
export interface DepartAge {
  citadelle: number;
  maisons: number;
  cases: CaseDepart[];
  /** Recherches déjà faites (ids de l'arbre, src/data/technologies.ts) ; le moteur ajoute celles des bâtiments posés. */
  recherches: string[];
  /** Stocks de départ, tirés entre deux bornes. */
  stocks: Record<string, [number, number]>;
  /** Influence de départ des trois factions (%), tirée entre deux bornes. */
  influence: [number, number];
}
export const DEPART_AGE: Record<number, DepartAge> = {
  1: { citadelle: 1, maisons: 1, cases: [], recherches: [], stocks: { or: [30, 55], bois: [18, 30], nourriture: [20, 30] }, influence: [10, 20] },
  2: { citadelle: 2, maisons: 2, cases: [{ ressources: ["nourriture", "elevage"] }, { ressources: ["bois"] }], recherches: ["age2"],
    stocks: { or: [40, 65], bois: [25, 35], nourriture: [20, 30] }, influence: [20, 35] },
  3: { citadelle: 3, maisons: 3, cases: [{ ressources: ["nourriture"] }, { ressources: ["bois"] }, { ressources: ["argile"] }, { ressources: ["elevage", "nourriture"] }],
    recherches: ["age2", "age3", "lumiere1"], stocks: { or: [60, 90], bois: [30, 45], nourriture: [25, 40], argile: [5, 15] }, influence: [25, 40] },
  4: { citadelle: 4, maisons: 4, cases: [{ ressources: ["nourriture"] }, { ressources: ["bois"] }, { ressources: ["argile"] }, { ressources: ["elevage", "nourriture"] }, { ressources: ["pierre"] }],
    recherches: ["age2", "age3", "age4", "lumiere1"], stocks: { or: [80, 120], bois: [35, 50], nourriture: [30, 45], argile: [10, 20], pierre: [5, 10] }, influence: [30, 45] },
};

/** Recherche qui permet de bâtir sur une ressource (niveau I). */
export const RECHERCHE_RESSOURCE: Record<string, string> = {
  nourriture: "champs1", elevage: "elevage1", peche: "peche1", bois: "bucheron1", argile: "argiliere1", pierre: "taille1", fer: "mine1",
};

/** Ressource qu'apporte chaque âge (l'âge I : bois et nourriture, déjà là). */
export const RESSOURCE_AGE: Record<number, string> = { 2: "argile", 3: "pierre", 4: "fer" };

/**
 * Modèles d'objectifs (textes fixes, traduits dans src/i18n/en.ts). Le moteur en enchaîne quelques-uns selon l'âge
 * de départ : découvrir la ressource de l'âge suivant, passer l'âge, bâtir dessus, s'étendre, faire des réserves.
 */
export const TEXTES_OBJECTIFS = {
  age: { 2: "Passer à l'âge II", 3: "Passer à l'âge III", 4: "Passer à l'âge IV", 5: "Passer à l'âge V" } as Record<number, string>,
  batir: { briqueterie: "Construire une briqueterie", carriere: "Construire une carrière", mine: "Construire une forge" } as Record<string, string>,
  etendre: { reg6: "Posséder 6 régions", reg8: "Posséder 8 régions" } as Record<string, string>,
  maisons: "Agrandir les Maisons",
};

/** Objectifs finaux possibles : prendre une terre lointaine, ou tenir jusqu'au matin d'une lune de sang. */
export const FINAUX = {
  lointaine: { texte: "Revendiquer la terre lointaine", anneauMin: 4 },
  lune: { texte: "Tenir jusqu'au matin de la première lune de sang" },
};

/**
 * Histoires de partie libre : un titre et son micro-synopsis (Thomas, 2026-12-22 : « que chaque scénario ait son propre
 * micro-synopsis, dans la tuile du scénario et dans le kick-off »), tirés par la graine. Voix du greffier, deux phrases
 * au plus, personnages génériques (claude/STANDARD_ECRITURE.md). Textes traduits dans src/i18n/en.ts.
 */
export const HISTOIRES: { titre: string; synopsis: string }[] = [
  { titre: "Les terres sans maître", synopsis: "Le dernier seigneur de ces terres est mort sans héritier. Ses fermiers paient encore l'impôt à une maison vide." },
  { titre: "Le domaine des brumes", synopsis: "Chaque soir, une brume monte de la rivière et ne se lève qu'à midi. Les bergers comptent leurs bêtes deux fois." },
  { titre: "La marche du crépuscule", synopsis: "Trois seigneurs ont tenu cette terre de frontière avant vous. Aucun n'a passé deux hivers." },
  { titre: "Les confins d'Avalune", synopsis: "Au bout des routes connues, une citadelle à moitié bâtie. Le maçon est parti avec la paie." },
  { titre: "Le val de la lune pâle", synopsis: "Dans ce val, la lune se lève plus tôt qu'ailleurs. Les anciens la disent malade." },
  { titre: "La lisière oubliée", synopsis: "Le bois a repris les champs d'un village entier. On trouve encore des clôtures entre les arbres." },
  { titre: "Les champs du veilleur", synopsis: "Une tour de guet domine ces champs depuis cent ans. Personne ne sait plus ce qu'elle guettait." },
  { titre: "Le pays des feux éteints", synopsis: "Toutes les fermes du pays ont un âtre froid. Le dernier hiver a emporté les familles une à une." },
  { titre: "Le gué aux corbeaux", synopsis: "Le seul gué du pays est noir de corbeaux du matin au soir. Le passeur ne demande plus de péage, il demande qu'on parte." },
  { titre: "Les terres du sel", synopsis: "Une source salée fait la richesse du pays depuis toujours. Depuis l'été, elle a un goût de fer." },
  { titre: "Le domaine du grand chêne", synopsis: "Un chêne plus vieux que la citadelle tient le centre du domaine. Les paysans y clouent leurs dettes." },
  { titre: "Le plateau venteux", synopsis: "Le vent ne tombe jamais sur ce plateau. Les moulins tournent seuls, même la nuit." },
  { titre: "Les pierres du vieux fort", synopsis: "Un fort en ruine gît au milieu des prés. On en tire des pierres depuis trois générations, et il n'a pas rapetissé." },
  { titre: "La terre des sept puits", synopsis: "Sept puits pour un seul village, creusés par sept maîtres successifs. Un seul donne encore de l'eau." },
  { titre: "Le comté sans nom", synopsis: "Les cartes du duché laissent cette terre en blanc. Les marchands la traversent sans s'arrêter." },
  { titre: "La vallée des chariots", synopsis: "Une caravane attend au bord de la route depuis l'automne. Les bœufs sont morts, les bâches tiennent encore." },
];
export const CAMPAGNE_LIBRE = "Partie libre";


/**
 * Niveau d'une partie libre (Thomas, 2026-12-21 : douce, normale, rude ; une lune pleine par niveau). Il vient de la
 * graine elle-même (1 + graine % 3), pour qu'une graine rejouée ou tapée dans l'atelier garde son niveau. En attendant
 * la bibliothèque d'intrigues, il joue sur les stocks de départ et sur l'influence des factions.
 */
export const NIVEAUX = {
  1: { nom: "Douce", stocks: 1.3, influence: -5 },
  2: { nom: "Normale", stocks: 1, influence: 0 },
  3: { nom: "Rude", stocks: 0.75, influence: 8 },
} as Record<number, { nom: string; stocks: number; influence: number }>;

/**
 * D330 (Thomas, 2026-12-30 : « J'ai presque pas d'attaque pendant l'objectif 1 ») : jour où la garde commence dans une partie
 * libre, puis jours sans ennemi au contact avant qu'une petite bande (un crâne) vienne, par niveau. Avant, rien ne sortait hors
 * de l'histoire avant la fin de la première année, soit presque toute la partie. Les grosses sorties attendent toujours l'an 2.
 * Une intrigue peut demander moins de calme (depart.contact_jours, « La route d'Hautecombe » : 55).
 */
export const CONTACT_LIBRE: Record<number, { contact_des: number; contact_jours: number }> = {
  1: { contact_des: 0, contact_jours: 110 },
  2: { contact_des: 0, contact_jours: 95 },
  3: { contact_des: 0, contact_jours: 80 },
};

/**
 * D379 : bandes menaçantes en vie au plus ([objectif, nombre]…) dans une partie libre jouée sur cette île. La plaine a des
 * rivières et peu de ponts : une escouade y marche un cinquième de plus qu'à Avalune, et trois bandes à la fois la débordaient.
 */
export const BANDES_ILE: Record<string, [number, number][]> = { plaine_3_libre: [[0, 2]] };

/**
 * D379 : intrigues qui ne se jouent pas sur cette île. « Personne ne dort » commence avec beaucoup de Peur : sur la plaine, le
 * robot débutant n'en gagne que 11 sur 16 (9 sur 10 à Avalune), contre 32 sur 34 pour les autres intrigues.
 */
export const ILES_SANS_TRAME: Record<string, string[]> = { plaine_3_libre: ["insomnie"] };

/** Plus grande graine (on l'affiche en entier : six chiffres au plus). */
export const GRAINE_MAX = 999999;
