/**
 * Bâtiments, ressources et chantiers (maquette 0.0.12, chiffres d'exemple à régler avec Thomas).
 * Durées en jours de jeu (1 mois = 30 jours), décidées par Thomas le 2026-12-16 : explorer = 15 jours,
 * revendiquer = 5 jours, construire le niveau N = N mois.
 * Thomas, 2026-12-16 : « Sur les cases de ressources, on ne peut produire que les ressources associées » ;
 * la citadelle accueille les Maisons (I à V) ; caserne retirée, remplacée par les escouades.
 */
export type Stock = "or" | "population" | "nourriture" | "bois" | "argile" | "pierre" | "fer";
export const STOCKS: Stock[] = ["or", "population", "nourriture", "bois", "argile", "pierre", "fer"];
export type Prix = Partial<Record<Stock, number>>;
export const NOM_STOCK: Record<Stock, string> = { or: "Or", population: "Population", nourriture: "Nourriture", bois: "Bois", argile: "Briques", pierre: "Pierre", fer: "Armes" };
/** Picto de chaque ressource (les mêmes que sur la carte). */
export const PICTO_STOCK: Record<Stock, string> = { or: "or", population: "population", nourriture: "nourriture", bois: "bois", argile: "argile", pierre: "pierre", fer: "fer" };
/** Âge où la ressource se débloque (âges des ressources du directeur). */
export const AGE_STOCK: Record<Stock, number> = { or: 1, population: 1, nourriture: 1, bois: 1, argile: 2, pierre: 3, fer: 4 };

export const DUREE_DECOUVERTE = 15;
export const DUREE_PRISE = 5;
// niveau I plus rapide (Thomas, 2026-12-17) : 10 jours ; ensuite N mois
// chantiers raccourcis (fiche rythme, Thomas 2026-12-18 : « essaye d'implémenter ce que tu as proposé ») : 10, 20, 30, 45, 60 jours
// niveau II et suivants encore plus courts (Thomas, 2026-12-19 : « construction de bâtiments niveau 2 semble vraiment long ») :
// 12, 20, 30, 40 jours au lieu de 20, 30, 45, 60
export const DUREES_NIVEAU = [10, 10, 12, 20, 30, 40];
export const dureeNiveau = (n: number): number => DUREES_NIVEAU[Math.max(1, Math.min(5, n))];
/** Explorer coûte de l'or ; une seule exploration à la fois (Thomas, 2026-12-16). */
// essayé en nourriture (vivres des éclaireurs, 2026-12-18) : mesuré, ça affame le début de partie (âge II au mois 22 au
// lieu de 9), on garde l'or, remboursé par les trouvailles
export const PRIX_DECOUVERTE: Prix = { or: 5 };
/** C472 (Thomas, 2026-12-21 16 h 49 : « les friches devraient coûter moins cher ») : revendiquer une friche coûte moitié prix. */
export const COEF_PRISE_FRICHE = 0.5;
/** C475 (Thomas, 2026-12-21 18 h 10, brief troupes §11) : une case brûlée reste en cendres 90 jours (rien n'y produit, rien ne s'y construit). */
export const CENDRES_JOURS = 90;
export const PRIX_PRISE: Prix = { or: 10 };

export interface Batiment { id: string; nom: string; picto: string; produit: Stock | null; niveaux: number; detail: string }

