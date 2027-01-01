import test from "node:test";
import assert from "node:assert/strict";
import { Jeu } from "../src/core/jeu";
import { apercuChantier, resteApres, signe, soldeMois } from "../src/core/apercu";
import { BATIMENT_RESSOURCE, DEPOTS, MAISONS } from "../src/data/batiments";
import { epaisseurs } from "../src/ui/eco_chaine";

const etat = (j: Jeu): string => JSON.stringify([[...j.batiments], j.base, j.stocks, j.production(), j.consommation()]);

test("D466 : l'aperçu d'un chantier dit ce que la partie fera vraiment, et ne la change pas", () => {
  const j = new Jeu();
  j.moisEnCours = 6;
  const avant = etat(j);
  const [g] = apercuChantier(j, 3, BATIMENT_RESSOURCE.nourriture, 1);
  const m = apercuChantier(j, 9, MAISONS, 2);
  const d = apercuChantier(j, 9, DEPOTS.bois!, 1);
  assert.equal(etat(j), avant);
  assert.equal(g.avant, soldeMois(j.production().nourriture, j.consommation().nourriture));
  j.batiments.set(3, { id: "champs", niveau: 1, produit: "nourriture" });
  assert.equal(g.apres, soldeMois(j.production().nourriture, j.consommation().nourriture));
  assert.ok(g.apres > g.avant);
  j.base.maisons = 2;
  assert.deepEqual([m[0].stock, m[0].genre, m[0].apres], ["population", "places", j.logement()]);
  assert.equal(m.find((x) => x.stock === "or")!.apres, soldeMois(j.production().or, j.consommation().or));
  assert.ok(m.find((x) => x.stock === "bois")!.apres < m.find((x) => x.stock === "bois")!.avant);
  j.base.depot_bois = 1;
  assert.deepEqual([d[0].genre, d[0].apres], ["places", j.capacite("bois")]);
});

test("D466 : en hiver, un Champ annonce son gain hors hiver, pas zéro", () => {
  const j = new Jeu();
  j.moisEnCours = 0;
  const [g] = apercuChantier(j, 3, BATIMENT_RESSOURCE.nourriture, 1);
  assert.ok(g.horsHiver && g.apres > g.avant);
  assert.ok(!apercuChantier(j, 3, BATIMENT_RESSOURCE.bois, 1)[0].horsHiver);
});

test("D466 : ce qui restera après l'achat, et les signes", () => {
  const s = { or: 31.9, population: 21, nourriture: 5, bois: 42, argile: 18, pierre: 2, fer: 0 };
  assert.deepEqual(resteApres({ or: 25, bois: 5, pierre: 3 }, s), { or: 6, bois: 37, pierre: -1 });
  assert.deepEqual([signe(3), signe(-3), signe(soldeMois(1, 1.2))], ["+3", "−3", "0"]);
});

test("D466 : les rubans de l'économie gardent leurs proportions et restent visibles", () => {
  const { e, s } = epaisseurs([6, 6, 4, 0], [11, 5], 56);
  assert.equal(Math.round(e[0] + e[1] + e[2]), 56);
  assert.equal(e[3], 0);
  assert.ok(Math.abs(s[0] / s[1] - 11 / 5) < 1e-9);
  assert.equal(epaisseurs([1000], [1], 50).s[0], 2);
});
