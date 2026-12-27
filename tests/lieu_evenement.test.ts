import assert from "node:assert/strict";
import { test } from "node:test";
import { regionEvenement, terrainsVoulus, type RegionTenue } from "../src/core/lieu_evenement";
import DONNEES from "../src/data/lieux_evenements.json";

const R = (id: number, biome: string, batiment?: string, occupee = false): RegionTenue => ({ id, biome, batiment, occupee });

test("D201 : terrain voulu dans les frontières, sinon la citadelle", () => {
  // les rats : les Champs d'abord, puis un pré
  assert.deepEqual(terrainsVoulus("rats"), ["champs", "pre"]);
  assert.equal(regionEvenement("rats", [R(1, "pre"), R(2, "pre", "champs"), R(3, "bois")], 7), 2);
  assert.equal(regionEvenement("rats", [R(1, "pre"), R(3, "bois")], 7), 1);
  assert.equal(regionEvenement("rats", [R(3, "bois")], 7), undefined, "ni Champs ni pré : la citadelle");
  assert.equal(regionEvenement("evenement_sans_terrain", [R(1, "pre")], 7), undefined);
  assert.equal(regionEvenement("registre", [R(6, "bois"), R(7, "pre")], 7), 6, "une région nommée");
});

test("D201 : régions variées, libres d'abord, et même tirage pour la même graine", () => {
  const l = [R(1, "bois"), R(2, "bois"), R(3, "bois", undefined, true)];
  for (let g = 0; g < 50; g++) {
    const r = regionEvenement("guetteur", l, g, 1);
    assert.equal(r, 2, "ni la région occupée, ni la dernière servie");
    assert.equal(regionEvenement("guetteur", l, g), regionEvenement("guetteur", [...l].reverse(), g));
  }
  assert.equal(regionEvenement("guetteur", [l[2]], 1, 3), 3, "faute de mieux, la seule qui convient");
});

test("D201 : la table ne cite que des biomes, des bâtiments ou des régions qui existent", () => {
  const connus = new Set(["pre", "bois", "friche", "montagne", "argile", "lac", "champs", "elevage", "pecheurs", "scierie", "briqueterie", "carriere", "mine", "maisons"]);
  for (const [id, l] of Object.entries(DONNEES.lieux)) for (const x of l) assert.ok(connus.has(x) || /^\d+$/.test(x), `${id} : ${x}`);
});
