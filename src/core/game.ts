/**
 * État de la partie. Logique pure : n'importe jamais l'affichage, n'utilise jamais Math.random.
 * Pour l'instant, une partie vide : seulement sa graine et son générateur de hasard.
 */
import { Rng } from "./rng";
import { SAVE_VERSION, SAVE_VERSIONS_LUES } from "../data/version";

export interface Game {
  seed: number;
  rng: Rng;
}

export function newGame(seed: number): Game {
  return { seed: seed >>> 0, rng: new Rng(seed) };
}

export interface SaveData {
  version: number;
  seed: number;
  rngState: number;
}

export function save(g: Game): SaveData {
  return { version: SAVE_VERSION, seed: g.seed, rngState: g.rng.getState() };
}

export function load(d: SaveData): Game | null {
  if (!SAVE_VERSIONS_LUES.includes(d.version)) return null;
  return { seed: d.seed, rng: Rng.fromState(d.rngState) };
}
