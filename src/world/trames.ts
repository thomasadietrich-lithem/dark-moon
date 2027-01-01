/**
 * Une trame posée sur une partie tirée (fil MODE LIBRE, 2026-12-22) : le générateur choisit les cases de ses rôles
 * sur la carte, remplace « @role » et « @menace », rend les âges relatifs (« +1 ») et règle les crânes selon le niveau.
 * Code pur et déterministe (src/core/rng.ts).
 */
import { Rng } from "../core/rng";
import { AGE_STOCK, BATIMENT_RESSOURCE } from "../data/batiments";
import { TEXTES_OBJECTIFS, type Terrain } from "../data/generation";
import type { RoleTrame, Trame } from "../data/trames";

/**
 * D315 (Thomas, 2026-12-30) : une région dont la ressource ne s'exploite pas encore à cet âge ne se revendique pas. Elle ne
 * peut donc ni être un lieu à prendre, ni servir de passage pour y arriver.
 */
export function tropTot(t: Terrain, age: number): Set<number> {
  const ageDe = (r?: string): number => { const k = r ? BATIMENT_RESSOURCE[r]?.produit : undefined; return k ? (AGE_STOCK as Record<string, number>)[k] ?? 1 : 1; };
  return new Set(t.cases.map((_, i) => i).filter((i) => ageDe(t.cases[i].r ?? undefined) > age));
}

/** Age sûr quand l'objectif n° `i` s'ouvre : celui du départ, relevé par les objectifs d'âge déjà finis. */
export function ageObjectif(objectifs: { mesure?: unknown }[], age: number, i: number): number {
  let a = age;
  for (const o of objectifs.slice(0, i)) {
    const m = o.mesure as { type?: string; but?: number | string } | undefined;
    if (m?.type === "age") a = Math.max(a, Math.min(5, typeof m.but === "string" ? age + Number(m.but.replace("+", "")) : m.but ?? a));
  }
  return a;
}

/** D315 : régions à prendre en plus du chemin le plus court pour rejoindre un lieu à revendiquer. */
const DETOUR_MAX = 1;

/** Cases choisies pour chaque rôle, ou null si la carte tirée n'en a pas qui conviennent. */
export function placerRoles(rng: Rng, t: Terrain, an: number[], citadelle: number, possedees: Set<number>, roles: RoleTrame[] = [], vises: Map<string, number> = new Map()): Record<string, number> | null {
  // `vises` : rôles à revendiquer, avec l'âge de la partie à ce moment-là (D315)
  const parAge = new Map<number, Map<number, number>>();
  const prenables = (id: string): Map<number, number> => {
    const a = vises.get(id)!;
    if (!parAge.has(a)) parAge.set(a, pasPrenables(t, [citadelle], tropTot(t, a)));
    return parAge.get(a)!;
  };
  const pris = new Set<number>([citadelle]);
  const out: Record<string, number> = {};
  const cache = new Map<number, number[]>();
  const dist = (i: number) => { if (!cache.has(i)) cache.set(i, anneauxSimples(t, i)); return cache.get(i)!; };
  const ou = (x: string) => (x === "citadelle" ? citadelle : out[x.replace(/^@/, "")]);
  for (const r of roles) {
    const loins = (Array.isArray(r.loin_de) ? r.loin_de : r.loin_de ? [r.loin_de] : []).map(ou).filter((x) => x !== undefined).map(dist);
    const ent = r.entre ? r.entre.map(ou) : null;
    const dEnt = ent && ent.every((x) => x !== undefined) ? [dist(ent[0]), dist(ent[1])] : null;
    const vois = r.voisine_de ? ou(r.voisine_de) : undefined;
    const cand = t.cases.map((c, i) => ({ c, i })).filter(({ c, i }) => {
      if (pris.has(i) || an[i] <= 0) return false;
      if (r.anneau && (an[i] < r.anneau[0] || an[i] > r.anneau[1])) return false;
      if (r.biomes && !r.biomes.includes(c.b)) return false;
      if (r.ressources && !(c.r && r.ressources.includes(c.r))) return false;
      if ((r.pas_lac ?? true) && c.b === "lac") return false;
      if (r.possede === false && possedees.has(i)) return false;
      // D315 : jamais un grand détour (« Avant eux », graine 106 : dix régions à prendre pour contourner un plateau de pierre)
      if (vises.has(r.id) && (prenables(r.id).get(i) ?? Infinity) > an[i] + DETOUR_MAX) return false;
      if (loins.some((d) => d[i] >= 0 && d[i] < 2)) return false;
      if (dEnt && dEnt[0][i] + dEnt[1][i] !== dEnt[0][ent![1]]) return false;
      if (vois !== undefined && !(t.voisins[vois] ?? []).includes(i)) return false;
      return true;
    });
    if (!cand.length) return null;
    // une case déjà à vous d'abord, pour un rôle « possede »
    const deja = r.possede ? cand.filter(({ i }) => possedees.has(i)) : [];
    // sinon, un biome préféré quand il y en a un (une friche se revendique à moitié prix)
    const mieux = r.prefere ? cand.filter(({ c }) => r.prefere!.includes(c.b)) : [];
    const l = deja.length ? deja : mieux.length ? mieux : cand;
    const { i } = l[rng.int(0, l.length - 1)];
    pris.add(i);
    out[r.id] = i;
  }
  return out;
}

