/** D441, « Le dernier village » : les feux de Corvaux et le premier malade. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { avancerFeux, feuxNeufs, type ContexteFeux } from "../src/core/feux";
import { avancerMalade, maladeNeuf } from "../src/core/premier_malade";
import { FEUX } from "../src/data/maladie";
import { S06 } from "../src/data/scenarios/s06";
import VALLEE from "../art/export/iles/ardents_1/chapitre.json";

const mesure = (id: string) => S06.objectifs.find((o) => o.id === id)!.mesure as { cotes?: number[]; temoins?: number[]; cachettes?: { region: number; indices: string[] }[] };
const suite = (...l: number[]) => { let i = 0; return () => l[i++ % l.length]; };

test("feux : une escouade du bon côté arrête la bande ; ailleurs, elle passe ; jamais deux soirs le même côté", () => {
  const cotes = mesure("barriere").cotes!, alea = suite(0, 0.99, 0.4, 0.7);
  const jouer = (suit: boolean, fin: number) => {
    const e = feuxNeufs("barriere", 3, 0, alea), faits: string[] = [], soirs: number[] = [e.cote];
    let vie = 0;
    const c: ContexteFeux = { cotes, alea, gardee: (r) => suit && r === cotes[e.cote], sortir: () => { vie = 5; return 7; }, bande: () => (vie-- > 0 ? "debout" : "battue") };
    for (let j = 1; j <= fin; j++) for (const f of avancerFeux(e, j, 2, c)) { faits.push(f.type); if (f.type !== "sortie") soirs.push(e.cote); }
    return { e, faits, soirs };
  };
  const bien = jouer(true, 200);
  assert.deepEqual(bien.faits, ["sortie", "arretee", "sortie", "arretee"]);
  const mal = jouer(false, FEUX.premiere + 9 * FEUX.soir);
  assert.deepEqual(mal.faits, Array(FEUX.manquees).fill("passee"), "après trois nuits manquées, le village ouvre quand même");
  for (const l of [bien.soirs, mal.soirs]) for (let i = 1; i < l.length; i++) assert.notEqual(l[i], l[i - 1]);
});
test("premier malade : un indice par témoin, une erreur réveille une seule fois, et on peut le trouver avant la fin", () => {
  const { temoins, cachettes } = mesure("malade") as Required<ReturnType<typeof mesure>>;
  const e = maladeNeuf("malade", cachettes, (r) => r !== cachettes[0].region, () => 0);
  assert.equal(e.cachette, cachettes[1].region);
  assert.deepEqual([...e.indices].sort(), [...cachettes[1].indices].sort());
  const poser = (r: number, jour = 1) => avancerMalade(e, jour, { temoins, postees: [r], sure: (x) => x === 22 }).map((f) => f.type);
  assert.deepEqual([poser(9), poser(e.cachette)], [[], []], "avant le premier indice, on ne cherche pas encore");
  assert.deepEqual(poser(temoins[0]), ["indice"]);
  assert.deepEqual(poser(temoins[0]), []);
  assert.deepEqual([poser(22), poser(9), poser(9)], [[], ["erreur"], []], "chez soi, aucune erreur");
  assert.deepEqual(poser(e.cachette), ["trouve"]);
  assert.ok(e.trouve);
});
test("premier malade : aucun témoin n'habite une cachette, et « un pont » dit vrai", () => {
  const { temoins, cachettes } = mesure("malade") as Required<ReturnType<typeof mesure>>;
  for (const c of cachettes) {
    assert.ok(!temoins.includes(c.region));
    assert.equal(c.indices.includes("Il voit un pont"), VALLEE.ponts.some((p) => p.includes(c.region)), `région ${c.region}`);
  }
});
