/**
 * Moteur de génération des parties libres (fil MODE LIBRE, Thomas 2026-12-20). Une graine (1 à 999 999) donne
 * toujours la même partie : carte peinte, place de la citadelle, âge de départ, cases déjà à vous avec leur bâtiment
 * de niveau I, recherches faites, stocks, influence, objectifs. Tout le hasard passe par src/core/rng.ts.
 * Les réglages sont dans src/data/generation.ts ; le jeu l'appelle par src/data/missions.ts (scenarioDe).
 */
import { Rng } from "../core/rng";
import { BATIMENT_RESSOURCE } from "../data/batiments";
import {
  BIOMES_CITADELLE, CAMPAGNE_LIBRE, DEPART_AGE, EXIGENCES, FINAUX, GRAINE_MAX, NIVEAUX, PLAFONDS, POIDS_AGE, RECHERCHE_RESSOURCE, RECIT_LIBRE,
  RESSOURCE_AGE, TERRAINS, TEXTES_OBJECTIFS, TITRES, type Terrain,
} from "../data/generation";
import { RESERVE } from "../data/scenarios/reserve";
import { S01, type Scenario } from "../data/scenarios/s01";

/** Résultat d'un point de la règle, pour l'atelier et les tests. */
export interface Controle {
  /** « exigence » (une ressource à portée), « plafond » (anneau 1 trop riche) ou « landes » (landes trop près). */
  regle: "exigence" | "plafond" | "landes";
  ressources: string[];
  /** Anneau voulu (au plus, pour une exigence ; au moins, pour les landes). */
  anneau: number;
  /** Anneau de la case la plus proche trouvée (exigence, landes), ou nombre de cases (plafond). */
  trouve: number | null;
  ok: boolean;
}

/** Case déjà à vous au départ, avec son bâtiment de niveau I. */
export interface CaseDepartGeneree { region: number; ressource: string; batiment: string }

export interface PartieGeneree {
  graine: number;
  /** Clé de la carte peinte (« avalune_0 » = carte de base). */
  terrain: string;
  citadelle: number;
  age: number;
  /** Niveau 1 (douce), 2 (normale) ou 3 (rude), tiré de la graine (niveauDe). */
  niveau: number;
  /** Distance de chaque case à la citadelle (0 = citadelle, -1 = injoignable). */
  anneaux: number[];
  cases: CaseDepartGeneree[];
  recherches: string[];
  controle: Controle[];
  scenario: Scenario;
}

/** Graine ramenée entre 1 et GRAINE_MAX (une saisie vide ou fausse donne 1). */
export function normaliserGraine(g: number): number {
  const n = Math.floor(Math.abs(Number(g) || 0)) % (GRAINE_MAX + 1);
  return n || 1;
}

/** Nombre de cases à traverser à pied depuis la citadelle, comme le jeu (map.anneau) ; -1 si on ne peut pas y aller. */
export function anneauxDepuis(t: Terrain, depart: number): number[] {
  const d = t.cases.map(() => -1);
  d[depart] = 0;
  const file = [depart];
  while (file.length) {
    const a = file.shift()!;
    // C471 : plus de barques ; un lac se pêche depuis sa rive mais ne relie jamais les rives (on ne repart pas d'un lac)
    if (a !== depart && t.cases[a].b === "lac") continue;
    for (const b of t.voisins[a] ?? []) if (d[b] < 0) { d[b] = d[a] + 1; file.push(b); }
  }
  return d;
}

