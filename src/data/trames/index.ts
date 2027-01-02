/**
 * Bibliothèque des trames des parties libres (fil MODE LIBRE, 2026-12-22 ; Thomas : « chaque partie va être
 * différente, sinon on jouera la même partie habillée autrement »). Une trame = un fichier JSON écrit par le fil
 * « Écrire une partie libre modèle » (source : claude/scenarios/libre/<id>.json du Projet). Ajouter une trame, c'est
 * ajouter son fichier ici : le générateur (src/world/trames.ts) et le metteur en scène (src/sim/metteur.ts) n'y
 * changent rien.
 */
import type { Evenement, Scenario } from "../scenarios/s01";
import type { Ampleur } from "../rythme_trames";
import type { MetteurScenario } from "../../sim/metteur";

/** Une case que le générateur choisit sur la carte tirée ; les objectifs et attaques la citent par « @id ». */
export interface RoleTrame {
  id: string;
  /** Pas à pied depuis la citadelle, [min, max]. */
  anneau?: [number, number];
  biomes?: string[];
  ressources?: string[];
  /** Case déjà à vous au départ. */
  possede?: boolean;
  pas_lac?: boolean;
  /** Au moins 2 pas de ce ou ces rôles. */
  loin_de?: string | string[];
  /** Sur un plus court chemin à pied entre deux cases (« citadelle » ou « @role »). */
  entre?: [string, string];
  /** Voisine de cette case (« citadelle » ou « @role »). */
  voisine_de?: string;
  /** Biomes à choisir d'abord, quand une case qui convient en a un. */
  prefere?: string[];
  /** Nom du lieu, écrit sous le chevron de l'objectif. */
  nom?: string;
  /** Visible dès le départ (oui par défaut) ; non pour un lieu à chercher. */
  visible?: boolean;
  /** Dans la brume et hors d'atteinte jusqu'à cet objectif : le joueur ne le remplit pas d'avance. */
  ferme_jusqu_a?: string;
}

export interface Trame {
  id: string;
  famille: string;
  /** Rythme des objectifs (src/data/rythme_trames.ts). */
  rythme?: string;
  titre: string;
  synopsis: string;
  regle?: string;
  depart?: {
    age?: [number, number];
    stocks?: Record<string, number>;
    influence?: { a?: number; m?: number; c?: number };
    peur?: number;
    /** Niveau des Maisons au départ (sinon celui de l'âge tiré). */
    maisons?: number;
    cases?: { min?: number; ressources?: string[]; /** Niveau du bâtiment (I sinon) ; sa recherche est alors faite. */ niveau?: number }[];
    /** Cases fermées au-delà de N pas de la citadelle (sauf celles des rôles). */
    fermer_au_dela?: number;
    /** D330 : jours sans ennemi au contact avant qu'une petite bande vienne (sinon, celui du niveau). */
    contact_jours?: number;
    /** D241 : distances des ressources exigées comme pour cet âge (EXIGENCES), quand l'intrigue n'a pas besoin de fer sur la carte. */
    exigences?: number;
    /** Habitants au départ (10 sinon), et recherches déjà faites en plus de celles de l'âge. */
    habitants?: number;
    recherches?: string[];
    escouades?: number;
  };
  roles?: RoleTrame[];
  /** Familles d'ennemis possibles : la graine en choisit une, citée par « @menace ». */
  menaces?: string[];
  objectifs: (Scenario["objectifs"][number] & { ampleur?: Ampleur })[];
  objectif_final: string;
  objectif_final_action?: string;
  objectif_final_mesure?: Scenario["objectif_final_mesure"];
  evenements: Evenement[];
  lunes_sang?: Evenement[];
  attaques?: NonNullable<Scenario["attaques"]>;
  metteur: MetteurScenario;
  fin_texte?: string;
  fin_gravure?: string;
  /** Traduction anglaise de chaque texte (français → anglais), reprise dans src/i18n/en.ts. */
  en?: Record<string, string>;
  revision?: number;
  /** Lunes de sang du calendrier (comme dans les scénarios). */
  lunes_calendrier?: Record<string, unknown>;
  [note: `note${string}`]: unknown;
}

/** Événements partagés par toutes les trames : lunes de sang des parties libres et réserve de fond (communs.json). */
export interface Communs {
  lunes_sang: string[];
  evenements: Evenement[];
  fond: string[];
  /** Nombre d'événements de fond tirés par partie. */
  fond_par_partie: number;
  en?: Record<string, string>;
}

/**
 * Les huit familles du dossier, chacune son verbe. Les trois parties d'un même jour viennent de trois familles
 * différentes : la place (donc le niveau) d'une partie choisit dans le groupe de familles d'index ≡ niveau − 1 (mod 3).
 */
export const FAMILLES = ["tenir", "reprendre", "etendre", "survivre", "gouverner", "enqueter", "batir", "courir"];

import DEUX_MOITIES from "./deux_moities.json";
import REGENCE from "./regence.json";
import PAYS_PERDU from "./pays_perdu.json";
import CORDEAU from "./cordeau.json";
import BOUCHES from "./bouches.json";
import PORTE from "./porte.json";
import INSOMNIE from "./insomnie.json";
import COURSE from "./course.json";
import PARTAGE from "./partage.json";
import TOUR from "./tour.json";
import DETTE from "./dette.json";
import VILLAGE from "./village.json";
import FER_MORTS from "./fer_morts.json";
import NOUVELLE_CAPITALE from "./nouvelle_capitale.json";
import COMMUNS_JSON from "./communs.json";

/** Trames jouables, dans l'ordre d'ajout. */
export const TRAMES: Trame[] = [DEUX_MOITIES, REGENCE, PAYS_PERDU, CORDEAU, BOUCHES, PORTE, INSOMNIE, COURSE, PARTAGE, TOUR, DETTE, VILLAGE, FER_MORTS, NOUVELLE_CAPITALE] as unknown as Trame[];

export const COMMUNS = COMMUNS_JSON as unknown as Communs;

/** Tous les textes visibles d'une trame (titre, récit, objectifs, fin, événements et leurs options) : le test i18n les veut en anglais. */
export function textesTrame(t: Trame): string[] {
  const out = [t.titre, t.synopsis, t.objectif_final, ...t.objectifs.map((o) => o.texte)];
  for (const o of t.objectifs) for (const pa of (o.mesure as { parties?: { texte?: string }[] } | undefined)?.parties ?? []) if (pa.texte) out.push(pa.texte);
  if (t.fin_texte) out.push(t.fin_texte);
  for (const r of t.roles ?? []) if (r.nom) out.push(r.nom);
  for (const e of [...t.evenements, ...(t.lunes_sang ?? [])]) {
    out.push(e.t, e.tx);
    for (const o of e.o ?? []) {
      if (typeof o[0] === "string") out.push(o[0]);
      // la ligne « Plus tard » de la cloche (choix durs)
      const plusTard = (o[3] as { retour?: { texte?: string } } | undefined)?.retour?.texte;
      if (plusTard) out.push(plusTard);
    }
  }
  return out.filter((x) => x && x.trim());
}
