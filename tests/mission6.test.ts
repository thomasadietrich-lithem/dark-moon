/** D441, D442 : la bande retranchée, la piste du camp caché, les bandes de l'assaut, l'escouade vraiment envoyée. */
import test from "node:test";
import assert from "node:assert/strict";
import { Bataille, type UniteAlliee } from "../src/core/combat";
import { campVide, etatVide, evasion, poserCamp, sortiesAssaut } from "../src/core/brigands";
import { avancerEnvoi, escouadeEnvoyee } from "../src/core/envoi";
import { lirePiste, pasEntre, trace, type EtatPiste } from "../src/core/piste";
import { chargerObjectifs, OBJECTIFS } from "../src/data/objectifs";
import { S11 } from "../src/data/scenarios/s11";
import { S12 } from "../src/data/scenarios/s12";

const ligne = { voisins: (i: number) => [i - 1, i + 1].filter((x) => x >= 0 && x < 7), possede: (i: number) => i <= 1, distance: (a: number, b: number) => Math.abs(a - b), citadelle: 0 };
/** Part des combats gagnés par une Milice intacte (108 de vie), la première année, sur 100 tirages. */
const gagnes = (sortie: boolean): number => {
  const carte = { ...ligne, possede: (i: number) => i <= 2 }; // la rive est à nous, comme dans le chapitre
  let g = 0;
  for (let k = 0; k < 100; k++) {
    const B = new Bataille();
    B.rngEtat = k * 7919 + 13;
    const b = B.ajouterBande("brigands", 3, 3, 0);
    Object.assign(b, { butFixe: true, but: "cible", cible: 3, corrompt: false, retranchee: 3 });
    const E: UniteAlliee[] = [{ id: 1, tuile: sortie ? 2 : 3, pv: 108, pvMax: 108 }];
    if (sortie) assert.ok(B.provoquer(b, 2, 1, carte, E), "elle se laisse attirer");
    for (let j = 1; j < 60 && b.pv > 0 && (E[0].pv ?? 0) > 0; j += 0.1) { B.avance(j, E, 0, carte); assert.ok(!b.course, "elle ne recule pas"); }
    if (b.pv <= 0) g++;
  }
  return g;
};
test("D441 : la bande du pont ne se bat pas chez elle, mais se bat bien une fois attirée en face", () => {
  const pont = gagnes(false), enFace = gagnes(true);
  assert.ok(pont <= 5, `sur le pont, ${pont} combats gagnés sur 100`);
  assert.ok(enFace >= 70, `attirée en face, ${enFace} combats gagnés sur 100`);
});

test("D441 : la piste compte les pas par les passages, une seule fois par région", () => {
  const v = ligne.voisins, p: EtatPiste = { objectif: "x", camp: 6, pas: {} }, vues = new Set([2]);
  assert.equal(pasEntre(2, 6, v), 4);
  assert.deepEqual(lirePiste(p, [2, 4, 5, 6], (r) => vues.has(r), v), [2]);
  vues.add(5); vues.add(6);
  assert.deepEqual(lirePiste(p, [2, 4, 5, 6], (r) => vues.has(r), v), [5], "le camp lui-même ne donne pas de trace");
  assert.deepEqual([p.pas[2], p.pas[5], p.derniere].map((x, i) => (i < 2 ? trace(x!) : x)), ["aucune", "fraiche", 5]);
});

test("D441 : les bandes sortent une seule fois, à l'assaut, des régions voisines libres", () => {
  const B = new Bataille(), etat = etatVide(), libre = (r: number): boolean => r !== 3;
  poserCamp(etat, B, 0, { id: "chef", region: 4, force: 3, assaut: { bandes: 2, cranes: 1 } });
  assert.equal(sortiesAssaut(etat, B, 1, () => 1, libre, ligne).length, 0, "pas d'assaut, pas de sortie");
  const E: UniteAlliee[] = [{ id: 1, tuile: 4, pv: 300, pvMax: 300 }];
  B.avance(1, E, 0, ligne);
  const s = sortiesAssaut(etat, B, 1, () => 1, libre, ligne);
  assert.deepEqual(s.map((b) => [b.tuile, b.cible, b.camp]), [[5, 1, "chef"]], "jamais là où se tient une escouade");
  assert.equal(sortiesAssaut(etat, B, 2, () => 1, libre, ligne).length, 0);
});

