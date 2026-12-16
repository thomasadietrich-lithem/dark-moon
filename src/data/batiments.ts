/**
 * Bâtiments et chantiers (EXEMPLE pour la maquette 0.0.10, chiffres à régler avec Thomas).
 * Durées en jours de jeu (1 mois = 30 jours), demandées par Thomas le 2026-12-16 : découvrir une case = 3 mois,
 * construire le niveau 1 = 1 mois, le niveau 2 = 2 mois, le niveau 3 = 3 mois. Prendre une case voisine : 1 mois (proposé).
 */
export type Stock = "or" | "nourriture" | "bois" | "argile" | "pierre" | "fer";
export const STOCKS: Stock[] = ["or", "nourriture", "bois", "argile", "pierre", "fer"];
export type Prix = Partial<Record<Stock, number>>;

export const DUREE_DECOUVERTE = 90;
export const DUREE_PRISE = 30;
export const dureeNiveau = (n: number): number => 30 * n;
export const PRIX_DECOUVERTE: Prix = { nourriture: 10 };
export const PRIX_PRISE: Prix = { or: 20 };

export interface Batiment { id: string; nom: string; picto: string; produit: Stock | null }

/** Le bâtiment de production qui va avec la ressource d'une case. */
export const BATIMENT_RESSOURCE: Record<string, Batiment> = {
  nourriture: { id: "ferme", nom: "Ferme", picto: "nourriture", produit: "nourriture" },
  elevage: { id: "etable", nom: "Étable", picto: "elevage", produit: "nourriture" },
  peche: { id: "pecherie", nom: "Cabane de pêcheur", picto: "peche", produit: "nourriture" },
  bois: { id: "bucherons", nom: "Camp de bûcherons", picto: "bois", produit: "bois" },
  argile: { id: "briqueterie", nom: "Briqueterie", picto: "argile", produit: "argile" },
  pierre: { id: "carriere", nom: "Carrière", picto: "pierre", produit: "pierre" },
  fer: { id: "mine", nom: "Mine", picto: "fer", produit: "fer" },
};
export const MAISONS: Batiment = { id: "maisons", nom: "Maisons", picto: "maison", produit: "or" };
export const TOUR: Batiment = { id: "tour", nom: "Tour de guet", picto: "tour", produit: null };
export const CITADELLE: Batiment = { id: "citadelle", nom: "Citadelle", picto: "citadelle", produit: "or" };

/** Prix d'un niveau (1 à 3). */
export function prixNiveau(n: number): Prix {
  if (n <= 1) return { or: 20, bois: 15 };
  if (n === 2) return { or: 45, bois: 25, argile: 15 };
  return { or: 90, argile: 25, pierre: 25 };
}
