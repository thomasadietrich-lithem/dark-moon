/**
 * Une trame posée sur une partie tirée (fil MODE LIBRE, 2026-12-22) : le générateur choisit les cases de ses rôles
 * sur la carte, remplace « @role » et « @menace », rend les âges relatifs (« +1 ») et règle les crânes selon le niveau.
 * Code pur et déterministe (src/core/rng.ts).
 */
import { Rng } from "../core/rng";
import { TEXTES_OBJECTIFS, type Terrain } from "../data/generation";
import type { RoleTrame, Trame } from "../data/trames";

/** Cases choisies pour chaque rôle, ou null si la carte tirée n'en a pas qui conviennent. */
export function placerRoles(rng: Rng, t: Terrain, an: number[], citadelle: number, possedees: Set<number>, roles: RoleTrame[] = [], vises: Set<string> = new Set()): Record<string, number> | null {
  const prenables = vises.size ? casesPrenables(t, [citadelle]) : null;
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
      if (prenables && vises.has(r.id) && !prenables.has(i)) return false;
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
  const vu = new Set(depuis);
  const file = [...depuis];
  while (file.length) {
    const a = file.shift()!;
    if (t.cases[a].b === "lac") continue;
    for (const b of t.voisins[a] ?? []) {
      if (vu.has(b) || fermees.has(b) || t.cases[b].b === "landes" || (sansLac && t.cases[b].b === "lac")) continue;
      vu.add(b);
      file.push(b);
    }
  }
  return vu;
}

/**
 * Chaque lieu d'un objectif s'atteint-il pendant que les lieux des objectifs suivants sont encore fermés ? (« Le village
 * rayé des cartes », 2026-12-25 : Orsange, encore fermé, barrait la seule route du relais.)
 */
export function rolesAccessibles(t: Terrain, citadelle: number, tr: Trame, roles: Record<string, number>): boolean {
  const rang = (id: string) => { const i = tr.objectifs.findIndex((o) => o.id === id); return i < 0 ? tr.objectifs.length : i; };
  return tr.objectifs.every((o, i) => {
    const m = o.mesure as { type?: string; region?: unknown; id?: string; but?: number } | undefined;
    // des braseros à poser : assez de régions à prendre sans celles qui restent fermées (D243, « Le pays perdu » bloqué)
    if (m?.type === "construit" && m.id === "brasero") {
      const fermees = new Set((tr.roles ?? []).filter((r) => r.ferme_jusqu_a && rang(r.ferme_jusqu_a) > i).map((r) => roles[r.id]));
      return casesPrenables(t, [citadelle], fermees).size > (m.but ?? 1) + 3;
    }
    if (m?.type === "purifier") {
      const vus = aPied(t, citadelle, new Set((tr.roles ?? []).filter((r) => r.ferme_jusqu_a && rang(r.ferme_jusqu_a) > i).map((r) => roles[r.id])));
      return ((m as { regions?: string[] }).regions ?? []).every((r) => vus.has(roles[r.replace(/^@/, "")]));
    }
    // D331 (Thomas, 30/12 : « Je ne peux pas traverser le pont avec mes troupes », « Partie non réalisable ») : « La route
    // d'Hautecombe », Le Clos-Neuf (fermé jusqu'à un objectif suivant) barrait le seul chemin entre la citadelle et
    // Hautecombe ; on ne pouvait ni le revendiquer ni y passer. Relier doit se faire sans les régions encore fermées.
    if (m?.type === "aucune_case_isolee") {
      const r = (m as { relier?: string }).relier;
      if (typeof r !== "string") return true;
      const fermees = new Set((tr.roles ?? []).filter((x) => x.ferme_jusqu_a && rang(x.ferme_jusqu_a) > i).map((x) => roles[x.id]));
      return casesPrenables(t, [citadelle], fermees, true).has(roles[r.replace(/^@/, "")]);
    }
    if ((m?.type !== "possede" && m?.type !== "lieu") || typeof m.region !== "string") return true;
    const fermees = new Set((tr.roles ?? []).filter((r) => r.ferme_jusqu_a && rang(r.ferme_jusqu_a) > i).map((r) => roles[r.id]));
    const vus = m.type === "possede" ? casesPrenables(t, [citadelle], fermees) : new Set([citadelle]);
    if (m.type === "lieu") for (const a of vus) for (const b of t.voisins[a] ?? []) if (!fermees.has(b)) vus.add(b);
    return vus.has(roles[m.region.replace(/^@/, "")]);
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

/** Rôles que le joueur doit revendiquer ou relier (objectifs et fin) : leur case doit pouvoir être prise. */
export function rolesVises(tr: Trame): Set<string> {
  const out = new Set<string>();
  for (const m of [...tr.objectifs.map((o) => o.mesure), tr.objectif_final_mesure] as ({ type?: string; region?: unknown } | undefined)[]) {
    if (m?.type === "possede" && typeof m.region === "string") out.add(m.region.replace(/^@/, ""));
    if (m?.type === "possede_tous") for (const r of (m as { regions?: string[] }).regions ?? []) out.add(r.replace(/^@/, ""));
    if (m?.type === "aucune_case_isolee") for (const r of tr.roles ?? []) if (r.possede) out.add(r.id);
  }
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
