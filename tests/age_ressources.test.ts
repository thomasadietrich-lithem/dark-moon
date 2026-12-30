// D315 (Thomas, 30/12) : aucune ressource demandée, montrée ou donnée avant l'âge qui permet de l'exploiter
import { test } from "node:test";
import assert from "node:assert/strict";
import { AGE_STOCK } from "../src/data/batiments";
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
