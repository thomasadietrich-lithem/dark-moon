/**
 * Variation de carte active (fil CARTE, 2026-12-19) : sol des saisons, biomes, houppiers, bâtiments et chemins des cases
 * repeintes. Sans variation active (partie libre, missions sans variation) : la carte de base d'art/export.
 */
import type { Fiche } from "../data/carte";

type MetaImage = { x: number; y: number; w: number; h: number; lumieres: [number, number, string][] };
export interface DonneesVariation {
  fiches: Fiche[];
  sols: Record<string, string>;
  canopee: string;
  /** Cases dont la ressource change : leurs bâtiments et chemins viennent seulement de la variation. */
  changees: number[];
  batiments: { meta: { images: Record<string, MetaImage> }; images: Record<string, string> };
  routesGroupes: Record<string, [number, number][][]>;
  /** Eau, glace et ponts propres à la variation (lac asséché…) ; absents = ceux de la carte de base. */
  eau?: string;
  glace?: string;
  ponts?: [number, number][];
}
declare const __CARTES__: Record<string, DonneesVariation>;

let active: DonneesVariation | null = null;
let cleActive = "";

/** Choisit la variation (clé « avalune_1 ») ; renvoie ses données, ou null pour la carte de base. */
export function activerVariation(cle: string): DonneesVariation | null {
  active = __CARTES__[cle] ?? null;
  cleActive = active ? cle : "";
  return active;
}
export function variationActive(): string {
  return cleActive;
}

/** Une case repeinte par la variation ne reprend jamais les bâtiments de la carte de base. */
function repeinte(nom: string): boolean {
  const m = /^case(\d+)_/.exec(nom);
  return !!active && !!m && active.changees.includes(Number(m[1]));
}
export function metaVariation(nom: string, base: Record<string, MetaImage>): MetaImage | undefined {
  if (active?.batiments.meta.images[nom]) return active.batiments.meta.images[nom];
  return repeinte(nom) ? undefined : base[nom];
}
export function imageVariation(nom: string, base: Record<string, string>): { cle: string; src: string } | null {
  const v = active?.batiments.images[nom];
  if (v) return { cle: `${cleActive}:${nom}`, src: v };
  return repeinte(nom) || !base[nom] ? null : { cle: nom, src: base[nom] };
}
export function routesGroupeVariation(nom: string, base: Record<string, [number, number][][]>): [number, number][][] | undefined {
  if (active?.routesGroupes[nom]) return active.routesGroupes[nom];
  return repeinte(nom) ? undefined : base[nom];
}

declare const __SOLS__: Record<string, string>;
/** Sol d'été d'une variation, pour la vignette de la fiche de mission (carte de base si la variation n'est pas embarquée). */
export function vignetteVariation(cle: string): string {
  return __CARTES__[cle]?.sols.ete ?? __SOLS__.ete;
}
