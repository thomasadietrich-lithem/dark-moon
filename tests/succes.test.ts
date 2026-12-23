import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { decrocher, etatSucces, type ProfilSucces } from "../src/core/succes";
import { SUCCES } from "../src/data/succes";

const neuf = (): ProfilSucces => ({ compteurs: {}, obtenus: {} });
const partie = { victoire: true, mission: 1, cause: null, comptes: { combats: 0, regions: 0, lunes: 0, batiments: 0 } };

test("succès : chacun a son image", () => {
  for (const s of SUCCES) assert.ok(existsSync(`art/succes/${s.id}.webp`), s.id);
});

test("succès : une mission gagnée, une seule fois ; jamais en partie libre ni en défaite", () => {
  const p = neuf();
  assert.deepEqual(decrocher(p, partie), [{ id: "premieres_terres", palier: "cuivre" }]);
  assert.deepEqual(decrocher(p, partie), []);
  assert.deepEqual(decrocher(p, { ...partie, mission: 0 }), []);
  assert.deepEqual(decrocher(p, { ...partie, mission: 2, victoire: false, cause: "hiver" }), []);
  assert.deepEqual(decrocher(p, { ...partie, mission: 2, victoire: false, cause: "peur" }).map((s) => s.id), ["def_peur"]);
});

test("succès à seuils : comptes additionnés, couronne du plus haut seuil passé", () => {
  const p = neuf(), libre = { ...partie, mission: 0 };
  assert.deepEqual(decrocher(p, { ...libre, comptes: { ...partie.comptes, combats: 12 } }), [{ id: "veteran", palier: "argent", fait: 12 }]);
  assert.deepEqual(decrocher(p, { ...libre, comptes: { ...partie.comptes, combats: 80 } }), []);
  assert.deepEqual(decrocher(p, { ...libre, comptes: { ...partie.comptes, combats: 8 } }), [{ id: "veteran", palier: "or", fait: 100 }]);
});

test("menu Succès : catégories, couronnes gagnées et compte vers le seuil suivant", () => {
  const vide = etatSucces({ compteurs: {}, obtenus: {} });
  assert.equal(vide.reduce((n, f) => n + f.succes.length, 0), SUCCES.length); // aucun succès hors catégorie
  assert.ok(vide.every((f) => f.couronnes === 0 && f.total > 0));
  const guerre = etatSucces({ compteurs: { combats: 42 }, obtenus: { veteran: 2 } }).find((f) => f.id === "guerre")!;
  assert.deepEqual([guerre.couronnes, guerre.total], [2, 8]);
  assert.deepEqual(guerre.succes[0], { id: "veteran", palier: "argent", fait: 42, couronnes: 2, total: 4 });
});
