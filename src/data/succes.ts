/**
 * Succès du jeu (fil « Concevoir les succès du jeu », liste validée par Thomas le 2026-12-25). Chacun a son image
 * (art/succes/<id>.webp) ; ceux de EN_ATTENTE ne se voient pas et ne se gagnent pas encore. Un succès gagné dans une défaite
 * est un vrai succès.
 */
export type Palier = "cuivre" | "argent" | "or" | "sang";
export const PALIERS: Palier[] = ["cuivre", "argent", "or", "sang"];
/** Comptes tenus sur toutes les parties finies ; ceux de MAXIMA gardent la meilleure partie au lieu de s'additionner. */
export type Compteur =
  | "combats" | "regions" | "lunes" | "batiments" | "etoiles" | "rejoues" | "libres" | "annees" | "ysolde" | "gautier" | "odon"
  | "explorees_max" | "trouvees" | "traversees" | "lieux" | "monstres" | "escouades" | "terres_max" | "nourriture" | "impots"
  | "habitants_max" | "niveau3" | "defaites" | "succes"
  /** D363 : choix justes et durs faits, et parties finies tout d'un côté de la jauge « Vos choix ». */
  | "justes" | "durs" | "moral_juste" | "moral_dur";
export const MAXIMA: Compteur[] = ["etoiles", "explorees_max", "terres_max", "habitants_max"];

/** Chiffres des conditions écrites dans les succès simples. */
export const SEUILS_SUCCES = {
  greniers: 80,
  milieu: [30, 50],
  peur: 50,
  /** Influence d'une faction à la victoire. */
  faction: 80,
  chapitres: 5,
  lunesAnTrois: 4,
  /** Une région tombée dans ces jours-là est perdue à cause de la lune de sang. */
  joursApresLune: 10,
  /** D363 : succès de « Conscience » ; il faut assez de choix qui comptent, sinon le score bouge trop (0 impitoyable, 100 juste). */
  morale: { choix: 4, haut: 75, bas: 25 },
};

/** Campagne dont dépend un succès : son nom et sa couleur forment le bandeau en haut du jeton (Thomas, 2026-12-23). */
export type Campagne = "lune" | "libre";
export const CAMPAGNES: Record<Campagne, { nom: string; haut: string; bas: string }> = {
  lune: { nom: "La Lune Noire", haut: "#3b4a8c", bas: "#1c2450" },
  libre: { nom: "Terres sauvages", haut: "#4f7a3e", bas: "#25401c" },
};

/** Catégories du menu Succès, dans l'ordre de l'écran ; une catégorie sans succès dans la liste ne s'affiche pas. */
export type Famille = "campagne" | "maitrise" | "libre" | "factions" | "exploration" | "guerre" | "batir" | "exploits" | "conscience" | "defaite" | "collection" | "secrets";
export const FAMILLES: { id: Famille; nom: string }[] = [
  { id: "campagne", nom: "Campagne" },
  { id: "maitrise", nom: "Maîtrise" },
  { id: "libre", nom: "Partie libre" },
  { id: "factions", nom: "Factions" },
  { id: "exploration", nom: "Exploration" },
  { id: "guerre", nom: "Guerre" },
  { id: "batir", nom: "Bâtir" },
  { id: "exploits", nom: "Exploits" },
  { id: "conscience", nom: "Conscience" },
  { id: "defaite", nom: "Dans la défaite" },
  { id: "collection", nom: "Collection" },
  { id: "secrets", nom: "Secrets" },
];

export interface Succes {
  id: string;
  famille: Famille;
  nom: string;
  cond: string;
  campagne?: Campagne;
  /** Mission de la campagne à gagner. */
  mission?: number;
  /** Cause de défaite. */
  cause?: string;
  compteur?: Compteur;
  /** Succès à paliers : une couronne par seuil atteint, de plus en plus précieuse. Sans seuils, pas de couronne (Thomas, 2026-12-23). */
  seuils?: [number, number, number, number];
  /** Nom et condition cachés dans le menu tant qu'il n'est pas gagné. */
  cache?: boolean;
}