/**
 * Cases que le joueur peut revendiquer de proche en proche depuis les siennes : jamais une lande (le jeu ne la propose
 * pas), et un lac se prend mais ne relie rien. `sansLac` : seulement ce qui relie vraiment (une route).
 */
export function casesPrenables(t: Terrain, depuis: number[], fermees: Set<number> = new Set(), sansLac = false): Set<number> {
  return new Set(pasPrenables(t, depuis, fermees, sansLac).keys());
}

/** Les mêmes cases, avec le nombre de régions à prendre pour rejoindre chacune. */
function pasPrenables(t: Terrain, depuis: number[], fermees: Set<number> = new Set(), sansLac = false): Map<number, number> {
  const vu = new Map(depuis.map((i) => [i, 0]));
  const file = [...depuis];
  while (file.length) {
    const a = file.shift()!;
    if (t.cases[a].b === "lac") continue;
    for (const b of t.voisins[a] ?? []) {
      if (vu.has(b) || fermees.has(b) || t.cases[b].b === "landes" || (sansLac && t.cases[b].b === "lac")) continue;
      vu.set(b, vu.get(a)! + 1);
      file.push(b);
    }
  }
  return vu;
}

/**
 * « Le cordeau » : tout ce qui est à plus de `pas` régions de la citadelle reste fermé. Les régions des rôles restent
 * ouvertes, avec un chemin le plus court jusqu'à la citadelle : sinon les bandes qui en sortent ne peuvent jamais marcher
 * sur vous (robot, cordeau : dernière vague bloquée derrière les cases fermées).
 */
export function fermeesAuDela(t: Terrain, an: number[], pas: number | undefined, roles: Record<string, number>): number[] {
  if (pas === undefined) return [];
  const garde = new Set<number>();
  for (let i of Object.values(roles)) {
    garde.add(i);
    while (an[i] > 1) {
      const prec = (t.voisins[i] ?? []).filter((j) => an[j] === an[i] - 1).sort((a, b) => a - b)[0];
      if (prec === undefined) break;
      garde.add(prec);
      i = prec;
    }
  }
  return an.map((_, i) => i).filter((i) => an[i] > pas && !garde.has(i));
}

/** Régions où l'on peut poser un brasero à cet âge : à revendiquer de proche en proche, sans la citadelle ni les lacs. */
export function placesBraseros(t: Terrain, citadelle: number, bloquees: Set<number>): number {
  return [...casesPrenables(t, [citadelle], bloquees, true)].filter((i) => i !== citadelle).length;
}
/** Régions de plus que le compte de braseros demandé : une région peut être prise par une bande ou tomber en ruine. */
export const MARGE_BRASEROS = 2;

/**
 * D443 (« Qui a ouvert la porte ? », libre:930131) : une bande née derrière une région encore fermée ne peut ni sortir ni
 * être attaquée, et l'objectif « détruire les squelettes » ne finit jamais. Rend les origines sans chemin à pied jusqu'à
 * la citadelle au moment de l'attaque. Une origine elle-même fermée est déplacée par le jeu : elle ne compte pas.
 */
export function originesCoupees(t: Terrain, citadelle: number, attaques: { objectif?: string; tuile?: number }[], fermees: (objectif?: string) => Set<number>): number[] {
  return attaques.filter((a) => a.tuile !== undefined && !fermees(a.objectif).has(a.tuile) && !aPied(t, citadelle, fermees(a.objectif)).has(a.tuile)).map((a) => a.tuile!);
}

/**
 * Chaque lieu d'un objectif s'atteint-il pendant que les lieux des objectifs suivants sont encore fermés ? (« Le village
 * rayé des cartes », 2026-12-25 : Orsange, encore fermé, barrait la seule route du relais.)
 */
