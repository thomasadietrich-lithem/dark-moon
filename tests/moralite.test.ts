/** D339 : onglet « Vos choix » de l'écran de fin. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { choixForce, moralite, valeurMorale, type ChoixMoral } from "../src/core/moralite";
import { MORALE } from "../src/data/moralite";
import { CAMPAGNE_2, MISSIONS } from "../src/data/missions";
import { TRAMES } from "../src/data/trames";
import COMMUNS from "../src/data/trames/communs.json";
import { EV_PRODUCTION } from "../src/data/scenarios/production";
import { EV_RESERVES } from "../src/data/scenarios/reserves_hautes";
import { EV_GENERIQUES } from "../src/data/scenarios/generiques";
import { S01 } from "../src/data/scenarios/s01";
import { S02 } from "../src/data/scenarios/s02";
import * as C6 from "../src/data/scenarios/s06";
import * as C7 from "../src/data/scenarios/s07";
import * as C8 from "../src/data/scenarios/s08";
import * as C9 from "../src/data/scenarios/s09";
import * as C10 from "../src/data/scenarios/s10";
import * as C11 from "../src/data/scenarios/s11";
import * as C12 from "../src/data/scenarios/s12";

type Ev = { id: string; o: unknown[][] };
const c = (v: number, jour: number, morts = 0): ChoixMoral => ({ ev: `e${jour}`, o: 0, jour, v, morts, titre: "", option: "" });
test("D339 : le score part de 50, monte avec les choix justes et baisse avec les durs", () => {
  assert.equal(moralite([]), null);
  assert.equal(moralite([c(1, 1)])!.score, 75);
  assert.equal(moralite([c(-2, 1)])!.score, 17);
  assert.equal(moralite([c(1, 1), c(-1, 2)])!.score, 50);
  const m = moralite([c(-2, 1, 3), c(-1, 2), c(-2, 3, 1), c(1, 4), c(-2, 5, 2)])!;
  assert.equal(m.marquants.length, 3);
  assert.ok(m.marquants.some((x) => x.v > 0) && m.marquants.some((x) => x.jour === 1));
  assert.deepEqual([m.justes, m.durs, m.impitoyables], [1, 4, 3]);
});
test("D456 : la jauge atteint chaque bout, et un choix forcé ne compte pas", () => {
  assert.equal(moralite([c(1, 1), c(1, 2)])!.score, 100);
  assert.equal(moralite([c(-1, 1), c(-2, 2)])!.score, 0);
  const e = { id: "x", o: [["a", {}, {}, { role: "dur" }], ["b", {}, {}, { role: "neutre" }], ["c", {}, {}, { role: "pire" }]] } as never;
  assert.equal(choixForce(e, 0, new Set([1])), true, "seule sortie juste grisée");
  assert.equal(choixForce(e, 0, new Set([2])), false);
  assert.equal(choixForce(e, 1, new Set()), false);
});
test("D456 : dans chaque chapitre et chaque partie libre, tout choix qui compte peut se prendre des deux côtés", () => {
  type Scn = { id: string; evenements?: Ev[]; lunes_sang?: Ev[] };
  const suspects: string[] = [], liste = (x: unknown): Ev[] => (Array.isArray(x) ? x : Object.values(x ?? {})).filter((e) => Array.isArray((e as Ev)?.o));
  let vus = 0;
  for (const s of [...MISSIONS, ...CAMPAGNE_2, ...TRAMES, { id: "communs", evenements: COMMUNS }, { id: "production", evenements: EV_PRODUCTION }, { id: "reserves", evenements: EV_RESERVES }, { id: "generiques", evenements: EV_GENERIQUES }] as unknown as Scn[])
    for (const e of [...liste(s.evenements), ...liste(s.lunes_sang)]) {
      vus++;
      const v = e.o.map((_, i) => valeurMorale(e as never, i));
      if (v.some((x) => x < 0) && !v.some((x) => x >= 0)) suspects.push(`${s.id}:${e.id} sans sortie juste`);
      if (v.some((x) => x > 0) && !v.some((x) => x <= 0)) suspects.push(`${s.id}:${e.id} sans choix dur`);
    }
  assert.ok(vus > 150, `${vus} événements lus`);
  assert.deepEqual(suspects, []);
});
test("D339 : chaque choix classé à la main existe, avec une valeur par option", () => {
  const evs = [S01, S02, ...[C6, C7, C8, C9, C10, C11, C12].flatMap((x) => Object.values(x))].flatMap((s) => { const x = s as { evenements?: Ev[]; lunes_sang?: Ev[] }; return [...(x?.evenements ?? []), ...(x?.lunes_sang ?? [])]; });
  for (const [id, v] of Object.entries(MORALE)) {
    const e = evs.find((x) => x.id === id);
    assert.ok(e, id);
    assert.equal(e.o.length, v.length, id);
  }
  assert.equal(valeurMorale({ id: "x", o: [["a", {}, {}, { role: "dur", morts: 1 }]] } as never, 0), -2);
  assert.equal(valeurMorale({ id: "x", o: [["a", {}, {}, { role: "neutre" }]] } as never, 0), 1);
});
