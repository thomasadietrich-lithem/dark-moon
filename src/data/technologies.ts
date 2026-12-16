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
  // Société : les passages d'âge et la vie de la colonie
  { id: "charte", nom: "Charte de la colonie", desc: "La colonie est fondée autour de sa citadelle.", age: 1, onglet: "societe", picto: "citadelle", requis: [] },
  { id: "bourg", nom: "Passage à l'Âge II : le bourg", desc: "Ouvre l'Âge II et les briques.", age: 2, onglet: "societe", picto: "maison", requis: ["charte"] },
  { id: "marche", nom: "Marché", desc: "L'or rentre plus vite chaque mois.", age: 2, onglet: "societe", picto: "maison", requis: ["bourg"] },
  { id: "ville", nom: "Passage à l'Âge III : la ville", desc: "Ouvre l'Âge III et la pierre.", age: 3, onglet: "societe", picto: "maison", requis: ["bourg"] },
  { id: "chapelle", nom: "Chapelle", desc: "Calme la Peur et plaît au Clergé.", age: 3, onglet: "societe", picto: "tour", requis: ["ville"] },
  { id: "cite", nom: "Passage à l'Âge IV : la cité", desc: "Ouvre l'Âge IV et le fer.", age: 4, onglet: "societe", picto: "citadelle", requis: ["ville"] },
  { id: "capitale", nom: "Passage à l'Âge V : la capitale", desc: "La colonie devient une capitale.", age: 5, onglet: "societe", picto: "citadelle", requis: ["cite"] },
  // Économie
  { id: "bucheron", nom: "Bûcheronnage", desc: "Exploite les bois voisins de la colonie.", age: 1, onglet: "economie", picto: "bois", requis: [] },
  { id: "champs", nom: "Champs de blé", desc: "Les prés possédés deviennent des champs.", age: 1, onglet: "economie", picto: "nourriture", requis: [] },
  { id: "peche", nom: "Pêche", desc: "Barques et filets sur les lacs.", age: 1, onglet: "economie", picto: "peche", requis: [] },
  { id: "elevage", nom: "Élevage", desc: "Des vaches dans les prés enclos.", age: 1, onglet: "economie", picto: "elevage", requis: ["champs"] },
  { id: "argiliere", nom: "Argilière", desc: "Creuse les fosses d'argile et cuit les briques.", age: 2, onglet: "economie", picto: "argile", requis: ["bucheron"] },
  { id: "moulin", nom: "Moulin", desc: "Plus de nourriture par champ.", age: 2, onglet: "economie", picto: "nourriture", requis: ["champs"] },
  { id: "taille", nom: "Taille de pierre", desc: "Ouvre les carrières des plateaux rocheux.", age: 3, onglet: "economie", picto: "pierre", requis: ["argiliere"] },
  { id: "mine", nom: "Mine", desc: "Extrait le fer des filons.", age: 4, onglet: "economie", picto: "fer", requis: ["taille"] },
  { id: "monnaie", nom: "Hôtel des monnaies", desc: "Frappe l'or de la capitale.", age: 5, onglet: "economie", picto: "fer", requis: ["mine"] },
  // Militaire
  { id: "milice", nom: "Milice", desc: "Des habitants en armes gardent la citadelle.", age: 1, onglet: "militaire", picto: "tour", requis: [] },
  { id: "palissade", nom: "Palissade", desc: "Les cases possédées tiennent mieux la nuit.", age: 2, onglet: "militaire", picto: "bois", requis: ["milice"] },
  { id: "remparts", nom: "Remparts", desc: "Les cases possédées résistent mieux à la corruption.", age: 3, onglet: "militaire", picto: "pierre", requis: ["palissade"] },
  { id: "forge", nom: "Forge", desc: "Outils et armes : la Milice gagne en force.", age: 4, onglet: "militaire", picto: "fer", requis: ["remparts"] },
  { id: "garde", nom: "Garde de la pleine lune", desc: "Protège vos cases pendant les nuits de pleine lune.", age: 5, onglet: "militaire", picto: "tour", requis: ["forge"] },
];
