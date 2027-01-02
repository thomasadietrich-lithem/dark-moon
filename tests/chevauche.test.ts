/** D446 (Thomas, 1/1/2027 : « J'ai encore des collisions de troupes ennemies ») : deux bandes jamais l'une sur l'autre. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { Bataille, type Bande, type UniteAlliee } from "../src/core/combat";
import { placesDeuxBandes, placesPlusieurs, type Place } from "../src/render/deux_bandes";

const carte = { voisins: (i: number) => [i - 1, i + 1].filter((x) => x >= 0 && x < 10), possede: (i: number) => i === 0, distance: (a: number, b: number) => Math.abs(a - b), citadelle: 0 };
const poser = (B: Bataille, t: number, but: number): Bande => Object.assign(B.ajouterBande("brigands", 2, t, 0), { butFixe: true, but: "cible" as const, cible: but, repos: 0, corrompt: false });
/** Où en est une bande sur la ligne : sa région, ou un point entre deux régions. */
const ou = (b: Bande, j: number) => (b.vers === undefined || j < b.depart! ? b.tuile : b.tuile + (b.vers - b.tuile) * Math.min(1, (j - b.depart!) / (b.arrivee! - b.depart!)));

test("deux bandes ne se croisent pas en échangeant leurs régions", () => {
  const B = new Bataille(), a = poser(B, 4, 8), b = poser(B, 5, 2);
  for (let j = 1; j < 120; j += 0.1) {
    B.avance(j, [], 0, carte);
    if (B.bandes.length < 2) return; // bloquées face à face, elles se sont réunies (règle C549)
    assert.ok(!(a.vers === b.tuile && b.vers === a.tuile), `jour ${j.toFixed(1)} : elles échangent leurs régions`);
    assert.ok(Math.abs(ou(a, j) - ou(b, j)) > 0.3, `jour ${j.toFixed(1)} : l'une sur l'autre`);
  }
});

test("une bande attend que l'autre soit sortie avant d'entrer dans sa région", () => {
  const B = new Bataille(), a = poser(B, 4, 8), b = poser(B, 3, 8);
  let marches = 0;
  for (let j = 1; j < 80; j += 0.1) {
    // la première traîne : son annonce dure plus longtemps
    if (a.vers === 5 && a.depart! < 12) { a.arrivee! += 12 - a.depart!; a.depart = 12; }
    B.avance(j, [], 0, carte);
    if (B.bandes.length < 2) break;
    if (b.vers !== undefined && j >= b.depart!) marches++;
    assert.ok(ou(a, j) - ou(b, j) > 0.3, `jour ${j.toFixed(1)} : ${ou(a, j).toFixed(2)} et ${ou(b, j).toFixed(2)}`);
  }
  assert.ok(marches > 0, "la deuxième finit par partir");
});

test("un raid n'entre pas dans son camp pendant qu'on s'y bat", () => {
  const B = new Bataille();
  const garde = Object.assign(B.ajouterBande("brigands", 3, 4, 0), { butFixe: true, but: "cible" as const, cible: 4, gardien: true });
  const raid = Object.assign(B.ajouterBande("brigands", 1, 6, 0), { butFixe: true, but: "cible" as const, cible: 6, camp: "c", rentre: true, retour: 4, retourA: 0, origine: 4 });
  const E: UniteAlliee[] = [{ id: 1, tuile: 4 }];
  for (let j = 1; j < 60 && garde.pv > 0; j += 0.1) {
    E[0].pv = E[0].pvMax; garde.pv = garde.pvMax;
    B.avance(j, E, 0, carte);
    if (B.bandes.includes(raid)) assert.notEqual(raid.tuile, 4, `jour ${j.toFixed(1)}`);
  }
  assert.ok(B.combatSur(4));
});

test("dans un camp, le raid se tient du côté de sa route et la garde à l'opposé, sur la terre", () => {
  const ecart = (p: { passe: Place; reste: Place }) => Math.hypot(p.passe[0] - p.reste[0], p.passe[1] - p.reste[1]);
  const est = placesDeuxBandes([0, 0], [200, 0], () => true);
  assert.ok(est.passe[0] > 25 && est.reste[0] < -15 && ecart(est) >= 50);
  // de l'eau à l'est : ils tournent autour du centre
  const libre = (x: number) => x < 25, eau = placesDeuxBandes([0, 0], [200, 0], libre);
  assert.ok(libre(eau.passe[0] + 13) && ecart(eau) >= 40);
});

test("une bande qui annonçait son départ rejoint la mêlée si l'on se bat déjà dans sa région (contrôle 0.0.475, mission 10)", () => {
  const B = new Bataille();
  Object.assign(B.ajouterBande("morts", 3, 4, 0), { butFixe: true, but: "cible" as const, cible: 4 });
  const part = Object.assign(B.ajouterBande("morts", 1, 4, 0), { butFixe: true, but: "cible" as const, cible: 8 });
  const E: UniteAlliee[] = [{ id: 1, tuile: 4 }];
  const soigner = () => { E[0].pv = E[0].pvMax; for (const b of B.bandes) b.pv = b.pvMax; };
  B.avance(1, E, 0, carte); soigner();
  assert.ok(B.combatSur(4));
  Object.assign(part, { vers: 5, depart: 6, arrivee: 21 });
  B.avance(1.1, E, 0, carte); soigner();
  assert.equal(part.vers, undefined, "encore à l'annonce : elle se bat avec les autres");
  // déjà en route : elle s'en va
  Object.assign(part, { vers: 5, depart: 1, arrivee: 16 });
  B.avance(1.2, E, 0, carte);
  assert.equal(part.vers, 5);
});

test("trois bandes ou quatre dans une région se tiennent à l'écart, chacune vers sa sortie (contrôle 0.0.476, chapitre 5)", () => {
  for (const vers of [[undefined, [-200, 0], [200, 0]], [[0, 200], [5, 200], [-5, 200]], [undefined, undefined, [200, 0], [0, -200]]] as (Place | undefined)[][]) {
    const L = placesPlusieurs([0, 0], vers, () => true);
    assert.equal(L.length, vers.length);
    for (let i = 0; i < L.length; i++) for (let j = 0; j < i; j++) assert.ok(Math.hypot(L[i][0] - L[j][0], (L[i][1] - L[j][1]) * 1.2) >= 45, `${vers.length} bandes : ${L[i]} et ${L[j]}`);
  }
  // de l'eau partout à l'est : personne n'y met les pieds
  const L = placesPlusieurs([0, 0], [undefined, [200, 0], undefined], (x) => x < 40);
  assert.ok(L.every((p) => p[0] < 40));
});

test("après un combat, les bandes de trop quittent la région l'une après l'autre (contrôle 0.0.476, chapitre 5)", () => {
  const B = new Bataille(), etoile = { ...carte, voisins: (i: number) => (i === 4 ? [3, 5, 6] : [4]), possede: () => false };
  const L = [3, 3, 3].map((c) => Object.assign(B.ajouterBande("morts", c, 4, 0), { butFixe: true, but: "cible" as const, cible: 4, corrompt: false }));
  for (let j = 1; j < 8; j += 0.1) B.avance(j, [], 0, etoile);
  const partent = L.filter((b) => b.vers !== undefined).sort((a, b) => a.depart! - b.depart!);
  assert.equal(partent.length, 2);
  assert.notEqual(partent[0].vers, partent[1].vers);
  assert.ok(partent[1].depart! >= (partent[0].depart! + partent[0].arrivee!) / 2 - 0.01);
});