/** Le bâtiment de production qui va avec la ressource d'une case (I à III), et rien d'autre sur cette case. */
export const BATIMENT_RESSOURCE: Record<string, Batiment> = {
  nourriture: { id: "champs", nom: "Champs", picto: "nourriture", produit: "nourriture", niveaux: 3, detail: "Nourriture" },
  elevage: { id: "elevage", nom: "Élevage", picto: "elevage", produit: "nourriture", niveaux: 3, detail: "Nourriture (élevage)" },
  peche: { id: "pecheurs", nom: "Pêcheurs", picto: "peche", produit: "nourriture", niveaux: 3, detail: "Nourriture (lac)" },
  bois: { id: "scierie", nom: "Scierie", picto: "bois", produit: "bois", niveaux: 3, detail: "Bois" },
  argile: { id: "briqueterie", nom: "Briqueterie", picto: "argile", produit: "argile", niveaux: 3, detail: "Briques" },
  pierre: { id: "carriere", nom: "Carrière", picto: "pierre", produit: "pierre", niveaux: 3, detail: "Pierre" },
  fer: { id: "mine", nom: "Forge", picto: "forge", produit: "fer", niveaux: 3, detail: "Armes" },
};
export const MAISONS: Batiment = { id: "maisons", nom: "Maisons", picto: "maison", produit: "population", niveaux: 5, detail: "Habitants et or" };
/**
 * Les maisons sont le moteur de l'or (Thomas, 2026-12-17 20 h 09, piste 1 de la proposition) : chaque niveau loge des
 * habitants qui paient l'impôt, plus un loyer fixe chaque mois ; ces habitants mangent. Chiffre d'exemple.
 */
// or légèrement réduit (Thomas, 2026-12-19 : « réduis légèrement la production d'or ») : 4 → 3 par niveau de Maisons
export const OR_PAR_MAISON = 3;
/**
 * Tribut des terres (fiche rythme, Thomas 2026-12-18) : chaque case possédée (hors citadelle) paie de l'or chaque mois,
 * davantage si elle porte un bâtiment. Conquérir devient le moteur de l'or.
 */
export const TRIBUT_CASE = 1;
export const TRIBUT_BATIMENT = 1;
/**
 * Trouvailles d'exploration (fiche rythme) : chaque exploration finie rapporte un petit butin au hasard (à graine) :
 * de l'or le plus souvent, parfois du bois ou des habitants.
 */
// trouvailles 5-12 → 4-10 or (Thomas, 2026-12-19, baisse légère)
/**
 * C335 (fiche rythme, validée par Thomas le 2026-12-20 9 h 31) : caisses de ressources trouvées en explorant.
 * Elles remplacent les trouvailles d'exploration instantanées. Chiffres de la fiche, à régler.
 */
export const CAISSES = {
  chance: 0.35, // à la fin d'une exploration
  max: 3, // caisses d'exploration sur la carte en même temps
  dureeJours: 90, // une caisse reste 3 mois
  clignoteJours: 30, // et clignote pendant son dernier mois
  bourse: 0.25, // une fois sur quatre, une bourse d'or quoi qu'il arrive
  or: [5, 10] as [number, number],
  parRessource: { nourriture: [8, 12], bois: [8, 12], argile: [5, 8], pierre: [3, 5], fer: [1, 1] } as Record<string, [number, number]>,
  bonusParAge: 0.25, // par âge passé depuis le déblocage de la ressource
};
export const TROUVAILLE = { or: [4, 10] as [number, number], chanceAutre: 0.25, bois: 10, population: 3 }; // 3 habitants au lieu de 5 (2026-12-19)
/**
 * Réserves de départ (Thomas, 2026-12-18) : fixes en campagne (« très simple » pour les premières missions), variables en
 * partie libre (tirées à la graine de la partie, entre les deux bornes).
 */
export const DEPART_CAMPAGNE = { or: 40, bois: 30 };
export const DEPART_LIBRE = { or: [30, 55] as [number, number], bois: [18, 30] as [number, number] };
/** Citadelle I à III (enceintes), indépendante des Maisons I à V (Thomas, 2026-12-16, citadelle v5). */
export const CITADELLE: Batiment = { id: "citadelle", nom: "Citadelle", picto: "citadelle", produit: "or", niveaux: 3, detail: "Enceintes" };
/** Les bâtiments de base de la citadelle : la caserne est retirée (Thomas, 2026-12-16), il reste les Maisons. */
// les enceintes ne se construisent plus (Thomas, 2026-12-19 16 h 43 : « on gagne par âge une rangée de murailles [...]
// je ne pense pas qu'il faille payer pour ça ») : il reste les Maisons
export const BATIMENTS_CITADELLE: Batiment[] = [MAISONS];
/** Niveau d'enceinte que la citadelle reçoit d'elle-même à chaque âge (I à V) : une rangée de murailles par âge, sans payer. */
// C320 (Thomas, 2026-12-20) : citadelle en 5 niveaux, un par âge
export const CITADELLE_PAR_AGE = [1, 1, 2, 3, 4, 5];
/**
 * Escouades (Thomas, 2026-12-16) : 1 à l'âge I, 2 à l'âge II, 3 à l'âge III ; elles s'améliorent
 * avec la recherche Militaire. Rang lu dans l'arbre : Milice, Soldats, Chevaliers.
 */
