/** D426, D427 : recul, fuite, encerclement, raids, camps et feu des brigands. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { Bataille, MEMBRES_CRANES, type UniteAlliee, type Bande } from "../src/core/combat";
import { campVide, changerCamp, etatVide, jourDesCamps, poserCamp, rendreCamp, type NouvelleBrigands } from "../src/core/brigands";
import { BRIGANDS, CAMPS, reglageBrigands } from "../src/data/brigands";

/** Une ligne de régions 0 (citadelle) à 5 ; 0 à 2 sont au joueur, sauf indication. */
const ligne = (nous = [0, 1, 2], n = 6) => ({
  voisins: (i: number) => [i - 1, i + 1].filter((x) => x >= 0 && x < n),
  possede: (i: number) => nous.includes(i),
  distance: (a: number, b: number) => Math.abs(a - b),
  citadelle: 0,
});
type Carte = ReturnType<typeof ligne>;
function jouer(B: Bataille, carte: Carte, E: UniteAlliee[], de: number, a: number, chaque?: (j: number) => boolean | void): number {
  for (let j = de; j < a; j += 0.1) { B.avance(j, E, 0, carte); if (chaque?.(j)) return j; }
  return a;
}
const bande = (B: Bataille, t: number, cranes = 2, extra: Partial<Bande> = {}): Bande => Object.assign(B.ajouterBande("brigands", cranes, t, 0), { butFixe: true, but: "cible" as const, cible: t, ...extra });

for (const replis of [1, 2]) test(`brigands : ${replis} recul(s), retour au même endroit, puis fuite avec une caisse`, () => {
  const B = new Bataille(), c = ligne(), b = bande(B, 2, 2, { replisMax: replis });
  const E: UniteAlliee[] = [{ id: 1, tuile: 2, pv: 900, pvMax: 900 }];
  let reculs = 0, avant = false, retours = 0, dehors = false;
  jouer(B, c, E, 1, 400, () => {
    E[0].pv = E[0].pvMax = 900;
    const court = !!b.course;
    if (court && !avant && !b.fuite) { reculs++; assert.ok(b.pv <= b.pvMax * (BRIGANDS.seuil + BRIGANDS.soin) + 1); assert.equal(b.vers, 3); }
    avant = court;
    if (b.tuile === 3) dehors = true;
    if (dehors && b.tuile === 2) { retours++; dehors = false; }
    return !B.bandes.length;
  });
  assert.equal(reculs, replis);
  assert.equal(retours, replis);
  assert.equal(B.bandes.length, 0);
  assert.equal(B.bandesDetruites, 1, "une bande en fuite compte comme battue");
  assert.deepEqual(B.nouvelles.map((n) => n.quoi), ["fuite"]);
});

test("brigands encerclés, gardes d'un camp ou porteurs de torches : ils se battent jusqu'au bout", () => {
  for (const [nous, extra] of [[[0, 1, 2, 3, 4, 5], {}], [[0, 1, 2], { gardien: true }], [[0, 1, 2], { incendie: true }]] as [number[], Partial<Bande>][]) {
    const B = new Bataille(), b = bande(B, 2, 2, extra), E: UniteAlliee[] = [{ id: 1, tuile: 2, pv: 900, pvMax: 900 }];
    jouer(B, ligne(nous), E, 1, 200, () => { E[0].pv = E[0].pvMax = 900; assert.ok(!b.course); return !B.bandes.length; });
    assert.equal(B.bandes.length, 0);
    assert.equal(B.nouvelles.length, 0);
  }
});

test("les squelettes ne reculent jamais", () => {
  const B = new Bataille(), b = B.ajouterBande("morts", 2, 2, 0), E: UniteAlliee[] = [{ id: 1, tuile: 2, pv: 900, pvMax: 900 }];
  Object.assign(b, { butFixe: true, but: "cible", cible: 2 });
  jouer(B, ligne(), E, 1, 200, () => { E[0].pv = E[0].pvMax = 900; assert.ok(!b.course); return !B.bandes.length; });
  assert.equal(B.bandes.length, 0);
});

/** Fait vivre un camp en région 4 ; rend l'état et les nouvelles. */
function camp(force = 2, forceMax = 4) {
  const B = new Bataille(), etat = etatVide(), carte = ligne();
  poserCamp(etat, B, 1, { id: "c", region: 4, force, force_max: forceMax, premier_raid: 25, raids_jours: 45 });
  const tout: NouvelleBrigands[] = [], partis: number[] = [];
  const vivre = (E: UniteAlliee[], de: number, a: number, chaque?: (j: number) => boolean | void) => jouer(B, carte, E, de, a, (j) => {
    const n = B.nouvelles.splice(0); tout.push(...n);
    if (jourDesCamps(etat, B, j, n, () => 2, 1, 1, carte).partis.length) partis.push(j);
    return chaque?.(j);
  });
  return { B, etat, carte, tout, partis, vivre };
}

