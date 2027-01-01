export type Etat = "bon" | "court" | "dérogation" | "pas mesuré";
export interface Ligne { mission: string; minutes?: number; cible?: number; plancher?: number; etat: Etat; detail: string }
export interface Cibles { connus?: Record<string, Record<string, string | number>>; derogations?: Record<string, Record<string, string | number>> }
export const PLANCHER: number;
export const VICTOIRES_MIN: number;
export function mediane(l: number[]): number;
export function jugerDurees(bilans: { mission: string; issue: string; minutes: { rejouee: number } }[], missions: string[], profil: string, cibles: Cibles, version: string): Ligne[];
export function bloque(lignes: Ligne[]): boolean;
export function rapportDurees(lignes: Ligne[], profil: string, nom: (m: string) => string): string;
