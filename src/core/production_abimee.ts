/**
 * D200 (Thomas, 2026-12-28 19 h 25, « Oui, cette règle ») : un accident grave par partie, dès le chapitre 3. La région qui
 * porte le bâtiment touché produit la moitié (« abimee », quelques mois ou jusqu'à la réparation) ou plus rien (« ruine »,
 * jusqu'à la réparation). Code pur : la carte lui donne les régions tenues.
 */
import type { Evenement } from "../data/scenarios/s01";
import { prixBatiment, REPARATION, type Batiment, type Stock } from "../data/batiments";

export type EtatProduction = "intacte" | "abimee" | "ruine";
export interface EffetProduction { etat: EtatProduction; mois?: number }
/** Région touchée ; `fin` = jour où elle guérit seule (absent = seulement par une réparation). */
export interface RegionAbimee { etat: "abimee" | "ruine"; fin?: number }
export type EvProduction = Evenement & { source: string; saisons?: string[] };

/**
 * D462 : le prix suit le bâtiment touché (multiple de son prix à son niveau, réglages REPARATION de src/data/batiments.ts).
 * Jamais payée avec ce que la région produit, ni en briques sans briqueterie en marche : la réparation resterait hors de portée.
 */
export function reparation(etat: RegionAbimee["etat"], bat: { id: string; niveau: number; produit: Stock | null } | undefined, briques: boolean): { prix: Record<string, number>; jours: number } {
  const r = REPARATION[etat];
  const base: Record<string, number> = bat ? { ...prixBatiment({ id: bat.id, produit: bat.produit } as Batiment, Math.max(1, bat.niveau)) } : { or: 10 };
  const prix: Record<string, number> = {};
  for (const [k, v] of Object.entries(base)) if (v) prix[k] = Math.ceil(v * r.mult);
  if (r.briques) prix.argile = (prix.argile ?? 0) + r.briques;
  prix.or = Math.max(REPARATION.orMin, prix.or ?? 0);
  return { jours: r.jours, prix: Object.fromEntries(Object.entries(prix).filter(([k]) => k !== bat?.produit && (k !== "argile" || briques))) };
}
/** Pas d'accident pendant les premiers jours d'une partie : il faut une économie à abîmer. */
export const ACCIDENT_DEBUT = 90;

/** La moitié exacte en moyenne : une production impaire donne le reste un mois sur deux (une Forge de niveau I ne rend pas 1 tous les mois). */
export function produitAbime(n: number, x: RegionAbimee | undefined, mois: number): number {
  if (!x) return n;
  if (x.etat === "ruine") return 0;
  return Math.floor(n / 2) + (n % 2 && Math.abs(mois) % 2 === 0 ? 1 : 0);
}

/** Accident tiré par la graine parmi ceux qui ont leur bâtiment et leur saison ; rend aussi la région touchée. */
export function choisirAccident(evs: readonly EvProduction[], regions: readonly { id: number; batiment?: string }[], saison: string, graine: number): { id: string; region: number } | null {
  const h = (s: string): number => { let x = graine >>> 0; for (const c of s) x = Math.imul(x ^ c.charCodeAt(0), 16777619) >>> 0; return x; };
  const l = evs.filter((e) => (!e.saisons || e.saisons.includes(saison)) && regions.some((r) => r.batiment === e.source));
  if (!l.length) return null;
  const e = l[h("accident") % l.length];
  const r = regions.filter((x) => x.batiment === e.source).map((x) => x.id).sort((a, b) => a - b);
  return { id: e.id, region: r[h(e.id) % r.length] };
}
