/** D464 (Thomas, 1/1/2027) : une escouade fait baisser le prix de sa région, puis seulement elle explore à côté. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { orPrise, prixBaisseEncore } from "../src/core/escouade_prix";

test("le prix de la région baisse d'1 or tous les 3 jours, jamais sous 3 or", () => {
  assert.deepEqual([0, 2.9, 3, 9, 21, 300].map((p) => orPrise(10, 0, p)), [10, 10, 9, 7, 3, 3]);
  assert.equal(orPrise(2, 0, 30), 2, "une friche à 2 or reste à 2 or");
  assert.equal(orPrise(10, 4, 0), 6);
});

test("la longue-vue attend que ce prix soit au plus bas, ni avant ni après", () => {
  for (const [base, remise] of [[10, 0], [12, 3], [23, 0], [4, 0]]) {
    for (let p = 0; p < 90; p += 0.5) {
      // tant que rester encore fait perdre de l'or, l'escouade s'occupe de sa région
      const reste = orPrise(base, remise, p) > orPrise(base, remise, 999);
      assert.equal(prixBaisseEncore(base, remise, p), reste, `base ${base}, jour ${p}`);
    }
  }
  assert.equal(prixBaisseEncore(3, 0, 0), false, "déjà au plancher : elle explore tout de suite");
});
