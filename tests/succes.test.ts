import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { decrocher, etatSucces, type ProfilSucces } from "../src/core/succes";
import { bilanDesFaits, faitsNeufs, noterFaits, type EtatFinal } from "../src/core/faits";
import { BIOME_NOM } from "../src/data/carte";
import { LISTE, SUCCES } from "../src/data/succes";

const neuf = (): ProfilSucces => ({ compteurs: {}, obtenus: {} });
const partie = { victoire: true, mission: 1, cause: null, sansMort: false, faits: [] as string[], comptes: { combats: 0, regions: 0, lunes: 0, batiments: 0 } };

test("succès : chacun a son image", () => {
  for (const s of SUCCES) assert.ok(existsSync(`art/succes/${s.id}.webp`), s.id);
});

test("succès : une mission gagnée, une seule fois ; jamais en partie libre ni en défaite", () => {
  const p = neuf();
  assert.deepEqual(decrocher(p, partie), [{ id: "premieres_terres" }]);
  assert.deepEqual(decrocher(p, partie), []);
  assert.deepEqual(decrocher(p, { ...partie, mission: 0 }), []);
  assert.deepEqual(decrocher(p, { ...partie, mission: 2, victoire: false, cause: "hiver" }).map((s) => s.id), ["def_echeance"]);
  assert.deepEqual(decrocher(p, { ...partie, mission: 2, victoire: false, cause: "peur" }).map((s) => s.id), ["def_peur"]);
});

test("succès à seuils : comptes additionnés, couronne du plus haut seuil passé", () => {
  const p = neuf(), libre = { ...partie, mission: 0 };
  assert.deepEqual(decrocher(p, { ...libre, comptes: { ...partie.comptes, combats: 12 } }), [{ id: "veteran", palier: "argent", fait: 12 }]);
  assert.deepEqual(decrocher(p, { ...libre, comptes: { ...partie.comptes, combats: 80 } }), []);
  assert.deepEqual(decrocher(p, { ...libre, comptes: { ...partie.comptes, combats: 8 } }), [{ id: "veteran", palier: "or", fait: 100 }]);
});

test("menu Succès : catégories, couronnes gagnées et compte vers le seuil suivant", () => {
  const vide = etatSucces({ compteurs: {}, obtenus: {} });
  assert.equal(vide.reduce((n, f) => n + f.succes.length, 0), SUCCES.length); // aucun succès hors catégorie
  assert.ok(vide.every((f) => f.couronnes === 0 && f.total > 0));
  const guerre = etatSucces({ compteurs: { combats: 42 }, obtenus: { veteran: 2 } }).find((f) => f.id === "guerre")!;
  assert.deepEqual([guerre.couronnes, guerre.total], [2, 16]);
  assert.deepEqual(guerre.succes[0], { id: "veteran", palier: "argent", fait: 42, couronnes: 2, total: 4 });
});

/** Une partie libre quelconque, gagnée au jour 400, sans rien de remarquable. */
const fin = (x: Partial<EtatFinal> = {}): EtatFinal => ({
  victoire: true, cause: null, mode: "libre", mission: 1, faits: faitsNeufs(), debut: 0, jour: 400, lunes: [], influence: [60, 20, 20],
  peurMax: 70, popMax: 0, nourriture: 0, morts: 3, taxes: 1, combats: 0, monstres: 0, explorations: 0, batiments: 0, evenements: [], options: {},
  regions: [{ biome: "pre", exploree: true }, { biome: "bois", exploree: false }], etoiles: [0, 0, 0, 0, 0], dejaGagne: false, ...x,
});
const faits = (x: Partial<EtatFinal>) => bilanDesFaits(fin(x)).faits;
const chapitre = (mission: number, x: Partial<EtatFinal> = {}) => faits({ mode: "campagne", mission, ...x });

