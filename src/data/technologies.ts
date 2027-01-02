/**
 * Arbre technologique (chiffres d'EXEMPLE, à régler avec Thomas).
 * v0.0.22 (Thomas, 2026-12-16 soir) : une ligne par production, qui progresse avec les âges (« à l'âge 1, bûcheronnage 1.
 * À l'âge 3, bûcheronnage 2. À l'âge 5, bûcheronnage 3 »). Un niveau débloqué dans l'arbre se construit ensuite sur
 * la carte, pas avant. Nourriture : champ de blé, puis moulin, élevage et pêche qui en dépendent ; bûcheron, puis
 * argilière qui en dépend. Nourriture et bois ne coûtent que de l'or (Thomas). Passage d'âge : la ressource de l'âge précédent et de l'or, de plus en plus.
 */
import type { Prix, Stock } from "./batiments";

export type Onglet = "societe" | "economie" | "militaire";
export const ONGLETS: Onglet[] = ["societe", "economie", "militaire"];
export const ONGLET_NOM: Record<Onglet, string> = { societe: "Société", economie: "Économie", militaire: "Militaire" };
export const AGE_NOM = ["", "Âge I", "Âge II", "Âge III", "Âge IV", "Âge V"];

/** Une ligne de l'arbre : une production (ou une recherche) qui monte de niveau avec les âges. */
export interface Ligne {
  id: string;
  nom: string;
  picto: string;
  onglet: Onglet;
  groupe: string;
  /** Ligne dont elle dépend (son niveau I demande le niveau I du parent). */
  parent?: string;
  /** Picto propre à chaque niveau (sinon celui de la ligne). */
  pictos?: string[];
  /** Nom propre à chaque niveau (sinon « nom » + chiffre romain). */
  noms?: string[];
  /** Âge de chaque niveau (I, II, III). */
  ages: number[];
  /** Ce que chaque niveau apporte. */
  effets: string[];
  /** Ligne montrée seulement dans les chapitres du mal des ardents (campagne 2). */
  maladie?: boolean;
  /** Ressource payée en plus de l'or à partir du niveau II. */
  matiere?: Stock;
}

export interface Techno {
  id: string;
  nom: string;
  desc: string;
  age: number;
  onglet: Onglet;
  picto: string;
  requis: string[];
  prix: Prix;
  ligne: string;
  niveau: number;
}

