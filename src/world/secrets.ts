/**
 * Lieux secrets des parties libres (D108, Thomas, 2026-12-25) : une friche sur deux environ cache un lieu, avec un petit
 * choix et une trace qui reste ; un ou deux lieux vraiment rares par partie. Le tirage a son propre hasard, tiré de la
 * graine : le reste de la partie ne bouge pas. Contenu : src/data/lieux_secrets.json.
 */
import { Rng } from "../core/rng";
import DONNEES from "../data/lieux_secrets.json";
import DESSINS from "../data/lieux_libres.json";
import type { Terrain } from "../data/generation";
import type { Evenement } from "../data/scenarios/s01";

export interface LieuSecret { id: string; dessin: string; rare?: boolean; evenement: Evenement }
export interface SecretPose { region: number; id: string }

export const LIEUX_SECRETS = DONNEES.lieux as unknown as LieuSecret[];
/** Part des friches libres qui cachent un lieu, et nombre de lieux rares par partie. */
export const PART_SECRETS = 0.5;
export const RARES_PAR_PARTIE: [min: number, max: number] = [1, 2];

const parId = new Map(LIEUX_SECRETS.map((l) => [l.id, l]));
export const secretDe = (id: string): LieuSecret | undefined => parId.get(id);

/** Dessins déjà pris par les lieux de l'intrigue : le joueur ne doit pas les confondre avec un secret. */
export function dessinsDeTrame(trame: string): Set<string> {
  const l = Object.entries(DESSINS.lieux as Record<string, { role: string; aussi?: string[]; ressemble?: string[] }>);
  // « ressemble » : un autre dessin que le joueur confondrait avec celui de l'intrigue (deux tours en ruine)
  return new Set(l.filter(([, x]) => [x.role, ...(x.aussi ?? [])].some((r) => r.startsWith(`${trame}.`))).flatMap(([k, x]) => [k, ...(x.ressemble ?? [])]));
}

/** `exclues` : cases visibles au départ, fermées, ou visées par l'intrigue. `an` : pas à pied depuis la citadelle (−1 : hors d'atteinte). */
export function tirerSecrets(graine: number, t: Terrain, an: number[], exclues: Set<number>, dessinsPris: Set<string>): SecretPose[] {
  const rng = new Rng((Math.imul(graine, 0x85ebca6b) ^ 0x10ca1) >>> 0);
  const melanger = <T>(l: T[]): T[] => { for (let i = l.length - 1; i > 0; i--) { const k = rng.int(0, i); [l[i], l[k]] = [l[k], l[i]]; } return l; };
  const friches = melanger(t.cases.map((c, i) => ({ c, i })).filter(({ c, i }) => c.b === "friche" && an[i] > 0 && !exclues.has(i)).map(({ i }) => i));
  const nb = Math.ceil(friches.length * PART_SECRETS);
  const rares = rng.int(RARES_PAR_PARTIE[0], RARES_PAR_PARTIE[1]);
  const pris = new Set(dessinsPris);
  const choisis: LieuSecret[] = [];
  const prendre = (l: LieuSecret[], max: number): void => {
    for (const s of melanger([...l])) {
      if (max <= 0 || choisis.length >= nb) return;
      if (pris.has(s.dessin)) continue;
      pris.add(s.dessin);
      choisis.push(s);
      max--;
    }
  };
  prendre(LIEUX_SECRETS.filter((s) => s.rare), rares);
  prendre(LIEUX_SECRETS.filter((s) => !s.rare), nb);
  return choisis.map((s, k) => ({ region: friches[k], id: s.id })).sort((a, b) => a.region - b.region);
}