test("succès simples : la condition écrite, et elle seule", () => {
  assert.deepEqual(faits({}), []);
  assert.deepEqual(chapitre(1), ["pain"]);
  assert.deepEqual(chapitre(1, { faits: { ...faitsNeufs(), faim: true } }), []);
  assert.deepEqual(chapitre(1, { victoire: false, cause: "peur" }), []);
  assert.deepEqual(chapitre(2, { faits: { ...faitsNeufs(), decembre: 80 } }), ["greniers"]);
  assert.deepEqual(chapitre(3, { lunes: [100] }), ["garde_nuit"]);
  assert.deepEqual(chapitre(3, { lunes: [100], faits: { ...faitsNeufs(), pertes: [105] } }), []);
  assert.deepEqual(chapitre(3, { lunes: [100], faits: { ...faitsNeufs(), pertes: [150] } }), ["garde_nuit"]);
  assert.deepEqual(chapitre(4, { influence: [30, 50, 41] }), ["juste_milieu"]);
  assert.deepEqual(chapitre(4, { influence: [29, 50, 41] }), []);
  assert.deepEqual(chapitre(5, { peurMax: 49 }), ["nuit_sans_lune"]);
  assert.deepEqual(chapitre(5, { peurMax: 50 }), []);
  assert.deepEqual(faits({ taxes: 0 }), ["main_legere"]);
  assert.deepEqual(faits({ regions: [{ biome: "landes", exploree: true }] }), ["terres_maudites", "carte_entiere"]);
  assert.deepEqual(faits({ regions: [{ biome: "montagne", exploree: true }, { biome: "pre", exploree: false }] }), ["gueule_pierre"]);
  assert.ok(faits({ regions: Object.keys(BIOME_NOM).map((biome) => ({ biome, exploree: true })) }).includes("tous_biomes"));
  assert.deepEqual(chapitre(2, { etoiles: [5, 5, 5, 5, 5] }), ["couronne_lune"]);
  assert.deepEqual(chapitre(2, { options: { journal: 0, passeur: 1 } }), ["nom_dalle"]);
});

test("Pas un pas en arrière : quatre lunes de sang de la troisième année, sans région tombée", () => {
  const lunes = [300, 800, 890, 980, 1070];
  assert.deepEqual(faits({ jour: 1100, lunes }), ["pas_un_pas"]);
  assert.deepEqual(faits({ jour: 1100, lunes, faits: { ...faitsNeufs(), pertes: [310] } }), ["pas_un_pas"]);
  assert.deepEqual(faits({ jour: 1100, lunes, faits: { ...faitsNeufs(), pertes: [895] } }), []);
});

test("relevé du jour : réserve au rouge, décembre, régions tombées", () => {
  const f = faitsNeufs(), e = { terres: 4, tombees: 0, nourriture: 90, production: 5, consommation: 10 };
  noterFaits(f, 0, 335, () => e);
  assert.deepEqual([f.faim, f.decembre, f.terresMax, f.pertes], [false, 90, 4, []]);
  noterFaits(f, 0.2, 335, () => assert.fail("deux relevés dans la même demi-journée"));
  noterFaits(f, 30, 365, () => ({ ...e, nourriture: 9, tombees: 2, terres: 2 }));
  assert.deepEqual([f.faim, f.decembre, f.terresMax, f.pertes], [true, 90, 4, [30, 30]]);
});

test("comptes : la meilleure partie pour les maximums, la somme pour les autres", () => {
  const p = neuf();
  decrocher(p, bilanDesFaits(fin({ explorations: 12, popMax: 60 })), LISTE);
  decrocher(p, bilanDesFaits(fin({ explorations: 7, popMax: 40 })), LISTE);
  assert.deepEqual([p.compteurs.explorees_max, p.compteurs.regions, p.compteurs.habitants_max, p.compteurs.libres], [12, 19, 60, 2]);
  assert.equal(p.obtenus.premier_pas, 2);
  assert.equal(p.compteurs.rejoues, 0);
});

