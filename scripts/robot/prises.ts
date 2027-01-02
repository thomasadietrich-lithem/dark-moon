/** Ce que le jeu prête au robot : son état, et les mêmes gestes que le joueur (roue, touchers, fenêtres). */
import type { Jeu } from "../../src/core/jeu";
import type { Horloge } from "../../src/core/calendrier";
import type { AnimatedMap } from "../../src/render/carte";
import type { ArbreTechno } from "../../src/ui/arbre";
import type { Choix } from "../../src/ui/radial";
import type { Devoilement } from "../../src/ui/devoilement";
import type { FenetreEvenement } from "../../src/ui/evenement";
import type { EtatObjectif, Objectif } from "../../src/data/objectifs";
import type { EtatGuide, MesureGuide } from "../../src/core/guide";
import type { Evenement, Scenario } from "../../src/data/scenarios/s01";

export interface Prises {
  jeu(): Jeu;
  /** D465 : où un joueur qui suit la cloche irait écouter. */
  ecouter(): number[];
  map(): AnimatedMap;
  horloge(): Horloge;
  arbre(): ArbreTechno | null;
  sc(): Scenario;
  menu(): { fin?: unknown; ouvert: boolean } | null;
  dev(): Devoilement;
  evenement(): FenetreEvenement | null;
  objectif(): { ouvert: boolean; fermer(): void; pose(): boolean } | null;
  objectifs(): Objectif[];
  etat(): EtatObjectif;
  choixPour(id: number): Choix[];
  choixExplorer(id: number): Choix;
  choixRevendiquer(id: number): Choix;
  ouvrirAlerte(): void;
  /** D119 : lieux secrets découverts (pastille violette), et toucher de la pastille. */
  secrets(): { region: number; id: string }[];
  ouvrirSecret(id: string): void;
  atteignable(de: number, vers: number): boolean;
  ennemiSur(id: number): boolean;
  /** Raison écrite sur le bouton « Revendiquer » quand il est gris. */
  raison(id: number): string | undefined;
  /** Bouton « Purifier » de la roue, si une escouade se tient sur le foyer de cette case. */
  purifier(id: number): Choix | null;
  /** D154 : bouton « Provoquer » de la roue d'une case où se tient une bande. */
  provoquer(id: number): Choix | null;
  envoyerEclaireur(k: string): void;
  cibleEclaireur(k: string): number | null;
  toucher(x: number, y: number): void;
  prendreEscouade(id: number): void;
  vitesse(n: 1 | 2 | 3): void;
  regionDe(x: number, y: number): number | null;
  evenements(): Evenement[];
  /** Point de l'écran montré par le chevron depuis la dernière lecture ; rien s'il n'a pas été peint. */
  chevron(): [number, number] | null;
  /** Ce que l'objectif anime en ce moment, tel que la page le montre. */
  animes(): { cases: number[]; mesure: MesureGuide | undefined; bloque: boolean; notions: string[]; etat: EtatGuide; boutons: { el: Element; noms: string[] }[] };
  centreEcran(id: number): [number, number];
  /** D294 : la Lune Noire posée au calendrier, quand sa date est connue. */
  noire?(): { jour: number; annonce: number } | null;
  escouades(): Map<number, { x: number; y: number; vers?: [number, number] }>;
  /** Intrigue tirée par une graine de partie libre. */
  trameDe(graine: number): string;
  /** D379 : île de la campagne 2 où se joue cette partie libre, « » pour Avalune. */
  ileDe(graine: number): string;
}

/** Une façon de jouer. Le futur banc d'essai pourra en ajouter ; « habile » est celle qui sert de référence. */
export interface Profil {
  nom: string;
  /** Jours de jeu entre deux coups d'œil à la carte. */
  attention: number;
  /** Gestes au plus à chaque coup d'œil. */
  gestes: number;
  /** Mois d'avance dans les calculs de nourriture et de bois. */
  prevoyance: number;
  /** Un manque prévu d'ici tant de mois passe avant l'objectif. */
  urgence: number;
  /** Nombre d'objectifs suivants qu'il prépare quand celui en cours n'attend plus rien de lui. */
  avance: number;
  /** Part de vie qu'une escouade doit garder, selon ses calculs, pour qu'il engage un combat. */
  prudence: number;
  /** Dans une partie libre, prend toujours la sortie neutre (2e option) d'un événement quand il peut la payer. */
  neutre?: boolean;
  /** Compare le temps de retour d'un placement au plan, et prépare les matières rares à l'avance. */
  calcul: boolean;
  /** Erreur dans ses pesées, de 0 (aucune) à 1. */
  bruit: number;
  /** Ne sait que ce que l'écran montre : le texte de l'objectif et le chevron, jamais la case écrite dans les données. */
  honnete?: boolean;
  /** Revendique sans surveiller les Miliciens (audit D42 : le robot habituel s'arrêtait avant le danger). */
  imprudent?: boolean;
  /** D148 : dès que le chapitre 5 dit de tenir, ne va plus chercher les bandes au loin : il défend ses terres. */
  casanier?: boolean;
  /** D178 : dès que le chapitre 5 demande de se préparer, ne déplace plus ses troupes. Il doit perdre : attendre ne suffit pas. */
  immobile?: boolean;
}

export const PROFILS: Record<string, Profil> = {
  debutant: { nom: "debutant", attention: 6, gestes: 1, prevoyance: 3, urgence: 1, avance: 0, prudence: 0, calcul: false, bruit: 0.35, honnete: true },
  /** D249 : joueurs qui prennent leur temps, pour étaler les parties de référence (`references.mjs`). */
  lent: { nom: "lent", attention: 14, gestes: 1, prevoyance: 3, urgence: 1, avance: 0, prudence: 0, calcul: false, bruit: 0.4, honnete: true },
  distrait: { nom: "distrait", attention: 25, gestes: 1, prevoyance: 2, urgence: 1, avance: 0, prudence: 0, calcul: false, bruit: 0.5, honnete: true },
  moyen: { nom: "moyen", attention: 3, gestes: 2, prevoyance: 5, urgence: 2, avance: 1, prudence: 0.1, calcul: false, bruit: 0.15, honnete: true },
  habile: { nom: "habile", attention: 1, gestes: 3, prevoyance: 8, urgence: 4, avance: 2, prudence: 0.25, calcul: true, bruit: 0, honnete: true },
  neutre: { nom: "neutre", attention: 1, gestes: 3, prevoyance: 8, urgence: 4, avance: 2, prudence: 0.25, calcul: true, bruit: 0, neutre: true },
  casanier: { nom: "casanier", attention: 1, gestes: 3, prevoyance: 8, urgence: 4, avance: 2, prudence: 0.25, calcul: true, bruit: 0, honnete: true, casanier: true },
  immobile: { nom: "immobile", attention: 3, gestes: 2, prevoyance: 5, urgence: 2, avance: 1, prudence: 0.1, calcul: false, bruit: 0.15, honnete: true, immobile: true },
  imprudent: { nom: "imprudent", attention: 1, gestes: 3, prevoyance: 8, urgence: 4, avance: 2, prudence: 0.25, calcul: true, bruit: 0, honnete: true, imprudent: true },
  honnete: { nom: "honnete", attention: 1, gestes: 3, prevoyance: 8, urgence: 4, avance: 2, prudence: 0.25, calcul: true, bruit: 0, honnete: true },
};
