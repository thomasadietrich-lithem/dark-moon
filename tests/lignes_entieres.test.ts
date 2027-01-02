import test from "node:test";
import assert from "node:assert/strict";
import { Jeu } from "../src/core/jeu";
import { LIGNES_ENTIERES, TECHNOS, prixLigneEntiere } from "../src/data/technologies";

test("D461 / D467 : une recherche de niveau améliore d'un coup tous les bâtiments du type, sans jamais baisser un niveau", () => {
  const j = new Jeu();
  j.moisEnCours = 6;
  for (const t of [1, 2, 3]) j.batiments.set(t, { id: "champs", niveau: 1, produit: "nourriture" });
  j.batiments.set(4, { id: "scierie", niveau: 1, produit: "bois" });
  j.batiments.set(5, { id: "champs", niveau: 0, produit: "nourriture" }); // pas encore debout
  const avant = j.production().nourriture;
  assert.deepEqual(j.monterLignes({ champs: 2, scierie: 1 }).sort(), [1, 2, 3]);
  assert.ok(j.production().nourriture > avant);
  assert.equal(j.batiments.get(4)!.niveau, 1);
  assert.equal(j.batiments.get(5)!.niveau, 0);
  assert.deepEqual(j.monterLignes({ champs: 2 }), []);
  assert.deepEqual(j.monterLignes({ champs: 1 }), []);
  assert.equal(j.batiments.get(1)!.niveau, 2);
  // le succès « Maître d'œuvre » compte les bâtiments passés au niveau III
  const n3 = j.faits.niveau3;
  j.monterLignes({ champs: 3 });
  assert.equal(j.faits.niveau3, n3 + 3);
});

test("D461 / D467 : le prix se paie surtout en briques, selon le nombre de bâtiments (5 champs : 10 or et 20 briques)", () => {
  assert.deepEqual(prixLigneEntiere(2, 5), { or: 10, argile: 20 });
  assert.deepEqual(prixLigneEntiere(2, 0), { or: 10, argile: 8 });
  assert.deepEqual(prixLigneEntiere(2, 12), { or: 10, argile: 20 });
  assert.equal(prixLigneEntiere(3, 5).or, 20);
  for (const l of Object.keys(LIGNES_ENTIERES)) {
    const t3 = TECHNOS.find((t) => t.ligne === l && t.niveau === 3);
    assert.ok(t3 && t3.age === 5, `${l} III doit s'ouvrir à l'Âge V`);
    for (const t of TECHNOS.filter((x) => x.ligne === l && x.niveau > 1)) assert.ok((t.prix.argile ?? 0) <= 20, `${t.id} tient dans la réserve de briques de base`);
  }
});
