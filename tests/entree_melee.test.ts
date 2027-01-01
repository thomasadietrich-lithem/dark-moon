import test from "node:test";
import assert from "node:assert/strict";
import { EntreesMelee, departCamp, eauSurLigne, type Chemin, type Point } from "../src/render/entree_melee";

/** Un lac entre x = 40 et x = 80, au-dessus de y = 100. */
const lac = (x: number, y: number) => x > 40 && x < 80 && y < 100;
const detour: Chemin = { pts: [[0, 50], [0, 110], [120, 110], [120, 50]], cum: [0, 60, 180, 240] };

test("entrée en mêlée : par la terre quand un lac coupe la ligne droite", () => {
  const E = new EntreesMelee(), o: Point = [0, 50], but: Point = [120, 50];
  assert.ok(eauSurLigne(o, but, lac) > 30);
  const ch = E.detour("1", o, but, lac, () => detour)!;
  assert.equal(ch, detour);
  for (let i = 1; i < ch.pts.length; i++) assert.equal(eauSurLigne(ch.pts[i - 1], ch.pts[i], lac), 0);
  // calculé une seule fois par combat
  assert.equal(E.detour("1", o, but, lac, () => { throw new Error("recalculé"); }), detour);
});

test("entrée en mêlée : ligne droite sur la terre ferme, sans calcul de chemin", () => {
  assert.equal(new EntreesMelee().detour("1", [0, 120], [120, 120], lac, () => { throw new Error("inutile"); }), null);
});

test("entrée en mêlée : chemin remis à plus tard, la troupe attend sur place ; aucun passage, on renonce", () => {
  const E = new EntreesMelee(), rien: Chemin = { pts: [[0, 50], [0, 50]], cum: [0, 0] };
  assert.deepEqual(E.detour("1", [0, 50], [120, 50], lac, () => rien)!.pts[1], [0, 50]);
  assert.equal(E.detour("1", [0, 50], [120, 50], lac, () => detour), detour);
  let r: Chemin | null = rien;
  for (let i = 0; i < 60; i++) r = E.detour("2", [0, 50], [120, 50], lac, () => rien);
  assert.equal(r, null);
});

test("entrée en mêlée : deux troupes de part et d'autre du lac ne partent pas du milieu de l'eau", () => {
  assert.deepEqual(departCamp([[0, 50], [120, 50]], lac), [0, 50]);
  assert.deepEqual(departCamp([[0, 120], [20, 120]], lac), [10, 120]);
});
