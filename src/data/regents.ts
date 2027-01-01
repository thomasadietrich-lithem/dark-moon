/**
 * Régents (D27, D231, D232 ; Thomas, 2026-12-27 18 h 18 : pack 1 de cinq régents + le Gouverneur).
 * Textes : /mnt/project-files/regents/v1/fiches_boutique.json (fil des régents). Pictos provisoires (mq.cjs),
 * les portraits viendront plus tard. Les textes sont en français ; l'anglais est dans src/i18n/en.ts.
 * Conditions de déblocage (D455) : voir VERROUS, en bas ; des exemples, tant que Thomas ne les a pas choisies.
 */
import type { Compteur } from "./succes";

export type RegentId = "gouverneur" | "marechal" | "fossoyeuse" | "pisteuse" | "arpenteuse" | "chasseur";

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
];

/** Les cinq régents du pack (sans le Gouverneur). */
export const PACK_REGENTS = REGENTS.filter((r) => r.id !== "gouverneur");

/** Ce qu'il faut faire pour gagner un régent : atteindre `seuil` au compteur d'un succès qui existe déjà. */
export interface Verrou {
  succes: string;
  compteur: Compteur;
  seuil: number;
  texte: string;
}

/**
 * D455 (Thomas, 2027-01-01 : « Ok, très bien. Implémente. ») : la page sait montrer les régents verrouillés, mais Thomas n'a pas
 * encore choisi les conditions. Tant que ce réglage est à faux, tous les régents restent ouverts à tous.
 */
export const VERROUS_ACTIFS: boolean = false;

/** Conditions PROPOSÉES, pas validées par Thomas. Chaque seuil est l'un des paliers du succès. */
export const VERROUS: Partial<Record<RegentId, Verrou>> = {
  marechal: { succes: "veteran", compteur: "combats", seuil: 100, texte: "Gagner 100 combats" },
  fossoyeuse: { succes: "chasseur", compteur: "monstres", seuil: 100, texte: "Vaincre 100 monstres" },
  pisteuse: { succes: "brume", compteur: "regions", seuil: 100, texte: "Explorer 100 régions" },
  arpenteuse: { succes: "pionnier", compteur: "terres_max", seuil: 30, texte: "Tenir 30 régions dans une partie" },
  chasseur: { succes: "veilleur", compteur: "lunes", seuil: 10, texte: "Traverser 10 lunes de sang" },
};
