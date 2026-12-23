import { test } from "node:test";
import assert from "node:assert/strict";
import { EclairciesBrume, VENT } from "../src/render/eclaircies_brume";

const VUE = { x0: 0, y0: 0, x1: 1280, y1: 720, zoom: 1 };
const TERRES = [[200, 200], [600, 180], [1000, 220], [300, 560], [760, 540], [1100, 600]].map(([x, y]) => ({ x, y }));

/** Hasard répétable. */
function hasard(): () => number {
  let e = 7;
  return () => (e = (e * 16807) % 2147483647) / 2147483647;
}

test("éclaircies de la brume : trois au plus, discrètes, qui s'ouvrent et se ferment sans saut", () => {
  const b = new EclairciesBrume(hasard());
  let avant = new Map<number, number>(), vide = 0, vues = 0;
  for (let i = 0; i < 6000; i++) {
    const l = b.maj(i / 20, TERRES, VUE);
    assert.ok(l.length <= 3);
    if (!l.length) vide++;
    vues += l.length;
    const ici = new Map(l.map((e) => [e.r, e.a]));
    for (const [r, a] of ici) assert.ok(Math.abs(a - (avant.get(r) ?? 0)) < 0.01, "ouverture douce");
    for (const [r, a] of avant) if (!ici.has(r)) assert.ok(a < 0.01, "fermeture douce");
    assert.ok(l.every((e) => e.a < 0.31));
    avant = ici;
  }
  assert.ok(vues > 6000, "souvent une éclaircie quelque part");
  assert.ok(vide < 3000);
});

test("éclaircies de la brume : elles glissent avec le vent, et rien ne s'ouvre quand tout est exploré", () => {
  const b = new EclairciesBrume(hasard());
  b.maj(0, TERRES, VUE);
  const [e1] = b.maj(5, TERRES, VUE), [e2] = b.maj(6, TERRES, VUE);
  assert.ok(Math.abs(e2.x - e1.x - VENT.x) < 1e-6 && Math.abs(e2.y - e1.y - VENT.y) < 1e-6);
  assert.deepEqual(new EclairciesBrume(hasard()).maj(50, [], VUE), []);
});
