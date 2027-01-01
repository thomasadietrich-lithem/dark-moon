/**
 * Régents (D27, D231, D232 ; Thomas, 2026-12-27 18 h 18 : pack 1 de cinq régents + le Gouverneur).
 * Textes : /mnt/project-files/regents/v1/fiches_boutique.json (fil des régents). Pictos provisoires (mq.cjs),
 * les portraits viendront plus tard. Les textes sont en français ; l'anglais est dans src/i18n/en.ts.
 * Conditions de déblocage (D455) : voir VERROUS, en bas, acceptées par Thomas.
 */
import type { Compteur } from "./succes";

export type RegentId = "gouverneur" | "marechal" | "fossoyeuse" | "pisteuse" | "arpenteuse" | "chasseur"
  | "batisseur" | "savante" | "capitaine" | "fondateur" | "guetteur";

export interface Regent {
  id: RegentId;
  nom: string;
  qui: string;
  atout: string;
}

export const REGENTS: Regent[] = [
  {
    id: "gouverneur",
    nom: "Le Gouverneur",
    qui: "Il gouverne comme on l'a toujours fait.",
    atout: "Les règles habituelles, sans atout.",
  },
  {
    id: "marechal",
    nom: "Le Vieux Maréchal",
    qui: "Il a enterré trois rois et n'a jamais perdu un étendard.",
    atout: "Une seule escouade, mais elle devient plus forte à chaque victoire.",
  },
  {
    id: "fossoyeuse",
    nom: "La Fossoyeuse",
    qui: "Elle connaît chaque tombe du pays, et les morts l'écoutent.",
    atout: "Les morts tombés au combat se relèvent parfois pour former une escouade à vos ordres.",
  },
  {
    id: "pisteuse",
    nom: "La Pisteuse",
    qui: "Elle a grandi dans la brume et n'en a plus peur.",
    atout: "Deux explorations à la fois, dès le premier jour.",
  },
  {
    id: "arpenteuse",
    nom: "L'Arpenteuse",
    qui: "Elle a mesuré le royaume à pied, pas après pas.",
    atout: "Une région coûte moins cher pour chaque région voisine déjà à vous.",
  },
  {
    id: "chasseur",
    nom: "Le Chasseur de primes",
    qui: "Il ne demande pas qui était le mort, seulement combien il vaut.",
    atout: "Chaque bande vaincue rapporte de l'or.",
  },
  // D454 (Thomas, 2027-01-01 17 h 32) : un avantage au départ, sans effet négatif
  {
    id: "batisseur",
    nom: "Le Bâtisseur",
    qui: "Quand il arrive quelque part, le toit est déjà posé.",
    atout: "Deux régions de plus dès le départ, déjà bâties.",
  },
  {
    id: "savante",
    nom: "La Savante",
    qui: "Elle a lu tous les livres du royaume, même ceux qu'on cache.",
    atout: "Trois recherches offertes, ou deux si la partie commence à l'âge II ou après.",
  },
  {
    id: "capitaine",
    nom: "Le Capitaine",
    qui: "Ses hommes l'ont suivi sans demander où.",
    atout: "Une escouade dès le premier jour, sans entretien au début.",
  },
  {
    id: "fondateur",
    nom: "Le Fondateur",
    qui: "Il a planté ses bornes avant d'avoir des voisins.",
    atout: "Les cinq premières régions à revendiquer sont offertes.",
  },
  {
    id: "guetteur",
    nom: "Le Guetteur",
    qui: "Il dort le jour, et encore, d'un seul œil.",
    atout: "Une tour de guet et un brasero offerts, à poser où vous voulez.",
  },
];

/** Les cinq régents du pack de la Boutique. Ceux de D454 n'y sont pas : Thomas n'a pas dit s'ils se vendent. */
const DANS_LE_PACK: RegentId[] = ["marechal", "fossoyeuse", "pisteuse", "arpenteuse", "chasseur"];
export const PACK_REGENTS = REGENTS.filter((r) => DANS_LE_PACK.includes(r.id));

/** D454 : ce que chaque régent à avantage de départ apporte (environ 50 or). */
export const CADEAUX = {
  prises: 5,
  recherches: 3,
  recherchesPlusTard: 2,
  /** Mois sans entretien pour l'escouade du Capitaine, et au moins jusqu'à l'âge II. */
  moisSansSolde: 4,
  /** À partir de cet âge de départ : bâtiments offerts de niveau II, deux tours et deux braseros. */
  ageAvance: 3,
};

/** Ce qu'il faut faire pour gagner un régent : atteindre `seuil` au compteur d'un succès qui existe déjà. */
export interface Verrou {
  succes: string;
  compteur: Compteur;
  seuil: number;
  texte: string;
}

/**
 * D455 (Thomas, 2027-01-01 : « Ok, très bien. Implémente. », puis « Ok. » aux cinq conditions à 17 h 44) : les régents se
 * gagnent. À faux, tous sont ouverts à tous. Un régent sans condition dans VERROUS est ouvert à tous.
 */
export const VERROUS_ACTIFS: boolean = true;

/** Conditions acceptées par Thomas (2027-01-01). Chaque seuil est l'un des paliers du succès. */
export const VERROUS: Partial<Record<RegentId, Verrou>> = {
  marechal: { succes: "veteran", compteur: "combats", seuil: 100, texte: "Gagner 100 combats" },
  fossoyeuse: { succes: "chasseur", compteur: "monstres", seuil: 100, texte: "Vaincre 100 monstres" },
  pisteuse: { succes: "brume", compteur: "regions", seuil: 100, texte: "Explorer 100 régions" },
  arpenteuse: { succes: "pionnier", compteur: "terres_max", seuil: 30, texte: "Tenir 30 régions dans une partie" },
  chasseur: { succes: "veilleur", compteur: "lunes", seuil: 10, texte: "Traverser 10 lunes de sang" },
  // D454 (Thomas, 2027-01-01 18 h 10, carte « Avec ces cinq succès »)
  batisseur: { succes: "batisseur", compteur: "batiments", seuil: 100, texte: "Construire 100 bâtiments" },
  savante: { succes: "maitre_oeuvre", compteur: "niveau3", seuil: 10, texte: "Construire 10 bâtiments de niveau III" },
  capitaine: { succes: "capitaine", compteur: "escouades", seuil: 50, texte: "Recruter 50 escouades" },
  fondateur: { succes: "terres_sauvages", compteur: "libres", seuil: 5, texte: "Gagner 5 parties libres" },
  guetteur: { succes: "oeil_eclaireur", compteur: "trouvees", seuil: 50, texte: "Trouver 50 ressources avec l'éclaireur" },
};
