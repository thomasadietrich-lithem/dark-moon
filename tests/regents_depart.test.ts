import { test } from "node:test";
import assert from "node:assert/strict";
import { offresDe, regionOfferte } from "../src/core/depart";
import { Jeu } from "../src/core/jeu";
import { PACK_REGENTS, REGENTS, VERROUS } from "../src/data/regents";
import { PICTO_REGENT } from "../src/render/sprites/regents_pictos";

test("D454 : onze régents, un emblème chacun, et le pack de la Boutique garde ses cinq", () => {
  assert.equal(REGENTS.length, 11);
  for (const r of REGENTS) assert.ok(PICTO_REGENT[r.id], r.id);
  assert.deepEqual(PACK_REGENTS.map((r) => r.id), ["marechal", "fossoyeuse", "pisteuse", "arpenteuse", "chasseur"]);
});

test("D454 : les gestes offerts dépendent du régent et de l'âge de départ", () => {
  assert.equal(offresDe("gouverneur", 1), undefined);
  assert.deepEqual(offresDe("fondateur", 1), { prise: 5 });
  assert.deepEqual(offresDe("savante", 1), { recherche: 3 });
  assert.deepEqual(offresDe("savante", 2), { recherche: 2 });
  assert.deepEqual(offresDe("guetteur", 1), { tour: 1, brasero: 1 });
  assert.deepEqual(offresDe("guetteur", 3), { tour: 2, brasero: 2 });
});

test("D454 : un geste offert se compte une fois, et revient si on l'annule", () => {
  const jeu = new Jeu();
  jeu.offres = { prise: 1 };
  const c = { tuile: 3, type: "prise" as const, debut: 0, duree: 5 };
  assert.ok(jeu.lancer(c, {}));
  assert.ok(!jeu.offert("prise"));
  const or = jeu.stocks.or;
  jeu.annuler(c, 0, { or: 10 });
  assert.ok(jeu.offert("prise"));
  assert.equal(jeu.stocks.or, or);
});

test("D454 : l'escouade du Capitaine ne coûte rien avant l'âge II, puis son entretien reprend", () => {
  const jeu = new Jeu();
  jeu.regent = "capitaine";
  jeu.age = 1;
  jeu.escouades.push({ id: 1, tuile: 0, offerte: true });
  jeu.moisEnCours = 9;
  jeu.soldeOfferteJusqua = 9;
  assert.equal(jeu.maxEscouades(), 1);
  assert.equal(jeu.entretien().or, 0);
  jeu.age = 2;
  assert.ok((jeu.entretien().or ?? 0) > 0);
  jeu.moisEnCours = 8;
  assert.equal(jeu.entretien().or, 0);
});

test("D454 : la région du Bâtisseur touche nos terres et n'est jamais interdite", () => {
  const voisins: Record<number, number[]> = { 0: [1, 2], 1: [0, 3], 2: [0, 4], 3: [1], 4: [2] };
  const res: Record<number, string> = { 1: "bois", 2: "argile", 3: "nourriture", 4: "bois" };
  const monde = (possedees: number[], interdites: number[]) => ({
    citadelle: 0, voisins: (i: number) => voisins[i], possede: (i: number) => possedees.includes(i),
    libre: (i: number) => !interdites.includes(i), ressource: (i: number) => res[i],
  });
  assert.equal(regionOfferte(monde([], []), ["bois"]), 1);
  assert.equal(regionOfferte(monde([], [1]), ["bois"]), undefined);
  assert.equal(regionOfferte(monde([], []), ["nourriture"]), undefined);
  assert.equal(regionOfferte(monde([1], []), ["nourriture"]), 3);
});

test("D454 : chaque régent, sauf le Gouverneur, se gagne avec son propre succès", () => {
  const succes = REGENTS.filter((r) => r.id !== "gouverneur").map((r) => VERROUS[r.id]?.succes);
  assert.ok(succes.every(Boolean));
  assert.equal(new Set(succes).size, succes.length);
  assert.equal(VERROUS.gouverneur, undefined);
});
