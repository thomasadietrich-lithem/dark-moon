import test from "node:test";
import assert from "node:assert/strict";
import { prochainAge, TECHNOS } from "../src/data/technologies";

test("D453 : le blason mène à l'âge suivant, et à rien une fois l'Âge V atteint", () => {
  const acquis = new Set<string>();
  for (let a = 1; a <= 5; a++) {
    const t = TECHNOS.find((x) => x.ligne === "age" && x.age === a);
    if (t) acquis.add(t.id);
    const s = prochainAge(acquis);
    if (a === 5) assert.equal(s, undefined);
    else assert.ok(s && s.age === a + 1 && s.onglet, `après l'Âge ${a}`);
  }
});
