/** Score caché d'une partie finie et place par rapport aux autres joueurs (réglages : src/data/comparaison.ts). */
import { BAREME, DEFAITE_MAX, MORTS_MOITIE, POIDS, VICTOIRE_BASE } from "../data/comparaison";

export interface PartieNotee {
  victoire: boolean;
  jours: number;
  /** Durée de référence de la partie, la même que pour les étoiles (`joursReference`). */
  reference: number;
  peur: number;
  peurMax: number;
  morts: number;
  factions: [number, number, number];
  /** Objectifs remplis, et leur nombre. */
  remplis: number;
  objectifs: number;
}

const borne = (v: number): number => Math.max(0, Math.min(1, v));

export function score(p: PartieNotee): number {
  if (!p.victoire) return Math.round(DEFAITE_MAX * borne(p.remplis / Math.max(1, p.objectifs)));
  return Math.round(VICTOIRE_BASE
    // tous les points à la moitié de la durée de référence, aucun à deux fois et demie
    + POIDS.jours * borne((2.5 - p.jours / p.reference) / 2)
    + (POIDS.peur / 2) * (borne(1 - p.peur / 100) + borne(1 - p.peurMax / 100))
    + (POIDS.morts * MORTS_MOITIE) / (MORTS_MOITIE + Math.max(0, p.morts))
    + POIDS.factions * borne(1 - (Math.max(...p.factions) - Math.min(...p.factions)) / 100));
}

/** Ce qui se compare : la même mission, ou la même partie libre (même graine), sous les mêmes règles. */
export function cleComparaison(mission: number, graine?: number, regent = "gouverneur"): string | null {
  // D27 : on se compare à régent égal ; le Gouverneur garde les clés d'avant
  const r = regent && regent !== "gouverneur" ? `r${regent}` : "";
  if (mission > 0) return `c${mission}b${BAREME}${r}`;
  return graine ? `l${graine}b${BAREME}${r}` : null;
}

/** Part des joueurs battus, de 1 à 99 ; null s'il n'y a pas de repère, ou personne derrière. `seuils` : 99 scores, du 1er au 99e centile. */
export function mieuxQue(seuils: number[] | undefined, points: number): number | null {
  if (!seuils || seuils.length !== 99) return null;
  return seuils.filter((s) => s < points).length || null;
}
