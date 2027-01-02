/** D441, « Le jour des rechutes » : les visions et la marche des malades. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { avancerVisions, choisirDeparts, visionsNeuves, visionsVues, type ContexteVisions } from "../src/core/visions";
import { avancerMarche, conseils, fuite, marcheNeuve, type ContexteMarche } from "../src/core/marche";
import { STATS_FAMILLE, ANNONCE_DEPART } from "../src/core/combat";
import { MARCHE, VISIONS } from "../src/data/maladie";
import { S08 } from "../src/data/scenarios/s08";
import PLAINE from "../art/export/iles/plaine_3/chapitre.json";
import FICHES from "../art/export/iles/plaine_3/regions.json";

// la plaine autour de la citadelle : voisins à pied (ponts compris)
const V: Record<number, number[]> = { 16: [15, 17, 27], 17: [16, 18, 28], 18: [17, 19, 28, 30], 19: [9, 18, 20, 21, 30], 20: [19, 21, 30, 31, 32], 21: [19, 20, 22, 33], 22: [21, 23, 33], 23: [22, 33], 28: [17, 18, 29, 30], 30: [18, 19, 20, 28], 31: [20, 32, 42], 32: [20, 31, 33], 33: [21, 22, 23, 32], 9: [19], 15: [16], 27: [16], 29: [28], 42: [31] };
const pos = (id: number): [number, number] => { const f = FICHES.find((x) => x.id === id)!; return [f.x, f.y]; };
const C: ContexteMarche = { voisins: (id) => V[id] ?? [], position: pos, evitee: (id) => id === 30 };
const mesure = (id: string) => S08.objectifs.find((o) => o.id === id)!.mesure as { vraies?: number[][]; visions?: { region: number; vers: number }[][] };

test("visions : même allure qu'une vraie bande, et jamais un passage par un pont", () => {
  assert.equal(VISIONS.marche, STATS_FAMILLE.morts.marche);
  assert.equal(VISIONS.annonce, ANNONCE_DEPART);
  const m = mesure("visions");
  for (const { region, vers } of m.visions!.flat()) assert.ok(!PLAINE.ponts.some((p) => p.includes(region) && p.includes(vers)), `${region} vers ${vers}`);
  for (const g of m.vraies!) assert.ok(PLAINE.ponts.some((p) => p.includes(g[0])), "une vraie bande sort à côté d'un pont");
  assert.deepEqual(choisirDeparts([[1, 2], [3]], (x) => x !== 3, () => 0.99), [2]);
});
test("visions : une escouade la dissipe, sinon elle fait peur sur nos terres puis s'efface", () => {
  const ctx = (garde: number[]): ContexteVisions => ({ autour: (id) => V[id] ?? [], distance: (a, b) => Math.hypot(pos(a)[0] - pos(b)[0], pos(a)[1] - pos(b)[1]), aNous: (id) => id === 21, gardee: (id) => garde.includes(id), citadelle: 30 });
  const jouer = (garde: number[]): string[] => {
    const e = visionsNeuves("visions", [{ region: 10, vers: 21 }], [], 0), out: string[] = [];
    for (let j = 1; j < 60; j++) out.push(...avancerVisions(e, j, ctx(garde)).map((v) => `${v.finie} ${v.region} j${j}`));
    assert.equal(visionsVues(e).length, 0);
    return out;
  };
  const arrive = VISIONS.annonce + VISIONS.marche;
  assert.deepEqual(jouer([21]), [`dissipee 21 j${arrive}`]);
  assert.deepEqual(jouer([]), [`effacee 21 j${arrive + VISIONS.sejour}`]);
  assert.deepEqual(jouer([10]), ["dissipee 10 j1"], "on peut aussi aller au-devant d'elle");
});
test("marche : les malades partent à l'opposé des soldats, jamais vers la citadelle, et ne bougent pas sans eux", () => {
  assert.equal(fuite(17, [], C), undefined);
  assert.equal(fuite(17, [30], C), undefined, "trop loin");
  assert.equal(fuite(17, [16], C), 18);
  assert.equal(fuite(18, [17], C), 19, "la citadelle voisine est évitée");
});
test("marche : les conseils du guide mènent à l'Herboristerie de l'est ; là où ils restent, la région tombe malade", () => {
  const e = marcheNeuve("marche", 17, 33, 0);
  let jour = 0, poste = -1, depuis = 0;
  const faits: string[] = [];
  while (!e.finie && jour < 400) {
    jour++;
    const voulu = conseils(e, C)[0];
    if (voulu !== undefined && voulu !== poste) { poste = voulu; depuis = jour + 8; }
    faits.push(...avancerMarche(e, jour, jour >= depuis ? [poste] : [], C));
  }
  assert.ok(e.finie, `bloqués en ${e.region}`);
  assert.ok(!faits.includes("malade"));
  const f = marcheNeuve("marche", 17, 33, 0), vus = Array.from({ length: MARCHE.sejour * 2 }, (_, j) => avancerMarche(f, j + 1, [], C)).flat();
  assert.deepEqual(vus, ["malade"], "une seule fois");
});
