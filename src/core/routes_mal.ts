/**
 * Campagne 2, « La racine » : le mal marche vers la citadelle, d'une région à sa voisine, par le chemin ouvert le plus
 * court. Il annonce toujours sa prochaine route. Le joueur ferme des routes, trois au plus ; une route fermée le reste
 * quelques jours, et la région de l'autre côté ne produit plus rien. Rien ne dessine ici.
 */
import { ROUTES_MAL } from "../data/racine";

export interface TeteMal { region: number; /** D'où elle est venue. */ de?: number; entree: number; /** Prochaine région, si une route ouverte y mène. */ vers?: number; /** Jour où elle arrive dans cette région, et jour où elle y sera partie. */ depuis: number; arrive: number }
export interface RouteFermee { a: number; b: number; jour: number; /** La région coupée de la citadelle : elle ne produit plus. */ loin: number }
export interface EtatRoutes { objectif: string; debut: number; vu: number; /** Jours tenus. */ jours: number; tetes: TeteMal[]; fermees: RouteFermee[]; /** Entrée qui n'est pas encore malade. */ reste: number[]; atteintes: number; finie?: boolean }
export interface ContexteRoutes { citadelle: number; voisins(r: number): number[] }
export type FaitRoutes = { type: "region" | "citadelle" | "nouvelle"; region: number };

const meme = (f: { a: number; b: number }, a: number, b: number): boolean => (f.a === a && f.b === b) || (f.a === b && f.b === a);
export const fermee = (e: EtatRoutes, a: number, b: number): boolean => e.fermees.some((f) => meme(f, a, b));

/** Pas jusqu'à la citadelle par les routes ouvertes. */
function distances(e: EtatRoutes, c: ContexteRoutes): Map<number, number> {
  const d = new Map<number, number>([[c.citadelle, 0]]);
  for (const r of d.keys()) for (const v of c.voisins(r)) if (!d.has(v) && !fermee(e, r, v)) d.set(v, d.get(r)! + 1);
  return d;
}
function choisir(t: TeteMal, e: EtatRoutes, c: ContexteRoutes): number | undefined {
  const d = distances(e, c);
  return c.voisins(t.region).filter((v) => d.has(v) && !fermee(e, t.region, v)).sort((a, b) => d.get(a)! - d.get(b)! || a - b)[0];
}
const tete = (region: number, jour: number): TeteMal => ({ region, entree: region, depuis: jour, arrive: jour + ROUTES_MAL.pas });

export function routesNeuves(objectif: string, entrees: number[], jour: number): EtatRoutes {
  return { objectif, debut: jour, vu: jour, jours: 0, tetes: entrees.slice(0, -1).map((r) => tete(r, jour)), fermees: [], reste: entrees.slice(-1), atteintes: 0 };
}

export function avancerRoutes(e: EtatRoutes, jour: number, but: number, c: ContexteRoutes): FaitRoutes[] {
  if (e.finie) return [];
  const faits: FaitRoutes[] = [];
  e.jours += Math.max(0, jour - e.vu);
  e.vu = jour;
  if (e.reste.length && jour >= e.debut + ROUTES_MAL.nouvelle) { const r = e.reste.shift()!; e.tetes.push(tete(r, jour)); faits.push({ type: "nouvelle", region: r }); }
  for (const t of e.tetes) {
    if (t.vers === undefined || fermee(e, t.region, t.vers)) {
      const avant = t.vers;
      t.vers = choisir(t, e, c);
      // route fermée devant lui : il en cherche une autre, et perd quelques jours
      if (avant !== undefined || (t.vers !== undefined && t.arrive < jour)) t.arrive = Math.max(t.arrive, jour + ROUTES_MAL.detour);
    }
    if (t.vers === undefined || jour < t.arrive) continue;
    const r = t.vers;
    Object.assign(t, { de: t.region, region: r, vers: undefined, depuis: jour, arrive: jour + ROUTES_MAL.pas });
    faits.push({ type: r === c.citadelle ? "citadelle" : "region", region: r });
    if (r !== c.citadelle) { t.vers = choisir(t, e, c); continue; }
    e.atteintes++;
    e.jours = Math.max(0, e.jours - ROUTES_MAL.perdus);
    Object.assign(t, { region: t.entree, de: undefined });
    t.vers = choisir(t, e, c);
  }
  if (e.jours >= but) { e.finie = true; e.fermees = []; }
  return faits;
}
/** La région où il se trouve vient d'être soignée : il recule d'une région. */
export function reculer(e: EtatRoutes, region: number, jour: number): void {
  for (const t of e.tetes) if (t.region === region) Object.assign(t, { region: t.de ?? t.entree, de: undefined, vers: undefined, depuis: jour, arrive: jour + ROUTES_MAL.pas });
}
/** Ferme ou rouvre une route. « tenue » : fermée depuis trop peu de jours pour la rouvrir. */
export function basculerRoute(e: EtatRoutes, a: number, b: number, jour: number, loin: number): "fermee" | "ouverte" | "trop" | "tenue" {
  const i = e.fermees.findIndex((f) => meme(f, a, b));
  if (i >= 0) {
    if (jour < e.fermees[i].jour + ROUTES_MAL.tenue) return "tenue";
    e.fermees.splice(i, 1);
    return "ouverte";
  }
  if (e.fermees.length >= ROUTES_MAL.max) return "trop";
  e.fermees.push({ a, b, jour, loin });
  return "fermee";
}
/** Routes à montrer : celles qui partent des régions malades, celles de la citadelle, et les fermées. */
export function routesVues(e: EtatRoutes, c: ContexteRoutes): { a: number; b: number; fermee?: RouteFermee; annoncee?: TeteMal }[] {
  const l: { a: number; b: number; fermee?: RouteFermee; annoncee?: TeteMal }[] = [];
  const mettre = (a: number, b: number): void => { if (!l.some((x) => meme(x, a, b))) l.push({ a, b, fermee: e.fermees.find((f) => meme(f, a, b)), annoncee: e.tetes.filter((t) => t.vers !== undefined && meme({ a: t.region, b: t.vers }, a, b)).sort((x, y) => x.arrive - y.arrive)[0] }); };
  for (const t of e.tetes) for (const v of c.voisins(t.region)) mettre(t.region, v);
  for (const v of c.voisins(c.citadelle)) mettre(v, c.citadelle);
  for (const f of e.fermees) mettre(f.a, f.b);
  return l;
}
