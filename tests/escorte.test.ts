/** D432 : l'escorte d'une charrette (src/core/escorte.ts). */
import test from "node:test";
import assert from "node:assert/strict";
import { avancerEscorte, departEscorte, regionCharrette, type TerrainEscorte } from "../src/core/escorte";
import { ESCORTE } from "../src/data/escorte";

const R = [42, 43, 44, 46];
const vivre = (e: ReturnType<typeof departEscorte>, de: number, a: number, t: (j: number) => TerrainEscorte) => {
  const n: string[] = [];
  for (let j = de; j <= a; j += 0.25) n.push(...avancerEscorte(e, j, t(j)));
  return n;
};

test("escorte : la charrette avance avec l'escouade, à côté ou une région devant, et arrive", () => {
  const e = departEscorte("x", R, 0);
  const n = vivre(e, 0, 40, () => ({ escouades: [{ tuile: R[Math.min(3, e.rang + 1)] }], bandes: [] }));
  assert.deepEqual(n, ["arrivee"]);
  assert.ok(e.finie && e.sacs === ESCORTE.sacs && e.rang === 3);
});

test("escorte : sans l'escouade elle attend, et personne ne lui prend rien", () => {
  const e = departEscorte("x", R, 0);
  assert.deepEqual(vivre(e, 0, 60, () => ({ escouades: [{ tuile: 29 }], bandes: [] })), []);
  assert.equal(e.arret, "attente");
  assert.equal(e.part, 0);
  // deux régions devant, c'est trop loin
  vivre(e, 60, 70, () => ({ escouades: [{ tuile: 44 }], bandes: [] }));
  assert.equal(e.part, 0);
});

test("escorte : une bande pille sac par sac, puis une nouvelle charrette part du début", () => {
  const e = departEscorte("x", R, 0);
  const n = vivre(e, 0, 3 * ESCORTE.joursParSac + ESCORTE.relance + 1, () => ({ escouades: [], bandes: [{ tuile: 42, pv: 5 }] }));
  assert.deepEqual(n, ["sac", "sac", "perdue", "repart"]);
  assert.equal(e.sacs, ESCORTE.sacs);
  assert.equal(regionCharrette(e), 42);
});

test("escorte : l'escouade sur place protège les sacs, une bande devant barre la route", () => {
  const e = departEscorte("x", R, 0);
  assert.deepEqual(vivre(e, 0, 20, () => ({ escouades: [{ tuile: 42 }], bandes: [{ tuile: 42, pv: 5 }] })), []);
  assert.equal(e.arret, "combat");
  vivre(e, 20, 40, () => ({ escouades: [{ tuile: 42 }], bandes: [{ tuile: 43, pv: 5 }] }));
  assert.equal(e.arret, "barree");
  assert.equal(e.sacs, ESCORTE.sacs);
});
