/** D441, « La route du seigle » : le partage des sacs, puis la nuit des charrettes. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { accueil, affamesQuiSortent, avancerCamp, bandesDuCamp, campNeuf, hameauAtteint, harceler, nuitFinie, oublier, partageNeuf, peutDonner, sacsRestants, coincees, passee } from "../src/core/seigle";
import { NUIT_CHARRETTES, PARTAGE, type Camp, type Hameau } from "../src/data/seigle";
import { S12 } from "../src/data/scenarios/s12";

const H = (S12.objectifs.find((o) => o.id === "partage")!.mesure as unknown as { hameaux: Hameau[] }).hameaux;
const C = (S12.objectif_final_mesure as unknown as { camps: Camp[] }).camps;

test("seigle : on ne peut pas nourrir les trois hameaux sans priver Corvaux", () => {
  const e = partageNeuf("partage", 0);
  assert.ok(peutDonner(e, PARTAGE.plein));
  e.dons[41] = PARTAGE.plein; e.dons[45] = PARTAGE.plein;
  assert.equal(sacsRestants(e), PARTAGE.corvaux);
  assert.ok(!peutDonner(e, PARTAGE.moitie) && peutDonner(e, 0));
  // la moitié pour chacun passe toujours
  assert.ok(3 * PARTAGE.moitie <= PARTAGE.sacs - PARTAGE.corvaux);
  assert.deepEqual([6, 3, 2, 0].map(accueil), ["nourri", "calme", "oublie", "oublie"]);
});
test("seigle : un hameau répond quand l'escouade y est, et l'attente ne bloque jamais", () => {
  const e = partageNeuf("partage", 10);
  assert.equal(hameauAtteint(e, H, [45], () => false)?.region, 45);
  assert.equal(hameauAtteint(e, H, [45], () => true), undefined);
  e.dons[45] = 6;
  assert.equal(hameauAtteint(e, H, [45], () => false), undefined);
  assert.deepEqual(oublier(e, H, 10 + PARTAGE.attente - 1), []);
  assert.deepEqual(oublier(e, H, 10 + PARTAGE.attente).map((h) => h.region), [41, 47]);
  assert.equal(Object.keys(e.dons).length, 3);
  // ses affamés sortent une seule fois, quand la charrette passe
  assert.deepEqual(affamesQuiSortent(e, H, 0).map((h) => h.region), [41]);
  assert.deepEqual(affamesQuiSortent(e, H, 1), []);
  assert.deepEqual(affamesQuiSortent(e, H, 2).map((h) => h.region), [47]);
  assert.equal(harceler(100, 100, 2), 80);
  assert.equal(harceler(45, 100, 20), 40);
  assert.equal(harceler(30, 100, 5), 30);
});
test("nuit des charrettes : chaque lieu finit, et tout perdre redonne le choix", () => {
  for (const c of C) {
    const p = partageNeuf("partage", 0), b = bandesDuCamp(c, p);
    p.dons[c.hameau] = PARTAGE.plein;
    assert.equal(bandesDuCamp(c, p)[0].cranes, b[0].cranes - 1);
    const e = { ...campNeuf("final", 0), region: c.region };
    assert.equal(avancerCamp(e, 5, b, { lune: false, pille: false }).sortir.length, 0);
    assert.equal(e.nuit, undefined);
    let n = 0;
    for (let j = 6; j < 60; j++) for (const _ of avancerCamp(e, j, b, { lune: true, pille: false }).sortir) e.bandes.push(++n);
    assert.equal(n, c.bandes.length);
    assert.ok(!nuitFinie(e, n, (id) => id === n));
    assert.ok(nuitFinie(e, n, () => false));
  }
  const e = { ...campNeuf("final", 0), region: 42 }, dit: string[] = [];
  for (let j = 1; j < 200 && !dit.includes("repart"); j++) { const r = avancerCamp(e, j, C[0].bandes, { lune: true, pille: true }); if (r.nouvelle) dit.push(r.nouvelle); }
  assert.deepEqual(dit, [...Array(NUIT_CHARRETTES.charrettes - 1).fill("charrette"), "perdu", "repart"]);
  assert.equal(e.region, undefined);
  assert.equal(e.charrettes, NUIT_CHARRETTES.charrettes);
});

test("D446 : la nuit des charrettes, une seule bande à la fois passe au travers des autres", () => {
  const e = campNeuf("nuit", 0), paix = (): boolean => false;
  e.region = 44; e.bandes.push(1, 2);
  const a = { id: 1, tuile: 47, pv: 9 } as { id: number; tuile: number; vers?: number; pv: number }, b = { id: 2, tuile: 47, pv: 9 }, garde = { id: 3, tuile: 46, pv: 9 };
  const L = [a, b, garde];
  coincees(e, 0, L, paix);
  assert.deepEqual(coincees(e, 100, L, paix), [1]);
  assert.deepEqual(coincees(e, 101, L, paix), [], "la seconde attend son tour");
  a.tuile = 46;
  assert.equal(passee(e, L), undefined, "elle est encore sur l'autre bande");
  a.tuile = 45;
  assert.equal(passee(e, L), 1, "seule plus loin, elle redevient ordinaire");
  assert.deepEqual(coincees(e, 102, L, paix), [2]);
  b.pv = 0;
  assert.equal(passee(e, L), 2, "battue, elle laisse la place");
});
