/** D463 (Thomas, 01/01/2027, demande répétée) : un compteur ne manque jamais quand l'âge ouvre sa ressource. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { compteursDus, COMPTEUR_DEVOILE } from "../src/core/compteurs";
import { AGE_STOCK } from "../src/data/batiments";
import { MISSIONS } from "../src/data/missions";
import { Devoilement } from "../src/ui/devoilement";
import type { RegleDevoilement } from "../src/data/scenarios/s01";

const TOUT = ["nourriture", "bois", "argile", "pierre", "fer"];

test("D463 : l'âge et la carte suffisent, sans attendre un bâtiment ni un stock", () => {
  assert.ok(!compteursDus(2, {}, TOUT).has("pierre"), "pas avant l'âge III (D315)");
  assert.ok(compteursDus(3, { pierre: 0 }, TOUT).has("pierre"));
  assert.ok(!compteursDus(4, {}, ["bois", "pierre"]).has("fer"), "pas de fer sur cette carte, pas de compteur");
  assert.ok(compteursDus(4, { fer: 2 }, ["bois"]).has("fer"), "une réserve se voit toujours");
});

test("D463 : dans les cinq chapitres, aucun compteur n'attend un objectif quand l'âge est atteint", () => {
  const g = globalThis as { document?: unknown }, avant = g.document;
  g.document = { createElement: () => ({}), head: { appendChild: () => 0 }, addEventListener: () => 0 };
  try {
    const caches: string[] = [];
    for (const s of MISSIONS as unknown as { id: string; devoilement?: RegleDevoilement[] }[])
      for (const age of [1, 2, 3, 4, 5]) {
        const dev = new Devoilement(() => undefined);
        dev.charger(s.devoilement, false, []);
        dev.verifier({ objDebut: {}, objFin: {}, evenementsFaits: [], saison: "ete", compteurs: compteursDus(age, {}, TOUT) });
        for (const [el, k] of Object.entries(COMPTEUR_DEVOILE)) if (AGE_STOCK[k!] <= age && !dev.actif(el)) caches.push(`${s.id} : ${el} à l'âge ${age}`);
      }
    assert.deepEqual(caches, []);
  } finally { g.document = avant; }
});
