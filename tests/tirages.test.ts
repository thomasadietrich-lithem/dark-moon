// Mode admin (D40, Thomas, 2026-12-23) : liste des tirages des parties libres, src/world/tirages.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { EXEMPLES_TIRAGE } from "../src/data/libre";
import { TRAMES } from "../src/data/trames";
import { genererPartie } from "../src/world/generation";
import { calendrier, exemplesTrame, graineAuHasard, niveauTrame } from "../src/world/tirages";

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

// D190 (Thomas, 2026-12-26 : « quelle que soit la partie que je lance, je tombe sur le même scénario »)
test("Jouer en mode admin : la graine tirée ouvre l'intrigue choisie, et change à chaque tirage", () => {
  for (const t of TRAMES) {
    const l = Array.from({ length: 5 }, (_, i) => graineAuHasard(1_798_000_000_000 + i * 61_000, t));
    for (const g of l) assert.equal(genererPartie(g).trame, t.id, `graine ${g}`);
    assert.ok(new Set(l).size >= 4, `${t.id} : ${l.join(", ")}`);
    assert.notEqual(graineAuHasard(1_798_000_000_000, t, l[0]), l[0], "« Au hasard » ne redonne pas la même");
  }
  const vues = new Set(Array.from({ length: 60 }, (_, i) => genererPartie(graineAuHasard(1_798_000_000_000 + i * 1000)).trame));
  assert.ok(vues.size >= 9, `sans intrigue choisie, seulement ${vues.size} intrigues en 60 tirages`);
});

test("D389, D394 : les parties du jour commencent ailleurs à chaque fois, et les départs se répartissent sur la carte", () => {
  const J = 24 * 3600_000, t0 = Date.UTC(2027, 0, 1, 22, 30);
  let doublons = 0, avant: ReturnType<typeof genererPartie>[] = [];
  for (let j = 0; j < 30; j++) {
    const jour = calendrier(t0 + j * J, 1)[0].map((p) => genererPartie(p.graine));
    const lieux = [...jour, ...avant].map((p) => `${p.scenario.ile ?? ""}/${p.citadelle}`);
    if (new Set(lieux).size < lieux.length) doublons++;
    jour.forEach((p, k) => assert.notEqual(p.trame, avant[k]?.trame, `jour ${j}, place ${k} : même intrigue que la veille`));
    avant = jour;
  }
  assert.ok(doublons <= 6, `même départ deux jours de suite : ${doublons} fois sur 30`);
  const n = new Map<number, number>();
  for (let g = 1; g <= 600; g++) { const c = genererPartie(g).citadelle; n.set(c, (n.get(c) ?? 0) + 1); }
  assert.ok(n.size >= 10, `${n.size} places de citadelle`);
  assert.ok(Math.max(...n.values()) <= 150, "une place sort plus d'une fois sur quatre");
});

test("D377, D380, D398 : une région fermée est sous la brume, et l'origine d'une attaque ne se voit pas d'avance", () => {
  for (let g = 1; g <= 600; g++) {
    const p = genererPartie(g), tr = TRAMES.find((t) => t.id === p.trame), vues = new Set(p.scenario.regions_visibles);
    const depart = new Set(p.scenario.cases_depart!.map((c) => c.region));
    for (const f of (p.scenario as { fermees_jusqu_a?: { regions: number[] }[] }).fermees_jusqu_a ?? []) for (const r of f.regions) assert.ok(!vues.has(r), `graine ${g} : région fermée ${r} visible`);
    for (const r of tr?.roles ?? []) if (!r.nom && !r.possede && p.anneaux[p.roles![r.id]] > 1 && !depart.has(p.roles![r.id])) assert.ok(!vues.has(p.roles![r.id]), `graine ${g} : ${r.id} visible`);
  }
});
