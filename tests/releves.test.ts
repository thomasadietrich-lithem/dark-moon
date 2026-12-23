import { test } from "node:test";
import assert from "node:assert/strict";
import { comparer, courbe, place, relever, relevesNeufs } from "../src/core/releves";

const etat = (peur: number, population = 10) => ({ peur, stocks: { population, or: 5 }, influence: { aristocrates: 1, miliciens: 2, clerge: 3 } });
const partie = { victoire: true, jours: 300, morts: 2, peurMax: 30, objectifs: 5, total: 5, peurActive: true };
const repere = { victoire: true, jours: 300, morts: 2, peurMax: 30, objectifs: 5, total: 5, etapes: [50, 100, 150, 200, 290] };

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

test("comparaison : mieux, égalité, derrière", () => {
  assert.equal(comparer(partie, repere).issue, "egal");
  assert.equal(comparer({ ...partie, morts: 0 }, repere).issue, "mieux");
  assert.equal(comparer({ ...partie, jours: 400, peurMax: 60, morts: 0 }, repere).issue, "derriere");
  assert.equal(comparer({ ...partie, peurActive: false }, repere).reglettes.length, 2);
});

test("comparaison en défaite : objectifs au même jour, jamais « mieux » avec moins d'objectifs", () => {
  const d = comparer({ ...partie, victoire: false, jours: 160, objectifs: 3, morts: 0 }, repere);
  assert.deepEqual([d.issue, d.reglettes[0].quoi, d.reglettes[0].repere], ["mieux", "objectifs", 3]);
  assert.equal(comparer({ ...partie, victoire: false, jours: 160, objectifs: 1, morts: 0, peurMax: 5 }, repere).issue, "derriere");
});

test("réglettes : à droite, c'est mieux", () => {
  assert.ok(place({ quoi: "morts", moi: 1, repere: 4 }).moi > 0.5);
  assert.ok(place({ quoi: "jours", moi: 900, repere: 300 }).moi >= 0.04);
  assert.equal(place({ quoi: "morts", moi: 0, repere: 0 }).moi, 0.5);
});

test("comparaison après une défaite : gagner est toujours mieux, sinon les objectifs décident", () => {
  const perdue = { ...repere, victoire: false, jours: 120, objectifs: 2, morts: 0, peurMax: 10, etapes: [50, 100] };
  const v = comparer(partie, perdue);
  assert.deepEqual([v.issue, v.reglettes[0].quoi, v.reglettes[0].repere], ["mieux", "objectifs", 2]);
  assert.equal(comparer({ ...partie, victoire: false, objectifs: 1, morts: 0, peurMax: 5 }, perdue).issue, "derriere");
  assert.equal(comparer({ ...partie, victoire: false, objectifs: 3 }, perdue).issue, "mieux");
});

test("relevés : le jour de chaque objectif rempli", () => {
  const r = relevesNeufs();
  for (let j = 0; j <= 30; j++) relever(r, etat(20), j, 0, j < 12 ? 0 : j < 25 ? 1 : 2);
  assert.deepEqual(r.etapes, [12, 25]);
});
