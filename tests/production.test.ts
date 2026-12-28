import test from "node:test";
import assert from "node:assert/strict";
import { produitAbime, choisirAccident } from "../src/core/production_abimee";
import { EV_PRODUCTION } from "../src/data/scenarios/production";
import { PICTO_SOURCE } from "../src/data/batiments";
import { Jeu } from "../src/core/jeu";

test("D200 : une région abîmée produit la moitié en moyenne, une région en ruine plus rien", () => {
  for (const n of [1, 2, 3, 6, 7, 12]) {
    let s = 0;
    for (let m = 0; m < 12; m++) s += produitAbime(n, { etat: "abimee" }, m);
    assert.equal(s, n * 6);
    assert.equal(produitAbime(n, { etat: "ruine" }, 3), 0);
    assert.equal(produitAbime(n, undefined, 3), n);
  }
});

test("D200 : la production du mois, par région et par bâtiment, suit l'état de la région ; la réparation la rétablit", () => {
  const j = new Jeu();
  j.moisEnCours = 6;
  j.batiments.set(4, { id: "scierie", niveau: 1, produit: "bois" });
  const plein = j.production().bois;
  assert.ok(plein > 0);
  j.abimees = { 4: { etat: "ruine" } };
  assert.equal(j.production().bois, 0);
  assert.equal(j.productionParCase().length, 0);
  assert.ok(j.caseArretee(4));
  j.abimees = { 4: { etat: "abimee" } };
  assert.equal(j.production().bois, plein / 2);
  assert.equal(j.productionParBatiment().bois[0].v, plein / 2);
  j.chantiers.push({ tuile: 4, type: "reparation", debut: 0, duree: 15 });
  j.avance(16);
  assert.equal(j.abimees[4], undefined);
  assert.equal(j.production().bois, plein);
});

test("D200 : l'accident tombe sur un bâtiment tenu, dans sa saison, et chaque événement a trois issues et un picto", () => {
  assert.equal(choisirAccident(EV_PRODUCTION, [{ id: 3, batiment: undefined }], "ete", 5), null);
  for (let g = 0; g < 60; g++) for (const s of ["printemps", "ete", "automne", "hiver"]) {
    const r = choisirAccident(EV_PRODUCTION, [{ id: 3, batiment: "champs" }, { id: 9, batiment: "mine" }], s, g);
    assert.ok(r);
    const e = EV_PRODUCTION.find((x) => x.id === r.id)!;
    assert.ok(!e.saisons || e.saisons.includes(s));
    assert.equal(r.region, e.source === "champs" ? 3 : 9);
  }
  for (const e of EV_PRODUCTION) {
    assert.ok(PICTO_SOURCE[e.source], e.id);
    assert.equal(e.o.length, 3);
    assert.ok(e.o.every((o) => o[3]?.production), e.id);
    // une sortie neutre, sans mort
    assert.ok(e.o.some((o) => o[3]?.role === "neutre" && !o[3]?.morts), e.id);
  }
});