test("chaque succès de la liste peut se gagner, jusqu'à la Collection", () => {
  const p = neuf(), tout = { influence: [85, 85, 85], monstres: 5000, combats: 5000, explorations: 5000, popMax: 5000, nourriture: 1e6, batiments: 5000,
    jour: 40000, morts: 0, taxes: 0, peurMax: 10, etoiles: [5, 5, 5, 5, 5], dejaGagne: true, etoilesPartie: 5, morale: { score: 95, justes: 10, durs: 0 },
    options: { journal: 0, passeur: 0 }, evenements: Array.from({ length: 200 }, (_, i) => `sec_${i}`), lunes: [100, 800, 890, 980, 1070, ...Array.from({ length: 200 }, (_, i) => 2000 + i)],
    regions: Object.keys(BIOME_NOM).map((biome) => ({ biome, exploree: true })) };
  const f = { ...faitsNeufs(), escouades: 500, niveau3: 500, trouvees: 500, impots: 1e6, barques: 500, glace: 1, terresMax: 50, decembre: 100 };
  for (let i = 0; i < 50; i++) for (let mission = 0; mission <= 5; mission++)
    decrocher(p, bilanDesFaits(fin({ ...tout, faits: f, mode: mission ? "campagne" : "libre", mission })), LISTE);
  decrocher(p, bilanDesFaits(fin({ ...tout, faits: f, mode: "campagne", mission: 4, influence: [40, 40, 40] })), LISTE);
  decrocher(p, bilanDesFaits(fin({ morale: { score: 5, justes: 0, durs: 300 } })), LISTE);
  for (const cause of ["peur", "citadelle", "faction", "echeance"]) for (let i = 0; i < 13; i++) decrocher(p, bilanDesFaits(fin({ victoire: false, cause })), LISTE);
  assert.deepEqual(LISTE.filter((s) => (p.obtenus[s.id] ?? 0) < (s.seuils ? 4 : 1)).map((s) => s.id), []);
});

test("D131 : « Trop tard » se gagne aussi par l'objectif manqué avant l'hiver (seule échéance des chapitres)", () => {
  const p = neuf();
  const g = decrocher(p, { ...partie, victoire: false, cause: "hiver" });
  assert.ok(g.some((x) => x.id === "def_echeance"));
});

test("D363 : succès de Conscience, assez de choix et le bon côté de la jauge", () => {
  const juste = { score: 88, justes: 4, durs: 0 }, dur = { score: 12, justes: 0, durs: 4 };
  assert.deepEqual(faits({ morale: juste }), ["pain_partage"]);
  assert.deepEqual(faits({ morale: { score: 80, justes: 3, durs: 0 } }), []);
  assert.deepEqual(faits({ morale: { score: 60, justes: 5, durs: 1 } }), []);
  assert.deepEqual(faits({ morale: dur, victoire: false, cause: "peur" }), ["ce_qu_il_fallait"]);
  assert.deepEqual(faits({ morale: null }), []);
  assert.deepEqual(chapitre(3, { morale: juste, etoilesPartie: 5, morts: 0, lunes: [100], faits: { ...faitsNeufs(), pertes: [105] } }), ["pain_partage", "aucun_sang"]);
  assert.deepEqual(chapitre(3, { morale: juste, etoilesPartie: 5, morts: 1, lunes: [100], faits: { ...faitsNeufs(), pertes: [105] } }), ["pain_partage"]);
  assert.deepEqual(chapitre(3, { morale: juste, etoilesPartie: 4, lunes: [100], faits: { ...faitsNeufs(), pertes: [105] } }), ["pain_partage"]);
  const p = neuf();
  decrocher(p, bilanDesFaits(fin({ morale: juste })), LISTE);
  assert.equal(p.obtenus.deux_plateaux ?? 0, 0);
  assert.deepEqual([p.compteurs.justes, p.compteurs.moral_juste], [4, 1]);
  assert.equal(p.obtenus.portes_ouvertes, undefined); // 4 < 5
  decrocher(p, bilanDesFaits(fin({ morale: { score: 20, justes: 1, durs: 4 } })), LISTE);
  assert.equal(p.obtenus.deux_plateaux, 1);
  assert.equal(p.obtenus.portes_ouvertes, 1);
});
