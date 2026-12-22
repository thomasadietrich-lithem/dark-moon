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

test("terrains : chaque carte peinte a son terrain, et les voisines ne traversent ni fleuve ni lac (C471, plus de barques)", async () => {
  const fs = await import("node:fs");
  const { TERRAINS } = await import("../src/data/generation");
  const cartes = ["avalune_0", ...fs.readdirSync("art/export/cartes").filter((d) => fs.existsSync(`art/export/cartes/${d}/regions.json`))];
  assert.deepEqual(TERRAINS.map((t) => t.cle).sort(), cartes.sort(), "relancer python3 scripts/terrains.py");
  for (const t of TERRAINS) {
    t.voisins.forEach((l, i) => l.forEach((j) => {
      assert.ok(t.voisins[j].includes(i), `${t.cle} : ${i}-${j} à sens unique`);
      assert.ok(!(t.cases[i].b === "lac" && t.cases[j].b === "lac"), `${t.cle} : deux lacs reliés ${i}-${j}`);
    }));
  }
});

test("parties du jour : chaque partie des 40 prochains jours est faisable à pied et respecte la règle des anneaux", async () => {
  const { problemes } = await import("../src/world/generation");
  const t0 = Date.UTC(2026, 11, 21, 22, 0);
  const vues = new Set<number>(), mauvaises: string[] = [];
  for (let h = 0; h < 40 * 24; h += 2) {
    for (const p of partiesDuJour(t0 + h * H)) {
      if (vues.has(p.graine)) continue;
      vues.add(p.graine);
      const pb = problemes(genererPartie(p.graine));
      if (pb.length) mauvaises.push(`${p.graine} : ${pb.join(", ")}`);
    }
  }
  assert.ok(vues.size >= 110, `${vues.size} parties vues`);
  assert.deepEqual(mauvaises, []);
});

test("terrains : src/data/terrains.json a été refait après le dernier changement de carte, d'eau ou de pont", async () => {
  const fs = await import("node:fs");
  const { createHash } = await import("node:crypto");
  const { TERRAINS } = await import("../src/data/generation");
  for (const t of TERRAINS as (typeof TERRAINS[number] & { empreinte?: string })[]) {
    const d = t.cle === "avalune_0" ? "art/export" : `art/export/cartes/${t.cle}`;
    const ou = (f: string) => (fs.existsSync(`${d}/${f}`) ? `${d}/${f}` : `art/export/${f}`);
    const h = createHash("sha1");
    for (const f of ["art/export/regions.png", `${d}/regions.json`, ou("ponts.json"), ou("carte_eau.png")]) h.update(fs.readFileSync(f));
    assert.equal(t.empreinte, h.digest("hex").slice(0, 16), `${t.cle} : relancer python3 scripts/terrains.py`);
  }
});

test("partie libre : aucune case fermée héritée de la mission 1 (audit du 21 décembre, case 27 du relais)", () => {
  for (let g = 1; g <= 300; g += 7) {
    const sc = genererPartie(g).scenario as { regions_fermees?: number[]; fermees_jusqu_a?: unknown; objectif_final_action?: string };
    assert.deepEqual(sc.regions_fermees ?? [], [], `graine ${g}`);
    assert.equal(sc.fermees_jusqu_a, undefined, `graine ${g}`);
    assert.notEqual(sc.objectif_final_action, "exploration", `graine ${g}`);
  }
});

test("partie libre : chaque objectif tiré demande une action et n'est jamais rempli au départ (Thomas, 2026-12-22)", () => {
  for (let g = 1; g <= 400; g += 3) {
    const p = genererPartie(g);
    assert.ok(p.scenario.recit && p.scenario.recit.length > 20, `graine ${g} : micro-synopsis`);
    for (const o of p.scenario.objectifs) {
      const m = o.mesure as { type?: string; but?: number; id?: string } | undefined;
      assert.ok(["age", "batir", "reg6", "reg8"].includes(o.id), `graine ${g} : objectif ${o.id} (pas de réserves à attendre ni de découverte)`);
      if (m?.type === "age") assert.ok((m.but ?? 0) > p.age, `graine ${g} : âge ${m.but} déjà atteint`);
      if (m?.type === "construit") assert.ok(!p.cases.some((c) => c.batiment === m.id), `graine ${g} : ${m.id} déjà bâti`);
      if (o.id === "reg6" || o.id === "reg8") assert.ok(p.cases.length + 1 < Number(o.id.slice(3)), `graine ${g} : ${o.id} déjà rempli`);
    }
  }
});
