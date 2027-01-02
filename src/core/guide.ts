/**
 * Ce qui s'anime pour l'objectif en cours (Thomas, 2026-12-23 : « on a les mauvais widgets qui sont animés, les mauvais
 * éléments »). Tout se déduit de la mesure de l'objectif et de l'état de la partie : le prochain geste utile, et rien
 * d'autre. Plus de liste écrite à la main par objectif (« widgets » des scénarios) : elle se trompait dès qu'une recherche
 * manquait, qu'une escouade existait déjà ou qu'un nom de cible n'existait pas dans le jeu.
 * Code pur : le jeu passe ce qu'il sait, les tests aussi. Contrôle dans les deux sens : tests/guide.test.ts et les règles
 * « rien_anime » / « anime_hors_sujet » du robot (scripts/robot/regles.ts).
 */
import { BATIMENT_RESSOURCE, LOGEMENT_PAR_MAISON } from "../data/batiments";
import { LIGNE_BATIMENT, TECHNOS, type Techno } from "../data/technologies";

export interface MesureGuide {
  type?: string; id?: string; niveau?: number; but?: number; region?: number; ressource?: string;
  ressources?: Record<string, number>; attaque?: string; seuil?: number; par_region?: number; relier?: number;
  /** Villages à soigner (campagne 2), lieux à revendiquer (« possede_tous ») ou régions infestées (« purifier »). */
  regions?: number[];
  /** D326 : plusieurs bandes à battre l'une après l'autre ; `attaque` est la première. */
  attaques?: string[];
  /** D441 : camp de brigands visé, par son nom. */
  camp?: string;
  /** Campagne 2 : régions d'où partent les familles enfuies ; d'où partent les voleurs de racine, et par où ils sortent. */
  departs?: number[]; sorties?: number[]; /** Départ de la famille que des squelettes poursuivent. */ poursuivie?: number;
  /** Campagne 2, « tenir_ponts » : région où poster l'escouade, région où les malades attendent. */
  ponts?: { region: number; dehors: number }[];
  /** « visions » : d'où elles partent (un départ par groupe) et d'où sortent les vraies bandes ; « marche » : départ et but. */
  visions?: { region: number; vers: number }[][]; vraies?: number[][]; depart?: number; vers?: number;
  /** « feux » : un côté par nombre de feux ; « premier_malade » : les témoins, et où il peut se cacher. */
  /** « routes_mal » : d'où part le mal. */ entrees?: number[];
  cotes?: number[]; temoins?: number[]; cachettes?: { region: number; indices: string[] }[];
  /** D441 : « piege » : région où attendre la bande. */
  depuis?: number;
  /** D432 : « au_choix » : les voies possibles, une seule suffit. */
  voies?: { texte: string; mesure: MesureGuide }[];
}

/** « attaque_detruite » à plusieurs bandes : la mesure vise la première qui n'est pas encore battue. */
export function viserBande<T extends MesureGuide>(m: T | undefined, battue: (attaque: string) => boolean): T | undefined {
  if (!m?.attaques) return m;
  return { ...m, attaque: m.attaques.find((a) => !battue(a)) ?? m.attaques[m.attaques.length - 1] };
}

