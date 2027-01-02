/**
 * Régents à avantage de départ (D454, Thomas, 2027-01-01 : « commencer avec soit des bâtiments, soit des recherches, soit des
 * braseros, soit des tours, soit déjà des soldats, […] ou des revendications gratuites »). Calculs purs, sans la carte ni l'écran.
 */
import type { RegentId } from "../data/regents";
import { CADEAUX } from "../data/regents";

/** Ce qui reste à prendre sans payer. */
export interface Offres { prise?: number; recherche?: number; tour?: number; brasero?: number }

/** Les gestes offerts au départ par un régent, selon l'âge où la partie commence. */
export function offresDe(regent: RegentId, age: number): Offres | undefined {
  if (regent === "fondateur") return { prise: CADEAUX.prises };
  if (regent === "savante") return { recherche: age >= 2 ? CADEAUX.recherchesPlusTard : CADEAUX.recherches };
  if (regent === "guetteur") { const n = age >= CADEAUX.ageAvance ? 2 : 1; return { tour: n, brasero: n }; }
  return undefined;
}

/** Ce qu'il faut savoir de la carte pour placer les bâtiments du Bâtisseur. */
export interface MondeDepart {
  citadelle: number;
  voisins(id: number): readonly number[];
  possede(id: number): boolean;
  /** Région qu'on pourrait revendiquer, sans ennemi, sans lande et sans maladie. */
  libre(id: number): boolean;
  ressource(id: number): string | undefined;
}

/** La région libre la plus proche de la citadelle, qui touche nos terres et porte l'une de ces ressources. */
export function regionOfferte(m: MondeDepart, ressources: readonly string[]): number | undefined {
  const vus = new Set([m.citadelle]);
  for (let file = [m.citadelle]; file.length;) {
    const suite: number[] = [];
    for (const a of file) for (const v of m.voisins(a)) {
      if (vus.has(v)) continue;
      vus.add(v);
      if (m.possede(v)) suite.push(v);
      else if (m.libre(v) && ressources.includes(m.ressource(v) ?? "")) return v;
    }
    file = suite;
  }
  return undefined;
}
