import test from "node:test";
import assert from "node:assert/strict";
import { Jeu } from "../src/core/jeu";
import { apercuLigne } from "../src/core/apercu";
import { dangersEnCours, type EtatDangers } from "../src/core/dangers";
import { analyserDefaite } from "../src/core/conseil_defaite";
import { gesteCampagne } from "../src/core/cible";
import { couper } from "../src/render/signes";
import { lotPortee } from "../src/ui/a_portee";
import { BATIMENT_RESSOURCE } from "../src/data/batiments";
import { TECHNOS } from "../src/data/technologies";

const calme: EtatDangers = { citadelle: 0, famine: false, nourriture: 20, hiver: new Set(), sansAbri: 0, bandes: [], feux: [], infectees: [], isolees: [], influence: { aristocrates: 40, miliciens: 40, clerge: 40 }, enRetard: false };

test("D460 n° 5 : la cloche ne compte que les dangers du moment, et une bande qui garde sa place n'en est pas un", () => {
  assert.deepEqual(dangersEnCours(calme), []);
  const garde = { region: 9, cranes: 5, chezVous: false, menace: false };
  assert.deepEqual(dangersEnCours({ ...calme, bandes: [garde] }), []);
  const d = dangersEnCours({ ...calme, sansAbri: 3, famine: true, nourriture: 0, hiver: new Set(["nourriture", "bois"]), bandes: [garde, { region: 3, cranes: 2, chezVous: true, menace: false }, { region: 4, cranes: 4, chezVous: false, menace: true }, { region: 5, cranes: 4, chezVous: false, menace: true }] });
  assert.deepEqual(d.map((x) => x.cle), ["bandes_ici", "faim", "bandes_pres", "hiver_bois", "abri"]);
  assert.equal(d[0].region, 3);
  assert.equal(d[1].titre, "Famine");
  assert.deepEqual([d[2].titre, d[2].n, d[2].c], ["{n} bandes de {c} crânes", 2, 4]);
  assert.deepEqual(dangersEnCours({ ...calme, influence: { aristocrates: 76.4, miliciens: 74, clerge: 10 } }).map((x) => [x.cle, x.n]), [["aristocrates", 76]]);
});

test("D460 n° 6 : la défaite donne ses vraies causes, et un conseil sur ce qu'on pouvait éviter", () => {
  const causes = [{ cause: "Lunes de sang", v: 33 }, { cause: "Manque de nourriture", v: 24 }, { cause: "Régions perdues", v: 16 }, { cause: "Impôts", v: 5 }, { cause: "Victoires", v: -12 }];
  const a = analyserDefaite("peur", causes, { faim: 20 });
  assert.deepEqual(a.causes.map((c) => c.v), [33, 24, 16]);
  assert.match(a.conseil.texte, /morts de faim/);
  assert.equal(a.conseil.n, 20);
  assert.match(analyserDefaite("peur", causes.slice(0, 1)).conseil.texte, /Brasero/);
  for (const c of ["citadelle", "population", "temps", "faction", "hiver", "echeance"]) {
    const x = analyserDefaite(c, causes);
    assert.deepEqual(x.causes, []);
    assert.ok(x.conseil.texte && !x.conseil.texte.includes("{n}"));
  }
});

test("D460 n° 2 : en campagne, la flèche dit le bon geste, ou rien", () => {
  assert.match(gesteCampagne("purifier", { cachee: false, escouade: false })!, /escouade/);
  assert.match(gesteCampagne("purifier", { cachee: false, escouade: true })!, /Touchez/);
  assert.equal(gesteCampagne("possede", { cachee: false, escouade: false }), null);
  assert.equal(gesteCampagne("lieu", { cachee: true, escouade: false }), null);
  assert.equal(gesteCampagne("soigner_villages", { cachee: false, escouade: false }), "");
});

test("D460 n° 1 : une raison trop longue tient en deux lignes, sans perdre un mot", () => {
  const t = "En pause : reliez cette région à la citadelle par vos terres pour reprendre le chantier.";
  const l = couper(t, 50, (x) => x.length);
  assert.equal(l.length, 2);
  assert.equal(l.join(" "), t);
  assert.ok(Math.max(...l.map((x) => x.length)) <= 50);
  assert.deepEqual(couper("Trop loin", 50, (x) => x.length), ["Trop loin"]);
});

test("D460 F : la recherche dit ce que toute la ligne gagne vraiment, sans changer la partie", () => {
  const j = new Jeu();
  j.moisEnCours = 6;
  for (const t of [1, 2, 3]) j.batiments.set(t, { id: "scierie", niveau: 1, produit: "bois" });
  const avant = j.production().bois, g = apercuLigne(j, BATIMENT_RESSOURCE.bois, 2)!;
  assert.equal(j.production().bois, avant);
  j.monterLignes({ scierie: 2 });
  assert.equal(g.nb, 3);
  assert.equal(g.gain, j.production().bois - avant);
  const ts = TECHNOS.filter((t) => ["champs2", "bucheron2", "moulin1"].includes(t.id));
  const lot = lotPortee(ts, (t) => (t.id === "bucheron2" ? g : t.id === "champs2" ? { ...g, nb: 0, gain: 0 } : null), 3);
  assert.deepEqual(lot.map((x) => x.t.id), ["bucheron2", "moulin1"]);
});
