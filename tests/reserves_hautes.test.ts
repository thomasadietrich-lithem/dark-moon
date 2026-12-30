/** D357 : l'ennui d'une réserve trop haute. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { EV_RESERVES } from "../src/data/scenarios/reserves_hautes";
import { choisirHaute, suivreHautes, perteHaute, DUREE_HAUTE, type SuiviHautes } from "../src/core/reserves_hautes";

const cap = { argile: 40, pierre: 40 };
test("D357 : il faut un mois de suite au-dessus du seuil, une seule fois par partie, jamais sur ce que l'objectif demande", () => {
  const s: SuiviHautes = { depuis: {} };
  suivreHautes(s, { or: 119, remedes: 11, argile: 39, pierre: 0 }, cap, 10);
  assert.deepEqual(s.depuis, {});
  suivreHautes(s, { or: 120, remedes: 0, argile: 0, pierre: 0 }, cap, 20);
  assert.equal(choisirHaute(EV_RESERVES, s, 20 + DUREE_HAUTE - 1, 7), null);
  assert.equal(choisirHaute(EV_RESERVES, s, 20 + DUREE_HAUTE, 7), "haut_coffre");
  assert.equal(choisirHaute(EV_RESERVES, s, 20 + DUREE_HAUTE, 7, ["or"]), null);
  suivreHautes(s, { or: 80, remedes: 0, argile: 0, pierre: 0 }, cap, 30);
  assert.equal(choisirHaute(EV_RESERVES, s, 90, 7), null);
  suivreHautes(s, { or: 0, remedes: 10, argile: 0, pierre: 0 }, { ...cap, remedes: 10 }, 40);
  assert.equal(s.depuis.remedes, 40);
  s.depuis.argile = 0; s.fait = { id: "haut_coffre", jour: 5 };
  assert.equal(choisirHaute(EV_RESERVES, s, 90, 7), null);
});
test("D357 : une perte ne descend jamais sous ce qu'il faut garder, et chaque événement a une sortie neutre et un choix sans perte", () => {
  assert.equal(perteHaute(12, 25, 4), 3);
  assert.equal(perteHaute(5, 25, 4), 1);
  assert.equal(perteHaute(3, 25, 4), 0);
  for (const e of EV_RESERVES) {
    assert.equal(e.o.length, 3, e.id);
    assert.ok(e.o.some((o) => o[3]?.role === "neutre" && !o[3]?.morts), e.id);
    assert.ok(e.o.some((o) => !o[3]?.perte_pct && !o[3]?.retour?.perte_pct), e.id);
    for (const o of e.o) for (const v of [...Object.values(o[3]?.perte_pct ?? {}), ...Object.values(o[3]?.retour?.perte_pct ?? {})]) assert.ok(v >= 15 && v <= 25, e.id);
  }
});
