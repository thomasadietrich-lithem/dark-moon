import assert from "node:assert/strict";
import { test } from "node:test";
import { etoilesFin, Jeu } from "../src/core/jeu";

test("D229 : les morts d'un choix d'événement ne coûtent pas d'étoile, les autres si", () => {
  const j = new Jeu();
  j.mortsMission = 9; j.mortsImposes = 2; j.mortsChoisies = 4;
  assert.equal(j.mortsEtoiles, 3);
  assert.equal(etoilesFin(100, 0, j.mortsEtoiles, 0, 400), 5);
  j.mortsMission = 12; // trois morts de faim en plus
  assert.equal(etoilesFin(100, 0, j.mortsEtoiles, 0, 400), 4);
});