export const LIGNES: Ligne[] = [
  // Société : les passages d'âge
  { id: "age", nom: "Âges de la colonie", picto: "t_age1", pictos: ["t_age1", "t_age2", "t_age3", "t_age4", "t_age5"], onglet: "societe", groupe: "Société", ages: [1, 2, 3, 4, 5], effets: ["La colonie est fondée autour de sa citadelle.", "La colonie devient un bourg.", "Le bourg devient une ville.", "La ville devient une cité.", "La cité devient la capitale."] },
  // Thomas, 2026-12-19 16 h 35 : « à partir de l'âge 3, créer un artisan supplémentaire pour avoir 2 chantiers en même
  // temps ». Habitat, stockage et enceintes restent hors de l'arbre (16 h 42 : « ce sont les mêmes bâtiments, multipliés,
  // il n'y a pas de logique technologique ») : ils attendent seulement leur âge.
  // D283 (Thomas, 2026-12-29 15 h 13, « Ok ») : à l'âge IV, les Maîtres artisans relèvent seuls les régions en ruine, à moitié prix
  { id: "artisans", nom: "Artisans", picto: "artisan", pictos: ["artisan", "maitres_artisans"], onglet: "societe", groupe: "Chantiers", noms: ["Deuxième artisan", "Maîtres artisans"], ages: [3, 4], effets: ["Deux chantiers en même temps à la citadelle.", "Vos artisans réparent seuls les régions en ruine, à moitié prix."] },
  // Pisteurs (Thomas, 2026-12-22 10 h 47 : « Ok pour une lanterne ») : deux explorations en même temps
  { id: "pisteurs", nom: "Pisteurs", picto: "pisteur", onglet: "societe", groupe: "Chantiers", noms: ["Deuxième pisteur"], ages: [3], effets: ["Deux explorations à la fois."] },
  // D75 (Thomas, 2026-12-24 16 h 33 : « ajoute une recherche en lien avec l'urbanisme qui permet d'augmenter la taille des
  // maisons », aux âges II et IV) : chaque niveau de Maisons loge davantage d'habitants
  { id: "urbanisme", nom: "Urbanisme", picto: "maison", onglet: "societe", groupe: "Chantiers", ages: [2, 4], effets: ["Chaque niveau de Maisons loge 3 habitants de plus.", "Chaque niveau de Maisons loge 6 habitants de plus."] },
  // Économie : nourriture
  { id: "champs", nom: "Champs de blé", picto: "t_champs", onglet: "economie", groupe: "Nourriture", ages: [1, 3, 5], effets: ["Champs I sur les prés.", "Tous vos champs passent au niveau II.", "Tous vos champs passent au niveau III."] },
  { id: "moulin", nom: "Moulin", picto: "t_moulin", onglet: "economie", groupe: "Nourriture", parent: "champs", ages: [2, 4], effets: ["+1 nourriture par mois et par champ.", "+2 nourriture par mois et par champ."] },
  { id: "elevage", nom: "Élevage", picto: "t_elevage", onglet: "economie", groupe: "Nourriture", ages: [2, 3, 5], effets: ["Élevage I sur les pâturages.", "Tous vos élevages passent au niveau II.", "Tous vos élevages passent au niveau III."] },
  { id: "peche", nom: "Pêche", picto: "t_peche", onglet: "economie", groupe: "Nourriture", ages: [2, 4, 5], effets: ["Pêcheurs I sur les lacs.", "Tous vos pêcheurs passent au niveau II.", "Tous vos pêcheurs passent au niveau III."] },
  // Campagne 2 (D302, Thomas, 2026-12-30 : « L'herboristerie doit apparaître dans l'arbre technologique »)
  { id: "herboristerie", nom: "Herboristerie", noms: ["Herboristerie"], picto: "herboristerie", onglet: "economie", groupe: "Santé", ages: [2], effets: ["Herboristerie : bâtie sur une lande à mandragore, elle prépare des remèdes."], maladie: true },
  // Économie : matériaux
  { id: "bucheron", nom: "Bûcheronnage", picto: "t_bucheron", onglet: "economie", groupe: "Matériaux", ages: [1, 3, 5], effets: ["Scierie I dans les bois.", "Toutes vos scieries passent au niveau II.", "Toutes vos scieries passent au niveau III."] },
  { id: "argiliere", nom: "Argilière", picto: "t_argiliere", onglet: "economie", groupe: "Matériaux", ages: [2, 3, 5], effets: ["Briqueterie I sur l'argile.", "Toutes vos briqueteries passent au niveau II.", "Toutes vos briqueteries passent au niveau III."], matiere: "argile" },
  // C538 (Thomas, 2026-12-21 22 h 26) : carte de Thomas « Mine » : Taille de pierre à un seul niveau ; Mine I à l'âge IV, II à l'âge V, plus de III
  { id: "taille", nom: "Taille de pierre", picto: "t_taille", onglet: "economie", groupe: "Matériaux", ages: [3], effets: ["Carrière I sur les plateaux."], matiere: "pierre" },
  { id: "mine", nom: "Forge", picto: "t_mine", onglet: "economie", groupe: "Matériaux", ages: [4, 5], effets: ["Forge I sur les gisements de fer.", "Forge II."], matiere: "fer" },
  // Militaire : troupes, armes, lumière, fortifications
  { id: "troupes", nom: "Troupes", picto: "epees", onglet: "militaire", groupe: "Escouades", pictos: ["milice", "soldats", "chevaliers"], noms: ["Milice", "Soldats", "Chevaliers"], ages: [1, 3, 5], effets: ["La Milice : une escouade à fourches coûte 4 habitants.", "Les Soldats : 10 hommes, lances et boucliers.", "Les Chevaliers : 15 hommes, piques et écus."], matiere: "bois" },
  { id: "armes", nom: "Armement", picto: "fer", onglet: "militaire", groupe: "Escouades", parent: "troupes", pictos: ["armes1", "armes2", "armes3"], ages: [2, 4, 5], effets: ["Fers de lance : vos escouades frappent plus fort.", "Épées : vos escouades frappent encore plus fort.", "Acier trempé : vos escouades frappent bien plus fort."], matiere: "fer" }, // C537 (Thomas, 2026-12-21 22 h 25) : Épées décalées à l'âge IV, le fer n'arrive qu'avec la Mine
  // C471 (Thomas, 2026-12-21 15 h 54, à l'essai) : plus de barque au départ ; elle revient à l'âge V
  { id: "barques", nom: "Barques", picto: "barques", onglet: "militaire", groupe: "Escouades", parent: "troupes", ages: [5], effets: ["Barques : vos escouades traversent les fleuves et les lacs, et l'on explore ou revendique de l'autre côté de l'eau."], matiere: "bois" },
  // C271 (Thomas, 2026-12-19 16 h 10) : défenses = Brasero puis Tour de guet (plus de torches) ; palissade et rempart mis de côté
  { id: "lumiere", nom: "Défenses", picto: "tour", onglet: "militaire", groupe: "Contre la nuit", pictos: ["braseros", "tour"], noms: ["Brasero", "Tour de guet"], ages: [1, 3], effets: ["Brasero : posé sur une région, il fait baisser la Peur, une seule fois.", "Tour de guet : on voit venir l'ennemi à deux régions au lieu d'une."], matiere: "bois" },
  // palissade et rempart retirés (C271, Thomas 2026-12-19 16 h 10 : trop compliqués à montrer sur la carte pour l'instant)
];

