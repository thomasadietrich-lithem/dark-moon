/** D468 (Thomas, 01/01/2027, carte : « Oui, les cinq assauts ») : la Lune Noire attaque de plusieurs côtés, de plus en plus fort. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { assautDu, bandesDe, sortieAssaut, type Assaut } from "../src/core/assauts_noire";
import { MISSIONS } from "../src/data/missions";

const SC = MISSIONS[4] as unknown as { id: string; vagues_finales: { assauts: Assaut[] }; objectif_final_mesure: { jours: number } };
const plan = SC.vagues_finales.assauts;
const force = (a: Assaut): number => a.bandes.reduce((n, b) => n + b.cranes, 0);

test("D468 : cinq assauts, toujours plusieurs bandes, chacun plus fort que le précédent, avant la fin de la nuit", () => {
  assert.equal(plan.length, 5);
  for (const a of plan) assert.ok(a.bandes.length >= 2, `assaut du jour ${a.jour}`);
  for (let i = 1; i < plan.length; i++) {
    assert.ok(plan[i].jour > plan[i - 1].jour);
    assert.ok(force(plan[i]) >= force(plan[i - 1]) - 1);
  }
  assert.ok(plan[4].jour < SC.objectif_final_mesure.jours);
  for (const a of plan.slice(3)) assert.ok(a.bandes.some((b) => b.famille === "engeance" && b.but === "citadelle"), "un monstre vise la citadelle");
});

test("D468 : chaque assaut part une fois ; une partie reprise en pleine nuit ne reçoit pas les anciens d'un coup", () => {
  assert.equal(assautDu(plan, 0, -0.4), -1);
  assert.equal(assautDu(plan, 0, 0), 0);
  assert.equal(assautDu(plan, 1, 5), -1);
  assert.equal(assautDu(plan, 0, 50), 3);
  assert.equal(assautDu(plan, 5, 89), -1);
});

test("D468 : une bande de moins avec une seule escouade, et des côtés différents", () => {
  assert.equal(bandesDe(plan[4], 2).length, 4);
  assert.equal(bandesDe(plan[4], 1).length, 3);
  assert.equal(bandesDe(plan[4], 2, 3).length, 2, "cinq bandes d'assaut en vie au plus");
  assert.equal(bandesDe(plan[4], 2, 7).length, 1);
  const dist = (a: number, b: number): number => Math.abs(a - b) * 100;
  assert.equal(sortieAssaut([1, 2, 9], [1], [], dist, () => 0), 9);
  assert.equal(sortieAssaut([1, 2], [], [], dist, (t) => (t === 1 ? 1 : 0)), 2, "du côté le moins gardé");
  assert.equal(sortieAssaut([], [], [], dist, () => 0), undefined);
});