// C253 (Thomas, 2026-12-19 14 h 11) : la première escouade à l'âge II, la deuxième à l'âge IV, la troisième à l'âge V
// C318 (Thomas, 2026-12-19 19 h 50) : 1re escouade à l'Âge II, 2e à l'Âge III, 3e à l'Âge V
export const ESCOUADES_PAR_AGE = [0, 0, 1, 2, 2, 3];
export const RANGS = ["Milice", "Soldats", "Chevaliers"];
/**
 * Construire une escouade (Thomas, 2026-12-16 : « pas automatiquement construites, on doit les construire depuis la
 * citadelle. Elles coûtent la même chose pour l'instant. ») : même prix pour toutes (exemple), 15 jours.
 */
// Thomas, 2026-12-16 : « 10 ou 15 pièces d'or », on doit pouvoir en construire très tôt
// recruter, c'est des hommes et des vivres, pas de l'or (Thomas, 2026-12-18 : « dépenser plutôt de la nourriture […] pour
// le recrutement de soldats », logique narrative) : 6 habitants (la milice de rang I) et 20 nourriture
export const PRIX_ESCOUADE: Prix = { nourriture: 15, population: 4 };
/** D225 (Thomas, carte du 2026-12-28 11 h 35 : « Braseros et Chevaliers ») : une escouade de Chevaliers (rang III) s'arme de fer. */
export const FER_CHEVALIERS = 3;
/**
 * D261 (Thomas, 2026-12-28 18 h 01 : « Pendant le combat, on doit voir le pictogramme d'armes […] être consommé ») :
 * au début d'un combat, chaque escouade engagée prend une arme dans la réserve s'il y en a ; tout le combat, elle frappe
 * plus fort. Sans arme, force normale.
 */
export const ARMES_COMBAT = { parEscouade: 1, renfort: 1.2 };
export const DUREE_ESCOUADE = 15;
/**
 * D462 (Thomas, 2027-01-01 17 h 58, « Ok » ; « 10 pièces d'or pour une ferme, c'est lunaire ») : réparer coûte un multiple du
 * prix du bâtiment à son niveau, pour rester plus cher que lui (D284 : « très élevé », jamais immédiat). En ruine, des
 * briques en plus dès qu'on en produit ; au moins `orMin` or.
 */
export const REPARATION = { abimee: { mult: 1.5, briques: 0, jours: 30 }, ruine: { mult: 3, briques: 5, jours: 60 }, orMin: 10 };
/** Marche : unités de carte par jour (une case voisine à 150 unités prend une dizaine de jours). */
// troupes plus vives (Thomas, 2026-12-17 : « les personnages ne se sont pas engagés immédiatement ») : 15 → 50
// troupes plus lentes (Thomas, 2026-12-17 : « réduis la vitesse des troupes, de manière générale »)
// encore plus lentes (Thomas, 2026-12-17 20 h 16 : « ralentis la vitesse de déplacement des troupes »)
export const MARCHE_PAR_JOUR = 20;
/** Siège d'une case à vous sans défense : perdue après ce nombre de jours, + 10 par niveau de bâtiment (Thomas, 2026-12-17). */
export const SIEGE_PERTE = 15;
export const SIEGE_PAR_NIVEAU = 10;
/** Bâtiment en feu après la perte : jours avant sa destruction, + 5 par niveau. */
export const FEU_DUREE = 15;

