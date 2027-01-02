/**
 * Campagne 2, « La maison à l'écart » : les lépreux, que le mal ne touche jamais, soignent les régions qui les accusent ;
 * puis une foule marche sur leur maison, et le joueur l'arrête en se plaçant devant elle, sans la combattre.
 * Règles seules ; l'écran est dans src/ui/lepreux.ts.
 */
import { FOULE, LEPREUX } from "../data/lepreux";

// --- les groupes de soigneurs ---------------------------------------------------------------------------------------

export interface Groupe { region?: number; depuis?: number; /** Région méfiante : depuis quand aucune escouade ne les protège. */ seul?: number; /** Chassés : jour où ils peuvent repartir. */ retour?: number }
export interface EtatLepreux { objectif: string; groupes: Groupe[]; /** Régions soignées par eux, une fois chacune par soin. */ soignees: number[] }
export interface ContexteLepreux { infectee(r: number): boolean; possede(r: number): boolean; gardee(r: number): boolean; mefiante(r: number): boolean }
export type FaitLepreux = { type: "soignee" | "chassee" | "inutile" | "pret"; region?: number };

export const lepreuxNeufs = (objectif: string): EtatLepreux => ({ objectif, groupes: Array.from({ length: LEPREUX.groupes }, () => ({})), soignees: [] });
export const groupeLibre = (e: EtatLepreux | undefined): Groupe | undefined => e?.groupes.find((g) => g.region === undefined && g.retour === undefined);
export const groupeEn = (e: EtatLepreux | undefined, r: number): Groupe | undefined => e?.groupes.find((g) => g.region === r);
export function envoyerLepreux(e: EtatLepreux, r: number, jour: number): boolean {
  const g = groupeLibre(e);
  if (!g || groupeEn(e, r)) return false;
  Object.assign(g, { region: r, depuis: jour });
  return true;
}
export function avancerLepreux(e: EtatLepreux, jour: number, c: ContexteLepreux): FaitLepreux[] {
  const out: FaitLepreux[] = [];
  const libere = (g: Groupe, retour?: number): void => { g.region = g.depuis = g.seul = undefined; g.retour = retour; };
  for (const g of e.groupes) {
    if (g.retour !== undefined && jour >= g.retour) { g.retour = undefined; out.push({ type: "pret" }); }
    const r = g.region;
    if (r === undefined) continue;
    if (!c.infectee(r) || !c.possede(r)) { libere(g); out.push({ type: "inutile", region: r }); continue; }
    if (c.mefiante(r) && !c.gardee(r)) {
      if (jour - (g.seul ??= jour) >= LEPREUX.patience) { libere(g, jour + LEPREUX.retard); out.push({ type: "chassee", region: r }); continue; }
    } else g.seul = undefined;
    if (jour - g.depuis! >= LEPREUX.soin) { libere(g); e.soignees.push(r); out.push({ type: "soignee", region: r }); }
  }
  return out;
}
/** Régions soignées par eux qui sont encore à vous et en bonne santé : elles refusent de suivre les brigands. */
export const soutiens = (e: EtatLepreux | undefined, c: Pick<ContexteLepreux, "infectee" | "possede">): number => [...new Set(e?.soignees ?? [])].filter((r) => c.possede(r) && !c.infectee(r)).length;

// --- la foule -------------------------------------------------------------------------------------------------------

export interface EtatFoule {
  objectif: string; depart: number; but: number;
  region: number; gens: number;
  /** Jour de son arrivée ici ; elle repart après son arrêt. */
  depuis: number; attente: number;
  vers?: number; partie?: number; arrivee?: number;
  /** Régions où des soldats l'ont arrêtée : elle les contourne tant qu'ils y restent. */
  barres: number[];
  /** Régions malades qui l'ont déjà fait grossir. */
  grossies: number[];
  arrets: number; venues: number;
  finie?: "rentree" | "chargee" | "lassee";
}
export interface ContexteFoule {
  voisins(r: number): number[];
  /** Elle n'entre pas ici : citadelle, ennemis, eau, région fermée. */
  evitee(r: number): boolean;
  /** Une escouade y est à l'arrêt. */
  gardee(r: number): boolean;
  infectee(r: number): boolean;
}
export type FaitFoule = "part" | "arretee" | "grossit" | "maison" | "rentree" | "lassee";