/** Ce que le jeu sait de la partie. */
export interface EtatGuide {
  citadelle: number;
  cases: { id: number; ressource?: string | null; biome: string }[];
  possede(id: number): boolean;
  cachee(id: number): boolean;
  /** Le joueur peut l'explorer / la revendiquer maintenant. */
  explorable(id: number): boolean;
  prenable(id: number): boolean;
  /** Case fermée pour la mission. */
  fermee(id: number): boolean;
  /** Cases d'où l'on entre sur celle-ci. */
  acces(id: number): number[];
  /** Porte un bâtiment, ou un chantier en cours. */
  occupee(id: number): boolean;
  /** Bâtiments de ce type sur la carte, chantiers compris (« brasero » aussi). */
  batis(id: string): number;
  brasero(id: number): boolean;
  /** Bâtiment de la citadelle : niveau, chantier en cours, âge que demande le niveau suivant. */
  base(id: string): number;
  enChantier(id: string): boolean;
  ageBase(id: string): number;
  age: number;
  acquis(techno: string): boolean;
  /** Recherche lancée ou en file. */
  prevue(techno: string): boolean;
  /** Assez de cases pour passer cet âge. */
  assezDeCases(age: number): boolean;
  stock(r: string): number;
  escouades: { id: number; tuile: number; enMarche: boolean }[];
  escouadesPrevues: number;
  escouadesMax: number;
  /** Escouade que le joueur a sélectionnée. */
  choisie: number | null;
  /** Case de la bande de cette attaque, ou de toutes les bandes, si le joueur peut les voir. */
  bande(attaque: string): number | undefined;
  /** Lieu nommé d'où sort cette attaque (parties libres) : le texte le cite, on peut donc y mener le joueur avant de voir la bande. */
  lieuAttaque?(attaque: string): number | undefined;
  bandes: number[];
  /** D425 : régions où un camp de brigands est debout. */
  camps?: number[];
  /** Campagne 2 : où sont (ou vont) les familles enfuies et les voleurs de racine. */
  familles?: number[];
  /** La nuit des morts : absente tant qu'elle n'est pas venue, sinon où sont ses bandes. */
  nuitMorts?: number[];
  voleurs?: number[];
  /** Les deux ponts à tenir : ceux que personne ne garde. */
  pontsVides?: number[];
  /** Toutes les bandes que voient les guetteurs, vraies ou non : le guide ne dit pas lesquelles. */
  apparitions?: number[];
  /** La marche des malades : où poster les soldats pour qu'elle avance vers son but. */
  pousser?: number[];
  /** Les témoins pas encore entendus (ou, bien plus tard, la cachette). */
  temoins?: number[];
  /** « sacrifice » : régions que le joueur peut rendre à la lande, puis celle qu'il a rendue. */
  tetesMal?: number[]; aRendre?: number[]; rendue?: number;
  /** « partage » : hameaux à visiter ; « camp_nuit » : où dorment les charrettes, et les bandes qui viennent. */
  /** « deplacer » : régions où installer le village, puis celle à garder ; « cloche » : où écouter. */
  places?: number[]; aGarder?: number; aEcouter?: number[];
  /** « lepreux » : régions malades où envoyer un groupe, régions méfiantes à garder ; « foule » : où se placer devant elle. */
  aSoigner?: number[]; aAccompagner?: number[]; aBarrer?: number[];
  hameaux?: number[]; camp?: { region?: number; bandes: number[] };
  /** Les trois côtés d'où viennent les squelettes de Corvaux. */
  cotes?: number[];
  /** D441 : région de ce camp, tant qu'il est debout. */
  regionCamp?: (id: string) => number | undefined;
  /** D432 : régions de la charrette escortée et de la suivante ; `seule` : l'escouade n'est pas avec elle ; `bande` : région à libérer. */
  escorte?: { ici: number; devant: number; seule: boolean; bande?: number };
  /** L'attaque sort à la lune de sang. */
  attaqueDeLune(attaque: string): boolean;
  /** Case en feu ou perdue à reprendre. */
  incendie?: number;
  /** Case à reprendre sur la route coupée. */
  maillon?: number;
  /** Le mal des ardents (campagne 2, D233). */
  mal?: {
    infectees: number[]; rechutees: number[];
    /** La maison de soins (chapitres 4 et 5) : à bâtir, en chantier, abîmée, debout. */
    maison?: string;
    /** À vous, ou voisine de vos terres : la région se soigne. */
    aPortee(id: number): boolean;
    /** Assez de remèdes pour elle. */
    assez(id: number): boolean;
    soignee(id: number): boolean;
    /** Landes qui ont encore des fruits ; `prete` : une Herboristerie peut s'y bâtir. */
    landes: { id: number; cueillette: boolean; prete: boolean }[];
  };
  /** D263 : région purifiée depuis le début de la partie (objectif « purifier »). */
  purifiee?(id: number): boolean;
  /** D263 : ses gardiens sont relevés ou sa jauge avance, il n'y a plus qu'à attendre. */
  enPurification?(id: number): boolean;
  eclaireurEnRoute: boolean;
  taxePrete: boolean;
}

export interface Guide {
  /** Éléments de l'écran (noms de SELECTEURS, src/ui/cibles.ts). */
  ui: string[];
  /** Boutons à suivre dans les fenêtres ouvertes (arbre, roue). */
  chemin: string[];
  /** Cases de la carte. */
  cases: number[];
  /** Case lointaine à montrer d'un chevron quand l'objectif n'en nomme pas une. */
  fleche?: number;
}

/** Objectifs d'avant le champ « mesure » : leur mesure est écrite dans src/data/objectifs.ts. */
export const MESURE_ID: Record<string, MesureGuide> = {
  explore2: { type: "explorations" }, explore3: { type: "explorations" },
  champs1: { type: "construit", id: "champs", but: 1 }, scierie: { type: "construit", id: "scierie", but: 1 },
  briqueterie: { type: "construit", id: "briqueterie", but: 1 },
  stock30: { type: "stock", ressources: { nourriture: 20, bois: 20 } },
  vivres40: { type: "stock", ressources: { nourriture: 40 } }, nourriture30: { type: "stock", ressources: { nourriture: 30 } },
  maisons1: { type: "batiment", id: "maisons", niveau: 1 }, maisons2: { type: "batiment", id: "maisons", niveau: 2 },
  depot_vivres: { type: "batiment", id: "depot_nourriture", niveau: 1 },
  escouade: { type: "escouades", but: 1 }, bande1: { type: "bandes_detruites", but: 1 },
  age2: { type: "age", but: 2 }, reg6: { type: "regions", but: 6 }, reg8: { type: "regions", but: 8 },
};

