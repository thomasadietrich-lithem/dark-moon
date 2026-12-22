/**
 * Bibliothèque des trames des parties libres (fil MODE LIBRE, 2026-12-22 ; Thomas : « chaque partie va être
 * différente, sinon on jouera la même partie habillée autrement »). Une trame = un fichier JSON écrit par le fil
 * « Écrire une partie libre modèle » (source : claude/scenarios/libre/<id>.json du Projet). Ajouter une trame, c'est
 * ajouter son fichier ici : le générateur (src/world/trames.ts) et le metteur en scène (src/sim/metteur.ts) n'y
 * changent rien.
 */
import type { Evenement, Scenario } from "../scenarios/s01";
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
  /** Au moins 2 pas de ce rôle. */
  loin_de?: string;
  /** Visible dès le départ (oui par défaut) ; non pour un lieu à chercher. */
  visible?: boolean;
}

export interface Trame {
  id: string;
  famille: string;
  titre: string;
  synopsis: string;
  regle?: string;
  depart?: {
    age?: [number, number];
    stocks?: Record<string, number>;
    influence?: { a?: number; m?: number; c?: number };
    peur?: number;
    cases?: { min?: number; ressources?: string[] };
    escouades?: number;
  };
  roles?: RoleTrame[];
  /** Familles d'ennemis possibles : la graine en choisit une, citée par « @menace ». */
  menaces?: string[];
  objectifs: Scenario["objectifs"];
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
  [note: `note${string}`]: unknown;
}

/**
 * Les huit familles du dossier, chacune son verbe. Les trois parties d'un même jour viennent de trois familles
 * différentes : la place (donc le niveau) d'une partie choisit dans le groupe de familles d'index ≡ niveau − 1 (mod 3).
 */
export const FAMILLES = ["tenir", "reprendre", "etendre", "survivre", "gouverner", "enqueter", "batir", "courir"];

/** Trames jouables, dans l'ordre d'ajout. */
export const TRAMES: Trame[] = [];

/** Tous les textes visibles d'une trame (titre, récit, objectifs, fin, événements et leurs options) : le test i18n les veut en anglais. */
export function textesTrame(t: Trame): string[] {
  const out = [t.titre, t.synopsis, t.objectif_final, ...t.objectifs.map((o) => o.texte)];
  if (t.fin_texte) out.push(t.fin_texte);
  for (const e of [...t.evenements, ...(t.lunes_sang ?? [])]) {
    out.push(e.t, e.tx);
    for (const o of e.o ?? []) if (typeof o[0] === "string") out.push(o[0]);
  }
  return out.filter((x) => x && x.trim());
}
