// D444 : une escouade au bord d'un lac dégelé trouve de nouveau la terre, sans que le lac devienne un passage.
import { test } from "node:test";
import assert from "node:assert/strict";
import { relierRive } from "../src/render/rive";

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
