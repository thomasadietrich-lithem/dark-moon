import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { appliquerFactions, nombreFleches, pointsFaction, pointsPeur } from "../src/core/fleches";

test("D332 : une, deux, trois flèches vers le bas valent 5, 12 et au moins 20 points", () => {
  assert.deepEqual([-1, -2, -3].map((v) => pointsFaction(v, 0)), [-5, -12, -20]);
  for (const v of [-4, -5, -6, -9]) assert.ok(pointsFaction(v, 0) <= -20);
  for (const jour of [0, 400, 900]) for (let v = 1; v < 6; v++) assert.ok(pointsFaction(-v - 1, jour) < pointsFaction(-v, jour), `${v + 1} baisse plus que ${v}`);
});

test("D332 : le nombre de flèches suit la valeur écrite, trois au plus", () => {
  assert.deepEqual([-6, -3, -2, -1, 0, 1, 2, 3, 5].map(nombreFleches), [3, 3, 2, 1, 0, 1, 2, 3, 3]);
});

test("D332 / D419 : hausses de faction 5 / 9 / 14, Peur à 3,5 points par cran, jauges entre 0 et 100", () => {
  assert.equal(pointsFaction(1, 0), 5);
  assert.equal(pointsFaction(2, 0), 9);
  assert.equal(pointsFaction(3, 0), 14);
  assert.equal(pointsPeur(-2, 0), -7);
  const inf = { aristocrates: 68, miliciens: 10, clerge: 98 };
  appliquerFactions(inf, { a: -3, m: -3, c: 2 }, 0);
  assert.deepEqual(inf, { aristocrates: 48, miliciens: 0, clerge: 100 });
});

test("D332 : aucun autre endroit ne calcule l'effet ou les flèches d'un événement", () => {
  const main = readFileSync("src/main.ts", "utf8"), ui = readFileSync("src/ui/evenement.ts", "utf8");
  assert.ok(!/3\.5 \* multAnnee/.test(main));
  assert.equal(main.match(/appliquerFactions\(jeu/g)?.length, 3);
  assert.ok(ui.includes(".repeat(nombreFleches(v))"));
});
