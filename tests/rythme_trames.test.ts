// Rythme des objectifs des parties libres (D68, Thomas, 2026-12-24) : règles de src/data/rythme_trames.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { TRAMES, type Trame } from "../src/data/trames";
import { GESTE_JOURS_MAX, PROJET_JOURS_MIN } from "../src/data/rythme_trames";
import { defautsBibliotheque, defautsRythme } from "./rythme_regles";
import { chargerObjectifs, OBJECTIFS, type EtatObjectif } from "../src/data/objectifs";
import { TEMPS_LIBRE, TRAMES_A_MESURER } from "../src/data/temps";
import { genererAvecTrame, genererPartie } from "../src/world/generation";

test("chaque trame suit son rythme : ni remplissage, ni attente, le bon nombre de grands projets", () => {
  for (const t of TRAMES) assert.deepEqual(defautsRythme(t), [], t.id);
  assert.deepEqual(defautsBibliotheque(TRAMES), []);
});

test("les règles refusent bien une trame qui retombe dans les petites tâches", () => {
  const t = structuredClone(TRAMES.find((x) => x.id === "cordeau")!) as Trame;
  const o = t.objectifs[0];
  assert.ok(defautsRythme({ ...t, rythme: undefined }).length);
  assert.ok(defautsRythme({ ...t, objectifs: [{ ...o, mesure: { type: "construit", id: "brasero", but: 2 } }, ...t.objectifs.slice(1)] }).length);
  assert.ok(defautsRythme({ ...t, objectifs: [{ ...o, mesure: { type: "population", but: 30 } }, ...t.objectifs.slice(1)] }).length);
  assert.ok(defautsRythme({ ...t, objectifs: [...t.objectifs, { ...o, id: "x", ampleur: "geste", mesure: { type: "escouade_postee" } }] }).length);
  // D243 : deux combats ou deux terres de suite, trois fois la même tâche, trop peu d'objectifs, un départ trop riche
  const f = structuredClone(TRAMES.find((x) => x.id === "insomnie")!) as Trame;
  assert.deepEqual(defautsRythme(f), []);
  const combat = { ...f.objectifs[4], id: "x", mesure: { type: "attaque_detruite", attaque: "in_a3" } } as Trame["objectifs"][number];
  assert.ok(defautsRythme({ ...f, objectifs: [...f.objectifs, combat] }).some((d) => d.startsWith("final : même tâche")));
  assert.ok(defautsRythme({ ...f, objectifs: f.objectifs.slice(0, 3) }).length);
  assert.ok(defautsRythme({ ...f, depart: { ...f.depart, stocks: { or: 55, bois: 40, nourriture: 40 } } }).length >= 3);
  assert.ok(defautsBibliotheque([t, { ...t, id: "copie" }]).length);
});

test("l'ampleur annoncée est celle que le robot a mesurée", () => {
  for (const t of TRAMES) {
    if (TRAMES_A_MESURER.has(t.id)) continue;
    for (const o of t.objectifs) {
      const bon = TEMPS_LIBRE[o.id][0];
      if (o.ampleur === "projet") assert.ok(bon >= PROJET_JOURS_MIN, `${o.id} : ${bon} jours, trop court pour un projet`);
      if (o.ampleur === "geste") assert.ok(bon <= GESTE_JOURS_MAX, `${o.id} : ${bon} jours, trop long pour un geste`);
    }
  }
});

test("les trois parties d'un jour n'ont jamais toutes le même rythme", () => {
  for (let g = 1; g <= 300; g += 3) {
    const l = [g, g + 1, g + 2].map((x) => TRAMES.find((t) => t.id === genererPartie(x).trame)?.rythme);
    if (new Set([g, g + 1, g + 2].map((x) => genererPartie(x).niveau)).size === 3) assert.ok(new Set(l).size > 1, `graines ${g} à ${g + 2} : ${l}`);
  }
});

test("objectif d'habitants : compté sur la population, jamais rempli au départ", () => {
  const t = TRAMES.find((x) => x.objectifs.some((o) => o.mesure?.type === "population"))!;
  const id = t.objectifs.find((o) => o.mesure?.type === "population")!.id;
  chargerObjectifs(genererAvecTrame(3, undefined, t)!.scenario);
  const o = OBJECTIFS.find((x) => x.id === id)!;
  assert.equal(o.mesure({ population: 10 } as EtatObjectif), 10);
  assert.ok(o.but > 20);
  assert.equal(o.mesure({ population: o.but + 5 } as EtatObjectif), o.but);
});
