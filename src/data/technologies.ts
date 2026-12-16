/**
 * Arbre technologique (EXEMPLE pour la maquette, contenu à définir avec Thomas, 2026-12-16).
 * Les âges suivent la proposition de Thomas : âge 1 bois et nourriture, âge 2 briques, âge 3 pierre, âge 4 fer.
 */
export type Branche = "nourriture" | "bois" | "argile" | "pierre" | "fer";
export interface Techno {
  id: string;
  nom: string;
  desc: string;
  age: 1 | 2 | 3 | 4;
  branche: Branche;
  picto: string;
  requis: string[];
}

export const BRANCHE_NOM: Record<Branche, string> = { nourriture: "Nourriture", bois: "Bois", argile: "Argile", pierre: "Pierre", fer: "Fer" };
export const AGE_NOM = ["", "Âge du bois", "Âge de la brique", "Âge de la pierre", "Âge du fer"];

export const TECHNOS: Techno[] = [
  { id: "bucheron", nom: "Bûcheronnage", desc: "Exploite les bois voisins de la colonie.", age: 1, branche: "bois", picto: "bois", requis: [] },
  { id: "champs", nom: "Champs de blé", desc: "Les prés possédés deviennent des champs.", age: 1, branche: "nourriture", picto: "nourriture", requis: [] },
  { id: "peche", nom: "Pêche", desc: "Barques et filets sur les lacs.", age: 1, branche: "nourriture", picto: "peche", requis: [] },
  { id: "elevage", nom: "Élevage", desc: "Des vaches dans les prés enclos.", age: 1, branche: "nourriture", picto: "elevage", requis: ["champs"] },
  { id: "argiliere", nom: "Argilière", desc: "Creuse les fosses d'argile et cuit les briques.", age: 2, branche: "argile", picto: "argile", requis: ["bucheron"] },
  { id: "routes", nom: "Routes pavées", desc: "Les routes relient vos cases plus vite.", age: 2, branche: "argile", picto: "argile", requis: ["argiliere"] },
  { id: "moulin", nom: "Moulin", desc: "Plus de nourriture par champ.", age: 2, branche: "nourriture", picto: "nourriture", requis: ["champs", "bucheron"] },
  { id: "taille", nom: "Taille de pierre", desc: "Ouvre les carrières des plateaux rocheux.", age: 3, branche: "pierre", picto: "pierre", requis: ["argiliere"] },
  { id: "remparts", nom: "Remparts", desc: "Les cases possédées résistent mieux à la corruption.", age: 3, branche: "pierre", picto: "pierre", requis: ["taille"] },
  { id: "chapelle", nom: "Chapelle", desc: "Calme la Peur et plaît au Clergé.", age: 3, branche: "pierre", picto: "pierre", requis: ["taille", "moulin"] },
  { id: "mine", nom: "Mine", desc: "Extrait le fer des filons.", age: 4, branche: "fer", picto: "fer", requis: ["taille"] },
  { id: "forge", nom: "Forge", desc: "Outils et armes : la Milice gagne en force.", age: 4, branche: "fer", picto: "fer", requis: ["mine"] },
  { id: "garde", nom: "Garde de la pleine lune", desc: "Protège vos cases pendant les nuits de pleine lune.", age: 4, branche: "fer", picto: "fer", requis: ["forge", "remparts"] },
];
