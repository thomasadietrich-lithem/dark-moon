import { aInfester } from "../src/sim/foyers";
// D444 : une escouade au bord d'un lac dégelé trouve de nouveau la terre, sans que le lac devienne un passage.
import { test } from "node:test";
import assert from "node:assert/strict";
import { quitteLac, relierRive } from "../src/render/rive";

const grille = (lignes: string[]): Uint8Array => Uint8Array.from(lignes.join("").split("").map((c) => (c === "#" ? 1 : 0)));

test("rive : la place entourée d'eau rejoint la terre toute proche", () => {
  const ok = grille(["##........", "##........", "##........"]);
  relierRive(ok, 10, 14); // ligne 1, colonne 4
  assert.deepEqual([...ok.slice(10, 20)], [1, 1, 4, 4, 1, 0, 0, 0, 0, 0]);
});
test("rive : trop loin de la terre, rien ne s'ouvre ; sur la terre, rien ne change", () => {
  const ok = grille(["##........"]);
  relierRive(ok, 10, 8);
  assert.deepEqual([...ok], [1, 1, 0, 0, 0, 0, 0, 0, 1, 0]);
  const sol = grille(["####"]);
  relierRive(sol, 4, 1);
  assert.deepEqual([...sol], [1, 1, 1, 1]);
});

test("D469 : au dégel, une bande restée sur la glace, ou de l'autre côté de l'eau, reparaît sur la rive", () => {
  const eau = (x: number) => x > 10 && x < 40;
  assert.equal(quitteLac([20, 0], [0, 0], true, eau), false, "glace : elle marche");
  assert.equal(quitteLac([20, 0], [0, 0], false, eau), true, "dégel : sur l'eau");
  assert.equal(quitteLac([60, 0], [0, 0], false, eau), true, "de l'autre côté de l'eau");
  assert.equal(quitteLac([60, 0], [45, 0], false, eau), false, "toujours sur la terre");
});

test("D469 : aucun foyer ne se pose sous une région à nous ou en cours de revendication", () => {
  const foyer = { tuile: 3, force: 1, depuis: 0 };
  assert.equal(aInfester(false, null, undefined), "infester");
  assert.equal(aInfester(false, "conquete", undefined), "attendre");
  assert.equal(aInfester(false, "possede", undefined), "faite");
  assert.equal(aInfester(false, "possede", foyer), "faite");
  assert.equal(aInfester(true, "possede", undefined), "attendre");
  assert.equal(aInfester(false, null, foyer), "attendre");
});
