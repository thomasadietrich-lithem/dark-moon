// Parties du jour du mode libre (fil MODE LIBRE, Thomas, 2026-12-21) : src/world/jour.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { partiesDuJour, resteTexte } from "../src/world/jour";
import { genererPartie, niveauDe } from "../src/world/generation";
import { CRENEAUX, DECALAGE_H } from "../src/data/libre";

const H = 3600_000;

test("parties du jour : trois parties, une de chaque niveau, mêmes pour tous à la même heure", () => {
  const t0 = Date.UTC(2026, 11, 21, 14, 0);
  const a = partiesDuJour(t0), b = partiesDuJour(t0);
  assert.deepEqual(a, b);
  assert.equal(a.length, 3);
  assert.deepEqual(a.map((p) => p.niveau).sort(), [1, 2, 3]);
  for (const p of a) {
    assert.equal(niveauDe(p.graine), p.niveau);
    assert.ok(p.debut <= t0 && t0 < p.fin, "la partie est en vie");
    assert.equal(p.fin - p.debut, 24 * H);
  }
});

test("parties du jour : chaque place se renouvelle une fois par jour, dans son créneau", () => {
  const t0 = Date.UTC(2026, 11, 21, 0, 0);
  for (let p = 0; p < 3; p++) {
    const vues = new Set<number>();
    for (let m = 0; m < 3 * 24 * 60; m += 10) {
      const x = partiesDuJour(t0 + m * 60_000)[p];
      if (!vues.has(x.debut)) {
        vues.add(x.debut);
        const h = (((x.debut / H + DECALAGE_H) % 24) + 24) % 24;
        assert.ok(h >= CRENEAUX[p][0] && h < CRENEAUX[p][1], `place ${p} renouvelée à ${h} h`);
      }
    }
    assert.ok(vues.size >= 3 && vues.size <= 4, `place ${p} : ${vues.size} parties en 3 jours`);
  }
});

test("niveau d'une partie : venu de la graine, il change les stocks de départ", () => {
  assert.equal(genererPartie(3).niveau, niveauDe(3));
  const graines = Array.from({ length: 60 }, (_, i) => i + 1);
  const or = (n: number) => graines.filter((g) => niveauDe(g) === n).map((g) => Number((genererPartie(g).scenario.depart as Record<string, number> | undefined)?.or ?? 0));
  const moy = (l: number[]) => l.reduce((s, x) => s + x, 0) / l.length;
  assert.ok(moy(or(1)) > moy(or(3)), "une partie douce part plus riche qu'une rude");
  assert.equal(resteTexte(7 * H + 40 * 60_000, 0), "7 h 40");
  assert.equal(resteTexte(5 * 60_000, 0), "5 min");
});