/** Prix d'un niveau (1 à 5). */
/** Prix d'un niveau. Champs, élevage, pêche et scierie ne coûtent que de l'or (Thomas, 2026-12-16 soir). */
export function prixBatiment(b: Batiment, n: number): Prix {
  // scierie nettement moins chère (Thomas, 2026-12-17) : 10, 25, 50 or
  if (b.produit === "bois") return { or: [0, 10, 25, 50, 80, 120][Math.min(5, n)] };
  // champ de niveau I : 10 or et 5 bois (Thomas, 2026-12-17)
  // C286 (Thomas, 2026-12-19 17 h 48) : l'élevage coûte autant que le champ, à chaque niveau
  if ((b.id === "champs" || b.id === "elevage") && n <= 1) return { or: 10, bois: 5 };
  if (b.produit === "nourriture") return { or: [0, 25, 55, 100, 150, 210][Math.min(5, n)] };
  // réserves bon marché pour obliger à en bâtir (Thomas, 2026-12-17 20 h 49 : niveau I = 5 or et 10 bois)
  // puis en bois seulement, ce sont des charpentes (Thomas, 2026-12-18) ; le niveau III garde ses briques
  // Maisons (équilibrage 2026-12-18) : le niveau II reste à l'âge I, sinon on bloque à 10 habitants tout l'âge I
  // premières maisons beaucoup moins chères (Thomas, 2026-12-19 13 h 15 : « 10 pièces d'or et 5 bois ») : Maisons II = 10 or + 5 bois
  // C325 (Thomas, 2026-12-19 21 h 22) : Briqueterie I = 20 or + 10 bois
  if (b.id === "briqueterie" && n <= 1) return { or: 20, bois: 10 };
  // C348 (Thomas, 2026-12-20 10 h 11) : la Carrière se bâtit avec des briques, la Mine avec de la pierre, et un peu de bois
  // durées visées 6/9/12/15/18 min (Thomas, carte du 2026-12-22 12 h 36, fil EQUILIBRAGE) : Carrière I 4 briques, Mine I 3 pierre
  if (b.id === "carriere" && n <= 1) return { or: 20, bois: 5, argile: 4 };
  if (b.id === "mine" && n <= 1) return { or: 25, bois: 5, pierre: 3 };
  // Maisons III = 30 or + 15 bois, dès l'âge I (audit D42, Thomas, 2026-12-24) : on peut loger tout le monde avant l'hiver du chapitre 2
  // Maisons IV = 55 or + 4 pierre + 8 briques (Thomas, carte du 2026-12-24 10 h 00) : les briques servent au chapitre 5
  if (b.id === "maisons") return [{ or: 10, bois: 5 }, { or: 10, bois: 5 }, { or: 10, bois: 5 }, { or: 30, bois: 15 }, { or: 55, pierre: 4, argile: 8 }, { or: 85, pierre: 4 }][Math.min(5, n)];
  // C203 (Thomas, 2026-12-19 10 h 34) : coûts décalés d'une ressource. Le niveau I reste en bois ; pour stocker davantage
  // d'une ressource, il faut la suivante (nourriture et bois → briques, briques → pierre, pierre → fer).
  // D261 : les armes ne paient plus de réserve : briques III en pierre, pierre II et III en briques
  if (b.id.startsWith("depot_")) {
    const DEPOTS: Record<string, Prix[]> = {
      depot_nourriture: [{ bois: 12 }, { bois: 12 }, { bois: 15, argile: 5 }, { bois: 25, pierre: 5 }],
      depot_bois: [{ bois: 12 }, { bois: 12 }, { bois: 15, argile: 5 }, { bois: 25, pierre: 5 }],
      depot_argile: [{ bois: 12 }, { bois: 12 }, { bois: 20, pierre: 5 }, { bois: 30, pierre: 8 }],
      depot_pierre: [{ bois: 12 }, { bois: 12 }, { bois: 20, argile: 6 }, { bois: 30, argile: 10 }],
      depot_fer: [{ bois: 12 }, { bois: 12 }, { bois: 20, argile: 10 }, { bois: 30, argile: 15 }], // D291 : la réserve d'armes en briques
    };
    return (DEPOTS[b.id] ?? DEPOTS.depot_nourriture)[Math.min(3, n)];
  }
  return prixNiveau(n);
}
export function prixNiveau(n: number): Prix {
  if (n <= 1) return { or: 20, bois: 15 };
  // briques, pierre et fer rares et lents (Thomas, 2026-12-17 20 h 24) : prix à l'échelle des réserves
  // C334 (Thomas, 2026-12-20 9 h 30) : matières chères à produire, prix réduits d'environ un quart
  if (n === 2) return { or: 45, bois: 25, argile: 8 };
  if (n === 3) return { or: 90, argile: 10, pierre: 5 };
  // D261 (Thomas, 2026-12-28 : le fer devient des armes) : les bâtiments ne se paient plus en armes
  if (n === 4) return { or: 140, pierre: 10, argile: 5 };
  return { or: 200, pierre: 15, argile: 10 };
}
/** Production par mois d'un bâtiment de niveau n. */
// scierie : 4 de bois par niveau au lieu de 6 (Thomas, 2026-12-17 : « réduis la production de bois d'une scierie »)
export const productionNiveau = (b: Batiment | { produit: Stock | null; id?: string }, n: number): number =>
  b.produit === "population" ? 10 * n : b.produit === "or" ? 5 : ("id" in b && b.id === "elevage" ? PROD_ELEVAGE : PROD_PAR_NIVEAU[b.produit ?? ""] ?? 6) * n;
