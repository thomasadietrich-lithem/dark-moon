// D441 : suites des chapitres « Le dernier village » et « Le jour des rechutes » (campagne 2).
import { test } from "node:test";
import assert from "node:assert/strict";
import { avancerFamilles, enFuite, famillesNeuves, poursuivre, type ContexteFamilles } from "../src/core/familles";
import { arracher, landesReglees, lireLandes, racineNeuve, toutVole } from "../src/core/racine";
import { scenarioSelon } from "../src/core/fin_selon";
import { guider, type EtatGuide } from "../src/core/guide";
import { chargerObjectifs, OBJECTIFS } from "../src/data/objectifs";
import { avancerMaladie, maladieNeuve, rechuter, type ContexteMaladie } from "../src/core/maladie";
import { nuitNeuve, nuitTenue, sortiesNuit } from "../src/core/nuit_morts";
import { avancerPonts, pontsNeufs, pontsTenus } from "../src/core/ponts_gardes";
import { FAMILLES, NUIT_MORTS, PONTS_GARDES, POURSUITE } from "../src/data/maladie";
import { RACINE } from "../src/data/brigands";
import { S06 } from "../src/data/scenarios/s06";
import { S08 } from "../src/data/scenarios/s08";
import type { Bande } from "../src/core/combat";

/** Une rangée de huit régions ; 0 = citadelle, 1 à 3 à nous. */
const ctx = (o: Partial<ContexteFamilles> = {}): ContexteFamilles => ({
  voisins: (id) => [id - 1, id + 1].filter((x) => x >= 0 && x < 8), aNous: (id) => id <= 3, evitee: (id) => id === 0, distance: (a, b) => Math.abs(a - b), gardee: () => false, terres: [1, 2, 3], alea: () => 0, ...o,
});

test("une famille malade marche vers vos terres, et rend malade la région où elle reste longtemps", () => {
  const e = famillesNeuves([5], 0);
  assert.equal(avancerFamilles(e, FAMILLES.sejour - 1, ctx()).length, 0);
  avancerFamilles(e, FAMILLES.sejour, ctx());
  assert.equal(e.liste[0].vers, 4, "elle se rapproche");
  const faits = [];
  for (let j = FAMILLES.sejour; j < 130; j++) faits.push(...avancerFamilles(e, j, ctx()));
  assert.deepEqual(faits[0], { type: "malade", region: 3 }, "la première de nos régions, pas celles d'avant");
});
test("à bout de forces, une famille ne repart plus : on peut toujours la rattraper", () => {
  const e = famillesNeuves([7], 0);
  for (let j = 0; j < 400; j++) avancerFamilles(e, j, ctx());
  const la = e.liste[0].region;
  for (let j = 400; j < 600; j++) avancerFamilles(e, j, ctx());
  assert.deepEqual([e.liste[0].region, e.liste[0].vers, e.liste[0].etapes], [la, undefined, FAMILLES.etapes]);
});
test("une escouade à l'arrêt dans sa région la rattrape, pas une famille en marche", () => {
  const e = famillesNeuves([5, 7], 0);
  assert.deepEqual(avancerFamilles(e, 1, ctx({ gardee: (r) => r === 7 })), [{ type: "prise", region: 7 }]);
  assert.equal(enFuite(e).length, 1);
  avancerFamilles(e, FAMILLES.sejour, ctx());
  assert.equal(avancerFamilles(e, FAMILLES.sejour + 1, ctx({ gardee: (r) => r === 5 })).length, 0);
});
test("le sort de Corvaux choisit la fin, qui n'est jamais déjà remplie", () => {
  const brule = scenarioSelon(S06, () => "brulee");
  assert.equal(brule.objectif_final_mesure!.type, "familles");
  assert.equal(scenarioSelon(S06, () => undefined), S06);
  assert.equal(scenarioSelon(brule, () => "brulee"), brule);
  assert.equal(scenarioSelon(S06, () => "soignee").objectif_final, S06.fin_selon!.soignee.texte);
  for (const sc of [S06, brule]) {
    chargerObjectifs(sc);
    const fin = OBJECTIFS[OBJECTIFS.length - 1];
    assert.ok(fin.mesure({ famillesPrises: 0, attaquesDetruites: [] } as never) < fin.but);
  }
});
test("garder les deux landes : une seule volée compte, les deux volées ne suffisent pas", () => {
  const R = racineNeuve(), l = ["o", "e"], b = { id: 1, pv: 10, tuile: 16, cible: 16, racine: 0 } as Bande;
  const lire = (bandes: Bande[]) => lireLandes(R, l, (a) => ({ o: 1, e: 2 })[a], bandes);
  assert.equal(arracher(b, 5), false);
  assert.ok(arracher(b, 5 + RACINE.arrachage));
  assert.deepEqual(lire([b]), [{ attaque: "o", issue: "volee" }, { attaque: "e", issue: "gardee" }], "la bande 2, battue, n'est plus là");
  assert.equal(landesReglees(R, l), 2);
  R.issues.e = "volee";
  assert.ok(toutVole(R, l));
  assert.equal(landesReglees(R, l), 1);
});
test("le sac se reprend pendant l'objectif : un sac d'avant ne le remplit pas", () => {
  chargerObjectifs(S08);
  const o = OBJECTIFS.find((x) => x.id === "racine")!;
  assert.equal(o.mesure({ racine: { issues: {}, repris: 1, reprisDebut: 1 } } as never), 0);
  assert.equal(o.mesure({ racine: { issues: {}, repris: 3, reprisDebut: 1 } } as never), o.but);
});
test("jour des rechutes : deux régions sauvées sur trois suffisent, et le mal y tue plus vite", () => {
  chargerObjectifs(S08);
  const fin = OBJECTIFS.find((o) => o.id === "sauver")!, e = (n: number, tot = 3) => ({ mal: { rechutes: tot, rechutesSoignees: n } }) as never;
  assert.deepEqual([0, 1, 2, 3].map((n) => fin.mesure(e(n))), [0, 1, 2, 2]);
  assert.equal(fin.mesure(e(1, 1)), 2, "moins de régions que prévu : toutes soignées, c'est gagné");
  const m = maladieNeuve({ landes: [] }, 0), c: ContexteMaladie = { aNous: () => true, voisins: () => [], citadelle: 0, exclue: () => false, occupee: () => false, alea: () => 0.5, candidates: () => [], rythme: { mort: 105, contagion: 0 } };
  m.mortRechute = 45;
  rechuter(m, [1], 0, 60);
  m.infectees[2] = { depuis: 0, morts: 0, contagions: 0 };
  assert.deepEqual(avancerMaladie(m, 50, c), [{ type: "mort", region: 1 }]);
});
test("familles : le guide montre celle qu'on voit, sinon ses traces dans la brume", () => {
  const e = (familles: number[]) => ({ familles, cachee: (r: number) => r > 5, explorable: (r: number) => r > 5, acces: (r: number) => [r - 1], possede: () => false, cases: [], citadelle: 0, escouades: [{ id: 1, tuile: 2, enMarche: false }], choisie: 1, fermee: () => false, bandes: [] }) as unknown as EtatGuide;
  assert.ok(guider({ type: "familles" }, e([4, 7])).cases.includes(4));
  assert.deepEqual(guider({ type: "familles" }, e([7])).cases, [7]);
});

