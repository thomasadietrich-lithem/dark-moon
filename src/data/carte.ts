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
  reliques: "Reliques",
};

export const RIEN = "Rien à exploiter";

export interface Fiche {
  id: number;
  biome: string;
  ressource: string | null;
  x: number;
  y: number;
  cachee: boolean;
}
