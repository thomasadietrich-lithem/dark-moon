import { test } from "node:test";
import assert from "node:assert/strict";
import { courbe, relever, relevesNeufs } from "../src/core/releves";

const etat = (peur: number, population = 10) => ({ peur, stocks: { population, or: 5 }, influence: { aristocrates: 1, miliciens: 2, clerge: 3 } });

test("relevés : un point tous les 10 jours, plus hauts et temps réel gardés", () => {
  const r = relevesNeufs();
  for (let j = 0; j <= 25; j++) relever(r, etat(j === 13 ? 80 : 20, j === 4 ? 15 : 10), j, j === 5 ? 3600 : 0.5);
  assert.deepEqual(r.points.map((p) => p[0]), [0, 10, 13, 23]);
  assert.equal(Math.max(...r.points.map((p) => p[1])), r.peurMax, "le sommet de la Peur est sur la courbe");
  assert.equal(r.peurMax, 80);
  assert.equal(r.popMax, 15);
  assert.equal(r.secondes, 25 * 0.5 + 1);
  assert.deepEqual(courbe(r, etat(40), 25).map((p) => p[1]), [20, 20, 80, 20, 40]);
  assert.equal(courbe(r, etat(40), 23).length, 4);
});

test("relevés : une Peur qui monte sans cesse n'ajoute pas un point par jour", () => {
  const r = relevesNeufs();
  for (let j = 0; j <= 100; j += 0.25) relever(r, etat(j), j, 0);
  assert.ok(r.points.length <= 14, `${r.points.length} points`);
  assert.equal(r.points[r.points.length - 1][1], 100);
});