// « moissons », « trésorier » et « peuplement » : seuils ramenés à ce que donnent de vraies parties (robot, 2026-12-25 : 20 à 90 or,
// 40 à 340 nourriture, 14 à 29 habitants) ; accord de Thomas le même jour
export const LISTE: Succes[] = [
  { id: "premieres_terres", famille: "campagne", nom: "Les premières terres", cond: "Finir le chapitre 1", mission: 1, campagne: "lune" },
  { id: "premier_hiver", famille: "campagne", nom: "Le premier hiver", cond: "Finir le chapitre 2", mission: 2, campagne: "lune" },
  { id: "os_lande", famille: "campagne", nom: "Les os de la lande", cond: "Finir le chapitre 3", mission: 3, campagne: "lune" },
  { id: "trois_voix", famille: "campagne", nom: "Les trois voix", cond: "Finir le chapitre 4", mission: 4, campagne: "lune" },
  { id: "lune_noire", famille: "campagne", nom: "La Lune Noire", cond: "Finir la campagne", mission: 5, campagne: "lune" },
  { id: "etoiles", famille: "campagne", nom: "Ciel étoilé", cond: "Étoiles gagnées en campagne", compteur: "etoiles", seuils: [5, 10, 18, 25], campagne: "lune" },
  { id: "pain", famille: "maitrise", nom: "Le pain n'est pas entamé", cond: "Chapitre 1 sans nourriture en rouge", campagne: "lune" },
  { id: "greniers", famille: "maitrise", nom: "Greniers pleins", cond: "Chapitre 2 : 80 nourriture en décembre", campagne: "lune" },
  { id: "garde_nuit", famille: "maitrise", nom: "Garde de nuit", cond: "Chapitre 3 : aucune région perdue sous la lune de sang", campagne: "lune" },
  { id: "juste_milieu", famille: "maitrise", nom: "Juste milieu", cond: "Chapitre 4 : factions entre 30 et 50 %", campagne: "lune" },
  { id: "nuit_sans_lune", famille: "maitrise", nom: "Nuit sans lune", cond: "Chapitre 5 : Peur toujours sous 50 %", campagne: "lune" },
  { id: "rejouer", famille: "maitrise", nom: "Encore une fois", cond: "Chapitres gagnés à nouveau", compteur: "rejoues", seuils: [3, 10, 25, 50], campagne: "lune" },
  { id: "terres_sauvages", famille: "libre", nom: "Terres sauvages", cond: "Parties libres gagnées", compteur: "libres", seuils: [1, 5, 20, 50] },
  { id: "main_legere", famille: "libre", nom: "Main légère", cond: "Partie libre gagnée sans taxe d'urgence", campagne: "libre" },
  { id: "longue_regence", famille: "libre", nom: "Longue régence", cond: "Années tenues en partie libre", compteur: "annees", seuils: [3, 10, 30, 100], campagne: "libre" },
  { id: "ysolde", famille: "factions", nom: "L'oreille de dame Ysolde", cond: "Victoires, Aristocrates au-dessus de 80 %", compteur: "ysolde", seuils: [1, 3, 10, 25] },
  { id: "gautier", famille: "factions", nom: "Les hommes du capitaine Gautier", cond: "Victoires, Miliciens au-dessus de 80 %", compteur: "gautier", seuils: [1, 3, 10, 25] },
  { id: "odon", famille: "factions", nom: "La lampe du prêtre Odon", cond: "Victoires, Clergé au-dessus de 80 %", compteur: "odon", seuils: [1, 3, 10, 25] },
  { id: "premier_pas", famille: "exploration", nom: "Arpenteur", cond: "Régions explorées dans une partie", compteur: "explorees_max", seuils: [5, 10, 20, 30] },
  { id: "brume", famille: "exploration", nom: "Cent pas dans la brume", cond: "Régions explorées", compteur: "regions", seuils: [10, 100, 500, 1000] },
  { id: "oeil_eclaireur", famille: "exploration", nom: "L'œil de l'éclaireur", cond: "Ressources trouvées par l'éclaireur", compteur: "trouvees", seuils: [1, 10, 50, 200] },
  { id: "autre_rive", famille: "exploration", nom: "L'autre rive", cond: "Traversées en barque", compteur: "traversees", seuils: [1, 10, 50, 200] },
  { id: "lieux_oublies", famille: "exploration", nom: "Lieux oubliés", cond: "Lieux découverts", compteur: "lieux", seuils: [1, 10, 50, 150] },
  { id: "sur_glace", famille: "exploration", nom: "Sur la glace", cond: "Traverser un lac gelé" },
  { id: "gueule_pierre", famille: "exploration", nom: "La gueule de pierre", cond: "Explorer une région de montagne" },
  { id: "terres_maudites", famille: "exploration", nom: "Terres maudites", cond: "Explorer des landes maudites" },
  { id: "tous_biomes", famille: "exploration", nom: "Tous les horizons", cond: "Explorer chaque biome dans une partie" },
  { id: "carte_entiere", famille: "exploration", nom: "La carte entière", cond: "Partie libre : toute la carte explorée", campagne: "libre" },
  { id: "veteran", famille: "guerre", nom: "Vétéran", cond: "Combats gagnés", compteur: "combats", seuils: [1, 10, 100, 1000] },
  { id: "chasseur", famille: "guerre", nom: "Chasseur de la nuit", cond: "Monstres vaincus", compteur: "monstres", seuils: [10, 100, 500, 2000] },
  { id: "capitaine", famille: "guerre", nom: "Capitaine", cond: "Escouades recrutées", compteur: "escouades", seuils: [1, 10, 50, 200] },
  { id: "veilleur", famille: "guerre", nom: "Veilleur des lunes", cond: "Lunes de sang traversées", compteur: "lunes", seuils: [1, 10, 50, 200] },
  { id: "batisseur", famille: "batir", nom: "Bâtisseur", cond: "Bâtiments construits", compteur: "batiments", seuils: [10, 50, 100, 500] },
  { id: "pionnier", famille: "batir", nom: "Pionnier", cond: "Régions tenues dans une partie", compteur: "terres_max", seuils: [10, 20, 30, 40] },
  { id: "moissons", famille: "batir", nom: "Moissons", cond: "Nourriture récoltée", compteur: "nourriture", seuils: [100, 500, 2500, 10000] },
  { id: "tresorier", famille: "batir", nom: "Trésorier", cond: "Or perçu en impôts", compteur: "impots", seuils: [50, 250, 1000, 3000] },
  { id: "peuplement", famille: "batir", nom: "Peuplement", cond: "Habitants dans une partie", compteur: "habitants_max", seuils: [15, 25, 40, 60] },
  { id: "maitre_oeuvre", famille: "batir", nom: "Maître d'œuvre", cond: "Bâtiments de niveau III construits", compteur: "niveau3", seuils: [1, 10, 50, 200] },
  { id: "aucune_tombe", famille: "exploits", nom: "Aucune tombe", cond: "Chaque chapitre gagné sans un mort", campagne: "lune" },
  { id: "couronne_lune", famille: "exploits", nom: "Couronne de lune", cond: "5 étoiles sur les 5 chapitres", campagne: "lune" },
  { id: "pas_un_pas", famille: "exploits", nom: "Pas un pas en arrière", cond: "An 3 : 4 lunes de sang sans perdre une région" },
  // D363 (Thomas, 2026-12-31, « Ok » sur la liste v2) : jauge « Vos choix » (src/core/moralite.ts), lue seulement à la fin
  { id: "pain_partage", famille: "conscience", nom: "Le pain partagé", cond: "Une partie : 4 choix justes ou plus, aucun dur" },
  { id: "ce_qu_il_fallait", famille: "conscience", nom: "Ce qu'il fallait faire", cond: "Une partie : 4 choix durs ou plus, aucun juste" },
  { id: "portes_ouvertes", famille: "conscience", nom: "Portes ouvertes", cond: "Choix justes faits", compteur: "justes", seuils: [5, 25, 100, 250] },
  { id: "poids_couronne", famille: "conscience", nom: "Le poids de la couronne", cond: "Choix durs faits", compteur: "durs", seuils: [5, 25, 100, 250] },
  { id: "deux_plateaux", famille: "conscience", nom: "Les deux plateaux", cond: "Finir une partie à 75 ou plus et une autre à 25 ou moins" },
  { id: "aucun_sang", famille: "conscience", nom: "Aucun sang versé", cond: "5 étoiles, aucun mort évitable, 4 choix justes ou plus, aucun dur" },
  { id: "def_peur", famille: "defaite", nom: "Le règne de la peur", cond: "Peur à 100 %", cause: "peur" },
  { id: "def_citadelle", famille: "defaite", nom: "Murs abattus", cond: "Citadelle tombée", cause: "citadelle" },
  { id: "def_palais", famille: "defaite", nom: "Coup de palais", cond: "Chassé par une faction", cause: "faction" },
  { id: "def_echeance", famille: "defaite", nom: "Trop tard", cond: "Objectif manqué à temps", cause: "echeance" },
  { id: "toujours_debout", famille: "defaite", nom: "Toujours debout", cond: "Parties perdues", compteur: "defaites", seuils: [1, 10, 25, 50] },
  { id: "collectionneur", famille: "collection", nom: "Collectionneur", cond: "Succès gagnés", compteur: "succes", seuils: [10, 25, 40, 50] },
  { id: "chapitre_complet", famille: "collection", nom: "Chapitre complet", cond: "Tous les succès de La Lune Noire", campagne: "lune" },
  { id: "toutes_couronnes", famille: "collection", nom: "Toutes les couronnes", cond: "Gagner tous les autres succès" },
  { id: "nom_dalle", famille: "secrets", nom: "Le nom sous la dalle", cond: "Trouver ce que messire Aymeric a laissé", campagne: "lune", cache: true },
  { id: "choix_passeur", famille: "secrets", nom: "Le choix du passeur", cond: "Un choix rare dans le chapitre 1 ou 2", campagne: "lune", cache: true },
];

/** Succès gardés cachés : image refusée ou pas encore prête. */
export const EN_ATTENTE: string[] = [];

export const SUCCES: Succes[] = LISTE.filter((s) => !EN_ATTENTE.includes(s.id));
