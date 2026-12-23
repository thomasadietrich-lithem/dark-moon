/**
 * Succès du jeu (fil « Concevoir les succès du jeu », Thomas, 2026-12-23). Ici, seulement ceux qui ont leur image
 * (art/succes/<id>.webp) ; les autres attendent leur tirage. Un succès gagné dans une défaite est un vrai succès.
 */
export type Palier = "cuivre" | "argent" | "or" | "sang";
export const PALIERS: Palier[] = ["cuivre", "argent", "or", "sang"];
/** Comptes tenus sur toutes les parties finies. */
export type Compteur = "combats" | "regions" | "lunes" | "batiments";

/** Campagne dont dépend un succès : son nom et sa couleur forment le bandeau en haut du jeton (Thomas, 2026-12-23). */
export type Campagne = "lune" | "libre";
export const CAMPAGNES: Record<Campagne, { nom: string; haut: string; bas: string }> = {
  lune: { nom: "La Lune Noire", haut: "#3b4a8c", bas: "#1c2450" },
  libre: { nom: "Terres sauvages", haut: "#4f7a3e", bas: "#25401c" },
};

export interface Succes {
  id: string;
  nom: string;
  cond: string;
  campagne?: Campagne;
  /** Métal de la couronne ; un succès à seuils le tire du seuil atteint. */
  palier?: Palier;
  /** Mission de la campagne à gagner. */
  mission?: number;
  /** Cause de défaite. */
  cause?: string;
  compteur?: Compteur;
  seuils?: [number, number, number, number];
}

export const SUCCES: Succes[] = [
  { id: "premieres_terres", nom: "Les premières terres", cond: "Finir la mission 1", palier: "cuivre", mission: 1, campagne: "lune" },
  { id: "premier_hiver", nom: "Le premier hiver", cond: "Finir la mission 2", palier: "cuivre", mission: 2, campagne: "lune" },
  { id: "os_lande", nom: "Les os de la lande", cond: "Finir la mission 3", palier: "cuivre", mission: 3, campagne: "lune" },
  { id: "trois_voix", nom: "Les trois voix", cond: "Finir la mission 4", palier: "argent", mission: 4, campagne: "lune" },
  { id: "lune_noire", nom: "La Lune Noire", cond: "Finir la campagne", palier: "or", mission: 5, campagne: "lune" },
  { id: "def_peur", nom: "Le règne de la peur", cond: "Peur à 100 %", palier: "cuivre", cause: "peur" },
  { id: "def_citadelle", nom: "Murs abattus", cond: "Citadelle tombée", palier: "cuivre", cause: "citadelle" },
  { id: "def_palais", nom: "Coup de palais", cond: "Chassé par une faction", palier: "cuivre", cause: "faction" },
  { id: "veteran", nom: "Vétéran", cond: "Combats gagnés", compteur: "combats", seuils: [1, 10, 100, 1000] },
  { id: "brume", nom: "Cent pas dans la brume", cond: "Régions explorées", compteur: "regions", seuils: [10, 100, 500, 1000] },
  { id: "veilleur", nom: "Veilleur des lunes", cond: "Lunes de sang traversées", compteur: "lunes", seuils: [1, 10, 25, 50] },
  { id: "batisseur", nom: "Bâtisseur", cond: "Bâtiments construits", compteur: "batiments", seuils: [10, 50, 100, 500] },
];
