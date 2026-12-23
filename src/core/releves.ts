/**
 * Relevés d'une partie, gardés dans la sauvegarde, pour l'onglet Statistiques de l'écran de fin (Thomas, 2026-12-22) :
 * courbes, production totale, durée réelle, plus hauts, lunes de sang. Et la comparaison avec la
 * partie précédente du joueur.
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
  /** Jour (depuis le début) où le 1er, le 2e, le 3e objectif… a été rempli. */
  etapes: number[];
}

/** Une partie finie, gardée sur l'appareil pour s'y comparer la fois suivante. */
export interface PartiePassee { victoire: boolean; jours: number; morts: number; peurMax: number; objectifs: number; total: number; etapes: number[] }

export const relevesNeufs = (): Releves => ({ points: [], popMax: 0, peurMax: 0, secondes: 0, lunes: [], produit: {}, etapes: [] });

interface Etat { peur: number; stocks: { population: number; or: number }; influence: { aristocrates: number; miliciens: number; clerge: number } }

const point = (e: Etat, jour: number): Point =>
  [jour, e.peur, e.stocks.population, e.stocks.or, e.influence.aristocrates, e.influence.miliciens, e.influence.clerge].map(Math.round) as Point;

/**
 * À chaque image : les plus hauts, le temps réel (une image trop longue = appareil en veille, comptée 1 s), et un point
 * tous les 10 jours. Un nouveau sommet de la Peur a aussi son point, pour que la courbe monte jusqu'au « au pire » affiché.
 */
export function relever(r: Releves, e: Etat, jour: number, dt: number, objectifs = 0): void {
  // une partie commencée avant ce relevé n'a pas de jours d'étape
  r.etapes ??= [];
  while (r.etapes.length < objectifs) r.etapes.push(Math.round(jour));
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
 * Compare une partie à la précédente sur trois mesures. Deux victoires se comparent sur la durée ; sinon, sur les objectifs
 * remplis (au même jour si la précédente était gagnée), et l'issue ne contredit jamais les objectifs.
 */
export function comparer(p: Omit<PartiePassee, "etapes"> & { peurActive: boolean }, av: PartiePassee): Comparaison {
  const premiere: Reglette = p.victoire && av.victoire
    ? { quoi: "jours", moi: Math.round(p.jours), repere: av.jours }
    : { quoi: "objectifs", moi: p.objectifs, repere: av.victoire ? Math.min(p.total, av.etapes.filter((j) => j <= p.jours).length) : av.objectifs, total: p.total };
  const reglettes = [premiere, { quoi: "morts", moi: p.morts, repere: av.morts } as Reglette];
  if (p.peurActive) reglettes.push({ quoi: "peur", moi: Math.round(p.peurMax), repere: av.peurMax });
  let n = reglettes.reduce((s, x) => s + signe(x), 0);
  if (premiere.quoi === "objectifs" && signe(premiere)) n = signe(premiere);
  if (p.victoire && !av.victoire) n = 1;
  return { issue: n > 0 ? "mieux" : n < 0 ? "derriere" : "egal", reglettes };
}

/** Place sur la réglette, de 0 à 1 : à droite, c'est mieux. Le repère est au milieu, sauf pour les objectifs (0 à total). */
export function place(x: Reglette): { moi: number; repere: number; signe: number } {
  if (x.quoi === "objectifs") return { moi: x.moi / (x.total || 1), repere: x.repere / (x.total || 1), signe: signe(x) };
  const echelle = Math.max(x.repere, { jours: 60, morts: 5, peur: 30 }[x.quoi]);
  return { moi: Math.min(0.96, Math.max(0.04, 0.5 + (0.5 * (x.repere - x.moi)) / echelle)), repere: 0.5, signe: signe(x) };
}
