import type { Prix, Stock } from "../data/batiments";
import { STOCKS } from "../data/batiments";

/** Une réserve telle qu'on l'affiche : entière, jamais plus que ce qu'on a vraiment. */
export const enReserve = (n: number): number => Math.max(0, Math.floor(n));

/**
 * D424 (Thomas, 2026-12-31 22 h 42 : « regarde le prix des troupes », le ruban disait « Manque 7.418288000091813 ») :
 * ce qui manque pour payer, en nombres entiers, arrondi au-dessus : réserve affichée + manque = prix.
 */
export function manques(prix: Prix, stocks: Record<Stock, number>): [Stock, number][] {
  return STOCKS.filter((k) => (prix[k] ?? 0) > stocks[k]).map((k) => [k, Math.ceil((prix[k] ?? 0) - stocks[k])]);
}