/**
 * D283 (fil EQUILIBRAGE, accord de Thomas le 2026-12-29) : recherche Maîtres artisans (âge IV) et réparation qu'elle lance
 * d'elle-même sur une région en ruine : `part` du prix de la réparation, en `joursReparation` jours, sans le constructeur.
 */
export const MAITRES_ARTISANS = { prix: { or: 60, argile: 20 } as Prix, jours: 45, part: 0.5, joursReparation: 30 };

/** Ressource propre à chaque âge, payée pour passer à l'âge suivant (Thomas, 2026-12-16 soir). */
const RESSOURCE_AGE: Record<number, Stock> = { 1: "bois", 2: "argile", 3: "pierre", 4: "fer" };

/**
 * D461 / D467 (Thomas, carte du 2027-01-01 18 h 51 : « Oui, on le code ») : une recherche de niveau II ou III améliore
 * d'un coup tous les bâtiments de sa ligne, sans rebâtir région par région. Ligne de l'arbre → bâtiment.
 */
export const LIGNES_ENTIERES: Record<string, string> = { champs: "champs", elevage: "elevage", peche: "pecheurs", bucheron: "scierie", argiliere: "briqueterie" };
/** Prix : un peu d'or, et surtout des briques selon le nombre de bâtiments (le trop-plein de briques, D467). */
export const PRIX_LIGNE_ENTIERE = { or: { 2: 10, 3: 20 } as Record<number, number>, briquesParBatiment: 4, briquesMin: 8, briquesMax: 20 };

/** Prix d'une recherche de ligne entière, pour `nb` bâtiments de la ligne. */
export function prixLigneEntiere(niveau: number, nb: number): Prix {
  const p = PRIX_LIGNE_ENTIERE;
  return { or: p.or[niveau] ?? p.or[3], argile: Math.min(p.briquesMax, Math.max(p.briquesMin, p.briquesParBatiment * nb)) };
}

