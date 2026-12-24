import test from "node:test";
import assert from "node:assert/strict";
import { ficheDesMorts } from "../src/sim/morts";
import { EV_GENERIQUES } from "../src/data/scenarios/generiques";

const fiches = EV_GENERIQUES.filter((g) => g.declencheur);

test("D74 : après des morts, chaque événement passe avant qu'un même revienne", () => {
  for (const saison of ["ete", "hiver"]) for (let depart = 0; depart < fiches.length; depart++) {
    const vues: string[] = [];
    for (let i = 0; i < 12; i++) vues.push(ficheDesMorts(fiches, vues, depart, saison)!.id);
    const possibles = fiches.filter((f) => !f.saisons || f.saisons.includes(saison)).length;
    assert.equal(new Set(vues.slice(0, possibles)).size, possibles);
    for (let i = 1; i < vues.length; i++) assert.notEqual(vues[i], vues[i - 1]);
    if (saison === "ete") assert.ok(!vues.includes("corps_gel"));
  }
});

test("D74 : les chapitres 2 à 5 ne commencent pas par le même événement", () => {
  const premiers = [2, 3, 4, 5].map((m) => ficheDesMorts(fiches, [], m - 2, "ete")!.id);
  assert.equal(new Set(premiers).size, 4);
});
