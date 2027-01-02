/** Campagne 2 (D465) : le village à déplacer et la cloche de Colin, règles seules. */
import test from "node:test";
import assert from "node:assert/strict";
import { CLOCHE, DEPLACER } from "../src/data/village";
import { avancerCloche, avancerDemenagement, cachees, cachettesPossibles, clocheNeuve, demenagementNeuf, type ContexteCloche } from "../src/core/village";

test("le village arrive, attire deux bandes, et se garde trente jours sans ennemi", () => {
  const e = demenagementNeuf("d", 17, 100), faits: string[] = [];
  let ennemi = false;
  const c = { possede: () => true, ennemi: () => ennemi };
  assert.deepEqual(avancerDemenagement(e, 120, c), [], "rien tant que la région n'est pas choisie");
  Object.assign(e, { vers: 31, depuis: 120 });
  for (let j = 121; j < 200 && !e.finie; j++) {
    ennemi = j >= 140 && j < 150;
    for (const f of avancerDemenagement(e, j, c)) { faits.push(f); if (f === "attaque") e.bandes = [1, 2]; if (f === "fini") assert.equal(j, 120 + DEPLACER.marche + DEPLACER.garde + 10, "les jours avec un ennemi ne comptent pas"); }
  }
  assert.deepEqual(faits, ["arrive", "attaque", "fini"]);
});
test("si la région du village tombe, il faut lui en choisir une autre", () => {
  const e = Object.assign(demenagementNeuf("d", 17, 0), { vers: 31, depuis: 0, arrive: true, garde: 20 });
  assert.deepEqual(avancerDemenagement(e, 1, { possede: () => false, ennemi: () => true }), ["perdu"]);
  assert.equal(e.vers, undefined);
  assert.equal(e.garde, 0);
});

// douze régions en ligne
const ligne = [...Array(12).keys()];
const ctx = (postees: ContexteCloche["postees"] = []): ContexteCloche => ({ distance: (a, b) => Math.abs(a - b), postees, libre: () => true, alea: () => 0 });
test("la cloche dit loin, près, puis tout près", () => {
  const e = { ...clocheNeuve("c", ligne, 1, 0, ctx()), familles: [{ region: 8, malades: 3, fuites: 0, perdu: 0 }] };
  const son = (region: number) => { const f = avancerCloche(e, 1, ligne, ctx([{ region, pont: false }]))[0]; return f.type === "son" ? f.son : f.type; };
  assert.equal(son(2), "loin");
  assert.equal(son(6), "pres");
  assert.ok(cachettesPossibles(e, ligne, ctx()).includes(8));
  assert.ok(!cachettesPossibles(e, ligne, ctx()).some((r) => r <= 4), "« loin » écarte les régions proches");
  assert.equal(son(7), "tout_pres");
  assert.equal(son(8), "trouvee");
  assert.equal(cachees(e).length, 0);
});
test("une famille fuit une seule fois quand l'escouade passe le pont", () => {
  const e = { ...clocheNeuve("c", ligne, 1, 0, ctx()), familles: [{ region: 8, malades: 3, fuites: 0, perdu: 0 }] };
  assert.equal(avancerCloche(e, 1, ligne, ctx([{ region: 8, pont: true }]))[0].type, "fuite");
  const r = cachees(e)[0].region;
  assert.ok(Math.abs(r - 8) >= 3);
  assert.equal(avancerCloche(e, 2, ligne, ctx([{ region: r, pont: true }]))[0].type, "trouvee");
});
test("le temps coûte des malades, jamais le dernier", () => {
  const e = clocheNeuve("c", ligne, 3, 0, ctx());
  assert.equal(new Set(e.familles.map((f) => f.region)).size, 3);
  for (let j = 1; j < 500; j++) avancerCloche(e, j, ligne, ctx());
  assert.ok(e.familles.every((f) => f.malades === 1));
  assert.ok(CLOCHE.malades > 1);
});
