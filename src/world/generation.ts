/**
 * Moteur de génération des parties libres (fil MODE LIBRE, Thomas 2026-12-20). Une graine (1 à 999 999) donne
 * toujours la même partie : carte peinte, place de la citadelle, âge de départ, cases déjà à vous avec leur bâtiment
 * de niveau I, recherches faites, stocks, influence, objectifs. Tout le hasard passe par src/core/rng.ts.
 * Les réglages sont dans src/data/generation.ts ; le jeu l'appelle par src/data/missions.ts (scenarioDe).
 */
import { METTEUR_LIBRE } from "../data/metteur";
import { Rng } from "../core/rng";
import { BATIMENT_RESSOURCE } from "../data/batiments";
import {
  BIOMES_CITADELLE, CAMPAGNE_LIBRE, DEPART_AGE, EXIGENCES, FINAUX, GRAINE_MAX, NIVEAUX, PLAFONDS, POIDS_AGE, RECHERCHE_RESSOURCE, HISTOIRES,
  BANDES_ILE, DEPARTS_ILE, ILES_SANS_TRAME, DEPARTS_TOLERES, ECART_REGLE, RESSOURCE_AGE, TERRAINS, TEXTES_OBJECTIFS, type Terrain,
  type CaseDepart,
  CONTACT_LIBRE,
} from "../data/generation";
import { RESERVE } from "../data/scenarios/reserve";
import { S01, type Scenario } from "../data/scenarios/s01";
import { COMMUNS, FAMILLES, TRAMES, type RoleTrame, type Trame } from "../data/trames";
import { dessinsDeTrame, tirerSecrets } from "./secrets";
import { poserVariateurs } from "./variateurs";
import { ageObjectif, agesTrame, aPied, auNiveau, casesPrenables, fermeesAuDela, objectifsTrame, originesCoupees, placesBraseros, placerRoles, remplacer, rolesAccessibles, rolesVises, tropTot } from "./trames";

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
export interface CaseDepartGeneree { region: number; ressource: string; batiment: string; niveau?: number }

