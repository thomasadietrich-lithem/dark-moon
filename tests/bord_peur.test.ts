import test from "node:test";
import assert from "node:assert/strict";
import { niveauBord } from "../src/data/bord_peur";

test("D336 : l'ombre du bord apparaît à 70 de Peur et se renforce à 90, comme la jauge", () => {
  assert.deepEqual([0, 69, 70, 89, 90, 100].map(niveauBord), [0, 0, 1, 1, 2, 2]);
});
