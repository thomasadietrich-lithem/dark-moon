/**
 * Cartes et variations (fil CARTE, Thomas 2026-12-19). Une carte = une île ; une variation repeint certaines régions
 * (biome, ressource) pour la mission qui la joue, sans bouger côtes, fleuves, lacs, régions ni routes. Les données
 * sont dans cartes.json (lu aussi par art/carte_v15.py). Le mot « variation » ne s'affiche jamais dans le jeu.
 */
import DONNEES from "./cartes.json";

export interface Variation { missions: number[]; ressources: string; particularites: string[]; retouches: Record<string, [string, string | null]>; sans_amont?: string[] }
export interface Carte { nom: string; variations: Record<string, Variation> }

export const CARTES = Object.fromEntries(Object.entries(DONNEES).filter(([k]) => !k.startsWith("_"))) as unknown as Record<string, Carte>;

/** Carte de la campagne et de la partie libre (une seule pour l'instant). */
export const CARTE_CAMPAGNE = "avalune";

/** Variation jouée : celle qui liste la mission ; la partie libre et les missions sans variation prennent la carte complète (« 0 »). */
export function variationDe(mode: "campagne" | "libre", mission: number, terrain?: string): { carte: string; num: string; cle: string; v: Variation } {
  const c = CARTES[CARTE_CAMPAGNE];
  // partie libre tirée par une graine : la carte peinte choisie par le moteur (« avalune_N »)
  const tire = mode === "libre" && terrain?.startsWith(`${CARTE_CAMPAGNE}_`) ? terrain.slice(CARTE_CAMPAGNE.length + 1) : undefined;
  const num = tire ?? (mode === "libre" ? "0" : Object.keys(c.variations).find((k) => c.variations[k].missions.includes(mission)) ?? "0");
  return { carte: CARTE_CAMPAGNE, num, cle: `${CARTE_CAMPAGNE}_${num}`, v: c.variations[num] };
}

/** Partie libre : nom du lieu et île (« » pour Avalune) d'une carte tirée (D379 : la plaine de la campagne 2). */
export const PLAINE = "Plaine aux greniers";
export function carteLibre(terrain: string | undefined): { nom: string; ile: string; cle: string; num: string } {
  if (terrain?.startsWith("plaine")) return { nom: PLAINE, ile: terrain, cle: terrain, num: "" };
  const v = variationDe("libre", 0, terrain);
  return { nom: CARTES[v.carte].nom, ile: "", cle: v.cle, num: v.num };
}

/** Pictos des particularités (fiche de mission de la Campagne) : nom de picto et libellé. */
export const PARTICULARITE: Record<string, { picto: string; nom: string }> = {
  bois: { picto: "bois", nom: "Forêts" },
  nourriture: { picto: "nourriture", nom: "Céréales" },
  elevage: { picto: "elevage", nom: "Élevage" },
  peche: { picto: "peche", nom: "Lacs" },
  argile: { picto: "briques", nom: "Argile" },
  pierre: { picto: "pierre", nom: "Pierre" },
  fer: { picto: "fer", nom: "Fer" },
  friche: { picto: "friche", nom: "Friches" },
};

/** Portée (px de carte) du fondu des rayures des contrées fermées vers l'extérieur (Thomas, 2026-12-19 16 h 24). */
export const FONDU_FERMEES = 48;
