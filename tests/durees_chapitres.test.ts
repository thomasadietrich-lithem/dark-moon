// D444 (Thomas, 2027-01-01) : un chapitre de 3 minutes était en ligne. Aucun chapitre ne peut plus échapper au contrôle des durées.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CAMPAGNE_2, MISSIONS } from "../src/data/missions";
import { aRejouer, bloque, jugerDurees, rapportDurees, type Cibles } from "../scripts/robot/durees.mjs";
import cibles from "../scripts/robot/cibles.json";

const chapitres = [...MISSIONS, ...CAMPAGNE_2].map((s, i) => String(i < MISSIONS.length ? i + 1 : s.mission));
const { scripts } = JSON.parse(readFileSync("package.json", "utf8")) as { scripts: Record<string, string> };
const C: Cibles = { connus: { 11: { nom: "x", moyen: 7 } } };
const parties = (...m: number[]) => m.map((rejouee) => ({ mission: "11", issue: "victoire", minutes: { rejouee } }));
const juger = (m: number[], c = C, v = "0.0.474") => jugerDurees(parties(...m), ["11"], "moyen", c, v)[0].etat;

test("durées : chaque chapitre écrit a ses cibles et passe par le contrôle", () => {
  const connus = cibles.connus as Record<string, { moyen: number; habile: number }>;
  for (const m of chapitres) {
    assert.ok(connus[m]?.moyen > 0 && connus[m]?.habile > 0, `mission ${m} sans cible dans cibles.json`);
    const joue = (s: string): boolean => s.split(/&&|;/).some((x) => new RegExp(`jouer\\.mjs \\S*(?<!\\d)${m}(?!\\d)`).test(x));
    assert.ok(joue(scripts["controle:durees"]), `mission ${m} absente de controle:durees`);
    assert.ok(joue(`${scripts.controle}&&${scripts["controle:c2"]}`), `mission ${m} absente du contrôle`);
  }
  for (const p of ["moyen", "habile"]) assert.match(scripts["controle:durees"], new RegExp(`--profil ${p} --durees`));
  const flux = readFileSync(".github/workflows/robot.yml", "utf8");
  for (const s of ["controle", "controle:c2", "controle:durees"]) assert.ok(flux.includes(`npm run ${s}\n`), `${s} absent de robot.yml`);
});

test("durées : un chapitre trop court bloque, un chapitre à sa cible passe", () => {
  assert.equal(juger([2.8, 2.7, 2.9]), "court");
  assert.equal(juger([6.5, 6.4, 6.6]), "bon");
  assert.ok(bloque(jugerDurees(parties(2.8, 2.8, 2.8), ["11"], "moyen", C, "0.0.474")));
  // pas assez de victoires, ou pas de cible : on ne laisse pas passer sans avoir mesuré
  assert.equal(juger([6.5, 6.5]), "pas mesuré");
  assert.equal(juger([6.5, 6.5, 6.5], {}), "pas mesuré");
});

test("durées : un chapitre perdu une fois sur trois bloque, une défaite sur neuf passe", () => {
  const perdue = { mission: "11", issue: "défaite", cause: "peur", bloque: "x", graine: 1, minutes: { rejouee: 2 } };
  const avec = (v: number, d: number) => jugerDurees([...parties(...Array<number>(v).fill(6.5)), ...Array.from({ length: d }, () => perdue)], ["11"], "moyen", C, "0.0.474")[0].etat;
  assert.equal(avec(8, 1), "bon");
  assert.equal(avec(7, 2), "bon");
  assert.equal(avec(6, 3), "trop perdu");
});

test("durées : une dérogation s'arrête, ne couvre pas pire, et reste écrite", () => {
  const d: Cibles = { ...C, derogations: { 11: { moyen: 4, habile: 3, jusqua: "0.0.480", raison: "refonte" } } };
  assert.equal(juger([4, 4, 4], d), "dérogation");
  assert.equal(juger([3.4, 3.4, 3.4], d), "court");
  assert.equal(juger([4, 4, 4], d, "0.0.481"), "court");
  assert.match(rapportDurees(jugerDurees(parties(4, 4, 4), ["11"], "moyen", d, "0.0.480"), "moyen", () => "x"), /à dire à Thomas/);
  for (const [m, x] of Object.entries(cibles.derogations as Record<string, Record<string, unknown>>)) for (const k of ["moyen", "habile", "jusqua", "raison", "accord"]) assert.ok(x[k], `dérogation ${m} sans « ${k} »`);
});

test("durées : un chapitre qui bloque ou qui passe de justesse est rejoué avant d'être jugé", () => {
  const encore = (...m: number[]) => aRejouer(jugerDurees(parties(...m), ["11"], "moyen", C, "0.0.476")).length;
  assert.equal(encore(6.1, 6.1, 6.1), 1);
  assert.equal(encore(5, 5, 5), 1);
  assert.equal(encore(6.9, 6.9, 6.9), 0);
});