/** Mesure d'un objectif : celle de son id d'abord, comme dans chargerObjectifs. */
export function mesureDe(o: { id: string; mesure?: unknown }): MesureGuide | undefined {
  return MESURE_ID[o.id] ?? (o.mesure && typeof o.mesure === "object" ? (o.mesure as MesureGuide) : undefined);
}

const ROUE = ".rad .it:not(.sous):not(.rch)";
const sous = (pere: string, picto: string): string[] => [`${ROUE}:not(.sel)[data-picto="${pere}"]`, `.rad .it.sous[data-de="${pere}"][data-picto="${picto}"]`];
const rien = (): Guide => ({ ui: [], chemin: [], cases: [] });
const plus = (...l: Guide[]): Guide => ({
  ui: [...new Set(l.flatMap((g) => g.ui))], chemin: [...new Set(l.flatMap((g) => g.chemin))],
  cases: [...new Set(l.flatMap((g) => g.cases))], fleche: l.find((g) => g.fleche !== undefined)?.fleche,
});

/** « troupes2 », ou la ligne « troupes » et son niveau. */
export function technoDe(m: MesureGuide): Techno | undefined {
  return TECHNOS.find((t) => t.id === m.id) ?? TECHNOS.find((t) => t.ligne === m.id && t.niveau === (m.niveau ?? 1));
}

/** Bâtiment de case et la ressource qui le porte. */
export function terrainDe(batiment: string): { ressource: string; picto: string } | undefined {
  const e = Object.entries(BATIMENT_RESSOURCE).find(([, b]) => b.id === batiment);
  return e && { ressource: e[0], picto: e[1].picto };
}

/** Recherche à faire : l'arbre, son onglet, puis la recherche elle-même ; celle d'avant, ou l'âge, s'il en manque une. */
function recherche(t: Techno | undefined, e: EtatGuide): Guide {
  if (!t || e.acquis(t.id) || e.prevue(t.id)) return rien();
  const manque = t.requis.find((r) => !e.acquis(r));
  if (manque) return recherche(TECHNOS.find((x) => x.id === manque), e);
  if (t.ligne !== "age" && t.age > e.age) return passerAge(t.age, e);
  const g: Guide = {
    ui: ["arbre"], cases: [],
    chemin: [
      `.arb button[data-ong="${t.onglet}"]:not(.on)`, `.arb button.nd[data-id="${t.id}"]`,
      t.ligne === "age" ? `${ROUE}[data-picto="${t.picto}"]` : `.rad .it.rch[data-picto="${t.picto}"]`,
    ],
  };
  // passer un âge demande des cases : on montre lesquelles prendre
  return t.ligne === "age" && !e.assezDeCases(t.age) ? plus(g, etendre(e)) : g;
}

function passerAge(but: number, e: EtatGuide): Guide {
  return e.age >= but ? rien() : recherche(TECHNOS.find((t) => t.ligne === "age" && t.niveau === e.age + 1), e);
}

function etendre(e: EtatGuide): Guide {
  const l = e.cases.filter((c) => e.prenable(c.id)).map((c) => c.id);
  return { ...rien(), cases: l.length ? l : explorables(e) };
}
const explorables = (e: EtatGuide): number[] => e.cases.filter((c) => e.explorable(c.id)).map((c) => c.id);

/** Première case du chemin le plus court vers une case : à explorer, ou à revendiquer (`prendre`). */
export function premierPas(cible: number, e: EtatGuide, prendre: boolean): number | undefined {
  const biome = new Map(e.cases.map((c) => [c.id, c.biome]));
  const file = [cible], vu = new Set(file);
  while (file.length) {
    const a = file.shift()!;
    const pret = prendre ? e.prenable(a) || (e.cachee(a) && e.explorable(a)) : e.explorable(a);
    if (pret) return a;
    for (const j of e.acces(a)) {
      if (vu.has(j) || e.fermee(j) || (prendre && biome.get(j) === "landes")) continue;
      if (prendre ? e.possede(j) : !e.cachee(j)) continue;
      vu.add(j);
      file.push(j);
    }
  }
  return undefined;
}