test("D441 : le camp pris, le chef s'échappe une seule fois, et le camp n'est vide qu'une fois sa bande battue", () => {
  const B = new Bataille(), etat = etatVide(), libre = (): boolean => true;
  const c = poserCamp(etat, B, 0, { id: "chef", region: 4, force: 3, derniere: 3 });
  B.bandes = []; // la garde est battue
  c.etat = "detruit";
  const b = evasion(B, c, 1, () => 1, libre, ligne);
  assert.deepEqual([b?.cranes, b?.tuile, b?.cible], [3, 3, 1]);
  assert.ok(!campVide(etat, B, "chef"));
  assert.equal(evasion(B, c, 2, () => 1, libre, ligne), null, "une seule fois");
  b!.pv = 0;
  assert.ok(campVide(etat, B, "chef"));
});

test("D442 : l'escouade la plus proche et libre part, reste le temps voulu, puis rentre", () => {
  const l = [{ id: 1, tuile: 0 }, { id: 2, tuile: 3 }, { id: 3, tuile: 4, mort: true }, { id: 4, tuile: 5, pv: 0 }];
  const choix = (combat: number[]) => escouadeEnvoyee(l, 5, ligne.distance, (t) => combat.includes(t), () => true)?.id;
  assert.equal(choix([]), 2);
  assert.equal(choix([3]), 1, "celle qui se bat reste");
  assert.equal(choix([0, 3]), 2);
  const e = { id: 2, tuile: 3, vers: undefined as number | undefined, envoi: { region: 5, jours: 4, retour: 3 } as { region: number; jours: number; retour: number; fin?: number } };
  assert.equal(avancerEnvoi(e, 1), "marcher");
  e.tuile = 5;
  assert.equal(avancerEnvoi(e, 10), "rien");
  assert.equal(avancerEnvoi(e, 13.9), "rien");
  assert.equal(avancerEnvoi(e, 14), "rentrer");
});

test("D442 : dans la campagne 2, tout choix qui envoie l'escouade la fait vraiment partir", () => {
  const C2 = [S11, S12];
  for (const s of C2) for (const ev of s.evenements) for (const o of ev.o) {
    if (/escouade/i.test(o[0]) || /(^|\. )(L'escouade a|Vos soldats ont)/.test(JSON.stringify(o[3] ?? {}))) assert.ok(o[3]?.envoi, `${ev.id} : ${o[0]}`);
    const r = o[3]?.envoi?.region;
    if (r !== undefined) assert.ok(!s.regions_fermees?.includes(r) && !(s as { camps?: { region: number }[] }).camps?.some((c) => c.region === r), `${ev.id} : région ${r}`);
  }
});

test("D441 : chaque camp se vide pour son propre objectif", () => {
  chargerObjectifs(S11);
  const e = { campsVides: ["affames"], campDecouvert: (c: string) => c === "chef", attaquesDetruites: [] } as never;
  const fait = (id: string): boolean => { const o = OBJECTIFS.find((x) => x.id === id)!; return o.mesure(e) >= o.but; };
  assert.deepEqual(["camp_lande", "piege_pont", "piste_camp", "final"].map(fait), [true, false, true, false]);
});

test("D441 : la bande retranchée, une fois la région d'en face prise, retourne sur son pont", () => {
  const B = new Bataille(), b = B.ajouterBande("brigands", 3, 3, 0);
  Object.assign(b, { butFixe: true, but: "cible", cible: 3, corrompt: false, retranchee: 3 });
  b.tuile = 2;
  assert.equal(B.repaire(3), true, "sortie se battre, elle garde son pont");
  for (let j = 1; j < 60; j += 0.5) B.avance(j, [], 0, ligne);
  assert.equal(b.tuile, 3);
  b.pv = 0;
  assert.equal(B.repaire(3), false, "battue, le pont est à prendre");
});

test("D444 : le choix des travaux ouvre le chapitre, et n'est jamais déjà rempli", () => {
  assert.equal(S11.objectifs[0].id, "choix_duc");
  assert.ok(!["armes1", "moulin1"].some((r) => S11.recherches_depart?.includes(r)));
});
