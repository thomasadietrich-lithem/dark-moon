/**
 * Arbre technologique (EXEMPLE pour la maquette, contenu à définir avec Thomas).
 * v0.0.10 (Thomas, 2026-12-16) : par âges, Âge I à V ; onglets Société (passages d'âge), Économie, Militaire.
 * Les ressources suivent les âges : I bois et nourriture, II briques, III pierre, IV fer.
 */
export type Onglet = "societe" | "economie" | "militaire";
export const ONGLETS: Onglet[] = ["societe", "economie", "militaire"];
export const ONGLET_NOM: Record<Onglet, string> = { societe: "Société", economie: "Économie", militaire: "Militaire" };
export interface Techno {
  id: string;
  nom: string;
  desc: string;
  age: 1 | 2 | 3 | 4 | 5;
  onglet: Onglet;
  picto: string;
  requis: string[];
}

export const AGE_NOM = ["", "Âge I", "Âge II", "Âge III", "Âge IV", "Âge V"];

export const TECHNOS: Techno[] = [
  // Société : seulement les passages d'âge pour l'instant (Thomas, 2026-12-16)
  { id: "charte", nom: "Charte de la colonie", desc: "La colonie est fondée autour de sa citadelle.", age: 1, onglet: "societe", picto: "citadelle", requis: [] },
  { id: "bourg", nom: "Passage à l'Âge II : le bourg", desc: "Ouvre l'Âge II et les briques.", age: 2, onglet: "societe", picto: "maison", requis: ["charte"] },
  { id: "ville", nom: "Passage à l'Âge III : la ville", desc: "Ouvre l'Âge III et la pierre.", age: 3, onglet: "societe", picto: "maison", requis: ["bourg"] },
  { id: "cite", nom: "Passage à l'Âge IV : la cité", desc: "Ouvre l'Âge IV et le fer.", age: 4, onglet: "societe", picto: "citadelle", requis: ["ville"] },
  { id: "capitale", nom: "Passage à l'Âge V : la capitale", desc: "La colonie devient une capitale.", age: 5, onglet: "societe", picto: "citadelle", requis: ["cite"] },
  // Économie
  { id: "bucheron", nom: "Bûcheronnage", desc: "Exploite les bois voisins de la colonie.", age: 1, onglet: "economie", picto: "bois", requis: [] },
  { id: "champs", nom: "Champs de blé", desc: "Les prés possédés deviennent des champs.", age: 1, onglet: "economie", picto: "nourriture", requis: [] },
  { id: "peche", nom: "Pêche", desc: "Barques et filets sur les lacs.", age: 2, onglet: "economie", picto: "peche", requis: [] },
  { id: "elevage", nom: "Élevage", desc: "Des vaches dans les prés enclos.", age: 1, onglet: "economie", picto: "elevage", requis: ["champs"] },
  { id: "argiliere", nom: "Argilière", desc: "Creuse les fosses d'argile et cuit les briques.", age: 2, onglet: "economie", picto: "argile", requis: ["bucheron"] },
  { id: "moulin", nom: "Moulin", desc: "Plus de nourriture par champ.", age: 2, onglet: "economie", picto: "nourriture", requis: ["champs"] },
  { id: "taille", nom: "Taille de pierre", desc: "Ouvre les carrières des plateaux rocheux.", age: 3, onglet: "economie", picto: "pierre", requis: ["argiliere"] },
  { id: "mine", nom: "Mine", desc: "Extrait le fer des filons.", age: 4, onglet: "economie", picto: "fer", requis: ["taille"] },
  // Militaire (Thomas, 2026-12-16 : « Ajoute les troupes sur cet écran. Recherches sur des armes / Torches & braseros. »)
  // Les troupes : le rang de toutes les escouades (Militaire I à III), le nombre d'escouades venant de l'âge
  { id: "milice", nom: "Militaire I : la Milice", desc: "Escouades de 6 hommes à fourches.", age: 1, onglet: "militaire", picto: "epees", requis: [] },
  { id: "soldats", nom: "Militaire II : les Soldats", desc: "Escouades de 10 hommes, lances et boucliers.", age: 2, onglet: "militaire", picto: "epees", requis: ["milice"] },
  { id: "chevaliers", nom: "Militaire III : les Chevaliers", desc: "Escouades de 15 hommes, piques et écus.", age: 3, onglet: "militaire", picto: "epees", requis: ["soldats"] },
  // Les armes : les escouades frappent plus fort
  { id: "armes1", nom: "Armes I : fers de lance", desc: "Dégâts des escouades ×1,15.", age: 2, onglet: "militaire", picto: "fer", requis: ["milice"] },
  { id: "armes2", nom: "Armes II : épées", desc: "Dégâts des escouades ×1,3.", age: 3, onglet: "militaire", picto: "fer", requis: ["armes1"] },
  { id: "armes3", nom: "Armes III : acier trempé", desc: "Dégâts des escouades ×1,5.", age: 4, onglet: "militaire", picto: "fer", requis: ["armes2"] },
  // La lumière contre la nuit : torches puis braseros sur les cases possédées
  { id: "torches", nom: "Torches", desc: "Les cases possédées s'éclairent la nuit : la corruption y avance moins vite.", age: 1, onglet: "militaire", picto: "tour", requis: [] },
  { id: "braseros", nom: "Braseros", desc: "Des feux aux portes : les nuits de pleine lune font moins peur.", age: 3, onglet: "militaire", picto: "tour", requis: ["torches"] },
  { id: "remparts", nom: "Remparts", desc: "Les cases possédées résistent mieux à la corruption.", age: 3, onglet: "militaire", picto: "pierre", requis: ["milice"] },
];