/** Bâtir sur une case : la recherche si elle manque, puis nos cases qui conviennent, sinon la case à prendre ou à trouver. */
function batir(id: string, but: number, e: EtatGuide): Guide {
  if (e.batis(id) >= but) return rien();
  const t = terrainDe(id);
  if (!t) return rien();
  const ligne = LIGNE_BATIMENT[id];
  const tech = TECHNOS.find((x) => x.ligne === ligne && x.niveau === 1);
  if (tech && !e.acquis(tech.id)) return recherche(tech, e);
  const produit = BATIMENT_RESSOURCE[t.ressource].produit!;
  const g: Guide = { ui: [`res_${produit}`], chemin: [`${ROUE}[data-picto="${t.picto}"]`], cases: [] };
  const bonnes = e.cases.filter((c) => c.ressource === t.ressource && c.id !== e.citadelle && !e.fermee(c.id));
  const libres = bonnes.filter((c) => e.possede(c.id) && !e.occupee(c.id));
  if (libres.length) return { ...g, cases: libres.map((c) => c.id) };
  const aPrendre = bonnes.filter((c) => e.prenable(c.id));
  if (aPrendre.length) return { ...g, cases: aPrendre.map((c) => c.id) };
  // connue mais loin : un chevron sur elle, et la première case du chemin ; inconnue : l'éclaireur, ou explorer
  for (const c of bonnes) {
    if (e.cachee(c.id) || e.possede(c.id)) continue;
    const pas = premierPas(c.id, e, true);
    if (pas !== undefined) return { ...g, cases: [pas], fleche: c.id };
  }
  return { ...g, cases: explorables(e) };
}

function braseros(but: number, e: EtatGuide): Guide {
  if (e.batis("brasero") >= but) return rien();
  if (!e.acquis("lumiere1")) return recherche(TECHNOS.find((t) => t.id === "lumiere1"), e);
  const l = e.cases.filter((c) => c.id !== e.citadelle && e.possede(c.id) && !e.brasero(c.id)).map((c) => c.id);
  return l.length ? { ui: [], chemin: [`${ROUE}[data-picto="braseros"]`], cases: l } : etendre(e);
}

function recruter(but: number, e: EtatGuide): Guide {
  if (e.escouadesPrevues >= but) return rien();
  if (e.escouadesPrevues >= e.escouadesMax) return passerAge(e.age + 1, e);
  return { ui: [], chemin: sous("epees", "epees"), cases: [e.citadelle] };
}

/** Mener une escouade : la toucher, puis toucher sa destination. */
function mener(buts: number[], e: EtatGuide): Guide {
  if (!e.escouades.length) return recruter(1, e);
  if (!buts.length || e.escouades.some((x) => x.enMarche || buts.includes(x.tuile))) return rien();
  if (e.choisie !== null) return { ...rien(), cases: buts };
  return { ...rien(), cases: e.escouades.map((x) => x.tuile) };
}

/** Citadelle : un bâtiment (Maisons, réserve) à amener à un niveau. */
function batirBase(id: string, niveau: number, e: EtatGuide): Guide {
  if (e.base(id) >= niveau || e.enChantier(id)) return rien();
  if (e.ageBase(id) > e.age) return passerAge(e.ageBase(id), e);
  return { ui: [], chemin: id.startsWith("depot_") ? sous("caisse", id.slice(6)) : [`${ROUE}[data-picto="${id === "maisons" ? "maison" : id}"]`], cases: [e.citadelle] };
}

/** Recherche de l'Herboristerie, puis une Herboristerie de plus sur la lande la plus facile à atteindre (campagne 2). */
function cueillir(n: number, e: EtatGuide): Guide {
  const l = e.mal?.landes ?? [];
  if (l.filter((x) => x.cueillette).length >= Math.min(n, l.length)) return rien();
  if (!e.acquis("herboristerie1")) return recherche(TECHNOS.find((t) => t.id === "herboristerie1"), e);
  const g: Guide = { ui: [], chemin: [`${ROUE}[data-picto="herboristerie"]`], cases: [] };
  const libres = l.filter((x) => !x.cueillette), pretes = libres.filter((x) => x.prete && !e.cachee(x.id));
  if (pretes.length) return { ...g, cases: pretes.map((x) => x.id) };
  for (const x of libres) {
    if (e.bandes.includes(x.id)) return mener([x.id], e);
    const pas = premierPas(x.id, e, true);
    if (pas !== undefined) return { ...g, cases: [pas], fleche: x.id };
  }
  return g;
}
/** Régions à soigner : s'en approcher, trouver des remèdes, puis la région elle-même. */
function soigner(regions: number[], e: EtatGuide, remedes = true): Guide {
  const m = e.mal;
  if (!m || !regions.length) return rien();
  const proches = regions.filter((r) => m.aPortee(r)), prets = remedes ? proches.filter((r) => m.assez(r)) : proches;
  if (prets.length) return { ui: remedes ? ["res_remede"] : [], chemin: (remedes ? ["remede"] : ["remede", "incendie"]).map((p) => `${ROUE}[data-picto="${p}"]`), cases: prets };
  const loin = regions.find((r) => !m.aPortee(r)), pas = loin === undefined ? undefined : premierPas(loin, e, true);
  if (pas !== undefined) return { ...rien(), cases: [pas], fleche: loin };
  return plus({ ...rien(), ui: ["res_remede"] }, cueillir(1, e));
}