test("camp : le raid vole, rentre avec son butin, et le camp grossit jusqu'à son plafond", () => {
  const { B, etat, partis, vivre, tout } = camp();
  let vole = 0;
  vivre([], 1, 700, (j) => { vole += B.ravages(j, (i) => i <= 2, 0).nourriture * B.pasJours; });
  assert.ok(partis[0] >= 25 && partis[0] < 27, `premier raid au jour ${partis[0]}`);
  assert.ok(etat.raidsRentres >= 2 && tout.every((n) => n.quoi === "rentree"));
  assert.ok(Math.abs(tout[0].butin - reglageBrigands(2).vol * 2 * CAMPS.pillage) < 2, `butin ${tout[0].butin}`);
  assert.ok(vole > 0);
  assert.equal(etat.camps[0].force, 4, "force plafonnée");
  assert.equal(B.bandes.find((b) => b.id === etat.camps[0].garde)?.cranes, 4, "la garde suit la force");
  assert.ok(B.bandes.filter((b) => b.camp === "c").length <= 1, "un raid à la fois");
});

test("camp : un raid chassé ne le fait pas grossir et lâche son butin", () => {
  const { B, etat, tout, vivre } = camp();
  const E: UniteAlliee[] = [{ id: 1, tuile: 2, pv: 900, pvMax: 900 }];
  vivre(E, 1, 400, () => { E[0].pv = E[0].pvMax = 900; return etat.raidsChasses > 0; });
  assert.equal(etat.raidsChasses, 1);
  assert.equal(etat.raidsRentres, 0);
  assert.equal(tout[0].quoi, "fuite");
  assert.equal(etat.camps[0].force, 2);
  assert.ok(B.bandes.some((b) => b.id === etat.camps[0].garde), "la garde reste au camp");
});

test("camp : battre sa garde le détruit, et plus aucun raid n'en part", () => {
  const { B, etat, partis, vivre } = camp();
  const E: UniteAlliee[] = [{ id: 1, tuile: 4, pv: 900, pvMax: 900 }];
  vivre(E, 1, 200, () => { E[0].pv = E[0].pvMax = 900; });
  assert.equal(etat.camps[0].etat, "detruit");
  assert.equal(partis.length, 0);
  assert.ok(campVide(etat, B, "c"));
  poserCamp(etat, B, 300, { id: "c", region: 4, force: 1 });
  assert.equal(etat.camps.length, 1, "un nouveau camp remplace l'ancien au même endroit");
  assert.ok(!campVide(etat, B, "c"));
});

test("camp : force changée par un choix, dans ses bornes ; reddition avec une dernière bande à chasser", () => {
  const { B, etat, carte, vivre } = camp();
  changerCamp(etat, B, "c", 9); assert.equal(etat.camps[0].force, 4);
  changerCamp(etat, B, "c", -9); assert.equal(etat.camps[0].force, 1);
  changerCamp(etat, B, "c", 2);
  rendreCamp(etat, B, "c", 5, 2, 1, carte);
  assert.equal(etat.camps[0].etat, "rendu");
  assert.deepEqual(B.bandes.map((b) => b.cranes), [2]);
  assert.ok(!campVide(etat, B, "c"));
  const E: UniteAlliee[] = [{ id: 1, tuile: 2, pv: 900, pvMax: 900 }];
  vivre(E, 5, 400, () => { E[0].pv = E[0].pvMax = 900; return !B.bandes.length; });
  assert.ok(campVide(etat, B, "c"));
});

test("camps : l'état se garde dans une sauvegarde, et la suite est la même", () => {
  const { B, etat, vivre, carte } = camp();
  vivre([], 1, 60);
  const e2 = JSON.parse(JSON.stringify(etat)) as typeof etat, B2 = Object.assign(new Bataille(), JSON.parse(JSON.stringify(B))) as Bataille;
  vivre([], 60, 300);
  jouer(B2, carte, [], 60, 300, (j) => { jourDesCamps(e2, B2, j, B2.nouvelles.splice(0), () => 2, 1, 1, carte); });
  assert.deepEqual(e2, etat);
});

test("trois niveaux de brigands (D431) : plus de crânes, plus forts, plus voleurs, plus tenaces", () => {
  const attendu = [[1, 9, 1], [2, 9, 1], [3, 11, 2], [4, 13, 2], [5, 13, 2]];
  let vol = 0;
  for (const [cranes, pv, reculs] of attendu) {
    const B = new Bataille(), b = bande(B, 2, cranes);
    assert.equal(b.pvMax, MEMBRES_CRANES[cranes] * pv);
    B.avance(1, [], 0, ligne());
    const v = B.ravages(1, (i) => i <= 2, 0).nourriture;
    assert.ok(v > vol, `vol ${cranes}`); vol = v;
    const E: UniteAlliee[] = [{ id: 1, tuile: 2, pv: 9000, pvMax: 9000 }];
    let n = 0;
    jouer(B, ligne(), E, 1, 600, () => { E[0].pv = E[0].pvMax = 9000; n = Math.max(n, b.fuite ? 0 : b.replis ?? 0); return !B.bandes.length; });
    assert.equal(n, reculs, `reculs à ${cranes} crânes`);
  }
});