function prixDe(l: Ligne, n: number, age: number): Prix {
  if (l.id === "age") {
    if (n === 1) return {};
    // passer à l'âge N : la ressource de l'âge N-1 et de l'or, en crescendo
    // coûts divisés par deux (Thomas, 2026-12-17), puis à la taille des réserves (fiche rythme, 2026-12-18 : avant,
    // l'âge IV demandait 50 pierre pour 40 de place au plus, et l'âge V 60 fer pour 20)
    // Prix de l'Âge IV (Thomas, 2026-12-27 18 h 30 : « ok pour les prix d'age », fil EQUILIBRAGE) : remplace 70 or + 10 pierres
    if (age === 4) return { or: 40, bois: 30, argile: 15, pierre: 10 };
    // D465 (Thomas, 2027-01-01 : « Je veux qu'on puisse atteindre lage 5 ») : remplace 110 or + 5 armes
    if (age === 5) return { or: 90, pierre: 15, fer: 3 };
    return { or: [0, 0, 15, 40, 70, 110][age], [RESSOURCE_AGE[age - 1]]: [0, 0, 15, 10, 10, 5][age] }; // C355 (Thomas, 2026-12-20 10 h 32) : Âge III = 10 briques, IV = 10 pierre, V = 5 fer, un peu moins d'or // C334 : Âge III = 50 or + 15 briques, Âge IV = 90 or + 15 pierre
  }
  // C273 (Thomas, 2026-12-19) : la recherche Élevage I coûte 10 or
  if (l.id === "elevage" && n === 1) return { or: 10 };
  // C317 (Thomas, 2026-12-19 19 h 48) : Pêche I = 5 or
  if (l.id === "peche" && n === 1) return { or: 5 };
  // C345 (Thomas, 2026-12-20 10 h 06) : Moulin I = 15 or
  if (l.id === "moulin" && n === 1) return { or: 15 };
  // C451 (Thomas, 2026-12-21 10 h 47) : Briqueterie I = 20 or
  if (l.id === "argiliere" && n === 1) return { or: 20 };
  // audit D42 (Thomas, carte « Oui, tout avec tes conseils », 2026-12-24) : la Carrière du chapitre 4 faisait attendre
  // 5 à 6 minutes ; Taille de pierre I = 20 or, comme Briqueterie I
  if (l.id === "taille" && n === 1) return { or: 20 };
  // D444 (Thomas, carte du 2027-01-01, 17 h 26 : « Oui, les deux ») : Forge I = 20 or au lieu de 55, partout dans le jeu
  if (l.id === "mine" && n === 1) return { or: 20 };
  if (l.id === "herboristerie") return { or: 10 };
  if (l.id === "artisans" && n === 2) return { ...MAITRES_ARTISANS.prix };
  // D378 (Thomas, 2026-12-31) : Deuxième artisan à 30 or + 10 briques, Deuxième pisteur à 20 or (avant : 40 or chacun)
  if (l.id === "artisans" && n === 1) return { or: 30, argile: 10 };
  if (l.id === "pisteurs") return { or: 20 };
  // D415 (Thomas, 2026-12-31 15 h 37, « Ok ») : les maisons plus grandes de l'âge IV se paient en briques
  if (l.id === "urbanisme" && n === 2) return { or: 40, argile: 20 };
  // D461 / D467 : les niveaux II et III des bâtiments de production améliorent toute la ligne d'un coup
  if (n > 1 && l.id in LIGNES_ENTIERES) return prixLigneEntiere(n, 0);
  const p: Prix = { or: 10 + 15 * (age - 1) };
  // matériaux rares : prix réduits à l'échelle des réserves (Thomas, 2026-12-17 20 h 24)
  // C568 (Thomas, 2026-12-22 11 h 24) : la Tour de guet (Défenses II, âge III) se paie en briques, pas en bois
  const mat = l.id === "lumiere" && n === 2 ? "argile" : l.matiere;
  if (n > 1 && mat) p[mat as keyof Prix] = Math.max(2, Math.round((15 * n + 5 * age) * ({ argile: 0.4, pierre: 0.3, fer: 0.15 }[mat as string] ?? 1) * 0.75)); // C334 : × 0,75
  return p;
}

