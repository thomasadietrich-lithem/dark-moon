// D315 (Thomas, 30/12) : aucune ressource demandée, montrée ou donnée avant l'âge qui permet de l'exploiter
import { test } from "node:test";
import assert from "node:assert/strict";
import { AGE_STOCK } from "../src/data/batiments";
import { TERRAINS } from "../src/data/generation";
import { genererPartie, problemes } from "../src/world/generation";
import { ageObjectif, tropTot } from "../src/world/trames";
import { TECHNOS, MAITRES_ARTISANS } from "../src/data/technologies";

test("une recherche ne demande aucune ressource d'un âge plus tard", () => {
  const fautes: string[] = [];
  for (const t of TECHNOS) for (const k of Object.keys(t.prix)) {
    const a = (AGE_STOCK as Record<string, number>)[k] ?? 1;
    // la recherche « âge N » se paie à l'âge N - 1
    const age = t.ligne === "age" ? t.age - 1 : t.age;
    if (a > Math.max(1, age)) fautes.push(`${t.id} (âge ${age}) demande ${k} (âge ${a})`);
  }
  for (const k of Object.keys(MAITRES_ARTISANS.prix)) if (((AGE_STOCK as Record<string, number>)[k] ?? 1) > 4) fautes.push(`Maîtres artisans demande ${k}`);
  assert.deepEqual(fautes, []);
});

test("une partie libre ne demande jamais de revendiquer une région pas encore exploitable", () => {
  const fautes: string[] = [];
  for (let g = 1; g <= 1500; g++) {
    const p = genererPartie(g), t = TERRAINS.find((x) => x.cle === p.terrain)!, l = p.scenario.objectifs;
    for (const [i, m] of [...l.map((o) => o.mesure), p.scenario.objectif_final_mesure].entries()) {
      const me = m as { type?: string; region?: number; regions?: number[] } | undefined;
      const vises = me?.type === "possede" ? [me.region!] : me?.type === "possede_tous" ? me.regions! : [];
      const bloquees = tropTot(t, ageObjectif(l, p.age, i));
      for (const r of vises) if (bloquees.has(r)) fautes.push(`graine ${g}, ${p.trame}, objectif ${i + 1} : région ${r}`);
    }
    for (const x of problemes(p)) fautes.push(`graine ${g}, ${p.trame} : ${x}`);
  }
  assert.deepEqual(fautes, []);
});
