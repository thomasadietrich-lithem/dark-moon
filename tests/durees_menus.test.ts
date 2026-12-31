import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("D430 : aucune durée de recherche ou de construction dans les menus (roue, ruban, arbre)", () => {
  for (const f of ["radial", "arbre", "maladie"]) {
    const s = readFileSync(`src/ui/${f}.ts`, "utf8").replace(/^\s*(\/\/|\*|\/\*).*$/gm, "");
    assert.doesNotMatch(s, /⌛|⏳/, `${f} : sablier`);
    assert.doesNotMatch(s, /(textContent|innerHTML|append|tr)\b[^;\n]*(dureeRecherche\(|\bc\.duree\b|enCours\.fin\b)/, `${f} : durée écrite`);
  }
});
