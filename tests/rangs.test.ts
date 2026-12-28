// D247 (Thomas, 2026-12-28 : « Mes soldats sont niveau 2 par défaut ») : le rang montré sur la carte, au combat et dans
// l'arbre doit être le même. Toute la carte passe par le rang affiché (1 à 3), le combat par le rang de recherche (0 à 2).
import { test } from "node:test";
import assert from "node:assert/strict";
import { rangDe, rangRecherche, typeAllie } from "../src/core/rangs";
import { STATS_RANG } from "../src/core/combat";
import { readFileSync } from "node:fs";

test("rang affiché et rang de recherche se répondent", () => {
  for (const r of [0, 1, 2]) {
    assert.equal(rangDe(r), r + 1, `recherche ${r} : rang ${r + 1} dans l'arbre`);
    assert.equal(rangRecherche(rangDe(r)), r);
    assert.equal(typeAllie(rangRecherche(rangDe(r))), typeAllie(r), "mêmes figurines sur la carte et au combat");
  }
  assert.equal(typeAllie(0), "milice", "sans recherche Armes : milice");
  assert.equal(STATS_RANG[rangRecherche(rangDe(0))].hommes, STATS_RANG[0].hommes, "même nombre d'hommes sur la carte");
});

test("la carte ne prend jamais le rang affiché pour un rang de recherche", () => {
  const carte = readFileSync("src/render/carte.ts", "utf8"), main = readFileSync("src/main.ts", "utf8");
  assert.doesNotMatch(carte, /typeAllie\((e|P)\.rang\)/, "carte.ts : typeAllie(rangRecherche(…)) attendu");
  assert.doesNotMatch(main, /STATS_RANG\[Math\.min\(2, rg\)\]/, "main.ts : rg est le rang affiché (1 à 3)");
});
