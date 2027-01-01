import { PRISE_ESCOUADE } from "../data/regard";

/**
 * Ce qu'une escouade au repos fait baisser : le prix de SA région (à revendiquer), puis celui de l'exploration voisine.
 * D464 (Thomas, 1/1/2027 : « Une escouade qui baisse le prix d'une région ne peut pas explorer celle d'à côté en même
 * temps ») : une seule chose à la fois, d'abord sa région ; la longue-vue sort quand ce prix est au plus bas, ou une fois
 * la région revendiquée.
 */
/** Or à payer pour revendiquer : prix de base, remise des régions voisines (Arpenteuse), jours de présence. */
export function orPrise(base: number, remise: number, presence: number): number {
  return Math.max(Math.min(PRISE_ESCOUADE.plancherOr, base), base - remise - Math.floor(presence / PRISE_ESCOUADE.joursParOr));
}
/** La présence d'une escouade fait-elle encore baisser ce prix ? */
export const prixBaisseEncore = (base: number, remise: number, presence: number): boolean => orPrise(base, remise, presence) > Math.min(PRISE_ESCOUADE.plancherOr, base);