/**
 * D273 (Thomas, 2026-12-29 : « baisser la production de viande par élevage pour la rendre moins compétitive, vu qu'elle
 * produit toute l'année. Il faut la mettre à 4. voire 3. ») : nourriture par niveau d'Élevage (Champs : 6, mais rien en hiver).
 */
export const PROD_ELEVAGE = 4;
// briques, pierre, fer : bien plus lents et en plus petite quantité (Thomas, 2026-12-17 20 h 24)
const PROD_PAR_NIVEAU: Record<string, number> = { nourriture: 6, bois: 4, argile: 3, pierre: 2, fer: 1 };
/**
 * Stocks (v0.0.14, Thomas : « introduis la notion de stock ») : chaque ressource a une capacité ; ce qui dépasse est
 * perdu. Capacité = 100, plus 50 par niveau de bâtiment qui la produit (exemple). L'or et la population n'en ont pas.
 */
// stockage de base : 25, et les bâtiments de production n'ajoutent plus de place : il faut bâtir des réserves
// (Thomas, 2026-12-17 20 h 18 : « on va même mettre un stockage de 25, il faut obliger à construire du stockage »)
// puis par ressource (Thomas, 2026-12-17 20 h 24 : « 30, 30 et 20 », « 10 pour la pierre et 5 pour le fer »)
export const CAPACITE_BASE: Record<string, number> = { nourriture: 30, bois: 30, argile: 20, pierre: 10, fer: 5 };
export const CAPACITE_PAR_NIVEAU = 0;
/**
 * Stockage (Thomas, 2026-12-16 : « Ajouter du stockage. Au clic, ça ouvre une deuxième rangée de bâtiments (deuxième
 * cercle), caisse, avec un type de dépôt par ressource ») : un dépôt par ressource à la citadelle, niveaux I à III,
 * chacun ajoute de la place (exemple : +100 par niveau). Les champs de blé ne produisent rien en hiver.
 */
