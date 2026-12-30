// Campagne 2 (D297, D325, D326) : ordre, ouverture et progression des dix chapitres.
import { test } from "node:test";
import assert from "node:assert/strict";
import { chapitreOuvert, gagneesC2, ORDRE_C2 } from "../src/data/campagne2";
import { CAMPAGNE_2 } from "../src/data/missions";

/** Numéros (1 à 10) des chapitres ouverts, pour les chapitres gagnés donnés. */
const ouverts = (...gagnes: number[]): number[] => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter((n) => chapitreOuvert(n - 1, (i) => gagnes.includes(i + 1)));
const jusque = (n: number): number[] => Array.from({ length: n }, (_, i) => i + 1);

test("D326 : sept chapitres à la suite, puis 8 et 9 ensemble, et le 10 dès que l'un des deux est fini", () => {
  assert.deepEqual(ouverts(), [1]);
  assert.deepEqual(ouverts(1, 2), [1, 2, 3]);
  assert.deepEqual(ouverts(...jusque(7)), jusque(9));
  assert.deepEqual(ouverts(...jusque(8)), jusque(10));
  assert.deepEqual(ouverts(...jusque(7), 9), jusque(10));
});

test("D326 : l'ancienne progression est gardée à sa nouvelle place", () => {
  assert.deepEqual(gagneesC2(null, null), []);
  // deux anciens chapitres finis : missions 6 et 7, devenues les chapitres 3 et 4 ; le 5 reste ouvert
  const g = gagneesC2(null, "2");
  assert.deepEqual(g, [6, 7]);
  assert.deepEqual(ouverts(...g.map((m) => ORDRE_C2.indexOf(m) + 1)), [1, 3, 4, 5]);
  assert.deepEqual(gagneesC2("[6,11]", "2").sort((a, b) => a - b), [6, 7, 11]);
  assert.deepEqual(gagneesC2("abîmée", "1"), [6]);
});

test("D326 : chaque chapitre écrit a sa place dans l'ordre", () => {
  assert.equal(new Set(ORDRE_C2).size, 10);
  for (const s of CAMPAGNE_2) assert.ok(ORDRE_C2.includes(s.mission ?? 0), s.id);
});
