/**
 * Campagne 2, « La racine » : la récolte de nuit. La racine crie quand on l'arrache. Chaque nuit, le tableau dit combien
 * de crânes se réveilleront si l'on s'arrête à telle racine ; le joueur arrache encore, ou s'arrête. Chaque nuit a son
 * tableau. Rien ne dessine ici, et le hasard est celui de la partie.
 */
import { RECOLTE } from "../data/racine";

export interface EtatRecolte {
  objectif: string;
  /** Rang de la nuit en cours, ou de la prochaine. */
  nuit: number;
  /** Jour de la prochaine nuit ; au plus tard, même si des squelettes sont encore debout. */
  jour: number; auPlusTard: number;
  /** Ordre des nuits (rang dans RECOLTE.nuits). */
  ordre: number[];
  racines: number; cetteNuit: number;
  ouverte: boolean;
  /** Bandes sorties la nuit d'avant. */
  bandes: number[];
}

export function recolteNeuve(objectif: string, jour: number, alea: () => number): EtatRecolte {
  const ordre = RECOLTE.nuits.map((_, i) => i);
  for (let i = ordre.length - 1; i > 0; i--) { const j = Math.floor(alea() * (i + 1)) % (i + 1); [ordre[i], ordre[j]] = [ordre[j], ordre[i]]; }
  return { objectif, nuit: 0, jour: jour + RECOLTE.premiere, auPlusTard: jour + RECOLTE.premiere, ordre, racines: 0, cetteNuit: 0, ouverte: false, bandes: [] };
}
export const nuitDe = (e: EtatRecolte): (typeof RECOLTE.nuits)[number] => RECOLTE.nuits[e.ordre[Math.min(e.nuit, e.ordre.length - 1)]];
export const recolteFinie = (e: EtatRecolte, but: number): boolean => e.racines >= but && !e.ouverte;
/** Crânes réveillés si l'on s'arrête après n racines. */
export const cranesReveilles = (e: EtatRecolte, n = e.cetteNuit): number => (n > 0 ? nuitDe(e).cranes[n - 1] : 0);
/** Racines à prendre au moins cette nuit, pour que les nuits d'après puissent suffire. */
export const minimumCetteNuit = (e: EtatRecolte, but: number): number =>
  Math.max(0, but - (e.racines - e.cetteNuit) - (e.ordre.length - 1 - e.nuit) * nuitDe(e).cranes.length);
export const peutArreter = (e: EtatRecolte, but: number): boolean => e.cetteNuit >= Math.max(1, minimumCetteNuit(e, but));
export const peutArracher = (e: EtatRecolte, but: number): boolean => e.ouverte && e.racines < but && e.cetteNuit < nuitDe(e).cranes.length;

/** La nuit tombe-t-elle maintenant ? Elle attend que les squelettes de la nuit d'avant soient battus, mais pas sans fin. */
export function nuitTombe(e: EtatRecolte, jour: number, but: number, debout: (id: number) => boolean): boolean {
  return !e.ouverte && e.racines < but && jour >= e.jour && (jour >= e.auPlusTard || !e.bandes.some(debout));
}
/** Une racine de plus ; rend vrai si elle donne un remède. */
export function arracher(e: EtatRecolte, but: number): boolean {
  if (!peutArracher(e, but)) return false;
  e.racines++; e.cetteNuit++;
  return e.racines % RECOLTE.racinesParRemede === 0;
}
/** Fin de la nuit : les crânes réveillés, partagés en bandes que l'escouade peut battre l'une après l'autre. */
export function finirNuit(e: EtatRecolte, jour: number): number[] {
  const n = cranesReveilles(e), bandes: number[] = [];
  for (let r = n; r > 0; r -= RECOLTE.parBande) bandes.push(Math.min(r, RECOLTE.parBande));
  e.ouverte = false; e.cetteNuit = 0; e.nuit++; e.bandes = [];
  e.jour = jour + RECOLTE.entre; e.auPlusTard = jour + RECOLTE.patience;
  return bandes;
}

/** D'où sort une attaque écrite : la région rendue à la lande d'abord, sinon la lande la plus proche si c'est demandé, sinon sa région écrite. */
export function regionDepart(ecrite: number, rendue: number | undefined, parLaLande: boolean, lande: number | null | undefined): number {
  return rendue ?? (parLaLande ? lande ?? ecrite : ecrite);
}