export function rolesAccessibles(t: Terrain, citadelle: number, tr: Trame, roles: Record<string, number>, age: number, toujours: number[] = []): boolean {
  const rang = (id: string) => { const i = tr.objectifs.findIndex((o) => o.id === id); return i < 0 ? tr.objectifs.length : i; };
  const closes = (i: number): Set<number> => new Set([...toujours, ...(tr.roles ?? []).filter((r) => r.ferme_jusqu_a && rang(r.ferme_jusqu_a) > i).map((r) => roles[r.id])]);
  const origines = (tr.attaques ?? []).map((a) => { const x = a as { objectif?: string; tuile?: unknown }; return { objectif: x.objectif, tuile: typeof x.tuile === "string" ? roles[x.tuile.slice(1)] : undefined }; });
  if (originesCoupees(t, citadelle, origines, (o) => closes(rang(o ?? "final"))).length) return false;
  return [...tr.objectifs, { mesure: tr.objectif_final_mesure }].every((o, i) => {
    const m = o.mesure as { type?: string; region?: unknown; regions?: string[]; id?: string; but?: number } | undefined;
    const lieu = (r: string): number => roles[r.replace(/^@/, "")];
    const fermees = closes(i);
    const bloquees = new Set([...fermees, ...tropTot(t, ageObjectif(tr.objectifs, age, i))]);
    const prenables = casesPrenables(t, [citadelle], bloquees);
    // des braseros à poser : assez de régions à prendre sans celles qui restent fermées (D243, « Le pays perdu » bloqué)
    // D379 (contrôle du 1er janvier, « Le cordeau ») : sans les lacs, et palissade comprise ; il n'en restait que cinq pour six
    if (m?.type === "construit" && m.id === "brasero") return placesBraseros(t, citadelle, bloquees) >= (m.but ?? 1) + MARGE_BRASEROS;
    // des régions à tenir en tout : un peu de choix en plus du compte demandé (D315)
    if (m?.type === "regions") return prenables.size > (m.but ?? 1) + 2;
    if (m?.type === "possede_tous") return (m.regions ?? []).every((r) => prenables.has(lieu(r)));
    if (m?.type === "purifier") {
      const vus = aPied(t, citadelle, fermees);
      return (m.regions ?? []).every((r) => vus.has(lieu(r)));
    }
    // D331 (Thomas, 30/12 : « Je ne peux pas traverser le pont avec mes troupes ») : Relier doit se faire sans les régions
    // encore fermées (Le Clos-Neuf barrait le seul chemin vers Hautecombe), ni celles qu'on ne revendique pas à cet âge (D315)
    if (m?.type === "aucune_case_isolee") {
      const r = (m as { relier?: string }).relier;
      if (typeof r !== "string") return true;
      return casesPrenables(t, [citadelle], new Set([...fermees, ...tropTot(t, ageObjectif(tr.objectifs, age, i))]), true).has(lieu(r));
    }
    if (typeof m?.region !== "string") return true;
    if (m.type === "possede") return prenables.has(lieu(m.region));
    if (m.type !== "lieu") return true;
    const vus = new Set([citadelle]);
    for (const a of vus) for (const b of t.voisins[a] ?? []) if (!fermees.has(b)) vus.add(b);
    return vus.has(lieu(m.region));
  });
}

/**
 * D263 : objectif « purifier » d'une trame, 2 régions infestées en douce, 3 en normale, 4 en rude (ou `nombre`, par niveau).
 * La trame en liste quatre ; les lieux en trop ne sont pas posés.
 */
export function auNiveau(tr: Trame, niveau: number): Trame {
  const otes = new Set<string>();
  const objectifs = tr.objectifs.map((o) => {
    const m = o.mesure as { type?: string; regions?: string[]; nombre?: number[] } | undefined;
    if (m?.type !== "purifier" || !m.regions) return o;
    const { nombre, ...reste } = m, n = nombre?.[niveau - 1] ?? niveau + 1;
    for (const r of m.regions.slice(n)) otes.add(r.replace(/^@/, ""));
    return { ...o, mesure: { ...reste, regions: m.regions.slice(0, n) } };
  });
  return otes.size ? { ...tr, objectifs: objectifs as Trame["objectifs"], roles: (tr.roles ?? []).filter((r) => !otes.has(r.id)) } : { ...tr, objectifs: objectifs as Trame["objectifs"] };
}

/** Régions où une escouade peut aller à pied depuis la citadelle : ni lac, ni région encore fermée ; une lande se traverse. */
export function aPied(t: Terrain, citadelle: number, fermees: Set<number> = new Set()): Set<number> {
  const vu = new Set([citadelle]);
  for (const a of vu) for (const b of t.voisins[a] ?? []) if (!fermees.has(b) && t.cases[b].b !== "lac") vu.add(b);
  return vu;
}

/** Rôles que le joueur doit revendiquer ou relier (objectifs et fin), avec l'âge de la partie à ce moment-là : leur case doit pouvoir être prise. */
export function rolesVises(tr: Trame, age: number): Map<string, number> {
  // un lieu déjà à vous au départ suit la même règle : jamais une ressource qu'on ne peut pas encore exploiter
  const out = new Map<string, number>((tr.roles ?? []).filter((r) => r.possede).map((r) => [r.id, age]));
  [...tr.objectifs.map((o) => o.mesure), tr.objectif_final_mesure].forEach((x, i) => {
    const m = x as { type?: string; region?: unknown; regions?: string[] } | undefined, a = ageObjectif(tr.objectifs, age, i);
    const viser = (r: string): void => { const id = r.replace(/^@/, ""); out.set(id, Math.min(a, out.get(id) ?? a)); };
    if (m?.type === "possede" && typeof m.region === "string") viser(m.region);
    if (m?.type === "possede_tous") for (const r of m.regions ?? []) viser(r);
  });
  return out;
}

