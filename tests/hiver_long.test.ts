/** D372 (Thomas, 2026-12-31) : le flocon des widgets suit la vraie durée de l'hiver, mars compris en Hiver long. */
import test from "node:test";
import assert from "node:assert/strict";
import { Jeu } from "../src/core/jeu";
import { REGLAGES } from "../src/core/calendrier";

test("D372 : en février, une réserve qui tient jusqu'à fin février mais pas mars n'alerte qu'en Hiver long", () => {
  const zero = new Proxy({}, { get: () => 0 }) as never;
  const j = new Jeu();
  j.moisEnCours = 1; // février
  (j as unknown as { production: () => never }).production = () => zero;
  (j as unknown as { consommation: () => unknown }).consommation = () => new Proxy({ nourriture: 10 }, { get: (o: Record<string, number>, k: string) => o[k] ?? 0 });
  j.stocks.nourriture = 15;
  j.stocks.bois = 100;
  const avant = REGLAGES.hiverLong;
  try {
    REGLAGES.hiverLong = false;
    assert.ok(!j.manqueHiver().has("nourriture"), "hiver normal : fini fin février");
    REGLAGES.hiverLong = true;
    assert.ok(j.manqueHiver().has("nourriture"), "Hiver long : mars compte");
    assert.ok(!j.manqueHiver().has("bois"));
  } finally {
    REGLAGES.hiverLong = avant;
  }
});
