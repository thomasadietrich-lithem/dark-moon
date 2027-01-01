/**
 * Campagne 2, « Le jour des rechutes » : les malades d'un village partent en dansant et ne peuvent plus s'arrêter. Ils
 * s'éloignent des soldats postés dans une région voisine : le joueur les guide jusqu'à une Herboristerie, sans jamais les
 * combattre. Sans soldats près d'eux, ils dansent sur place, et la région finit par tomber malade. Rien ne dessine ici.
 */
import { MARCHE } from "../data/maladie";

export interface EtatMarche { objectif: string; region: number; but: number; /** Régions où ils ne vont jamais : l'autre rive. */ evite?: number[]; depuis: number; vers?: number; depart?: number; arrivee?: number; /** Depuis quand des soldats les poussent. */ pousses?: number; /** Régions traversées. */ pas: number; /** La région où ils sont est déjà tombée malade. */ malade?: boolean; finie?: boolean }
export interface ContexteMarche {
  /** Régions voisines à pied. */
  voisins(id: number): number[];
  position(id: number): [number, number];
  /** Ils n'entrent pas ici : citadelle, ennemis, eau, région fermée. */
  evitee(id: number): boolean;
}
export type FaitMarche = "part" | "malade" | "arrivee";

export const marcheNeuve = (objectif: string, region: number, but: number, jour: number, evite: number[] = []): EtatMarche => ({ objectif, region, but, evite, depuis: jour, pas: 0 });

/** Où iront-ils si ces soldats restent là ? À l'opposé ; nulle part si personne n'est dans une région voisine. */
export function fuite(region: number, soldats: number[], c: ContexteMarche): number | undefined {
  const l = c.voisins(region), pres = soldats.filter((s) => l.includes(s));
  if (!pres.length) return undefined;
  const [x, y] = c.position(region), vers = (id: number): [number, number] => { const [a, b] = c.position(id), n = Math.hypot(a - x, b - y) || 1; return [(a - x) / n, (b - y) / n]; };
  const pousse = (id: number): number => { const [a, b] = vers(id); return Math.max(...pres.map((s) => { const [p, q] = vers(s); return a * p + b * q; })); };
  return l.filter((r) => !soldats.includes(r) && !c.evitee(r)).sort((a, b) => pousse(a) - pousse(b) || a - b)[0];
}

/** Régions où poster des soldats pour que la marche se rapproche du but, la meilleure d'abord : on compte les départs possibles. */
export function conseils(e: EtatMarche, c: ContexteMarche): number[] {
  const ici = e.vers ?? e.region, suites = new Map<number, { s: number; v: number }[]>([[ici, []]]);
  for (const r of suites.keys()) {
    const l = c.voisins(r).filter((s) => s !== e.but).flatMap((s) => { const v = fuite(r, [s], c); return v === undefined ? [] : [{ s, v }]; });
    suites.set(r, l);
    for (const { v } of l) if (!suites.has(v)) suites.set(v, []);
  }
  const d = new Map([[e.but, 0]]), file = [e.but];
  for (const b of file) for (const [r, l] of suites) if (!d.has(r) && l.some((x) => x.v === b)) { d.set(r, d.get(b)! + 1); file.push(r); }
  const loin = (r: number): number => d.get(r) ?? 99;
  return suites.get(ici)!.filter((x) => loin(x.v) < loin(ici)).sort((a, b) => loin(a.v) - loin(b.v) || a.s - b.s).map((x) => x.s);
}

export function avancerMarche(e: EtatMarche, jour: number, soldats: number[], c: ContexteMarche): FaitMarche[] {
  if (e.finie) return [];
  if (e.vers !== undefined) {
    if (jour < e.arrivee!) return [];
    Object.assign(e, { region: e.vers, depuis: e.arrivee, vers: undefined, depart: undefined, arrivee: undefined, malade: undefined, pousses: undefined, pas: e.pas + 1 });
    if (e.region === e.but) { e.finie = true; return ["arrivee"]; }
  }
  const out: FaitMarche[] = [];
  if (!e.malade && jour - e.depuis >= MARCHE.sejour) { e.malade = true; out.push("malade"); }
  const v = fuite(e.region, soldats, c);
  if (v === undefined) { e.pousses = undefined; return out; }
  if (jour - (e.pousses ??= jour) < MARCHE.elan) return out;
  Object.assign(e, { vers: v, depart: jour, arrivee: jour + MARCHE.marche });
  return [...out, "part"];
}