export const fouleNeuve = (objectif: string, depart: number, but: number, jour: number): EtatFoule => ({ objectif, depart, but, region: depart, gens: FOULE.gens, depuis: jour, attente: FOULE.depart, barres: [], grossies: [], arrets: 0, venues: 1 });

/** Prochaine région sur le plus court chemin vers la maison, sans passer où des soldats viennent de l'arrêter. */
export function suiteFoule(e: EtatFoule, c: ContexteFoule): number | undefined {
  const d = new Map([[e.but, 0]]), ferme = (r: number): boolean => c.evitee(r) || (e.barres.includes(r) && c.gardee(r));
  for (const r of d.keys()) for (const v of c.voisins(r)) if (!d.has(v) && (v === e.region || !ferme(v))) d.set(v, d.get(r)! + 1);
  const l = c.voisins(e.region).filter((v) => d.has(v) && d.get(v)! < (d.get(e.region) ?? 0));
  return l.sort((a, b) => d.get(a)! - d.get(b)! || a - b)[0];
}
function arreter(e: EtatFoule, r: number | undefined, jour: number): FaitFoule[] {
  e.gens -= FOULE.rentrent;
  e.arrets++;
  if (r !== undefined && !e.barres.includes(r)) e.barres.push(r);
  Object.assign(e, { depuis: jour, attente: FOULE.sejour, vers: undefined, partie: undefined, arrivee: undefined });
  if (e.gens > 0) return ["arretee"];
  e.gens = 0;
  e.finie = "rentree";
  return ["rentree"];
}
export function avancerFoule(e: EtatFoule, jour: number, c: ContexteFoule): FaitFoule[] {
  if (e.finie) return [];
  // les soldats sont partis : le passage est de nouveau libre
  e.barres = e.barres.filter((r) => c.gardee(r));
  // des soldats postés dans la maison elle-même ne l'arrêtent pas : il faut se placer avant
  const gardee = (r: number): boolean => r !== e.but && c.gardee(r);
  if (e.vers !== undefined) {
    if (jour < e.arrivee!) return [];
    if (gardee(e.vers) || (e.vers !== e.but && c.evitee(e.vers))) return arreter(e, e.vers, jour);
    Object.assign(e, { region: e.vers, depuis: jour, attente: FOULE.sejour, vers: undefined, partie: undefined, arrivee: undefined });
    if (e.region === e.but) {
      if (e.venues >= FOULE.venues) { e.finie = "lassee"; return ["maison", "lassee"]; }
      Object.assign(e, { region: e.depart, gens: FOULE.gensRetour, attente: FOULE.retour, barres: [], grossies: [], venues: e.venues + 1 });
      return ["maison"];
    }
    if (c.infectee(e.region) && !e.grossies.includes(e.region)) {
      e.grossies.push(e.region);
      const n = Math.min(FOULE.maxi, e.gens + FOULE.malades);
      if (n > e.gens) { e.gens = n; return ["grossit"]; }
    }
    return [];
  }
  if (jour - e.depuis < e.attente) return [];
  const v = suiteFoule(e, c);
  // le chemin est tenu par des ennemis : elle attend
  if (v === undefined && !e.barres.length) { e.depuis = jour; e.attente = FOULE.sejour; return []; }
  // plus aucun passage, ou des soldats déjà en travers
  if (v === undefined || gardee(v)) return arreter(e, v, jour);
  Object.assign(e, { vers: v, partie: jour, arrivee: jour + FOULE.marche });
  return ["part"];
}