/** Bâtiments qui donnent une ressource. */
const PRODUIT: Record<string, string[]> = { nourriture: ["champs", "elevage", "pecheurs"], bois: ["scierie"], argile: ["briqueterie"], pierre: ["carriere"], fer: ["mine"] };

const REGLES: Record<string, (m: MesureGuide, e: EtatGuide) => Guide> = {
  explorations: (_, e) => ({ ...rien(), cases: explorables(e) }),
  lieu: (m, e) => {
    const p = m.region === undefined || !e.cachee(m.region) ? undefined : premierPas(m.region, e, false);
    return { ...rien(), cases: p === undefined ? [] : [p] };
  },
  possede: (m, e) => {
    if (m.region === undefined || e.possede(m.region)) return rien();
    // case tenue par une bande : l'escouade d'abord
    if (e.bandes.includes(m.region)) return mener([m.region], e);
    const p = premierPas(m.region, e, true);
    return { ...rien(), cases: p === undefined ? [] : [p] };
  },
  // D241 : plusieurs lieux à prendre dans l'ordre du joueur : tous ceux qui restent s'éclairent, aucun chemin n'est tracé
  possede_tous: (m, e) => {
    const reste = (m.regions ?? []).filter((r) => !e.possede(r)), tenus = reste.filter((r) => e.bandes.includes(r));
    if (reste.length && tenus.length === reste.length) return mener(tenus, e);
    return { ...rien(), cases: reste.filter((r) => !tenus.includes(r)) };
  },
  // D263 : toutes les régions infestées qui restent s'éclairent, dans l'ordre du joueur, avec l'escouade à y mener ; une
  // fois sur place, le bouton « Purifier » de la roue
  purifier: (m, e) => {
    const reste = (m.regions ?? []).filter((r) => !e.purifiee?.(r));
    if (!reste.length) return rien();
    if (!e.escouades.length) return recruter(1, e);
    const sur = reste.filter((r) => e.escouades.some((x) => !x.enMarche && x.tuile === r));
    if (sur.some((r) => e.enPurification?.(r) || e.bandes.includes(r)) || e.escouades.some((x) => x.enMarche)) return rien();
    if (sur.length) return { ui: [], chemin: [`${ROUE}[data-picto="purifier"]`], cases: sur };
    return { ...rien(), cases: e.choisie !== null ? reste : [...e.escouades.map((x) => x.tuile), ...reste] };
  },
  regions: (_, e) => etendre(e),
  // chaque région revendiquée amène des habitants ; quand les Maisons sont pleines, il faut aussi les loger
  population: (m, e) => {
    if (e.stock("population") >= (m.but ?? 1)) return rien();
    const pleines = e.stock("population") >= e.base("maisons") * LOGEMENT_PAR_MAISON;
    return plus({ ...rien(), ui: ["res_population"] }, m.par_region ? etendre(e) : rien(), pleines && e.base("maisons") < 5 ? batirBase("maisons", e.base("maisons") + 1, e) : rien());
  },
  // campagne 2 : habitants en bonne santé, remèdes, Herboristeries, régions à soigner, sort d'un village
  sains: (m, e) => plus(REGLES.population({ but: m.but }, e), soigner((e.mal?.infectees ?? []).filter((r) => e.possede(r) && e.mal!.assez(r)), e), etendre(e)),
  remedes: (_, e) => plus({ ...rien(), ui: ["res_remede"] }, cueillir(1, e)),
  cueillettes: (m, e) => cueillir(m.but ?? 1, e),
  soigner_villages: (m, e) => soigner((m.regions ?? []).filter((r) => !e.mal?.soignee(r)), e),
  soigner_rechutes: (_, e) => soigner((e.mal?.rechutees ?? []).filter((r) => e.mal!.infectees.includes(r) && !e.mal!.soignee(r)), e),
  maison_soins: (m, e) => {
    if (m.region === undefined || (e.mal?.maison ?? "rien") !== "rien") return rien();
    return e.possede(m.region) ? { ui: [], chemin: [`${ROUE}[data-picto="maison_soins"]`], cases: [m.region] } : REGLES.possede(m, e);
  },
  sort_village: (m, e) => soigner(m.region === undefined ? [] : [m.region], e, false),
  explore_ressource: (m, e) => {
    const vues = e.cases.filter((c) => c.ressource === m.ressource && !e.cachee(c.id) && !e.fermee(c.id)).map((c) => c.id);
    if (vues.length) return { ...rien(), cases: vues };
    if (e.eclaireurEnRoute) return rien();
    return { ui: [], chemin: sous("longuevue", m.ressource ?? ""), cases: [e.citadelle] };
  },
  construit: (m, e) => (m.id === "brasero" ? braseros(m.but ?? 1, e) : batir(m.id ?? "", m.but ?? 1, e)),
  batiment: (m, e) => batirBase(m.id ?? "", m.niveau ?? 1, e),
  stock: (m, e) => {
    const manque = Object.entries(m.ressources ?? (m.ressource ? { [m.ressource]: m.but ?? 1 } : {})).filter(([r, n]) => Math.floor(e.stock(r)) < n).map(([r]) => r);
    const sansSource = manque.find((r) => PRODUIT[r] && !PRODUIT[r].some((b) => e.batis(b) > 0));
    return plus({ ...rien(), ui: manque.map((r) => `res_${r}`) }, sansSource ? batir(PRODUIT[sansSource][0], 1, e) : rien());
  },
  // la réserve à surveiller, même quand elle est assez haute ; un bâtiment qui la remplit s'il n'y en a aucun
  garder: (m, e) => { const g = REGLES.stock(m, e); return g.ui.length ? g : { ...rien(), ui: [`res_${m.ressource}`] }; },
  age: (m, e) => passerAge(m.but ?? 1, e),
  recherche: (m, e) => recherche(technoDe(m), e),
  impots_leves: (_, e) => (e.taxePrete ? { ui: ["res_or"], chemin: sous("loupe", "or"), cases: [e.citadelle] } : rien()),
  factions_sous: () => ({ ...rien(), ui: ["factions"] }),
  peur_sous: (_, e) => {
    const b = braseros(Infinity, e);
    return plus({ ...rien(), ui: ["peur"] }, b.cases.length || b.ui.length ? b : { ...rien(), cases: explorables(e) });
  },
  escouades: (m, e) => recruter(m.but ?? 1, e),
  escouade_postee: (_, e) => mener(e.cases.filter((c) => c.id !== e.citadelle && e.possede(c.id) && !!c.ressource && c.ressource !== "friche" && !e.bandes.includes(c.id)).map((c) => c.id), e),
  attaque_detruite: (m, e) => {
    const b = m.attaque ? e.bande(m.attaque) : undefined;
    // D243 : la bande tient un lieu encore dans la brume, il faut d'abord l'explorer
    const lieu = b === undefined && m.attaque ? e.lieuAttaque?.(m.attaque) : undefined;
    const pas = lieu !== undefined && e.cachee(lieu) ? premierPas(lieu, e, false) : undefined;
    if (pas !== undefined) return { ...rien(), cases: [pas] };
    return plus(m.attaque && b === undefined && e.attaqueDeLune(m.attaque) ? { ...rien(), ui: ["lune"] } : rien(), mener(b === undefined ? [] : [b], e));
  },
  bandes_detruites: (_, e) => mener(e.bandes, e),
  ennemis_elimines: (_, e) => mener(e.bandes, e),
  // D425 : les pillards sortis du camp, pas la garde qui y reste ; puis le camp, et la dernière bande s'il s'est rendu
  raids_chasses: (_, e) => mener(e.bandes.filter((b) => !e.camps?.includes(b)), e),
  // la bande qui menace la charrette d'abord ; sinon l'escouade rejoint la charrette ; rien tant qu'elle roule
  escorte: (_, e) => (e.escorte?.bande !== undefined ? mener([e.escorte.bande], e) : !e.escouades.length ? recruter(1, e) : e.escorte?.seule ? mener([e.escorte.ici, e.escorte.devant], e) : rien()),
  au_choix: (m, e) => plus(...(m.voies ?? []).map((v) => guider(v.mesure, e))),
  camp_vide: (m, e) => { const r = m.camp ? e.regionCamp?.(m.camp) : m.region; return mener(r !== undefined && e.camps?.includes(r) ? [r] : e.bandes.filter((b) => !e.camps?.includes(b)), e); },
  // D441 : l'escouade va d'abord en face de la bande, puis « Provoquer » ; la bande sortie, il n'y a plus qu'à la battre
  piege: (m, e) => {
    const b = m.attaque ? e.bande(m.attaque) : undefined;
    if (b === undefined || m.region === undefined || m.depuis === undefined) return mener(b === undefined ? [] : [b], e);
    if (b !== m.region) return mener([b], e);
    return e.escouades.some((x) => x.tuile === m.depuis && !x.enMarche) ? { ui: [], chemin: [`${ROUE}[data-picto="porte_voix"]`], cases: [m.region] } : mener([m.depuis], e);
  },
  // campagne 2 : la famille qu'on voit, ou ses traces dans la brume ; les bandes envoyées sur les landes, puis les voleurs
  familles: (_, e) => {
    const l = e.familles ?? [], vues = l.filter((r) => !e.cachee(r));
    if (vues.length) return mener(vues, e);
    const pas = l.map((r) => premierPas(r, e, false)).filter((r): r is number => r !== undefined);
    return { ...rien(), cases: pas.length ? pas : l };
  },
  // avant la nuit : les régions encore malades, à soigner ou à garder ; ensuite, les bandes
  nuit_morts: (_, e) => {
    if (e.nuitMorts) return mener(e.nuitMorts, e);
    const l = (e.mal?.rechutees ?? []).filter((r) => e.mal!.infectees.includes(r) && !e.mal!.soignee(r));
    return l.some((r) => e.mal!.assez(r)) ? soigner(l, e) : mener(l.length ? l : [e.citadelle], e);
  },
  // une escouade par pont ; quand les deux sont gardés, rien à faire de plus
  tenir_ponts: (_, e) => {
    const l = e.pontsVides ?? [], libres = e.escouades.filter((x) => !x.enMarche);
    if (!l.length) return rien();
    return e.choisie !== null ? { ...rien(), cases: l } : e.escouades.length ? { ...rien(), cases: libres.length ? l : [] } : mener(l, e);
  },
  visions: (_, e) => mener(e.apparitions ?? [], e),
  marche: (_, e) => mener(e.pousser ?? [], e),
  // les trois côtés : c'est au joueur de lire les feux
  feux: (_, e) => mener(e.cotes ?? [], e),
  // entre deux nuits : l'escouade près de la lande, ou contre ceux que le cri a réveillés ; les routes : là où est le mal
  recolte: (m, e) => mener(e.bandes.length ? e.bandes : (m.regions ?? []).slice(0, 1), e),
  routes_mal: (_, e) => ({ ...rien(), cases: e.tetesMal ?? [] }),
  sacrifice: (_, e) => {
    if (e.rendue === undefined) return { ...rien(), chemin: [`${ROUE}[data-picto="mandragore"]`], cases: e.aRendre ?? [] };
    if (e.bandes.includes(e.rendue)) return mener([e.rendue], e);
    return e.occupee(e.rendue) || e.mal?.landes.find((l) => l.id === e.rendue)?.cueillette ? mener([e.rendue], e) : { ...rien(), chemin: [`${ROUE}[data-picto="herboristerie"]`], cases: [e.rendue] };
  },
  deplacer: (_, e) => (e.aGarder === undefined ? { ...rien(), chemin: [`${ROUE}[data-picto="maison"]`], cases: e.places ?? [] } : mener([e.aGarder], e)),
  lepreux: (_, e) => (e.aSoigner?.length ? { ...rien(), chemin: [`${ROUE}[data-picto="maison_soins"]`], cases: e.aSoigner } : mener(e.aAccompagner ?? [], e)),
  foule: (_, e) => mener(e.aBarrer ?? [], e),
  cloche: (_, e) => mener(e.aEcouter ?? [], e),
  partage: (_, e) => mener(e.hameaux ?? [], e),
  camp_nuit: (_, e) => mener(e.camp?.bandes.length ? e.camp.bandes : e.camp?.region !== undefined ? [e.camp.region] : [], e),
  premier_malade: (_, e) => mener(e.temoins ?? [], e),
  garder_landes: (m, e) => mener((m.attaques ?? []).map((a) => e.bande(a)).filter((r): r is number => r !== undefined), e),
  reprendre_racine: (_, e) => mener(e.voleurs ?? [], e),
  piste: (m, e) => { const l = (m.regions ?? []).filter((r) => e.explorable(r)); return { ...rien(), cases: l.length ? l : explorables(e) }; },
  reprendre: (_, e) => mener(e.incendie === undefined ? e.bandes : [e.incendie], e),
  aucune_case_isolee: (m, e) => {
    const b = e.bande("coupe_route");
    // D251 (Thomas, 2026-12-28 : « on nous dit chemin de notre choix, mais on trace quand même des zones ») : avec
    // « relier », le tracé est libre ; seule la région à rejoindre s'éclaire, jamais une région du chemin
    if (m.relier !== undefined) return { ...rien(), cases: [m.relier], fleche: m.relier };
    if (b !== undefined) return mener([b], e);
    return e.maillon !== undefined && (e.prenable(e.maillon) || e.explorable(e.maillon)) ? { ...rien(), cases: [e.maillon] } : mener([], e);
  },
  survivre_lune: (_, e) => plus({ ...rien(), ui: ["lune"] }, mener(e.bandes, e)),
  tenir_lune: (_, e) => plus({ ...rien(), ui: ["lune"] }, mener(e.bandes, e)),
  lune: (_, e) => plus({ ...rien(), ui: ["lune"] }, mener(e.bandes, e)),
  // une tour qu'on élève étage par étage : la case, puis son bouton ; rien pendant le chantier
  etages: (m, e) => {
    if (m.region === undefined || e.batis("etage") > 0) return rien();
    return e.possede(m.region) ? { ui: [], chemin: [`${ROUE}[data-picto="tour"]`], cases: [m.region] } : REGLES.possede(m, e);
  },
  // la dette se paie en or, aux visites
  dette: () => ({ ...rien(), ui: ["res_or"] }),
  renover_lieu: (m, e) => {
    if (m.region === undefined) return rien();
    return e.possede(m.region) ? { ui: [], chemin: [`${ROUE}[data-picto="tour"]`], cases: [m.region] } : REGLES.possede(m, e);
  },
};
export const MESURES_GUIDEES = Object.keys(REGLES);