// chaque niveau de réserve : +25 (proposé à Thomas, qui hésitait entre 20 et 25)
// chaque niveau de réserve ajoute autant que la place de départ, sauf vivres et bois : +25
export const CAPACITE_PAR_DEPOT: Record<string, number> = { nourriture: 25, bois: 25, argile: 20, pierre: 10, fer: 5 };
export const DEPOTS: Record<string, Batiment> = {
  nourriture: { id: "depot_nourriture", nom: "Réserve de nourriture", picto: "nourriture", produit: null, niveaux: 3, detail: "Place pour la nourriture" },
  bois: { id: "depot_bois", nom: "Réserve de bois", picto: "bois", produit: null, niveaux: 3, detail: "Place pour le bois" },
  argile: { id: "depot_argile", nom: "Réserve de briques", picto: "argile", produit: null, niveaux: 3, detail: "Place pour les briques" },
  pierre: { id: "depot_pierre", nom: "Réserve de pierre", picto: "pierre", produit: null, niveaux: 3, detail: "Place pour la pierre" },
  fer: { id: "depot_fer", nom: "Réserve d'armes", picto: "fer", produit: null, niveaux: 3, detail: "Place pour les armes" },
};
/** Consommation par mois (exemple) : la population mange, les maisons et la citadelle se chauffent au bois. */
export const MANGE_PAR_HABITANT = 0.25;
/** Entretien d'une escouade par mois, selon le rang (I, II, III) de la recherche Militaire (Thomas, 2026-12-17 20 h 33). */
// C256 (Thomas, 2026-12-19 14 h 13) : 4 or et 4 nourriture par mois pour la Milice ; les rangs suivants gardent l'écart
// C269 (Thomas, 2026-12-19 16 h 04) : l'entretien coûtait trop cher, la Milice repasse à 2 or (la nourriture reste à 4)
export const ENTRETIEN_ESCOUADE: Prix[] = [{ or: 2, nourriture: 4 }, { or: 6, nourriture: 5 }, { or: 9, nourriture: 6 }];
/**
 * D262 (Thomas, 2026-12-28 18 h 30 : « Augmente la conso dehors. ») : nourriture de plus, chaque mois et toute l'année,
 * par escouade hors de nos frontières (s'ajoute à celle de l'hiver).
 */
export const DEHORS_ESCOUADE = { nourriture: 1 };
// chauffage divisé par deux (Thomas, 2026-12-18) : sinon la première scierie ne suffit qu'à chauffer
export const BOIS_PAR_MAISON = 1;
/** Logement (Thomas, 2026-12-18 13 h 46) : 10 habitants par niveau de Maisons ; le camp de départ = Maisons I. */
export const LOGEMENT_BASE = 0;
export const LOGEMENT_PAR_MAISON = 10;
/**
 * Arrivées : +2 habitants par mois jusqu'à la place libre (Thomas, 2026-12-19 : « 3 à 5, c'est trop, peut-être 1 ou 2 ») :
 * une maison neuve se remplit en cinq mois, et la population bute sur chaque âge (projection de la fiche d'équilibrage).
 */
export const ARRIVEES_PAR_MOIS = 2;
/**
 * D41 (Thomas, 2026-12-23 21 h 22 : « les habitants doivent arriver qu'on ait de la place ou pas. Il faut donc la ralentir »,
 * « Scénario 1 on doit pas être embêté ») : hors mission 1, les nouveaux venus arrivent même sans place libre, plus lentement
 * (ARRIVEES_SANS_PLACE par mois, aucun en hiver). Ceux qui n'ont pas de toit dorment dehors (pas d'impôt, Peur, froid en hiver).
 * En mission 1, on garde l'ancienne règle : personne n'arrive sans place libre.
 */
export const ARRIVEES_SANS_PLACE = 1;
export const ARRIVEES_HIVER_SANS_PLACE = 0;
export const MISSIONS_PLAFONNEES = [1];
/**
 * C459 (Thomas, 2026-12-21, carte de 15 h 02) : la croissance naturelle dépend de l'état du royaume. Aucune arrivée le mois
 * qui suit une famine ni en Terreur ; en Terreur, des familles partent chaque mois ; greniers pleins = une arrivée de plus.
 */
export const CROISSANCE = { terreur: 70, departsTerreur: 1, greniersPleins: 0.9, arriveeGreniers: 1 };
/** Population au départ : le camp (Maisons I) loge 10 habitants. */
export const POPULATION_DEPART = 10;
export const BOIS_CITADELLE = 2;
/** Ressources qui ont un stock (pas l'or ni la population). */
export const RESSOURCES: Stock[] = ["nourriture", "bois", "argile", "pierre", "fer"];

/**
 * Prospection depuis la citadelle (Thomas, 2026-12-16, remplace la version qui montrait les cases) : on envoie des gens
 * chercher une ressource sans avoir de lieu de production. Ça dépanne. Chiffres d'exemple.
 */
