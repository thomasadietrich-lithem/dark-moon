/**
 * D357 (Thomas, 2026-12-30 18 h 44, carte : « Oui, avec ces seuils ») : une réserve trop haute depuis un mois finit par
 * attirer un ennui. Un seul par partie. La nourriture et le bois se gâtent déjà (src/data/nourriture_gatee.ts). Code pur.
 */
import type { Evenement } from "../data/scenarios/s01";

export type Haute = "or" | "remedes" | "argile" | "pierre";
export type EvReserve = Evenement & { source: Haute };
/** Suivi dans la partie : jour depuis lequel chaque réserve est trop haute, puis l'ennui arrivé. */
export interface SuiviHautes { depuis: Partial<Record<Haute, number>>; fait?: { id: string; jour: number } }

/** Briques et pierre : la réserve pleine. Remèdes : pareil dès que leur réserve a une limite plus basse que ce seuil. */
export const SEUIL_HAUT = { or: 120, remedes: 12 };
/** Jours de suite au-dessus du seuil. */
export const DUREE_HAUTE = 30;
/** Jours entre un accident sur la production (D200) et l'ennui d'une réserve, dans les deux sens. */
export const ECART_ACCIDENT = 60;
/** Remèdes jamais perdus tant qu'une région est malade : de quoi soigner (D350, une perte ne bloque pas l'histoire). */
export const REMEDES_GARDES = 4;

export function suivreHautes(s: SuiviHautes, stock: Record<Haute, number>, capacite: Record<"argile" | "pierre", number> & { remedes?: number }, jour: number): void {
  for (const k of ["or", "remedes", "argile", "pierre"] as Haute[]) {
    const seuil = k === "or" ? SEUIL_HAUT.or : k === "remedes" ? Math.min(SEUIL_HAUT.remedes, capacite.remedes ?? SEUIL_HAUT.remedes) : capacite[k];
    if (seuil > 0 && stock[k] >= seuil) s.depuis[k] ??= jour;
    else delete s.depuis[k];
  }
}

/** Ce qui part vraiment : un pourcentage, sans descendre sous ce qu'il faut garder. */
export function perteHaute(stock: number, pct: number, garde = 0): number {
  return Math.max(0, Math.min(Math.ceil((stock * Math.abs(pct)) / 100), Math.floor(stock - garde)));
}

/** Événement tiré par la graine parmi ceux d'une réserve trop haute ; une réserve que l'objectif demande est écartée. */
export function choisirHaute(evs: readonly EvReserve[], s: SuiviHautes, jour: number, graine: number, demandees: readonly string[] = []): string | null {
  if (s.fait) return null;
  const l = evs.filter((e) => { const d = s.depuis[e.source]; return d !== undefined && jour >= d + DUREE_HAUTE && !demandees.includes(e.source); });
  if (!l.length) return null;
  let x = graine >>> 0;
  for (const c of "reserve") x = Math.imul(x ^ c.charCodeAt(0), 16777619) >>> 0;
  return l[x % l.length].id;
}
