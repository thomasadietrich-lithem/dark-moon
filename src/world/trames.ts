/**
 * Une trame posée sur une partie tirée (fil MODE LIBRE, 2026-12-22) : le générateur choisit les cases de ses rôles
 * sur la carte, remplace « @role » et « @menace », rend les âges relatifs (« +1 ») et règle les crânes selon le niveau.
 * Code pur et déterministe (src/core/rng.ts).
 */
import { Rng } from "../core/rng";
import { TEXTES_OBJECTIFS, type Terrain } from "../data/generation";
import type { RoleTrame, Trame } from "../data/trames";

/** Cases choisies pour chaque rôle, ou null si la carte tirée n'en a pas qui conviennent. */
export function placerRoles(rng: Rng, t: Terrain, an: number[], citadelle: number, possedees: Set<number>, roles: RoleTrame[] = []): Record<string, number> | null {
  const pris = new Set<number>([citadelle]);
  const out: Record<string, number> = {};
  for (const r of roles) {
    const loin = r.loin_de ? out[r.loin_de.replace(/^@/, "")] : undefined;
    const anLoin = loin !== undefined ? anneauxSimples(t, loin) : null;
    const cand = t.cases.map((c, i) => ({ c, i })).filter(({ c, i }) => {
      if (pris.has(i) || an[i] <= 0) return false;
      if (r.anneau && (an[i] < r.anneau[0] || an[i] > r.anneau[1])) return false;
      if (r.biomes && !r.biomes.includes(c.b)) return false;
      if (r.ressources && !(c.r && r.ressources.includes(c.r))) return false;
      if ((r.pas_lac ?? true) && c.b === "lac") return false;
      if (r.possede !== undefined && r.possede !== possedees.has(i) && !(r.possede && an[i] === 1)) return false;
      if (anLoin && anLoin[i] >= 0 && anLoin[i] < 2) return false;
      return true;
    });
    if (!cand.length) return null;
    // une case déjà à vous d'abord, pour un rôle « possede »
    const deja = r.possede ? cand.filter(({ i }) => possedees.has(i)) : [];
    const { i } = (deja.length ? deja : cand)[rng.int(0, (deja.length ? deja : cand).length - 1)];
    pris.add(i);
    out[r.id] = i;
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
      out.push({ ...o, texte: TEXTES_OBJECTIFS.age[vise] ?? o.texte, mesure: { ...o.mesure!, but: vise } });
      continue;
    }
    out.push(o);
  }
  return out;
}

/** Ages de départ que la trame accepte. */
export function agesTrame(tr: Trame): (a: number) => boolean {
  const [a, b] = tr.depart?.age ?? [1, 5];
  return (x) => x >= a && x <= b;
}
