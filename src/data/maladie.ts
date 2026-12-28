/** Réglages du mal des ardents (campagne 2, D233) : régions infectées, remèdes, Cueillettes. Règles dans src/core/maladie.ts. */

import type { Prix } from "./batiments";
export const MALADIE = {
  /** Remèdes pour soigner une région, sauf prix propre au village (Corvaux en demande 4). */
  soin: 2,
  /** Remèdes pour prolonger une région encore protégée (à partir des rechutes). */
  prolonger: 1,
  /** Une région infectée perd un habitant tous les N jours. */
  mortTousLes: 30,
  /** Au bout de N jours sans soin, puis tous les N jours, le mal gagne une région voisine. */
  contagion: 60,
  /** Habitants malades comptés par région infectée (objectif « en bonne santé »). */
  maladesParRegion: 2,
  /** Peur : une région de plus infectée, une région fermée, une région brûlée. */
  peurInfection: 3,
  /** Peur : une région soignée rassure autant que sa maladie avait effrayé. */
  peurSoin: 3,
  peurFermer: 4,
  peurBruler: 10,
  /** Fermer une région abandonne ses malades : habitants perdus d'un coup. */
  mortsFermer: 1,
  /** Le mal s'éteint de lui-même dans une région fermée au bout de N jours (sans quoi des landes vidées bloquent la partie). */
  finFermee: 90,
} as const;

/** Herboristerie : bâtiment de la citadelle qui prépare la racine ; sans elle, aucune Cueillette. */
export const HERBORISTERIE = { id: "herboristerie", prix: { or: 12, bois: 15 }, duree: 20 } as const;

/** Maison de soins (chapitres 4 et 5) : elle loge les lépreux et les malades des régions voisines. La réparer coûte moitié prix. */
export const MAISON_SOINS: { id: string; prix: Prix; duree: number; reparer: Prix; dureeReparer: number } = { id: "maison_soins", prix: { bois: 20, argile: 10 }, duree: 25, reparer: { bois: 10, argile: 5 }, dureeReparer: 15 };

/** Cueillette sur une lande : pas revendiquée, elle doit toucher une de vos régions ou une autre Cueillette. */
export const CUEILLETTE = {
  prix: { or: 6, bois: 8 }, duree: 12,
  /** Fruits d'une lande intacte ; une récolte en use 3 (rapide) ou 2 (lente) et donne un remède : 10 remèdes en tout, ou 15. */
  fruits: 30,
  rapide: { jours: 15, use: 3, reveil: 0.22 },
  lente: { jours: 25, use: 2, reveil: 0 },
} as const;
