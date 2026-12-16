/**
 * Objectifs de la mission (scénario 1, « Les premières terres », 2026-12-16) : successifs, un seul actif à la fois ;
 * le dernier (atteindre la tour du nord) fait gagner. Les textes viennent de src/data/scenarios/s01.ts.
 */
import { S01 } from "./scenarios/s01";

export interface EtatObjectif {
  /** Explorations terminées depuis le début de la partie. */
  explorations: number;
  possedees: number;
  champs: number;
  scieries: number;
  escouades: number;
  age: number;
  /** 1 quand la première lune de sang est passée sans perdre de case. */
  luneSang: number;
  /** 1 quand notre frontière touche la tour du nord. */
  tour: number;
  population: number;
}

export interface Objectif {
  id: string;
  titre: string;
  but: number;
  mesure: (e: EtatObjectif) => number;
}

const MESURES: Record<string, { but: number; mesure: (e: EtatObjectif) => number }> = {
  explore3: { but: 3, mesure: (e) => e.explorations },
  champs1: { but: 1, mesure: (e) => e.champs },
  scierie: { but: 1, mesure: (e) => e.scieries },
  escouade: { but: 1, mesure: (e) => e.escouades },
  age2: { but: 2, mesure: (e) => e.age },
  lune1: { but: 1, mesure: (e) => e.luneSang },
  reg8: { but: 8, mesure: (e) => e.possedees },
};

export const OBJECTIFS: Objectif[] = [
  ...S01.objectifs.map((o) => ({ id: o.id, titre: o.texte, ...MESURES[o.id] })),
  { id: "final", titre: S01.objectif_final, but: 1, mesure: (e) => e.tour },
];
