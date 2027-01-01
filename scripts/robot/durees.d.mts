export type Etat = "bon" | "court" | "dérogation" | "trop perdu" | "pas mesuré";
export interface Ligne { mission: string; minutes?: number; cible?: number; plancher?: number; etat: Etat; detail: string }
export interface Cibles { connus?: Record<string, Record<string, string | number>>; derogations?: Record<string, Record<string, string | number>> }
export const PLANCHER: number;
export const VICTOIRES_MIN: number;
export const PERDUES_MAX: number;
export const PARTIES_SI_DEFAITE: number;
export function mediane(l: number[]): number;
export function jugerDurees(bilans: { mission: string; issue: string; cause?: string; bloque?: string; graine?: number; minutes: { rejouee: number } }[], missions: string[], profil: string, cibles: Cibles, version: string): Ligne[];
export function objectifsLongs(bilans: { mission: string; issue: string; menace?: Record<string, { jours: number }> }[], missions: string[], seuil: { max: number; sauf?: string[]; attend?: string }): { mission: string; id: string; jours: number; bloque: boolean }[];
export function nouveautesDebut(bilans: { mission: string; frustration?: { vus?: Record<string, number> } }[], missions: string[], ordre: string[], seuil: { max: number; jours: number }): { mission: string; noms: string[]; juge: boolean; bloque: boolean }[];
export function aRejouer(lignes: Ligne[]): string[];
export function bloque(lignes: Ligne[]): boolean;
export function rapportDurees(lignes: Ligne[], profil: string, nom: (m: string) => string): string;
