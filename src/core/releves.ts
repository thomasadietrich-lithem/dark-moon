/**
 * Relevés d'une partie, gardés dans la sauvegarde, pour l'onglet Statistiques de l'écran de fin (Thomas, 2026-12-22) :
 * courbes, production totale, durée réelle, plus hauts, lunes de sang.
 */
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
