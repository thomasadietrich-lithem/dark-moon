// D230 (Thomas, 2026-12-27) : personnages des parties libres, tous les textes que le joueur peut lire, suites comprises.
import { test } from "node:test";
import assert from "node:assert/strict";
import { genererPartie } from "../src/world/generation";
import { TRAMES } from "../src/data/trames";
import COMMUNS from "../src/data/trames/communs.json";
import SECRETS from "../src/data/lieux_secrets.json";
import { EV_INFLUENCE } from "../src/data/scenarios/influence";
import { SUITES_LIBRES, versionLibre } from "../src/data/scenarios/influence_libre";
import { EV_GENERIQUES } from "../src/data/scenarios/generiques";
import { NOMS_CAMPAGNE, NOMS_LIEUX_LIBRES, TITRES_LIBRES } from "./noms_libres";

/** Tous les textes d'un objet, sans les notes de travail ni la table anglaise. */
function textes(v: unknown, out: string[] = []): string[] {
  if (typeof v === "string") out.push(v);
  else if (Array.isArray(v)) for (const x of v) textes(x, out);
  else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) if (!["en", "libre"].includes(k) && !/^_?note/.test(k)) textes(x, out);
  return out;
}
const mot = (n: string): RegExp => new RegExp(`(?<![\\p{L}-])${n}(?![\\p{L}-])`, "u");
const LIBRES = [...TRAMES, COMMUNS, SECRETS].map((x) => textes(x)).flat();

test("partie libre : aucun nom de la campagne, suites des choix comprises", () => {
  const vus = [...LIBRES, ...EV_INFLUENCE.flatMap((e) => textes(versionLibre(e))), ...textes(EV_GENERIQUES)];
  for (let g = 1; g <= 120; g++) vus.push(...textes(genererPartie(g).scenario));
  for (const t of new Set(vus)) for (const n of NOMS_CAMPAGNE) assert.ok(!mot(n).test(t), `${n} : ${t}`);
});

test("les suites d'influence remplacées existent toujours dans la campagne", () => {
  const c = new Set(EV_INFLUENCE.flatMap((e) => textes(e)));
  for (const t of Object.keys(SUITES_LIBRES)) assert.ok(c.has(t), t);
});

test("partie libre : chaque personnage nommé a son titre ou son métier dès la première mention", () => {
  for (const t of LIBRES) for (const [n, titres] of Object.entries(TITRES_LIBRES)) {
    const i = t.search(mot(n));
    if (i < 0 || t.slice(0, i).endsWith("bourg d'")) continue;
    assert.ok(titres.some((x) => t.slice(0, i).toLowerCase().endsWith(`${x} `)), `${n} sans titre : ${t}`);
  }
});

test("partie libre : tout nom propre est déclaré (personnage avec son titre, ou lieu)", () => {
  const connus = new Set([...Object.keys(TITRES_LIBRES), ...NOMS_LIEUX_LIBRES]);
  const inconnus = new Set<string>();
  // au milieu d'une phrase, une majuscule signale un nom propre
  for (const t of LIBRES) for (const m of t.matchAll(/(?<=[\p{L},;’'] ?)(?<![\p{L}-])\p{Lu}\p{Ll}+(?:-\p{L}+)*/gu)) if (!connus.has(m[0])) inconnus.add(`${m[0]} (${t})`);
  assert.deepEqual([...inconnus], []);
});
