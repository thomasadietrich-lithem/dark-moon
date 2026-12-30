// Ouverture des chapitres de la campagne 2 (D297, D325) : src/data/campagne2.ts.
import { test } from "node:test";
import assert from "node:assert/strict";
import { chapitreOuvert } from "../src/data/campagne2";

/** Numéros (1 à 10) des chapitres ouverts, pour les chapitres gagnés donnés. */
const ouverts = (...gagnes: number[]): number[] => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter((n) => chapitreOuvert(n - 1, (i) => gagnes.includes(i + 1)));

test("D325 : après le chapitre 5, les deux branches s'ouvrent ensemble et le 10 dès qu'une est finie", () => {
  assert.deepEqual(ouverts(), [1]);
  assert.deepEqual(ouverts(1, 2), [1, 2, 3]);
  assert.deepEqual(ouverts(1, 2, 3, 4, 5), [1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(ouverts(1, 2, 3, 4, 5, 6), [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual(ouverts(1, 2, 3, 4, 5, 6, 7), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.deepEqual(ouverts(1, 2, 3, 4, 5, 7, 9), [1, 2, 3, 4, 5, 6, 7, 9, 10]);
});
