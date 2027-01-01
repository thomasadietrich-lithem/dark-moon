// D444 (« Ok » de Thomas, 2027-01-01) : trois règles de plus sur ce qui frustre, dont deux attendent une correction.
import { test } from "node:test";
import assert from "node:assert/strict";
import { gravesSeuils } from "../scripts/robot/frustration";
import { nouveautesDebut, objectifsLongs } from "../scripts/robot/durees.mjs";
import cibles from "../scripts/robot/cibles.json";
import { CAMPAGNE_2, MISSIONS } from "../src/data/missions";
import { ORDRE_C2 } from "../src/data/campagne2";

const ordre = ["1", "2", "3"], seuil = { max: 3, jours: 10 };
const partie = (mission: string, vus: Record<string, number>) => ({ mission, frustration: { vus } });

test("frustration : trois nouveautés au plus en dix jours, sans compter ce qu'un chapitre plus tôt a montré", () => {
  const un = partie("1", { a: 0, b: 50 }), deux = (v: Record<string, number>) => nouveautesDebut([un, partie("2", v)], ["1", "2"], ordre, seuil)[1];
  assert.deepEqual(deux({ a: 0, b: 1, c: 2, d: 3, e: 10 }), { mission: "2", noms: ["c", "d", "e"], juge: true, bloque: false });
  assert.equal(deux({ c: 2, d: 3, e: 4, f: 5 }).bloque, true);
  assert.equal(deux({ c: 2, d: 3, e: 4, f: 11 }).bloque, false);
  // chapitre 1 pas joué : on ne sait pas ce qui est connu
  assert.deepEqual(nouveautesDebut([partie("2", { c: 1, d: 1, e: 1, f: 1 })], ["2"], ordre, seuil).map((x) => [x.juge, x.bloque]), [[false, false]]);
});

test("frustration : l'ordre des chapitres suit le jeu", () => {
  assert.deepEqual(cibles.ordre, [...MISSIONS.map((_, i) => String(i + 1)), ...CAMPAGNE_2.map((s) => String(s.mission))].sort((a, b) => rang(a) - rang(b)));
});
const rang = (m: string): number => Number(m) <= 5 ? Number(m) : 10 + ORDRE_C2.indexOf(Number(m));

test("frustration : plus de la moitié des régions malades bloque, sauf si la règle attend", () => {
  assert.equal(gravesSeuils(0.5, { max: 0.5 }).length, 0);
  assert.equal(gravesSeuils(0.6, { max: 0.5 })[0].regle, "trop_de_malades");
  assert.equal(gravesSeuils(0.6, { max: 0.5, attend: "x" }).length, 0);
});

test("frustration : un objectif de plus de 200 jours se juge sur la médiane, la Lune Noire à part", () => {
  const b = (...j: number[]) => j.map((jours) => ({ mission: "5", issue: "victoire", menace: { mine: { jours }, final: { jours: 300 }, "?": { jours: 900 } } }));
  const juger = (l: ReturnType<typeof b>, attend?: string) => objectifsLongs(l, ["5"], { max: 200, sauf: ["5:final"], attend });
  assert.deepEqual(juger(b(90, 120, 480)), []);
  assert.deepEqual(juger(b(190, 210, 480)), [{ mission: "5", id: "mine", jours: 210, bloque: true }]);
  assert.equal(juger(b(190, 210, 480), "à revoir")[0].bloque, false);
});
