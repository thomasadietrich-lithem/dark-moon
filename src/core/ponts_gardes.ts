/**
 * Campagne 2, « Le jour des rechutes » : des malades des plaines voisines attendent à deux ponts. Une escouade postée au
 * pont les retient ; un pont vide trop longtemps, et ils passent : une de vos régions tombe malade tout de suite, avant la
 * seconde vague. Aller d'un pont à l'autre est permis, car la patience se compte en jours sans escouade. Rien ne dessine ici.
 */
import { PONTS_GARDES } from "../data/maladie";

export interface PontGarde {
  /** Région où poster l'escouade, et région où les malades attendent. */
  region: number;
  dehors: number;
  /** Jours passés sans escouade. */
  vide: number;
  passe?: boolean;
}
export interface EtatPonts { objectif: string; ponts: PontGarde[]; /** Jours tenus. */ jours: number; vu: number; /** Les deux ponts sont passés : jour où d'autres malades arrivent. */ reprend?: number }

export const pontsNeufs = (objectif: string, ponts: { region: number; dehors: number }[], jour: number): EtatPonts =>
  ({ objectif, ponts: ponts.map(({ region, dehors }) => ({ region, dehors, vide: 0 })), jours: 0, vu: jour });
export const pontsTenus = (e: EtatPonts | undefined): boolean => !!e && e.jours >= PONTS_GARDES.jours;
/** Jours avant que les malades passent ce pont, s'il reste vide. */
export const resteAuPont = (p: PontGarde): number => Math.max(0, Math.ceil(PONTS_GARDES.patience - p.vide));

/** Avance jusqu'à ce jour ; rend les ponts que les malades viennent de passer. */
export function avancerPonts(e: EtatPonts, jour: number, gardee: (region: number) => boolean): PontGarde[] {
  const dt = Math.max(0, jour - e.vu);
  e.vu = jour;
  if (pontsTenus(e)) return [];
  if (e.reprend !== undefined) {
    if (jour < e.reprend) return [];
    // le compte reprend où il s'était arrêté
    e.ponts = pontsNeufs(e.objectif, e.ponts, jour).ponts;
    delete e.reprend;
    return [];
  }
  e.jours += dt;
  const out: PontGarde[] = [];
  for (const p of e.ponts) {
    if (p.passe || gardee(p.region)) continue;
    p.vide += dt;
    if (p.vide >= PONTS_GARDES.patience) { p.passe = true; out.push(p); }
  }
  // les deux ponts passés : le compte s'arrête jusqu'aux malades suivants, sinon laisser faire suffirait
  if (e.ponts.every((p) => p.passe)) { e.jours = Math.max(0, e.jours - PONTS_GARDES.patience); e.reprend = jour + PONTS_GARDES.retour; }
  return out;
}
