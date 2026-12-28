import test from "node:test";
import assert from "node:assert/strict";
import { cleComparaison, place, score, type PartieNotee } from "../src/core/score";
import { REFERENCES } from "../src/data/references";
import { adresseReperes, lireReperes } from "../src/telemetry/reperes";
import { Telemetry } from "../src/telemetry/telemetry";

const P: PartieNotee = { victoire: true, reference: 1230, jours: 1000, peur: 30, peurMax: 60, morts: 4, factions: [40, 50, 45], remplis: 8, objectifs: 8 };

test("comparaison : une meilleure partie a un meilleur score, une défaite reste sous toute victoire", () => {
  const s = score(P);
  for (const mieux of [{ jours: 800 }, { peur: 10 }, { peurMax: 40 }, { morts: 0 }, { factions: [45, 45, 45] as [number, number, number] }]) assert.ok(score({ ...P, ...mieux }) > s, JSON.stringify(mieux));
  const pire = score({ ...P, jours: 9999, peur: 100, peurMax: 100, morts: 500, factions: [0, 100, 0] });
  const perdue = (remplis: number) => score({ ...P, victoire: false, remplis });
  assert.ok(perdue(8) < pire && perdue(3) < perdue(4));
  assert.ok(pire >= 1000 && score({ ...P, jours: 0, peur: 0, peurMax: 0, morts: 0, factions: [5, 5, 5] }) <= 2000, "bornes vérifiées par le serveur");
});

test("comparaison : même mission ou même graine, place de 1 à 99 parmi les joueurs", () => {
  assert.equal(cleComparaison(5), "c5b1");
  assert.equal(cleComparaison(0, 12345), "l12345b1");
  assert.equal(cleComparaison(0), null);
  const seuils = Array.from({ length: 99 }, (_, i) => 1001 + i);
  const lus = { c5b1: seuils }, top = (points: number, joueurs: Record<string, number[]> = lus, victoire = true, cle = "c5b1") => place({ cle, score: points }, victoire, joueurs);
  assert.deepEqual(top(1073), { top: 28, joueurs: true });
  assert.deepEqual([top(5000)?.top, top(0)], [1, null], "personne derrière : rien ne s'affiche");
  assert.equal(place(undefined, true, lus), null);
  assert.deepEqual(lireReperes({ c5b1: seuils, c4b1: [1, 2], "<b>": seuils, c3b1: seuils.map(String), c5b1rmarechal: seuils }), { c5b1: seuils, c5b1rmarechal: seuils });
  assert.equal(adresseReperes("https://exemple.invalid/api/events"), "https://exemple.invalid/api/reperes.json");
  assert.equal(adresseReperes(""), "");
});

test("comparaison : un accord donné sur l'ancien texte est redemandé et ne suffit pas", () => {
  const m = new Map<string, string>([["dm_stats", "yes"]]);
  const st = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
  const t = new Telemetry({ version: "0", platform: "web", build: "public", lang: "fr" }, st, async () => true, () => "https://exemple.invalid/api/events");
  assert.deepEqual([t.enabled(), t.compare(), t.aDemander()], [true, false, true]);
  t.setConsent("yes", true);
  assert.deepEqual([t.compare(), t.aDemander()], [true, false]);
  t.setConsent("no", true);
  assert.deepEqual([t.compare(), t.aDemander()], [false, false], "un refus n'est jamais redemandé");
  t.setConsent("yes");
  assert.equal(t.compare(), true, "texte déjà lu : l'interrupteur des Paramètres suffit");
});

test("comparaison : sans repère de joueurs, une victoire se place parmi les parties de référence, sans le dire « joueurs » (D249)", () => {
  for (const cle of ["c1b1", "c2b1", "c3b1", "c4b1", "c5b1", "c5b1rmarechal", "l123456b1", "l7b1rpisteuse"]) {
    const p = place({ cle, score: 1700 }, true, {});
    assert.ok(p && !p.joueurs && p.top >= 1 && p.top <= 99, cle);
  }
  assert.equal(place({ cle: "c1b1", score: 500 }, false, {}), null, "une défaite n'affiche pas de place de référence");
  assert.equal(place({ cle: "c99b1", score: 1700 }, true, {}), null, "chapitre sans référence : rien d'inventé");
  for (const [cle, l] of Object.entries(REFERENCES)) assert.ok(l.length === 99 && l.every((v, i) => v >= 0 && v <= 2000 && (!i || v >= l[i - 1])), cle);
});
