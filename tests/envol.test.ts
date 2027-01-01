import test from "node:test";
import assert from "node:assert/strict";
import { ancienAge, ATTENTE_ENVOL_MAX, etapeEnvol } from "../src/core/envol";

const D = 3.7, A = 2.5;
test("D449 : le chiffre de l'âge ne reste jamais bloqué, quoi qu'il y ait à l'écran", () => {
  for (const visible of [true, false]) for (const fenetre of [true, false]) {
    let debut = -1, fin = -1;
    for (let t = 0; t < 40 && fin < 0; t += 0.05) {
      const e = etapeEnvol(0, debut, t, D, visible, fenetre);
      if (e === "vole" && debut < 0) debut = t;
      if (e === "fini") fin = t;
    }
    assert.ok(fin >= 0 && fin <= ATTENTE_ENVOL_MAX + D + 0.2, `visible ${visible}, fenêtre ${fenetre} : fini à ${fin}`);
  }
});
test("D449 : l'envol attend la fermeture d'une fenêtre, et s'arrête si un menu s'ouvre", () => {
  assert.equal(etapeEnvol(0, -1, 3, D, true, true), "attend");
  assert.equal(etapeEnvol(0, -1, 3, D, true, false), "vole");
  assert.equal(etapeEnvol(0, 3, 4, D, false, false), "fini");
});
test("D449 : la lune montre le vrai âge dès l'arrivée, et au plus tard à la fin de l'attente", () => {
  assert.ok(ancienAge(0, 1, 2, A) && !ancienAge(0, 1, 1 + A, A));
  assert.ok(ancienAge(0, -1, 5, A) && !ancienAge(0, -1, ATTENTE_ENVOL_MAX + 0.1, A));
});
