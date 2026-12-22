/**
 * Relevés d'une partie, gardés dans la sauvegarde, pour l'onglet Statistiques de l'écran de fin (Thomas, 2026-12-22) :
 * courbes, production totale, durée réelle, plus hauts, lunes de sang. Et la comparaison avec un repère.
 */
import type { Repere } from "../data/reperes";

/** Un point tous les 10 jours : jour depuis le début, Peur, habitants, or, puis les trois factions. */
export type Point = [jour: number, peur: number, pop: number, or: number, a: number, m: number, c: number];
export const PAS_RELEVE = 10;

export interface Releves {
  points: Point[];
  popMax: number;
  peurMax: number;
  /** Secondes réelles passées sur la partie (séances précédentes comprises, onglet caché exclu). */
  secondes: number;
  /** Jours (depuis le début) des lunes de sang. */
  lunes: number[];
  produit: Record<string, number>;
}

export const relevesNeufs = (): Releves => ({ points: [], popMax: 0, peurMax: 0, secondes: 0, lunes: [], produit: {} });

interface Etat { peur: number; stocks: { population: number; or: number }; influence: { aristocrates: number; miliciens: number; clerge: number } }

const point = (e: Etat, jour: number): Point =>
  [jour, e.peur, e.stocks.population, e.stocks.or, e.influence.aristocrates, e.influence.miliciens, e.influence.clerge].map(Math.round) as Point;

/**
 * À chaque image : les plus hauts, le temps réel (une image trop longue = appareil en veille, comptée 1 s), et un point
 * tous les 10 jours. Un nouveau sommet de la Peur a aussi son point, pour que la courbe monte jusqu'au « au pire » affiché.
 */
export function relever(r: Releves, e: Etat, jour: number, dt: number): void {
  const sommet = e.peur > r.peurMax;
  r.popMax = Math.max(r.popMax, e.stocks.population);
  r.peurMax = Math.max(r.peurMax, e.peur);
  r.secondes += Math.min(1, Math.max(0, dt));
  const der = r.points[r.points.length - 1];
  if (!der || jour - der[0] >= PAS_RELEVE) r.points.push(point(e, jour));
  else if (sommet) {
    // une montée continue déplace son dernier point au lieu d'en ajouter un par jour
    const avant = r.points[r.points.length - 2];
    if (der[0] === Math.round(jour) || (avant && jour - avant[0] < PAS_RELEVE)) r.points.pop();
    r.points.push(point(e, jour));
  }
}

/** Les points de la courbe, avec l'état du dernier jour au bout. */
export function courbe(r: Releves, e: Etat, jour: number): Point[] {
  return [...r.points.filter((p) => p[0] < Math.round(jour)), point(e, jour)];
}

export interface Reglette { quoi: "jours" | "objectifs" | "morts" | "peur"; moi: number; repere: number; total?: number }
export interface Comparaison { issue: "mieux" | "egal" | "derriere"; reglettes: Reglette[] }

const signe = (x: Reglette): number => Math.sign(x.quoi === "objectifs" ? x.moi - x.repere : x.repere - x.moi);

/**
 * Compare une partie à un repère sur trois mesures. En défaite, la durée laisse la place aux objectifs remplis, comparés à
 * ceux que le repère avait au même jour ; on ne dit « mieux » que si on en a au moins autant.
 */
export function comparer(p: { victoire: boolean; jours: number; morts: number; peurMax: number; objectifs: number; total: number; peurActive: boolean }, rep: Repere): Comparaison {
  const premiere: Reglette = p.victoire
    ? { quoi: "jours", moi: Math.round(p.jours), repere: rep.jours }
    : { quoi: "objectifs", moi: p.objectifs, repere: Math.min(p.total, rep.etapes.filter((j) => j <= p.jours).length), total: p.total };
  const reglettes = [premiere, { quoi: "morts", moi: p.morts, repere: rep.morts } as Reglette];
  if (p.peurActive) reglettes.push({ quoi: "peur", moi: Math.round(p.peurMax), repere: rep.peurMax });
  let n = reglettes.reduce((s, x) => s + signe(x), 0);
  if (!p.victoire && signe(premiere) < 0) n = -1;
  return { issue: n > 0 ? "mieux" : n < 0 ? "derriere" : "egal", reglettes };
}

/** Place sur la réglette, de 0 à 1 : à droite, c'est mieux. Le repère est au milieu, sauf pour les objectifs (0 à total). */
export function place(x: Reglette): { moi: number; repere: number; signe: number } {
  if (x.quoi === "objectifs") return { moi: x.moi / (x.total || 1), repere: x.repere / (x.total || 1), signe: signe(x) };
  const echelle = Math.max(x.repere, { jours: 60, morts: 5, peur: 30 }[x.quoi]);
  return { moi: Math.min(0.96, Math.max(0.04, 0.5 + (0.5 * (x.repere - x.moi)) / echelle)), repere: 0.5, signe: signe(x) };
}
