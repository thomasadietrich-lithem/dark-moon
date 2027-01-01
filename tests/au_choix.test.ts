import test from "node:test";
import assert from "node:assert/strict";
import { chargerObjectifs, OBJECTIFS } from "../src/data/objectifs";
import { S11 } from "../src/data/scenarios/s11";
import { changerCamp, etatVide, jourDesCamps, poserCamp } from "../src/core/brigands";
import { Bataille } from "../src/core/combat";

test("D432 : objectif au choix, le nombre de voies demandé suffit", () => {
  chargerObjectifs(S11);
  const o = OBJECTIFS.find((x) => x.id === "choix_duc")!;
  const e = (moulin: number, armes: number, reserve = 1) => ({ base: { depot_nourriture: reserve }, niveauRecherche: (l: string) => (l === "armes" ? armes : l === "moulin" ? moulin : 0) }) as never;
  assert.equal(o.voies?.length, 3);
  assert.equal(o.mesure(e(0, 0)), 0, "rien de fait au départ du chapitre");
  assert.equal(o.mesure(e(1, 0)), 1, "le Moulin seul ne suffit pas");
  assert.equal(o.mesure(e(0, 1, 2)), o.but, "la Réserve et l'Armement suffisent");
});

test("D432 : un raid chassé affaiblit le camp, jamais sous sa force la plus basse", () => {
  const B = new Bataille(), etat = etatVide();
  const c = poserCamp(etat, B, 0, { id: "x", region: 5, force: 3, force_min: 2, force_max: 3 });
  const chasse = () => jourDesCamps(etat, B, 1, [{ quoi: "battue", bande: 99, tuile: 4, cranes: 2, camp: "x", butin: 3 }], () => null, undefined, 1, {} as never, true);
  chasse();
  assert.equal(c.force, 2);
  chasse();
  assert.equal(c.force, 2);
  changerCamp(etat, B, "x", 5);
  assert.equal(c.force, 3, "le plafond tient");
});
