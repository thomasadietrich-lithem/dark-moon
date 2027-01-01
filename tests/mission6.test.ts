/** D441, D442 : la bande retranchée, la piste du camp caché, les bandes de l'assaut, l'escouade vraiment envoyée. */
import test from "node:test";
import assert from "node:assert/strict";
import { Bataille, type UniteAlliee } from "../src/core/combat";
import { etatVide, poserCamp, sortiesAssaut } from "../src/core/brigands";
import { avancerEnvoi, escouadeEnvoyee } from "../src/core/envoi";
import { lirePiste, pasEntre, trace, type EtatPiste } from "../src/core/piste";
import { chargerObjectifs, OBJECTIFS } from "../src/data/objectifs";
import { S11 } from "../src/data/scenarios/s11";
import { S12 } from "../src/data/scenarios/s12";

const ligne = { voisins: (i: number) => [i - 1, i + 1].filter((x) => x >= 0 && x < 7), possede: (i: number) => i <= 1, distance: (a: number, b: number) => Math.abs(a - b), citadelle: 0 };
const vie = (sortie: boolean): number => {
  const B = new Bataille(), b = B.ajouterBande("brigands", 3, 3, 0);
  Object.assign(b, { butFixe: true, but: "cible", cible: 3, corrompt: false, retranchee: 3 });
  const E: UniteAlliee[] = [{ id: 1, tuile: sortie ? 2 : 3, pv: 300, pvMax: 300 }];
  if (sortie) assert.ok(B.provoquer(b, 2, 1, ligne, E), "elle se laisse attirer");
  for (let j = 1; j < 60 && B.bandes.length && (E[0].pv ?? 0) > 0; j += 0.1) { B.avance(j, E, 0, ligne); assert.ok(!b.course, "elle ne recule pas"); }
  return E[0].pv ?? 0;
};
test("D441 : la bande du pont est bien plus dure chez elle qu'attirée en face", () => {
  const chezElle = vie(false), enFace = vie(true);
  assert.ok(enFace > chezElle + 60, `reste ${Math.round(enFace)} en face, ${Math.round(chezElle)} sur le pont`);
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
  for (let j = 1; j < 60; j += 0.5) B.avance(j, [], 0, ligne);
  assert.equal(b.tuile, 3);
});