/** Vérifie la règle des anneaux pour une citadelle posée sur `depart` à un âge donné. */
export function controler(t: Terrain, depart: number, age: number): Controle[] {
  const an = anneauxDepuis(t, depart);
  const out: Controle[] = [];
  for (const e of EXIGENCES[age] ?? []) {
    let best: number | null = null;
    t.cases.forEach((c, i) => { if (i !== depart && an[i] > 0 && c.r && e.ressources.includes(c.r) && (best === null || an[i] < best)) best = an[i]; });
    out.push({ regle: "exigence", ressources: e.ressources, anneau: e.anneau, trouve: best, ok: best !== null && best <= e.anneau });
  }
  const un = t.cases.map((c, i) => ({ c, i })).filter(({ i }) => an[i] === 1);
  const parRes = new Map<string, number>();
  for (const { c } of un) if (c.r) parRes.set(c.r, (parRes.get(c.r) ?? 0) + 1);
  for (const [r, n] of parRes) if (n > PLAFONDS.memeRessource) out.push({ regle: "plafond", ressources: [r], anneau: 1, trouve: n, ok: false });
  const friches = un.filter(({ c }) => c.b === "friche").length;
  out.push({ regle: "plafond", ressources: ["friche"], anneau: 1, trouve: friches, ok: friches <= PLAFONDS.friches });
  let landes: number | null = null;
  t.cases.forEach((c, i) => { if (c.b === "landes" && an[i] > 0 && (landes === null || an[i] < landes)) landes = an[i]; });
  out.push({ regle: "landes", ressources: ["landes"], anneau: PLAFONDS.landesAvant, trouve: landes, ok: landes === null || landes >= PLAFONDS.landesAvant });
  return out;
}

/** Cases où la citadelle peut se poser à cet âge en respectant toute la règle. */
export function departsPossibles(t: Terrain, age: number): number[] {
  return t.cases.map((c, i) => ({ c, i })).filter(({ c, i }) => BIOMES_CITADELLE.includes(c.b) && controler(t, i, age).every((x) => x.ok)).map(({ i }) => i);
}

function choisir<T>(rng: Rng, l: T[]): T {
  return l[rng.int(0, l.length - 1)];
}

