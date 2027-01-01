import test from "node:test";
import { readFileSync } from "node:fs";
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

test("D453 : le blason d'âge ouvre la roue de la citadelle, pas l'arbre, et le passage d'âge y reste pendant un chantier", () => {
  const src = readFileSync("src/main.ts", "utf8");
  const corps = (nom: string): string => src.slice(src.indexOf(`function ${nom}(`), src.indexOf("\n}\n", src.indexOf(`function ${nom}(`)));
  assert.match(corps("jeuTap"), /posAgePret\(\)[\s\S]{0,160}return ouvrirRoueAge\(\)/);
  assert.match(corps("ouvrirRoueAge"), /c\.passage \? \{ \.\.\.c, deplie: true \}/);
  assert.match(corps("choixRegion"), /placesLibres\(id\) <= 0\) return id === map\.citadelle \? \[choixAge\(\)/);
});
