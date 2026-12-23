// Mode admin (D40, Thomas, 2026-12-23) : liste des tirages des parties libres, src/world/tirages.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { EXEMPLES_TIRAGE } from "../src/data/libre";
import { TRAMES } from "../src/data/trames";
import { genererPartie } from "../src/world/generation";
import { calendrier, exemplesTrame, niveauTrame } from "../src/world/tirages";

test("chaque intrigue montre des exemples variés, et chaque graine redonne bien cette partie", () => {
  for (const t of TRAMES) {
    const l = exemplesTrame(t);
    assert.equal(l.length, EXEMPLES_TIRAGE, t.id);
    assert.equal(new Set(l.map((x) => x.graine)).size, l.length, t.id);
    assert.ok(new Set(l.map((x) => x.terrain)).size >= 3, `${t.id} : au moins 3 cartes`);
    assert.ok(new Set(l.map((x) => x.saison)).size >= 2, `${t.id} : au moins 2 saisons`);
    for (const x of l) {
      const p = genererPartie(x.graine);
      assert.equal(p.trame, t.id);
      assert.equal(p.age, x.age);
      assert.equal(p.terrain, x.terrain);
      assert.equal(p.niveau, niveauTrame(t));
    }
    // tous les âges que l'intrigue sort dans ces graines sont montrés
    const ages = new Set(Array.from({ length: 120 }, (_, i) => genererPartie(i + 1)).filter((p) => p.trame === t.id).map((p) => p.age));
    for (const a of ages) assert.ok(l.some((x) => x.age === a), `${t.id} : âge ${a}`);
  }
});

test("le calendrier donne trois parties par jour, des trois niveaux", () => {
  const c = calendrier(Date.UTC(2026, 11, 23, 20), 7);
  assert.equal(c.length, 7);
  for (const j of c) assert.deepEqual(j.map((p) => p.niveau), [1, 2, 3]);
  assert.equal(new Set(c.flat().map((p) => p.graine)).size, 21);
});
