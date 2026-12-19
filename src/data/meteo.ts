/**
 * Météo dynamique (fil MÉTÉO, validée par Thomas le 2026-12-19 ; règles : /mnt/project-files/meteo/METEO_REGLES.md).
 * Par saison : chance par jour qu'un épisode commence (après assez de ciel dégagé), puis types possibles
 * [type, poids, durée min, durée max] en jours. Environ 80 % de ciel dégagé, une vingtaine d'épisodes en 36 mois.
 */
import type { Saison } from "../core/calendrier";

export type TypeMeteo = "clair" | "legere" | "forte" | "brume";

export const REGLES_METEO: Record<Saison, { chance: number; types: [Exclude<TypeMeteo, "clair">, number, number, number][] }> = {
  printemps: { chance: 0.045, types: [["legere", 55, 8, 14], ["forte", 15, 5, 7], ["brume", 30, 6, 10]] },
  ete: { chance: 0.015, types: [["legere", 50, 6, 10], ["forte", 50, 4, 6]] },
  automne: { chance: 0.06, types: [["legere", 45, 10, 16], ["forte", 25, 6, 9], ["brume", 30, 8, 14]] },
  hiver: { chance: 0.035, types: [["legere", 25, 6, 10], ["brume", 75, 8, 14]] },
};
/** Jours de ciel dégagé au minimum entre deux épisodes. */
export const ECART_MIN = 15;
/** Pas de météo pendant les premiers jours d'une mission. */
export const DEBUT_CALME = 20;
/** Au plus une forte pluie par saison. */
export const MAX_FORTE_SAISON = 1;
/** Aucun épisode ne commence à moins de ce nombre de jours d'une pleine lune. */
export const ECART_LUNE = 3;
/** Une forte pluie arrive et repart par ce nombre de jours de pluie légère. */
export const BORD_FORTE = 2;
