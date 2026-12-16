/** Noms affichés des biomes et des ressources de la carte (en français ; l'anglais est dans src/i18n/en.ts). */
export const BIOME_NOM: Record<string, string> = {
  pre: "Pré",
  bois: "Bois",
  montagne: "Plateau rocheux",
  lac: "Lac",
  landes: "Landes maudites",
  argile: "Argilière",
  friche: "Friche",
};

export const RESSOURCE_NOM: Record<string, string> = {
  nourriture: "Nourriture",
  peche: "Pêche",
  bois: "Bois",
  argile: "Argile",
  pierre: "Pierre",
  fer: "Fer",
  elevage: "Élevage",
  reliques: "Reliques",
};

/** Statuts d'une case découverte (Thomas, 2026-12-16). Sans statut : explorée. Cachée : non explorée. */
export type Statut = "possede" | "conquete" | "corruption" | "corrompu";
export const STATUTS: Statut[] = ["possede", "conquete", "corruption", "corrompu"];
export const STATUT_NOM: Record<Statut, string> = { possede: "Possédée", conquete: "Conquête en cours", corruption: "Corruption en cours", corrompu: "Corrompue" };
export const STATUT_COULEUR: Record<Statut, [number, number, number]> = { possede: [120, 230, 120], conquete: [214, 232, 110], corruption: [196, 70, 170], corrompu: [236, 44, 40] };

export interface Fiche {
  id: number;
  biome: string;
  ressource: string | null;
  x: number;
  y: number;
  cachee: boolean;
}