function anneauxSimples(t: Terrain, depart: number): number[] {
  const d = t.cases.map(() => -1);
  d[depart] = 0;
  const file = [depart];
  while (file.length) {
    const a = file.shift()!;
    for (const b of t.voisins[a] ?? []) if (d[b] < 0) { d[b] = d[a] + 1; file.push(b); }
  }
  return d;
}

/**
 * Recopie un morceau de trame en remplaçant « @role » (numéro de case) et « @menace » (famille d'ennemis). Une valeur
 * qui cite un rôle inconnu est une erreur de la trame : elle est signalée.
 */
export function remplacer<T>(v: T, roles: Record<string, number>, menace: string | undefined): T {
  if (typeof v === "string" && v.startsWith("@")) {
    const k = v.slice(1);
    if (k === "menace") return (menace ?? "squelettes") as unknown as T;
    if (k in roles) return roles[k] as unknown as T;
    throw new Error(`trame : rôle inconnu ${v}`);
  }
  if (Array.isArray(v)) return v.map((x) => remplacer(x, roles, menace)) as unknown as T;
  if (v && typeof v === "object") {
    const o: Record<string, unknown> = {};
    for (const [k, x] of Object.entries(v)) o[k] = remplacer(x, roles, menace);
    return o as T;
  }
  return v;
}

/** Objectifs de la trame pour cet âge de départ : « but » « +N » sur une mesure d'âge devient l'âge visé (au plus V). */
export function objectifsTrame(tr: Trame, age: number, roles: Record<string, number>, menace?: string): Trame["objectifs"] {
  const out: Trame["objectifs"] = [];
  for (const o of remplacer(tr.objectifs, roles, menace)) {
    const m = o.mesure as { type: string; but?: number | string } | undefined;
    if (m?.type === "age" && typeof m.but === "string") {
      const vise = Math.min(5, age + Number(m.but.replace("+", "")));
      if (vise <= age) continue;
      out.push({ ...o, texte: o.texte || TEXTES_OBJECTIFS.age[vise], mesure: { ...o.mesure!, but: vise } });
      continue;
    }
    out.push(o);
  }
  return out;
}

/**
 * Partie libre déjà commencée : reprend les textes et les mesures corrigés de sa trame, sans changer ses cases (les
 * rôles tirés restent ceux de la sauvegarde). Rend vrai si la partie a encore les mêmes objectifs, dans le même ordre.
 */
export function rafraichirTrame(sc: { trame?: string; titre?: string; objectifs: Trame["objectifs"]; objectif_final: string; objectif_final_mesure?: unknown; noms_lieux?: Record<number, string> }, trames: Trame[]): boolean {
  const tr = trames.find((x) => x.id === sc.trame);
  if (!tr || tr.objectifs.map((o) => o.id).join() !== sc.objectifs.map((o) => o.id).join()) return false;
  const role = (m: unknown): string | undefined => { const r = (m as { region?: unknown } | undefined)?.region; return typeof r === "string" ? r.slice(1) : undefined; };
  const noms: Record<number, string> = { ...(sc.noms_lieux ?? {}) };
  const nommer = (neuve: unknown, ancienne: unknown): void => {
    const nom = tr.roles?.find((r) => r.id === role(neuve))?.nom;
    const reg = (ancienne as { region?: unknown } | undefined)?.region;
    if (nom && typeof reg === "number") noms[reg] = nom;
  };
  sc.titre = tr.titre;
  sc.objectifs = sc.objectifs.map((o, i) => {
    const n = tr.objectifs[i];
    nommer(n.mesure, o.mesure);
    // une mesure qui cite un rôle garde la case déjà tirée ; les autres prennent la version corrigée
    return { ...o, texte: n.texte || o.texte, mesure: JSON.stringify(n.mesure ?? null).includes('"@') || (n.mesure as { type?: string } | undefined)?.type === "age" ? o.mesure : n.mesure };
  });
  sc.objectif_final = tr.objectif_final;
  nommer(tr.objectif_final_mesure, sc.objectif_final_mesure);
  sc.noms_lieux = noms;
  return true;
}

/** Ages de départ que la trame accepte. */
export function agesTrame(tr: Trame): (a: number) => boolean {
  const [a, b] = tr.depart?.age ?? [1, 5];
  return (x) => x >= a && x <= b;
}
