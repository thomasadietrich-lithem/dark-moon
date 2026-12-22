/** Ce que le jeu prête au robot : son état, et les mêmes gestes que le joueur (roue, touchers, fenêtres). */
import type { Jeu } from "../../src/core/jeu";
import type { Horloge } from "../../src/core/calendrier";
import type { AnimatedMap } from "../../src/render/carte";
import type { ArbreTechno } from "../../src/ui/arbre";
import type { Choix } from "../../src/ui/radial";
import type { Devoilement } from "../../src/ui/devoilement";
import type { FenetreEvenement } from "../../src/ui/evenement";
import type { EtatObjectif, Objectif } from "../../src/data/objectifs";
import type { Evenement, Scenario } from "../../src/data/scenarios/s01";

export interface Prises {
  jeu(): Jeu;
  map(): AnimatedMap;
  horloge(): Horloge;
  arbre(): ArbreTechno | null;
  sc(): Scenario;
  menu(): { fin?: unknown; ouvert: boolean } | null;
  dev(): Devoilement;
  evenement(): FenetreEvenement | null;
  objectif(): { ouvert: boolean; fermer(): void } | null;
  objectifs(): Objectif[];
  etat(): EtatObjectif;
  choixPour(id: number): Choix[];
  choixExplorer(id: number): Choix;
  choixRevendiquer(id: number): Choix;
  ouvrirAlerte(): void;
  atteignable(de: number, vers: number): boolean;
  ennemiSur(id: number): boolean;
  envoyerEclaireur(k: string): void;
  toucher(x: number, y: number): void;
  prendreEscouade(id: number): void;
  vitesse(n: 1 | 2 | 3): void;
  regionDe(x: number, y: number): number | null;
  evenements(): Evenement[];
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
}

export const PROFILS: Record<string, Profil> = {
  habile: { nom: "habile", attention: 1, gestes: 3, prevoyance: 8, urgence: 4, avance: 2, prudence: 0.25 },
  neutre: { nom: "neutre", attention: 1, gestes: 3, prevoyance: 8, urgence: 4, avance: 2, prudence: 0.25, neutre: true },
  moyen: { nom: "moyen", attention: 4, gestes: 1, prevoyance: 3, urgence: 1, avance: 0, prudence: 0.1 },
};