/** Le prochain geste utile pour cet objectif. Mesure inconnue : rien ne s'anime (le test « guide » échoue avant). */
export function guider(m: MesureGuide | undefined, e: EtatGuide): Guide {
  const v = m?.attaque === undefined ? viserBande(m, () => false) : m;
  return (v?.type && REGLES[v.type]?.(v, e)) || rien();
}

/** Pictos de l'encadré de l'objectif, d'après sa mesure (« # » : dessins de src/ui/objectif.ts). */
export function pictosMesure(m: MesureGuide | undefined): string[] {
  const bat = m?.id ? terrainDe(m.id)?.picto : undefined;
  switch (m?.type) {
    case "explorations": case "lieu": case "piste": return ["boussole"];
    case "possede": case "possede_tous": case "regions": return ["drapeau"];
    case "explore_ressource": return ["longuevue", m.ressource ?? ""].filter(Boolean);
    case "construit": return m.id === "brasero" ? ["braseros"] : bat ? [bat] : [];
    case "batiment": return m.id === "maisons" ? ["maison"] : m.id?.startsWith("depot_") ? [m.id.slice(6)] : [];
    case "garder": case "stock": return m.ressources ? Object.keys(m.ressources) : m.ressource ? [m.ressource] : [];
    case "population": case "sains": return ["population"];
    case "remedes": return ["remede"];
    case "cueillettes": return ["herboristerie"];
    case "maison_soins": return ["maison_soins"];
    case "soigner_villages": case "soigner_rechutes": case "sort_village": return ["main_tachee"];
    case "age": return [`t_age${m.but ?? 1}`];
    case "recherche": { const t = technoDe(m); return t ? [t.picto] : []; }
    case "impots_leves": case "dette": return ["or"];
    case "escouades": return ["milice"];
    case "escouade_postee": return ["revendiquee"];
    case "factions_sous": return ["#fioles"];
    case "purifier": return ["purifier"];
    case "peur_sous": return ["braseros"];
    case "escorte": return ["drapeau"];
    case "au_choix": return [...new Set((m.voies ?? []).flatMap((v) => pictosMesure(v.mesure)))];
    case "familles": case "marche": return ["population"];
    case "visions": case "feux": return ["#crane"];
    case "recolte": case "sacrifice": return ["mandragore"];
    case "deplacer": return ["maison"];
    case "cloche": case "foule": return ["population"];
    case "lepreux": return ["maison_soins"];
    case "partage": return ["nourriture"];
    case "camp_nuit": return ["#lune"];
    case "routes_mal": return ["main_tachee"];
    case "premier_malade": return ["population"];
    case "nuit_morts": return ["#lune"];
    case "tenir_ponts": return ["milice"];
    case "garder_landes": case "reprendre_racine": return ["herboristerie"];
    case "raids_chasses": case "piege": case "camp_vide": case "attaque_detruite": case "bandes_detruites": case "ennemis_elimines": case "reprendre": case "aucune_case_isolee": case "tenir_lune": case "survivre_lune": return ["#crane"];
    case "lune": return ["#lune"];
    case "renover_lieu": case "etages": return ["tour"];
    default: return [];
  }
}
