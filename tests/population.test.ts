/** D402 : onglet Population, morts de faim, de froid, de maladie et autres. */
import test from "node:test";
import assert from "node:assert/strict";
import { bilanDeparts, bilanMorts } from "../src/core/morts";
import { Jeu } from "../src/core/jeu";

test("D402 : les morts comptent 30 jours dans la première colonne, toute la partie dans la seconde", () => {
  const j = new Jeu();
  j.compterMorts("faim", 3, 10);
  j.compterMorts("froid", 1, 20);
  j.compterMorts("maladie", 2, 35);
  j.compterMorts("evenement:x", 2, 36);
  j.compterMorts("escouade", 4, 36);
  j.compterMorts("faim", 0, 37);
  const b = bilanMorts(j.mortsRecentes, j.causesMorts, 41);
  assert.deepEqual(b.faim, { mois: 0, total: 3 });
  assert.deepEqual(b.froid, { mois: 1, total: 1 });
  assert.deepEqual(b.maladie, { mois: 2, total: 2 });
  assert.deepEqual(b.autres, { mois: 6, total: 6 });
  assert.equal(Object.values(b).reduce((a, x) => a + x.total, 0), 12);
});

test("D373 : les départs se comptent à part des morts, sur 30 jours et sur la partie", () => {
  const j = new Jeu();
  j.compterDeparts("terreur", 1, 5);
  j.compterDeparts("evenement", 3, 40);
  j.compterDeparts("terreur", 0, 41);
  assert.deepEqual(bilanDeparts(j.departsRecents, j.departsTotal, 45), { mois: 3, total: 4 });
  assert.deepEqual(j.causesMorts, {});
});
