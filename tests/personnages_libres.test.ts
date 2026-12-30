// D230 (Thomas, 2026-12-27) : personnages des parties libres, tous les textes que le joueur peut lire, suites comprises.
import { test } from "node:test";
import assert from "node:assert/strict";
import { genererPartie } from "../src/world/generation";
import { TRAMES } from "../src/data/trames";
import COMMUNS from "../src/data/trames/communs.json";
import SECRETS from "../src/data/lieux_secrets.json";
import { EV_INFLUENCE } from "../src/data/scenarios/influence";
import { SUITES_LIBRES, versionLibre } from "../src/data/scenarios/influence_libre";
import { EV_PRODUCTION } from "../src/data/scenarios/production";
import { EV_RESERVES } from "../src/data/scenarios/reserves_hautes";
import { EV_GENERIQUES } from "../src/data/scenarios/generiques";
import { NOMS_CAMPAGNE, NOMS_DE_FAMILLE, NOMS_LIEUX_LIBRES, NOMS_RETIRES, MOTS_RETIRES, TITRES_LIBRES, tropProches } from "./noms_libres";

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
  const vus = [...LIBRES, ...EV_INFLUENCE.flatMap((e) => textes(versionLibre(e))), ...textes(EV_GENERIQUES), ...textes(EV_PRODUCTION), ...textes(EV_RESERVES)];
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
    if (i < 0 || t.slice(0, i).endsWith("bourg de ")) continue;
    assert.ok(titres.some((x) => t.slice(0, i).toLowerCase().endsWith(`${x} `)), `${n} sans titre : ${t}`);
  }
});

test("partie libre : un personnage n'a jamais deux titres à la suite (« le soldat le déserteur Raoul »)", () => {
  const mots = [...new Set(Object.values(TITRES_LIBRES).flat())].join("|");
  const double = new RegExp(`(?<!\\p{L})(${mots}) (le |la |l')?(${mots}) \\p{Lu}`, "u");
  assert.ok(double.test("Le soldat le déserteur Raoul"));
  for (const t of LIBRES) assert.ok(!double.test(t), t);
});

test("partie libre : tout nom propre est déclaré (personnage avec son titre, ou lieu)", () => {
  const connus = new Set([...Object.keys(TITRES_LIBRES), ...NOMS_LIEUX_LIBRES]);
  const inconnus = new Set<string>();
  // au milieu d'une phrase, une majuscule signale un nom propre
  for (const t of LIBRES) for (const m of t.matchAll(/(?<=[\p{L},;’'] ?)(?<![\p{L}-])\p{Lu}\p{Ll}+(?:-\p{L}+)*/gu)) if (!connus.has(m[0])) inconnus.add(`${m[0]} (${t})`);
  assert.deepEqual([...inconnus], []);
});

test("partie libre : aucun prénom retiré, même dans une note ou en anglais", () => {
  const brut = JSON.stringify([TRAMES, COMMUNS, SECRETS]);
  for (const n of MOTS_RETIRES) for (const t of LIBRES) assert.ok(/^@?[a-z_]+$/.test(t) || !mot(n).test(t), `${n} : ${t}`); // un seul mot en minuscules = identifiant
  for (const n of NOMS_RETIRES) assert.ok(!mot(n).test(brut), `${n} : ${brut.slice(Math.max(0, brut.search(mot(n)) - 60)).slice(0, 160)}`);
});

test("prénoms : deux personnages n'ont jamais des prénoms trop proches, campagnes comprises (D235)", () => {
  assert.ok(tropProches("Isaut", "Ysolde") && tropProches("Ysault", "Ysolde"), "le cas signalé par Thomas doit être refusé");
  const noms = [...NOMS_CAMPAGNE.filter((n) => !NOMS_DE_FAMILLE.includes(n)), ...Object.keys(TITRES_LIBRES)];
  const refus: string[] = [];
  noms.forEach((a, i) => noms.slice(i + 1).forEach((b) => { const r = tropProches(a, b); if (r) refus.push(`${a} et ${b} : ${r}`); }));
  assert.deepEqual(refus, []);
});