test("nuit des morts : une bande par région malade, une de moins si les corps sont réglés, toujours celles des landes", () => {
  const d = (r: number): number => r, l = (n: number[], regle = false): number[] => sortiesNuit(n, regle, d, [16]).map((x) => x.region);
  assert.deepEqual(l([5, 3]), [3, 5, 16]);
  assert.deepEqual(l([5, 3], true), [3, 16]);
  assert.deepEqual(l([5, 3, 4, 2]), [2, 3, 4, 16], "trois au plus, les plus proches de la citadelle");
  assert.deepEqual(l([], true), [16]);
});
test("nuit des morts : un mois et demi après les rechutes, jamais sans délai, et tenue seulement une fois venue", () => {
  assert.equal(nuitNeuve(110, 100).jour, 100 + NUIT_MORTS.delai);
  assert.equal(nuitNeuve(300, 100).jour, 300 + NUIT_MORTS.mini);
  const e = nuitNeuve(0);
  assert.ok(!nuitTenue(e, () => false), "pas encore venue");
  e.bandes = [1, 2];
  assert.ok(!nuitTenue(e, (id) => id === 2));
  assert.ok(nuitTenue(e, () => false));
});
test("la famille poursuivie meurt si les squelettes restent près d'elle sans combat", () => {
  const [f] = famillesNeuves([5], 0).liste;
  assert.deepEqual(poursuivre(f, { tuile: 7, marche: true }, false, 1), { cible: 5 });
  poursuivre(f, { tuile: 5, marche: false }, false, 10);
  poursuivre(f, { tuile: 5, marche: false }, true, 12);
  assert.ok(!poursuivre(f, { tuile: 5, marche: false }, false, 17).morte, "le combat la protège");
  assert.ok(poursuivre(f, { tuile: 5, marche: false }, false, 17 + POURSUITE.jours).morte);
  assert.equal(enFuite({ liste: [f] }).length, 0);
});

test("seconde vague : les régions de la première ne la remplissent pas, et une région encore malade le reste", () => {
  chargerObjectifs({ ...S08, objectifs: [{ id: "vague2", texte: "", mesure: { type: "soigner_rechutes", but: 2, vague: 2 } }] } as unknown as typeof S08);
  const o = OBJECTIFS.find((x) => x.id === "vague2")!, e = (vagues: number, n: number) => ({ mal: { rechutes: 3, rechutesSoignees: n, vagues } }) as never;
  assert.equal(o.mesure(e(1, 3)), 0);
  assert.equal(o.mesure(e(2, 2)), 2);
  const m = maladieNeuve({ landes: [] }, 0);
  rechuter(m, [1, 2], 10, 60);
  rechuter(m, [2, 3], 80, 60);
  assert.deepEqual([m.vagues, m.infectees[2].depuis, m.infectees[3].depuis], [2, 10, 80]);
});
test("les deux ponts : la patience se compte sans escouade, un pont passé n'arrête pas l'objectif, deux le recommencent", () => {
  const P = [{ region: 19, dehors: 9 }, { region: 31, dehors: 42 }], jouer = (garde: (r: number, j: number) => boolean, fin: number) => {
    const e = pontsNeufs("ponts", P, 0), passes: number[] = [];
    for (let j = 1; j <= fin; j++) passes.push(...avancerPonts(e, j, (r) => garde(r, j)).map((p) => p.region));
    return { e, passes };
  };
  const bien = jouer(() => true, PONTS_GARDES.jours);
  assert.ok(pontsTenus(bien.e) && !bien.passes.length);
  const un = jouer((r) => r === 19, PONTS_GARDES.jours);
  assert.ok(pontsTenus(un.e));
  assert.deepEqual(un.passes, [31], "une seule fois");
  assert.equal(jouer((_, j) => j > PONTS_GARDES.patience - 2, PONTS_GARDES.jours).passes.length, 0, "le temps d'arriver");
  const rien = jouer(() => false, PONTS_GARDES.patience);
  assert.equal(rien.e.reprend, PONTS_GARDES.patience + PONTS_GARDES.retour);
  assert.ok(!pontsTenus(jouer(() => false, 300).e));
});