/** Tire une partie complète à partir d'une graine. */
export function genererPartie(graineBrute: number, terrains: Terrain[] = TERRAINS): PartieGeneree {
  const graine = normaliserGraine(graineBrute);
  const rng = new Rng(Math.imul(graine, 2654435761) >>> 0);
  // 1. âge de départ, parmi ceux qu'au moins une carte peinte permet
  const possibles = new Map<number, { t: Terrain; d: number }[]>();
  for (const a of Object.keys(POIDS_AGE).map(Number)) {
    const l = terrains.flatMap((t) => departsPossibles(t, a).map((d) => ({ t, d })));
    if (l.length) possibles.set(a, l);
  }
  const ages = [...possibles.keys()];
  const total = ages.reduce((s, a) => s + POIDS_AGE[a], 0);
  let x = rng.next() * total;
  let age = ages[0] ?? 1;
  for (const a of ages) { x -= POIDS_AGE[a]; if (x < 0) { age = a; break; } }
  // 2. carte peinte et place de la citadelle
  const { t, d: citadelle } = choisir(rng, possibles.get(age) ?? [{ t: terrains[0], d: 0 }]);
  const an = anneauxDepuis(t, citadelle);
  const dep = DEPART_AGE[age];
  // 3. cases déjà à vous : la plus proche possible de la citadelle, une par bâtiment demandé
  const prises = new Set<number>([citadelle]);
  const cases: CaseDepartGeneree[] = [];
  for (const cd of dep.cases) {
    const cand = t.cases.map((c, i) => ({ c, i })).filter(({ c, i }) => !prises.has(i) && an[i] > 0 && an[i] <= 2 && c.r && cd.ressources.includes(c.r));
    if (!cand.length) continue;
    const min = Math.min(...cand.map(({ i }) => an[i]));
    const { c, i } = choisir(rng, cand.filter(({ i: j }) => an[j] === min));
    prises.add(i);
    cases.push({ region: i, ressource: c.r!, batiment: BATIMENT_RESSOURCE[c.r!]?.id ?? "" });
  }
  const recherches = [...new Set([...dep.recherches, ...cases.map((c) => RECHERCHE_RESSOURCE[c.ressource]).filter(Boolean)])];
  // 4. stocks et influence
  const stocks: Record<string, number> = {};
  const niv = NIVEAUX[niveauDe(graine)];
  for (const [k, [a, b]] of Object.entries(dep.stocks)) stocks[k] = Math.round(rng.int(a, b) * niv.stocks);
  const infl = () => Math.max(0, rng.int(dep.influence[0], dep.influence[1]) + niv.influence);
  const influence = { a: infl(), m: infl(), c: infl() };
  // 5. objectifs : la ressource de l'âge suivant, s'étendre, passer l'âge, bâtir dessus, des réserves
  const visibles = new Set<number>([citadelle, ...t.cases.map((_, i) => i).filter((i) => an[i] === 1), ...cases.map((c) => c.region)]);
  const suivant = Math.min(5, age + 1);
  const resSuivante = RESSOURCE_AGE[suivant] ?? RESSOURCE_AGE[age];
  const objectifs: Scenario["objectifs"] = [];
  if (resSuivante && !t.cases.some((c, i) => c.r === resSuivante && visibles.has(i))) {
    objectifs.push({ id: "decouvrir", texte: TEXTES_OBJECTIFS.decouvrir[resSuivante], categorie: "ter", mesure: { type: "explore_ressource", ressource: resSuivante } });
  }
  const reg = cases.length >= 3 ? "reg8" : "reg6";
  objectifs.push({ id: reg, texte: TEXTES_OBJECTIFS.etendre[reg], categorie: "ter" });
  const reserves = () => objectifs.push({ id: "reserves", texte: TEXTES_OBJECTIFS.reserves, categorie: "eco", mesure: { type: "stock", ressources: { nourriture: 30 + 10 * age, bois: 25 + 10 * age } } });
  const avantAge = rng.chance(0.5);
  if (avantAge) reserves();
  if (suivant > age) objectifs.push({ id: "age", texte: TEXTES_OBJECTIFS.age[suivant], categorie: "soc", mesure: { type: "age", but: suivant } });
  const bat = resSuivante ? BATIMENT_RESSOURCE[resSuivante]?.id : undefined;
  if (bat && TEXTES_OBJECTIFS.batir[bat]) objectifs.push({ id: "batir", texte: TEXTES_OBJECTIFS.batir[bat], categorie: "eco", mesure: { type: "construit", id: bat, but: 1 } });
  if (!avantAge) reserves();
  // 6. objectif final : une terre lointaine à prendre, ou tenir jusqu'au matin d'une lune de sang
  const lointaines = t.cases.map((c, i) => ({ c, i })).filter(({ c, i }) => an[i] >= FINAUX.lointaine.anneauMin && c.b !== "lac" && c.b !== "landes");
  const parLune = !lointaines.length || rng.chance(0.4);
  const loin = parLune ? null : choisir(rng, lointaines);
  const debut = choisir(rng, [64, 120, 165]);
  const scenario: Scenario = {
    ...S01,
    id: `gen${graine}`,
    campagne: CAMPAGNE_LIBRE,
    mission: 0,
    titre: choisir(rng, TITRES),
    recit: RECIT_LIBRE,
    tuile: undefined,
    fin_texte: undefined,
    fin_gravure: undefined,
    evenements: [...S01.evenements, ...RESERVE.evenements],
    lunes_sang: RESERVE.lunes_sang,
    evenements_cles: [],
    attaques: [],
    alertes: undefined,
    widgets: {},
    lieux: [],
    lieu_final: undefined,
    devoilement: [],
    defaites: undefined,
    regions_fermees: [],
    // audit du 21 décembre : la mission 1 ferme la case 27 jusqu'à son objectif « relais », qui n'existe pas ici ;
    // la copier gardait la case fermée toute la partie (et la terre lointaine parfois hors d'atteinte)
    fermees_jusqu_a: undefined,
    regions_visibles: [...visibles].sort((a, b) => a - b),
    saisons: { mode: "normal", debut_jour: debut },
    carte: [{ el: "base", x: Math.round(t.cases[citadelle].x / 0.8), y: Math.round(t.cases[citadelle].y / 0.8), region: citadelle }],
    depart: stocks,
    base_depart: { citadelle: dep.citadelle, maisons: dep.maisons },
    influence_depart: influence,
    age_depart: age,
    cases_depart: cases,
    recherches_depart: recherches,
    graine,
    terrain: t.cle,
    objectifs,
    objectif_final: loin ? FINAUX.lointaine.texte : FINAUX.lune.texte,
    objectif_final_action: loin ? "revendication" : "combat",
    revision: undefined,
    objectif_final_mesure: loin ? ({ type: "possede", region: loin.i } as Scenario["objectif_final_mesure"]) : ({ type: "lune", rang: 1 } as Scenario["objectif_final_mesure"]),
  };
  return { graine, terrain: t.cle, citadelle, age, niveau: niveauDe(graine), anneaux: an, cases, recherches, controle: controler(t, citadelle, age), scenario };
}

