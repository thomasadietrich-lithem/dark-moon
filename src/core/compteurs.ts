/**
 * D463 (Thomas, 2027-01-01 17 h 57 : « Chapitre 4, je suis age 3, j'ai pas de widget de pierre. Sérieusement ? Après toutes
 * les relances ? ») : dès que l'âge permet d'exploiter une ressource, et qu'il y en a sur la carte ou en réserve, son compteur
 * se voit, quel que soit l'objectif en cours et même sans bâtiment. Une seule règle, pour la barre et pour le dévoilement.
 */
import { AGE_STOCK, CASES_DE, STOCKS, type Stock } from "../data/batiments";

export function compteursDus(age: number, stocks: Partial<Record<Stock, number>>, cases: Iterable<string | null | undefined>): Set<Stock> {
  const surCarte = new Set(cases);
  return new Set(STOCKS.filter((k) => AGE_STOCK[k] <= age && ((stocks[k] ?? 0) >= 1 || !CASES_DE[k] || CASES_DE[k].cases.some((c) => surCarte.has(c)))));
}

/** Nom du compteur dans le dévoilement des chapitres. */
export const COMPTEUR_DEVOILE: Partial<Record<string, Stock>> = { briques: "argile", pierre: "pierre", fer: "fer" };