export const EXPEDITION: Record<string, { or: number; gain: number; jours: number }> = {
  // prix divisés par trois environ (Thomas, 2026-12-17 : « ne doit pas coûter aussi cher »)
  // gain de départ petit, 12 (Thomas, 2026-12-17 20 h 14 : « c'est excessif, on démarre à 10 ou 12 ») ; il grandit avec l'âge
  // C368 (Thomas, 2026-12-20 15 h 32) : gains plus faibles et tirés au hasard entre la moitié et le maximum affiché
  nourriture: { or: 12, gain: 8, jours: 10 },
  bois: { or: 12, gain: 8, jours: 10 },
  argile: { or: 15, gain: 6, jours: 12 },
  pierre: { or: 18, gain: 5, jours: 14 },
  // C447 (Thomas, 2026-12-21 10 h 40) : le fer est rare hors de la Mine, 1 à 2 fer pour 30 or
  fer: { or: 30, gain: 2, jours: 16 },
};
/** Maximum d'une expédition selon l'âge : +25 % par âge passé depuis que la ressource est ouverte. */
export function gainExpedition(k: string, age: number): number {
  const X = EXPEDITION[k];
  const depuis = Math.max(0, age - (CASES_DE[k]?.age ?? 1));
  return Math.round(X.gain * (1 + 0.25 * depuis));
}
/** Plus petit gain d'une expédition : jamais sous la moitié du maximum (Thomas, C368). */
export function gainExpeditionMin(max: number): number {
  return Math.max(1, Math.ceil(max / 2));
}
/** Ce qu'on cherche : une ressource du bandeau, et les cases qui la donnent (Thomas : « on cherche de la nourriture ou du bois »). */
export const CASES_DE: Record<string, { cases: string[]; age: number }> = {
  nourriture: { cases: ["nourriture", "elevage", "peche"], age: 1 },
  bois: { cases: ["bois"], age: 1 },
  argile: { cases: ["argile"], age: 2 },
  pierre: { cases: ["pierre"], age: 3 },
  fer: { cases: ["fer"], age: 4 },
};

/**
 * Impôts (Thomas, 2026-12-17 : curseur à 3 crans) : plus d'or chaque mois, mais l'Aristocratie et la Peur montent
 * avec le cran. Chiffres d'exemple. L'or de base vient de la population (1 pour 5 habitants).
 */
/** Impôt exceptionnel, levé d'un coup (Thomas, 2026-12-17 16 h 57 : « dans prospecter ajoute l'impôt en mode oneshot »). */
// chaque levée fait aussi monter l'Aristocratie de plus en plus et baisse le revenu d'impôt de chaque mois, pour de bon
// (Thomas, 2026-12-17 18 h 38 : « à chaque fois qu'on utilise l'impôt exceptionnel, ça augmente l'influence et ça baisse
// le revenu ») : +2 d'Aristocratie de plus à chaque fois, −10 % de revenu d'impôt par levée (au plus −50 %).
export const IMPOT_EXCEPTIONNEL = { orParHabitant: 0.6, aristocrates: 4, aristocratesEnPlus: 2, peur: 4, attente: 30, baisseRevenu: 0.2, baisseMax: 0.8 };
// chaque levée rapporte moins à la suivante (−20 %, jusqu'à −80 %) : l'impôt du mois n'est pas touché (Thomas, 2026-12-17 19 h)
export const IMPOTS = [
  { nom: "Léger", or: 1, aristocrates: 0, peur: 0 },
  { nom: "Normal", or: 2, aristocrates: 1, peur: 1 },
  { nom: "Lourd", or: 3, aristocrates: 2.5, peur: 2.5 },
];

/** D200 : picto de ressource de chaque bâtiment de production (images « abimee_… » et « ruine_… »). */
export const PICTO_SOURCE: Record<string, string> = { champs: "nourriture", elevage: "elevage", pecheurs: "peche", scierie: "bois", briqueterie: "briques", carriere: "pierre", mine: "fer" };
