// D444 (« Ok » de Thomas, 2027-01-01) : trois règles de plus sur ce qui frustre, dont deux attendent une correction.
import { test } from "node:test";
import assert from "node:assert/strict";
import { gravesSeuils } from "../scripts/robot/frustration";
import { objectifsLongs } from "../scripts/robot/durees.mjs";

const S = { nouveautes: { max: 3 }, part_malades: { max: 0.5 } };
const regles = (debut: string[], part: number, s?: Parameters<typeof gravesSeuils>[2]) => gravesSeuils(debut, part, s).map((g) => g.regle);

test("frustration : plus de trois nouveautés en dix jours bloque dès maintenant", () => {
  assert.deepEqual(regles(["a", "b", "c"], 0), []);
  assert.deepEqual(regles(["a", "b", "c", "d"], 0), ["trop_de_nouveautes"]);
});

test("frustration : plus de la moitié des régions malades bloque, sauf si la règle attend", () => {
  assert.deepEqual(regles([], 0.5, S), []);
  assert.deepEqual(regles([], 0.6, S), ["trop_de_malades"]);
  assert.deepEqual(regles([], 0.6, { ...S, part_malades: { max: 0.5, attend: "x" } }), []);
});

test("frustration : un objectif de plus de 200 jours se juge sur la médiane, la Lune Noire à part", () => {
  const b = (...j: number[]) => j.map((jours) => ({ mission: "5", issue: "victoire", menace: { mine: { jours }, final: { jours: 300 }, "?": { jours: 900 } } }));
  const juger = (l: ReturnType<typeof b>, attend?: string) => objectifsLongs(l, ["5"], { max: 200, sauf: ["5:final"], attend });
  assert.deepEqual(juger(b(90, 120, 480)), []);
  assert.deepEqual(juger(b(190, 210, 480)), [{ mission: "5", id: "mine", jours: 210, bloque: true }]);
  assert.equal(juger(b(190, 210, 480), "à revoir")[0].bloque, false);
});
