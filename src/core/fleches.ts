import { BAISSE_FACTION, FLECHES_MAX, HAUSSE_FACTION, POINTS_CRAN } from "../data/fleches";
import { multAnnee } from "./combat";

/** Flèches montrées au joueur pour une valeur d'événement. */
export function nombreFleches(v: number): number {
  return Math.min(FLECHES_MAX, Math.ceil(Math.abs(v)));
}

/**
 * D416 (Thomas, 2026-12-31 : « Une faction qui augmente, ça devrait être une flèche rouge. Une faction qui baisse, ça
 * devrait être une flèche verte. ») : la même règle pour les factions et pour la Peur, partout où une flèche les montre.
 */
export function bonneNouvelle(v: number): boolean {
  return v < 0;
}

/** Points d'Influence d'une faction pour une valeur d'événement, au jour donné. */
export function pointsFaction(v: number, jour: number): number {
  const base = v < 0 ? -BAISSE_FACTION[Math.min(BAISSE_FACTION.length - 1, Math.ceil(-v))] : HAUSSE_FACTION[Math.min(HAUSSE_FACTION.length - 1, Math.ceil(v))];
  return base * multAnnee(jour);
}

/** Points de Peur pour une valeur d'événement, au jour donné. */
export function pointsPeur(v: number, jour: number): number {
  return v * POINTS_CRAN * multAnnee(jour);
}

type Factions = { aristocrates: number; miliciens: number; clerge: number };
const FACTIONS = [["a", "aristocrates"], ["m", "miliciens"], ["c", "clerge"]] as const;

/** Applique à l'Influence les effets d'un choix, chaque jauge restant entre 0 et 100. */
export function appliquerFactions(influence: Factions, effets: { a?: number; m?: number; c?: number }, jour: number): void {
  for (const [c, f] of FACTIONS) {
    const v = effets[c];
    if (v) influence[f] = Math.max(0, Math.min(100, influence[f] + pointsFaction(v, jour)));
  }
}
