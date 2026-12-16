import { test } from "node:test";
import assert from "node:assert/strict";
import { Rng } from "../src/core/rng";
import { newGame, save, load } from "../src/core/game";

test("même graine, même suite de hasard", () => {
  const a = new Rng(42);
  const b = new Rng(42);
  for (let i = 0; i < 100; i++) assert.equal(a.next(), b.next());
});

test("la sauvegarde reprend la même suite de hasard", () => {
  const g = newGame(7);
  g.rng.next();
  const copy = load(save(g))!;
  assert.equal(copy.rng.next(), g.rng.next());
});

test("une sauvegarde d'une autre version est refusée", () => {
  assert.equal(load({ version: -1, seed: 1, rngState: 1 }), null);
});

import { saisonDu, poids, pleinesLunes, Horloge, melange, nuitDeLune, ecartPleineLune, lunesDeSang, estLuneDeSang } from "../src/core/calendrier";

test("calendrier : saisons, transitions et pleines lunes", () => {
  assert.equal(saisonDu(165), "ete");
  assert.equal(saisonDu(10), "hiver");
  assert.equal(saisonDu(350), "hiver");
  assert.equal(saisonDu(100), "printemps");
  assert.equal(saisonDu(260), "automne");
  for (let j = 0; j < 360; j += 0.5) {
    const p = poids(j);
    const s = p.printemps + p.ete + p.automne + p.hiver;
    assert.ok(Math.abs(s - 1) < 1e-9, `somme des poids au jour ${j}`);
  }
  // transition continue : pas de saut au changement de saison
  for (const d of [60, 150, 240, 330]) {
    const a = poids(d - 0.01);
    const b = poids(d + 0.01);
    for (const k of ["printemps", "ete", "automne", "hiver"] as const) assert.ok(Math.abs(a[k] - b[k]) < 0.01, `${k} au jour ${d}`);
  }
  assert.equal(melange(195).t, 0);
  assert.equal(pleinesLunes().length, 12);
});

test("horloge : avance rapide jusqu'à la saison visée", () => {
  const h = new Horloge();
  h.allerA("hiver");
  for (let i = 0; i < 2000 && h.avanceRapide; i++) h.avance(1 / 60);
  assert.equal(h.avanceRapide, false);
  assert.equal(saisonDu(h.jour), "hiver");
});

test("nuit de pleine lune : au cœur de la pleine lune, pas entre deux", () => {
  assert.equal(nuitDeLune(12), 1);
  assert.equal(nuitDeLune(12 + 14.7), 0);
  const h = new Horloge();
  h.allerAPleineLune();
  for (let i = 0; i < 2000 && h.avanceRapide; i++) h.avance(1 / 60);
  assert.ok(ecartPleineLune(h.jour) < 0.05);
});

test("une lune de sang par saison, et le temps ralentit à la pleine lune", () => {
  const ls = lunesDeSang();
  assert.equal(new Set(ls).size, 4);
  assert.equal(new Set(ls.map((d) => saisonDu(d))).size, 4);
  for (const d of ls) assert.ok(estLuneDeSang(d));
  assert.equal(pleinesLunes().filter((d) => estLuneDeSang(d)).length, 4);
  const h = new Horloge();
  h.jour = 85;
  h.avance(1);
  const loin = h.jour - 85;
  h.jour = pleinesLunes()[3];
  const j0 = h.jour;
  h.avance(1);
  assert.ok(h.jour - j0 < loin * 0.5);
});