const ROMAIN = ["", "I", "II", "III", "IV", "V"];

export const TECHNOS: Techno[] = LIGNES.flatMap((l) =>
  l.ages.map((age, i) => {
    const n = i + 1;
    const requis = n > 1 ? [`${l.id}${n - 1}`] : l.parent ? [`${l.parent}1`] : [];
    return {
      id: `${l.id}${n}`,
      nom: l.id === "age" ? AGE_NOM[n] : l.noms?.[i] ?? `${l.nom} ${ROMAIN[n]}`,
      desc: l.effets[i],
      age,
      onglet: l.onglet,
      picto: l.pictos?.[i] ?? l.picto,
      requis,
      prix: prixDe(l, n, age),
      ligne: l.id,
      niveau: n,
    };
  }),
);

/** Passer à l'âge N demande de posséder ce nombre de cases (citadelle non comptée) : fiche rythme, Thomas 2026-12-18. */
// C356 (Thomas, 2026-12-20 10 h 33) : cases revendiquées pour passer l'âge : II = 4, III = 6, IV = 8, V = 10
export const CASES_AGE: Record<number, number> = { 2: 4, 3: 6, 4: 8, 5: 10 };

/**
 * Recherches des premiers âges bien plus rapides (Thomas, 2026-12-19 : « les recherches de l'âge II doivent être beaucoup
 * plus rapides ») : leur durée est divisée par ce nombre, passage à l'âge II compris.
 */
export const RECHERCHE_RAPIDE = { jusquAge: 2, diviseur: 3 };

/** Ce qu'on possède dès le départ. */
export const ACQUIS_DEPART = ["age1", "champs1", "bucheron1", "troupes1"];

/** Ligne de l'arbre qui débloque chaque bâtiment de case. */
export const LIGNE_BATIMENT: Record<string, string> = { champs: "champs", elevage: "elevage", pecheurs: "peche", scierie: "bucheron", briqueterie: "argiliere", carriere: "taille", mine: "mine" };

/** Niveau atteint dans une ligne. */
export function niveauLigne(acquis: Set<string>, ligne: string): number {
  let n = 0;
  while (acquis.has(`${ligne}${n + 1}`)) n++;
  return n;
}

/**
 * Ce que chaque âge rend accessible, montré en pictos sous l'âge dans l'arbre (Thomas, 2026-12-17 20 h 12 : « en
 * transparence en dessous, les éléments débloqués avec leur représentation visuelle, les tuiles rendues accessibles »).
 */
export const DEBLOQUE_AGE: Record<number, { picto: string; nom: string }[]> = {
  1: [{ picto: "nourriture", nom: "Prés" }, { picto: "bois", nom: "Forêts" }],
  2: [{ picto: "argile", nom: "Argile" }, { picto: "epees", nom: "1re escouade" }],
  3: [{ picto: "pierre", nom: "Pierre" }, { picto: "epees", nom: "2e escouade" }],
  4: [{ picto: "fer", nom: "Armes" }],
  5: [{ picto: "epees", nom: "3e escouade" }],
};

/** L'âge d'après, à chercher ; rien une fois le dernier âge atteint. */
export function prochainAge(acquis: ReadonlySet<string>): Techno | undefined {
  const age = Math.max(1, niveauLigne(acquis as Set<string>, "age"));
  return TECHNOS.find((x) => x.ligne === "age" && !acquis.has(x.id) && x.age === age + 1);
}