export interface PartieGeneree {
  graine: number;
  /** Clé de la carte peinte (« avalune_0 » = carte de base). */
  terrain: string;
  citadelle: number;
  age: number;
  /** Âge dont la règle des anneaux s'applique (D241 : pas toujours celui du départ). */
  exigences: number;
  /** Niveau 1 (douce), 2 (normale) ou 3 (rude), tiré de la graine (niveauDe). */
  niveau: number;
  /** Distance de chaque case à la citadelle (0 = citadelle, -1 = injoignable). */
  anneaux: number[];
  cases: CaseDepartGeneree[];
  recherches: string[];
  controle: Controle[];
  scenario: Scenario;
  /** Trame de la bibliothèque posée sur la partie (absente : partie sans trame). */
  trame?: string;
  /** Case choisie pour chaque rôle de la trame. */
  roles?: Record<string, number>;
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

/** D389 : règle tenue, ou, pour les places essayées au robot, un seul point manqué d'une région (ressource un peu plus loin, landes un peu plus près). */
export function regleTenue(l: Controle[], depart: number, t: Terrain): boolean {
  const ecarts = l.filter((c) => !c.ok);
  return !ecarts.length || ((DEPARTS_TOLERES[t.ile ?? ""] ?? []).includes(depart) && ecarts.length === 1 && ecarts.every((c) => c.trouve !== null && (
    c.regle === "exigence" ? c.trouve <= c.anneau + ECART_REGLE.exigence : c.regle === "landes" && c.trouve >= c.anneau - ECART_REGLE.landes)));
}

/** Cases où la citadelle peut se poser à cet âge. */
const DEPARTS = new WeakMap<Terrain, Map<number, number[]>>();
export function departsPossibles(t: Terrain, age: number): number[] {
  const connus = DEPARTS.get(t) ?? new Map<number, number[]>();
  DEPARTS.set(t, connus);
  const l = connus.get(age) ?? calculerDeparts(t, age);
  connus.set(age, l);
  return l;
}
function calculerDeparts(t: Terrain, age: number): number[] {
  return t.cases.map((c, i) => ({ c, i })).filter(({ c, i }) => BIOMES_CITADELLE.includes(c.b) && regleTenue(controler(t, i, age), i, t) && (DEPARTS_ILE[t.ile ?? ""]?.includes(i) ?? true)).map(({ i }) => i);
}

/** La nourriture est tout près de cette place, sans tolérance. */
export function nourritureProche(t: Terrain, depart: number, age: number): boolean {
  return controler(t, depart, age).every((c) => c.ok || c.regle !== "exigence" || !c.ressources.includes("nourriture"));
}

function choisir<T>(rng: Rng, l: T[]): T {
  return l[rng.int(0, l.length - 1)];
}

/** Intrigues que peut tirer cette graine (celles de son niveau), et rang de la première essayée. */
export function groupeDe(graine: number, trames: Trame[] = TRAMES): Trame[] {
  return trames.filter((t) => FAMILLES.indexOf(t.famille) % 3 === niveauDe(graine) - 1);
}
export function premiere(graine: number, n: number): number {
  return new Rng((graine ^ 0x7a3e11) >>> 0).int(0, n - 1);
}

/** Tire une partie complète à partir d'une graine. */
export function genererPartie(graineBrute: number, terrains: Terrain[] = TERRAINS, trames: Trame[] = TRAMES): PartieGeneree {
  const graine = normaliserGraine(graineBrute);
  // fil MODE LIBRE, 2026-12-22 : une trame de la bibliothèque, tirée par la graine (rng à part : sans trame, la partie
  // reste celle d'avant). Si la carte tirée ne peut pas porter ses rôles, on essaie les trames suivantes.
  // les trois parties du jour (une par niveau) puisent dans trois groupes de familles disjoints
  const groupe = groupeDe(graine, trames);
  if (groupe.length && groupe.length < trames.length) trames = [...groupe, ...trames.filter((t) => !groupe.includes(t))];
  if (trames.length) {
    // d'abord une trame du groupe, tirée ; puis les autres dans l'ordre si la carte ne peut pas la porter
    const n = groupe.length || trames.length;
    const debut = premiere(graine, n);
    const ordre = [...trames.slice(0, n).map((_, k) => trames[(debut + k) % n]), ...trames.slice(n)];
    for (const tr of ordre) {
      const p = genererAvecTrame(graine, terrains, tr);
      if (p) return p;
    }
  }
  return genererBase(graine, terrains)!;
}

export function genererAvecTrame(graine: number, terrains: Terrain[] = TERRAINS, trame: Trame): PartieGeneree | null {
  return genererBase(graine, terrains, trame);
}

/**
 * La partie de la graine. Sans trame : objectifs d'âge, de bâtiment et d'étendue, événements de réserve. Avec une
 * trame : ses objectifs, ses événements, son metteur en scène et ses attaques, posés sur les cases de ses rôles
 * (null si la carte tirée n'a pas de place qui convienne).
 */
function genererBase(graine: number, terrains: Terrain[], brute?: Trame): PartieGeneree | null {
  const trame = brute && auNiveau(brute, niveauDe(graine));
  const rng = new Rng(Math.imul(graine, 2654435761) >>> 0);
  // 1. âge de départ, parmi ceux qu'au moins une carte peinte permet
  const possibles = new Map<number, { t: Terrain; d: number }[]>();
  const ageOk = trame ? agesTrame(trame) : () => true;
  for (const a of Object.keys(POIDS_AGE).map(Number).filter(ageOk)) {
    // une histoire qui fait garder son or (« La régence ») ne laisse pas payer une nourriture éloignée : robot débutant,
    // place 25, 4 défaites sur 7 dont deux par la faim (31/12) ; les autres histoires y gagnent 8 fois sur 8
    const gardeOr = !!trame?.objectifs.some((o) => { const m = o.mesure as { type?: string; ressource?: string } | undefined; return m?.type === "garder" && m.ressource === "or"; });
    const l = terrains.filter((t) => !trame || !ILES_SANS_TRAME[t.ile ?? ""]?.includes(trame.id)).flatMap((t) => departsPossibles(t, trame?.depart?.exigences ?? a).filter((d) => !gardeOr || nourritureProche(t, d, trame?.depart?.exigences ?? a)).map((d) => ({ t, d })));
    if (l.length) possibles.set(a, l);
  }
  const ages = [...possibles.keys()];
  if (trame && !ages.length) return null;
  const total = ages.reduce((s, a) => s + POIDS_AGE[a], 0);
  let x = rng.next() * total;
  let age = ages[0] ?? 1;
  for (const a of ages) { x -= POIDS_AGE[a]; if (x < 0) { age = a; break; } }
  // 2. carte peinte et place de la citadelle
  const lieux = possibles.get(age) ?? [{ t: terrains[0], d: 0 }];
  const dep = DEPART_AGE[age];
  // avec une trame : on essaie les places dans l'ordre de la graine jusqu'à ce que ses rôles trouvent leurs cases
  const ordre = lieux.map((_, i) => i);
  if (trame) {
    for (let i = ordre.length - 1; i > 0; i--) { const k = rng.int(0, i); [ordre[i], ordre[k]] = [ordre[k], ordre[i]]; }
    // D389 : chaque place de citadelle a la même chance, même quand plusieurs cartes la permettent (la 27 sortait une fois sur trois)
    const vus = new Map<string, number>();
    const tour = new Map(ordre.map((i) => { const cle = `${lieux[i].t.ile ?? ""}/${lieux[i].d}`, n = vus.get(cle) ?? 0; vus.set(cle, n + 1); return [i, n]; }));
    ordre.sort((a, b) => tour.get(a)! - tour.get(b)!);
  }
  else ordre[0] = rng.int(0, lieux.length - 1);
  let t = lieux[ordre[0]].t, citadelle = lieux[ordre[0]].d, an = anneauxDepuis(t, citadelle);
  let roles: Record<string, number> = {};
  let cases: CaseDepartGeneree[] = [];
  let prises = new Set<number>([citadelle]);
  let trouve = !trame;
  for (const idx of trame ? ordre.slice(0, 40) : [ordre[0]]) {
    ({ t, d: citadelle } = lieux[idx]);
    an = anneauxDepuis(t, citadelle);
    ({ cases, prises } = casesDepart(rng, t, an, citadelle, trame?.depart?.cases ? trame.depart.cases.flatMap((c) => Array.from({ length: c.min ?? 1 }, () => ({ ressources: c.ressources ?? [], niveau: c.niveau }))) : dep.cases, !!trame, tropTot(t, age)));
    if (!trame) break;
    const r = placerRoles(rng, t, an, citadelle, prises, trame.roles, rolesVises(trame, age));
    if (r && rolesAccessibles(t, citadelle, trame, r, age, fermeesAuDela(t, an, trame.depart?.fermer_au_dela, r))) { roles = r; trouve = true; break; }
  }
  if (!trouve) return null;
  // rôles « possede » : la case est à vous au départ (avec son bâtiment si l'âge le permet)
  for (const ro of trame?.roles ?? []) {
    const i = roles[ro.id];
    if (!ro.possede || prises.has(i)) continue;
    prises.add(i);
    const r = t.cases[i].r;
    const ageRes = Number(Object.entries(RESSOURCE_AGE).find(([, x]) => x === r)?.[0] ?? 1);
    cases.push({ region: i, ressource: r ?? "", batiment: r && ageRes <= age ? BATIMENT_RESSOURCE[r]?.id ?? "" : "" });
  }
  const recherches = [...new Set([...dep.recherches, ...(trame?.depart?.recherches ?? []), ...cases.flatMap((c) => Array.from({ length: c.niveau ?? 1 }, (_, k) => RECHERCHE_RESSOURCE[c.ressource]?.replace(/1$/, String(k + 1)))).filter(Boolean)])];
  // 4. stocks et influence
  const stocks: Record<string, number> = {};
  const niv = NIVEAUX[niveauDe(graine)];
  for (const [k, [a, b]] of Object.entries(dep.stocks)) stocks[k] = Math.round(rng.int(a, b) * niv.stocks);
  const infl = () => Math.max(0, rng.int(dep.influence[0], dep.influence[1]) + niv.influence);
  const influence = { a: infl(), m: infl(), c: infl() };
  // 5. objectifs, chacun rempli par une action du joueur (charte ; Thomas, 2026-12-22 : « 135 ressources à ramasser,
  // sans intérêt ») : passer l'âge, bâtir sur la ressource de cet âge, puis s'étendre. Plus d'objectif de réserves ni de
  // découverte (l'Éclaireur sert à ça). L'âge vient en premier : on ne peut pas l'avoir déjà atteint quand il s'affiche.
  const visibles = new Set<number>([citadelle, ...t.cases.map((_, i) => i).filter((i) => an[i] === 1), ...cases.map((c) => c.region)]);
  const suivant = Math.min(5, age + 1);
  const resSuivante = RESSOURCE_AGE[suivant] ?? RESSOURCE_AGE[age];
  const objectifs: Scenario["objectifs"] = [];
  if (suivant > age) objectifs.push({ id: "age", texte: TEXTES_OBJECTIFS.age[suivant], categorie: "soc", mesure: { type: "age", but: suivant } });
  const bat = resSuivante ? BATIMENT_RESSOURCE[resSuivante]?.id : undefined;
  if (bat && TEXTES_OBJECTIFS.batir[bat] && !cases.some((c) => c.batiment === bat)) objectifs.push({ id: "batir", texte: TEXTES_OBJECTIFS.batir[bat], categorie: "eco", mesure: { type: "construit", id: bat, but: 1 } });
  const reg = cases.length >= 3 ? "reg8" : "reg6";
  objectifs.push({ id: reg, texte: TEXTES_OBJECTIFS.etendre[reg], categorie: "ter" });
  // 6. objectif final : une terre lointaine à prendre, ou tenir jusqu'au matin d'une lune de sang
  const lointaines = t.cases.map((c, i) => ({ c, i })).filter(({ c, i }) => an[i] >= FINAUX.lointaine.anneauMin && !tropTot(t, age).has(i) && c.b !== "lac" && c.b !== "landes");
  const parLune = !lointaines.length || rng.chance(0.4);
  const loin = parLune ? null : choisir(rng, lointaines);
  const debut = choisir(rng, [64, 120, 165]);
  const histoire = choisir(rng, HISTOIRES);
  const scenario: Scenario = {
    ...S01,
    id: `gen${graine}`,
    campagne: CAMPAGNE_LIBRE,
    mission: 0,
    titre: histoire.titre,
    // micro-synopsis propre à la partie (Thomas, 2026-12-22) : sur la fiche du jour et au lancement
    recit: histoire.synopsis,
    tuile: undefined,
    fin_texte: undefined,
    fin_gravure: undefined,
    evenements: [...S01.evenements, ...RESERVE.evenements],
    lunes_sang: RESERVE.lunes_sang,
    evenements_cles: [],
    // D230 : ni les réactions ni les personnages de la mission 1
    reactions: [],
    personnages: undefined,
    intrigue: undefined,
    attaques: [],
    alertes: undefined,
    widgets: {},
    lieux: [],
    lieu_final: undefined,
    lieux_m1_relais: undefined,
    devoilement: [],
    defaites: undefined,
    regions_fermees: [],
    // audit du 21 décembre : la mission 1 ferme la case 27 jusqu'à son objectif « relais », qui n'existe pas ici ;
    // la copier gardait la case fermée toute la partie (et la terre lointaine parfois hors d'atteinte)
    fermees_jusqu_a: undefined,
    regions_visibles: [...visibles].sort((a, b) => a - b),
    saisons: { mode: "normal", debut_jour: debut },
    // D330 : la paix de la première année couvrait presque toute une partie libre : de petites bandes viennent, selon le niveau
    ...CONTACT_LIBRE[niveauDe(graine)],
    carte: [{ el: "base", x: Math.round(t.cases[citadelle].x / 0.8), y: Math.round(t.cases[citadelle].y / 0.8), region: citadelle }],
    depart: stocks,
    base_depart: { citadelle: dep.citadelle, maisons: dep.maisons },
    influence_depart: influence,
    age_depart: age,
    cases_depart: cases,
    recherches_depart: recherches,
    graine,
    terrain: t.cle,
    ...(t.ile ? { ile: t.ile, ...(BANDES_ILE[t.ile] ? { bandes_max: BANDES_ILE[t.ile] } : {}) } : {}),
    objectifs,
    objectif_final: loin ? FINAUX.lointaine.texte : FINAUX.lune.texte,
    objectif_final_action: loin ? "revendication" : "combat",
    revision: undefined,
    objectif_final_mesure: loin ? ({ type: "possede", region: loin.i } as Scenario["objectif_final_mesure"]) : ({ type: "lune", rang: 1 } as Scenario["objectif_final_mesure"]),
  };
  if (trame) poserTrame(scenario, trame, rng, roles, age, niveauDe(graine), visibles, an, t);
  // une ou deux règles en plus, tirées à part (D12, Thomas, 2026-12-23)
  poserVariateurs(scenario, graine, niveauDe(graine), t, citadelle);
  // lieux secrets cachés dans les friches, tirés à part (D108, Thomas, 2026-12-25)
  const fermees = scenario as { regions_fermees?: number[]; fermees_jusqu_a?: { regions: number[] }[] };
  scenario.secrets = tirerSecrets(graine, t, an, new Set([
    citadelle, ...(scenario.regions_visibles ?? []), ...cases.map((c) => c.region), ...Object.values(roles ?? {}),
    ...(fermees.regions_fermees ?? []), ...(fermees.fermees_jusqu_a ?? []).flatMap((f) => f.regions),
  ]), dessinsDeTrame(trame?.id ?? ""));
  return { graine, terrain: t.cle, citadelle, age, niveau: niveauDe(graine), anneaux: an, cases, recherches, exigences: trame?.depart?.exigences ?? age, controle: controler(t, citadelle, trame?.depart?.exigences ?? age), scenario, trame: trame?.id, roles };
}

/**
 * Pose une trame sur le scénario tiré : récit, objectifs, fin, événements propres aux parties libres (plus aucun de la
 * campagne), metteur en scène et attaques. Les crânes suivent le niveau (douce −1, rude +1, au moins 1). Les stocks,
 * l'influence et la Peur de la trame sont ceux du niveau normal ; le niveau les règle comme le départ tiré.
 */
function poserTrame(sc: Scenario, tr: Trame, rng: Rng, roles: Record<string, number>, age: number, niveau: number, visibles: Set<number>, an: number[], t: Terrain): void {
  const menace = tr.menaces?.length ? choisir(rng, tr.menaces) : undefined;
  const niv = NIVEAUX[niveau];
  const x = sc as Scenario & Record<string, unknown>;
  x.titre = tr.titre;
  x.recit = tr.synopsis;
  x.trame = tr.id;
  x.objectifs = objectifsTrame(tr, age, roles, menace);
  // D263 : de la plus proche à la plus lointaine, le chevron suit cet ordre
  for (const o of x.objectifs as { mesure?: { type?: string; regions?: number[] } }[]) if (o.mesure?.type === "purifier") o.mesure.regions?.sort((a, b) => an[a] - an[b] || a - b);
  x.objectif_final = tr.objectif_final;
  if (tr.objectif_final_action) x.objectif_final_action = tr.objectif_final_action;
  if (tr.objectif_final_mesure) x.objectif_final_mesure = remplacer(tr.objectif_final_mesure, roles, menace);
  // événements communs à toutes les parties libres : leurs lunes de sang, et N événements de fond tirés par la graine
  const fond = [...COMMUNS.fond];
  for (let i = fond.length - 1; i > 0; i--) { const k = rng.int(0, i); [fond[i], fond[k]] = [fond[k], fond[i]]; }
  const tires = new Set(fond.slice(0, COMMUNS.fond_par_partie));
  const parId = new Map(COMMUNS.evenements.map((e) => [e.id, e]));
  x.evenements = [...remplacer(tr.evenements, roles, menace), ...COMMUNS.evenements.filter((e) => tires.has(e.id))];
  x.lunes_sang = tr.lunes_sang ? remplacer(tr.lunes_sang, roles, menace) : COMMUNS.lunes_sang.map((id) => parId.get(id)!).filter(Boolean);
  const met = remplacer(tr.metteur, roles, menace);
  x.metteur = { ...met, reglages: { ...METTEUR_LIBRE, ...met.reglages }, evenements: [...met.evenements, ...[...tires].map((id) => ({ id, reserve: "fond" as const }))] };
  const brutes = remplacer(tr.attaques ?? [], roles, menace);
  x.attaques = brutes.map((a) => ({ ...a, cranes: Math.max(1, a.cranes + niveau - 2) }));
  // une fin « crânes abattus » suit les crânes que ses vagues amènent vraiment à ce niveau (robot, cordeau en douce :
  // 8 crânes demandés, 4 seulement amenés par les vagues du final)
  const fm = x.objectif_final_mesure as { type?: string; but?: number } | undefined;
  if (fm?.type === "ennemis_elimines" && fm.but) {
    const finales = brutes.filter((a) => (a as { objectif?: string }).objectif === "final");
    const ecart = finales.reduce((s, a) => s + a.cranes - Math.max(1, a.cranes + niveau - 2), 0);
    x.objectif_final_mesure = { ...fm, but: Math.max(1, fm.but - ecart) } as Scenario["objectif_final_mesure"];
  }
  x.fin_texte = tr.fin_texte;
  if (tr.lunes_calendrier) x.lunes_calendrier = tr.lunes_calendrier;
  x.fin_gravure = tr.fin_gravure;
  const d = tr.depart;
  if (d?.stocks) x.depart = Object.fromEntries(Object.entries(d.stocks).map(([k, v]) => [k, Math.round(v * niv.stocks)]));
  if (d?.habitants !== undefined) x.depart = { ...(x.depart as Record<string, number>), population: d.habitants };
  if (d?.influence) {
    const inf = x.influence_depart as { a: number; m: number; c: number };
    for (const k of ["a", "m", "c"] as const) if (d.influence[k] !== undefined) inf[k] = Math.max(0, d.influence[k]! + niv.influence);
  }
  if (d?.peur !== undefined) x.peur_depart = d.peur;
  if (d?.contact_jours !== undefined) x.contact_jours = d.contact_jours;
  // D243 : un objectif « Maisons III » doit rester à faire, quel que soit l'âge tiré
  if (d?.maisons !== undefined) x.base_depart = { ...(x.base_depart as Record<string, number>), maisons: d.maisons };
  // cordeau : tout ce qui est à plus de N pas de la citadelle reste fermé (sauf les cases des rôles)
  if (d?.fermer_au_dela !== undefined) x.regions_fermees = fermeesAuDela(t, an, d.fermer_au_dela, roles);
  // un lieu fermé en attendant son objectif ne coupe jamais la route vers une case de départ isolée (Hautecombe)
  const jusqua: RoleTrame[] = [];
  const departs = (tr.roles ?? []).filter((r) => r.possede).map((r) => roles[r.id]);
  for (const r of (tr.roles ?? []).filter((y) => y.ferme_jusqu_a)) {
    const ouvertes = casesPrenables(t, [an.indexOf(0)], new Set([...[...jusqua, r].map((y) => roles[y.id]), ...tropTot(t, age)]), true);
    if (departs.every((i) => ouvertes.has(i))) jusqua.push(r);
  }
  // D380 (Thomas, 2026-12-31 : « mettre les zones impossibles à revendiquer dans une brume bloquée ») : fermé = sous la brume,
  // même à côté de la citadelle ; un lieu que l'histoire montre (« montre ») sort de la brume quand son objectif s'ouvre
  if (jusqua.length) x.fermees_jusqu_a = jusqua.map((r) => ({ regions: [roles[r.id]], objectif: r.ferme_jusqu_a!, ...(r.visible !== false && r.nom ? { montre: true } : {}) }));
  // nom des lieux visés, écrit sous le chevron
  x.noms_lieux = Object.fromEntries((tr.roles ?? []).filter((r) => r.nom).map((r) => [roles[r.id], r.nom!]));
  // les lieux nommés se voient dès le départ (le joueur sait où aller) ; D398 (Thomas, 2026-12-31 : « on a souvent une tuile
  // visible en haut à droite ») : jamais l'endroit d'où sort une attaque, qui n'a pas de nom
  for (const r of tr.roles ?? []) if (r.visible !== false && (r.nom || r.possede)) visibles.add(roles[r.id]);
  for (const r of jusqua) visibles.delete(roles[r.id]);
  x.regions_visibles = [...visibles].sort((a, b) => a - b);
}

/** Cases déjà à vous : la plus proche possible de la citadelle, une par bâtiment demandé. */
function casesDepart(rng: Rng, t: Terrain, an: number[], citadelle: number, demandes: CaseDepart[], relier = false, bloquees: Set<number> = new Set()): { cases: CaseDepartGeneree[]; prises: Set<number> } {
  const prises = new Set<number>([citadelle]);
  const cases: CaseDepartGeneree[] = [];
  for (const cd of demandes) {
    const cand = t.cases.map((c, i) => ({ c, i })).filter(({ c, i }) => !prises.has(i) && an[i] > 0 && an[i] <= 2 && c.r && cd.ressources.includes(c.r));
    if (!cand.length) continue;
    const min = Math.min(...cand.map(({ i }) => an[i]));
    const { c, i } = choisir(rng, cand.filter(({ i: j }) => an[j] === min));
    // D241 : un départ avancé ne commence pas avec une région isolée ; celle qui la relie à la citadelle est à vous aussi, sans bâtiment (jamais un lac)
    if (relier && an[i] === 2 && !t.voisins[i].some((v) => prises.has(v) && t.cases[v].r !== "peche")) {
      const lien = t.voisins[i].filter((v) => an[v] === 1 && t.cases[v].r !== "peche" && !bloquees.has(v)).sort((a, b) => a - b)[0];
      if (lien !== undefined) { prises.add(lien); cases.push({ region: lien, ressource: t.cases[lien].r ?? "", batiment: "", niveau: 0 }); }
    }
    prises.add(i);
    cases.push({ region: i, ressource: c.r!, batiment: BATIMENT_RESSOURCE[c.r!]?.id ?? "", ...(cd.niveau ? { niveau: cd.niveau } : {}) });
  }
  return { cases, prises };
}

/**
 * Une partie tirée est-elle faisable à pied (C471 : terre et ponts, plus de barques) ? Rend la liste des problèmes
 * (vide = faisable) : terre lointaine, cases de départ, ressources des objectifs et nombre de cases à atteindre.
 */
export function problemes(p: PartieGeneree, terrains: Terrain[] = TERRAINS): string[] {
  const t = terrains.find((x) => x.cle === p.terrain);
  if (!t) return [`carte ${p.terrain} absente`];
  const sc = p.scenario as { regions_fermees?: number[]; fermees_jusqu_a?: { regions: number[]; objectif: string }[] };
  // une trame peut fermer des cases (cordeau) : on ne compte alors que ce qui s'atteint par les cases ouvertes
  const fermees = new Set(sc.regions_fermees ?? []);
  const an = fermees.size ? anneauxDepuis({ ...t, voisins: t.voisins.map((v, i) => (fermees.has(i) ? [] : v.filter((j) => !fermees.has(j)))) }, p.citadelle) : anneauxDepuis(t, p.citadelle);
  const ok = (i: number) => an[i] >= 0;
  const regle = controler(t, p.citadelle, p.exigences);
  const out: string[] = (regleTenue(regle, p.citadelle, t) ? [] : regle.filter((c) => !c.ok)).map((c) => `règle ${c.regle} ${c.ressources.join("/")}`);
  if (fermees.size && !p.trame) out.push(`cases fermées : ${[...fermees].join(", ")}`);
  for (const f of sc.fermees_jusqu_a ?? []) if (f.objectif !== "final" && !p.scenario.objectifs.some((o) => o.id === f.objectif)) out.push(`cases ${f.regions.join(", ")} fermées jusqu'à un objectif absent (${f.objectif})`);
  for (const c of p.cases) if (tropTot(t, p.age).has(c.region)) out.push(`case de départ ${c.region} pas encore exploitable`);
  // une case de départ peut être isolée exprès (deux_moities : Hautecombe coupée de la citadelle) : seulement sans trame
  if (!p.trame) for (const c of p.cases) if (!ok(c.region)) out.push(`case de départ ${c.region} hors d'atteinte`);
  for (const o of p.scenario.objectifs) {
    const r = (o.mesure as { region?: number } | undefined)?.region;
    if (typeof r === "number" && !ok(r)) out.push(`objectif ${o.id} : case ${r} hors d'atteinte`);
  }
  const m = p.scenario.objectif_final_mesure as { type?: string; region?: number } | undefined;
  if (m?.type === "possede" && m.region !== undefined && !ok(m.region)) out.push(`terre lointaine ${m.region} hors d'atteinte`);
  // Thomas, 2026-12-22 (« des objectifs irréalisables ») : une case à revendiquer n'est jamais une lande et se rejoint
  // de proche en proche depuis la citadelle (le jeu refuse une case non reliée) ; une case à explorer s'atteint
  const depart = p.cases.map((c) => c.region);
  const mesures = [...p.scenario.objectifs.map((o) => ({ id: o.id, m: o.mesure })), { id: "final", m: p.scenario.objectif_final_mesure }] as { id: string; m?: { type?: string; region?: number } }[];
  for (const [i, { id, m: me }] of mesures.entries()) {
    // D315 : ce que l'âge ne permet pas encore d'exploiter ne se revendique pas, et ne sert pas de passage
    const bloquees = new Set([...fermees, ...tropTot(t, ageObjectif(p.scenario.objectifs, p.age, i))]);
    const prenables = casesPrenables(t, [p.citadelle], bloquees), reliables = casesPrenables(t, [p.citadelle], bloquees, true);
    if (me?.type === "possede" && !prenables.has(me.region!)) out.push(`objectif ${id} : la case ${me.region} ne peut pas être revendiquée`);
    if (me?.type === "possede_tous") for (const r of (me as { regions?: number[] }).regions ?? []) if (!prenables.has(r)) out.push(`objectif ${id} : la case ${r} ne peut pas être revendiquée`);
    const nb = (me as { id?: string; but?: number } | undefined);
    if (me?.type === "construit" && nb?.id === "brasero" && p.trame && placesBraseros(t, p.citadelle, bloquees) < (nb.but ?? 1)) out.push(`objectif ${id} : pas assez de régions pour ${nb.but} braseros`);
    if (me?.type === "purifier") for (const r of (me as { regions?: number[] }).regions ?? []) if (!aPied(t, p.citadelle, fermees).has(r)) out.push(`objectif ${id} : la région ${r} ne s'atteint pas à pied`);
    if (me?.type === "aucune_case_isolee") for (const i of depart) if (t.cases[i].b !== "lac" && !reliables.has(i)) out.push(`objectif ${id} : la case ${i} ne peut pas être reliée`);
  }
  const rang = (id: string): number => { const i = p.scenario.objectifs.findIndex((o) => o.id === id); return i < 0 ? p.scenario.objectifs.length : i; };
  const closes = (o?: string): Set<number> => new Set([...fermees, ...(sc.fermees_jusqu_a ?? []).filter((f) => rang(f.objectif) > rang(o ?? "final")).flatMap((f) => f.regions)]);
  for (const r of originesCoupees(t, p.citadelle, (p.scenario as { attaques?: { objectif?: string; tuile?: number }[] }).attaques ?? [], closes)) out.push(`une bande née en ${r} ne peut pas marcher sur la citadelle`);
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