/**
 * Une partie tirée est-elle faisable à pied (C471 : terre et ponts, plus de barques) ? Rend la liste des problèmes
 * (vide = faisable) : terre lointaine, cases de départ, ressources des objectifs et nombre de cases à atteindre.
 */
export function problemes(p: PartieGeneree, terrains: Terrain[] = TERRAINS): string[] {
  const t = terrains.find((x) => x.cle === p.terrain);
  if (!t) return [`carte ${p.terrain} absente`];
  const an = anneauxDepuis(t, p.citadelle);
  const ok = (i: number) => an[i] >= 0;
  const out: string[] = controler(t, p.citadelle, p.age).filter((c) => !c.ok).map((c) => `règle ${c.regle} ${c.ressources.join("/")}`);
  const sc = p.scenario as { regions_fermees?: number[]; fermees_jusqu_a?: { regions: number[]; objectif: string }[] };
  if (sc.regions_fermees?.length) out.push(`cases fermées : ${sc.regions_fermees.join(", ")}`);
  for (const f of sc.fermees_jusqu_a ?? []) if (!p.scenario.objectifs.some((o) => o.id === f.objectif)) out.push(`cases ${f.regions.join(", ")} fermées jusqu'à un objectif absent (${f.objectif})`);
  for (const c of p.cases) if (!ok(c.region)) out.push(`case de départ ${c.region} hors d'atteinte`);
  const m = p.scenario.objectif_final_mesure as { type?: string; region?: number } | undefined;
  if (m?.type === "possede" && m.region !== undefined && !ok(m.region)) out.push(`terre lointaine ${m.region} hors d'atteinte`);
  const terres = t.cases.filter((c, i) => ok(i) && c.b !== "lac").length;
  for (const o of p.scenario.objectifs) {
    const mes = o.mesure as { type?: string; ressource?: string } | undefined;
    if (mes?.type === "explore_ressource" && !t.cases.some((c, i) => ok(i) && c.r === mes.ressource)) out.push(`aucune case de ${mes.ressource} à atteindre`);
    if ((o.id === "reg8" && terres < 8) || (o.id === "reg6" && terres < 6)) out.push(`${o.id} : ${terres} cases à atteindre`);
  }
  return out;
}

/** Niveau d'une graine : 1 douce, 2 normale, 3 rude (src/data/generation.ts, NIVEAUX). */
export function niveauDe(graine: number): number {
  return 1 + (normaliserGraine(graine) % 3);
}

/** Graine nouvelle à partir d'un nombre quelconque (l'heure, par exemple) : jamais 0. */
export function graineDe(n: number): number {
  return normaliserGraine(new Rng(n >>> 0).int(1, GRAINE_MAX));
}
