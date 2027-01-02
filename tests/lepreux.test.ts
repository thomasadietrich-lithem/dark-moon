/** D441, « La maison à l'écart » : les lépreux soigneurs et la foule, règles seules. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { FOULE, LEPREUX } from "../src/data/lepreux";
import { avancerFoule, avancerLepreux, envoyerLepreux, fouleNeuve, lepreuxNeufs, soutiens, suiteFoule, type ContexteFoule } from "../src/core/lepreux";

test("un groupe soigne en trente jours ; une région méfiante le chasse sans escouade, pas avec", () => {
  const malades = new Set([1, 2]), gardes = new Set<number>(), c = { infectee: (r: number) => malades.has(r), possede: () => true, gardee: (r: number) => gardes.has(r), mefiante: (r: number) => r === 2 };
  const e = lepreuxNeufs("l");
  assert.ok(envoyerLepreux(e, 1, 0) && envoyerLepreux(e, 2, 0));
  assert.ok(!envoyerLepreux(e, 2, 0), "un seul groupe par région");
  const faits: string[] = [];
  const jouer = (de: number, a: number): void => { for (let j = de; j <= a; j++) for (const f of avancerLepreux(e, j, c)) { faits.push(`${f.type} ${f.region ?? ""} ${j}`.replace("  ", " ")); if (f.type === "soignee") malades.delete(f.region!); } };
  jouer(0, 30);
  assert.deepEqual(faits, [`chassee 2 ${LEPREUX.patience}`, `pret ${LEPREUX.patience + LEPREUX.retard}`, `soignee 1 ${LEPREUX.soin}`]);
  gardes.add(2);
  envoyerLepreux(e, 2, 31);
  jouer(31, 31 + LEPREUX.soin);
  assert.deepEqual(e.soignees, [1, 2]);
  assert.equal(soutiens(e, c), 2);
  malades.add(1);
  assert.equal(soutiens(e, c), 1, "une région retombée malade ne vous soutient plus");
});

// deux routes vers la maison (9) : 0-1-2-9 au nord, 0-3-4-5-9 au sud, et 1-3
const LIENS = [[0, 1], [1, 2], [2, 9], [0, 3], [3, 4], [4, 5], [5, 9], [1, 3]];
const voisins = (r: number): number[] => LIENS.flatMap(([a, b]) => (a === r ? [b] : b === r ? [a] : []));
const contexte = (gardes: Set<number>, malades: number[] = []): ContexteFoule => ({ voisins, evitee: () => false, gardee: (r) => gardes.has(r), infectee: (r) => malades.includes(r) });
test("la foule prend le plus court chemin, perd quatre habitants à chaque arrêt, puis contourne les soldats", () => {
  const g = new Set<number>([1]), c = contexte(g), e = fouleNeuve("f", 0, 9, 0);
  assert.equal(suiteFoule(e, c), 1);
  let j = 0;
  const jusqua = (f: string): void => { for (; j < 999; j++) if (avancerFoule(e, j, c).includes(f as never)) return; assert.fail(f); };
  jusqua("arretee");
  assert.equal(e.gens, FOULE.gens - FOULE.rentrent);
  assert.equal(suiteFoule(e, c), 3, "elle contourne");
  g.clear(); g.add(3);
  jusqua("part"); // le nord est de nouveau libre
  assert.equal(e.vers, 1);
  g.clear(); g.add(1);
  jusqua("arretee");
  g.clear(); g.add(3);
  e.barres = [];
  g.add(1);
  jusqua("rentree");
  assert.equal(e.finie, "rentree");
});
test("sans soldats elle atteint la maison deux fois, puis se lasse ; attendre dans la maison ne l'arrête pas ; les malades la grossissent", () => {
  const e = fouleNeuve("f", 0, 9, 0), c = contexte(new Set([9]), [1]), faits: string[] = [];
  for (let j = 0; j < 400; j++) faits.push(...avancerFoule(e, j, c));
  assert.deepEqual(faits.filter((f) => f !== "part"), ["grossit", "maison", "grossit", "maison", "lassee"]);
  assert.equal(e.finie, "lassee");
});
