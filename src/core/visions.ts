/**
 * Campagne 2, « Le jour des rechutes » : le mal fait voir des bandes qui n'existent pas. Une vision marche tout droit et
 * traverse le fleuve ; une vraie bande passe par un pont. Une escouade qui l'atteint la dissipe ; sinon elle entre sur vos
 * terres et fait peur, sans rien détruire. Rien ne dessine ici, et le hasard est celui de la partie.
 */
import { VISIONS } from "../data/maladie";

export interface Vision { region: number; vers?: number; depart?: number; arrivee?: number; depuis: number; finie?: "dissipee" | "effacee" }
export interface EtatVisions { objectif: string; liste: Vision[]; /** Les vraies bandes (identifiants). */ vraies: number[] }
export interface ContexteVisions {
  /** Toutes les régions qui se touchent, même séparées par le fleuve. */
  autour(id: number): number[];
  distance(a: number, b: number): number;
  aNous(id: number): boolean;
  gardee(id: number): boolean;
  citadelle: number;
}

/** Un départ au hasard dans chaque groupe du scénario, parmi ceux qui sont encore libres. */
export function choisirDeparts<T>(groupes: T[][], libre: (x: T) => boolean, alea: () => number): T[] {
  return groupes.flatMap((g) => { const l = g.filter(libre); return l.length ? [l[Math.floor(alea() * l.length) % l.length]] : []; });
}

const partir = (v: Vision, vers: number, jour: number): void => { Object.assign(v, { vers, depart: jour + VISIONS.annonce, arrivee: jour + VISIONS.annonce + VISIONS.marche }); };
export const visionsNeuves = (objectif: string, departs: { region: number; vers: number }[], vraies: number[], jour: number): EtatVisions =>
  ({ objectif, vraies, liste: departs.map(({ region, vers }) => { const v: Vision = { region, depuis: jour }; partir(v, vers, jour); return v; }) });
export const visionsVues = (e: EtatVisions | undefined): Vision[] => (e?.liste ?? []).filter((v) => !v.finie);

export function avancerVisions(e: EtatVisions, jour: number, c: ContexteVisions): Vision[] {
  const out: Vision[] = [];
  for (const v of visionsVues(e)) {
    if (v.vers !== undefined && jour >= v.arrivee!) Object.assign(v, { region: v.vers, depuis: v.arrivee, vers: undefined, depart: undefined, arrivee: undefined });
    if ((v.vers === undefined || jour < v.depart!) && c.gardee(v.region)) { v.finie = "dissipee"; out.push(v); continue; }
    if (v.vers !== undefined) continue;
    if (c.aNous(v.region) || v.region === c.citadelle) {
      if (jour - v.depuis >= VISIONS.sejour) { v.finie = "effacee"; out.push(v); }
      continue;
    }
    const suite = c.autour(v.region).filter((r) => c.distance(r, c.citadelle) < c.distance(v.region, c.citadelle)).sort((a, b) => c.distance(a, c.citadelle) - c.distance(b, c.citadelle) || a - b)[0];
    if (suite === undefined) { v.finie = "effacee"; out.push(v); } else partir(v, suite, jour);
  }
  return out;
}
