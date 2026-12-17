import { test } from "node:test";
import assert from "node:assert/strict";
import { Rng } from "../src/core/rng";
import { newGame, save, load } from "../src/core/game";

test("même graine, même suite de hasard", () => {
  const a = new Rng(42);
  const b = new Rng(42);
  for (let i = 0; i < 100; i++) assert.equal(a.next(), b.next());
});

test("la sauvegarde reprend la même suite de hasard", () => {
  const g = newGame(7);
  g.rng.next();
  const copy = load(save(g))!;
  assert.equal(copy.rng.next(), g.rng.next());
});

test("une sauvegarde d'une autre version est refusée", () => {
  assert.equal(load({ version: -1, seed: 1, rngState: 1 }), null);
});

import { saisonDu, poids, pleinesLunes, Horloge, melange, nuitDeLune, ecartPleineLune, lunesDeSang, estLuneDeSang } from "../src/core/calendrier";

test("calendrier : saisons, transitions et pleines lunes", () => {
  assert.equal(saisonDu(165), "ete");
  assert.equal(saisonDu(10), "hiver");
  assert.equal(saisonDu(350), "hiver");
  assert.equal(saisonDu(100), "printemps");
  assert.equal(saisonDu(260), "automne");
  for (let j = 0; j < 360; j += 0.5) {
    const p = poids(j);
    const s = p.printemps + p.ete + p.automne + p.hiver;
    assert.ok(Math.abs(s - 1) < 1e-9, `somme des poids au jour ${j}`);
  }
  // transition continue : pas de saut au changement de saison
  for (const d of [60, 150, 240, 330]) {
    const a = poids(d - 0.01);
    const b = poids(d + 0.01);
    for (const k of ["printemps", "ete", "automne", "hiver"] as const) assert.ok(Math.abs(a[k] - b[k]) < 0.01, `${k} au jour ${d}`);
  }
  assert.equal(melange(195).t, 0);
  assert.equal(pleinesLunes().length, 12);
});

test("horloge : avance rapide jusqu'à la saison visée", () => {
  const h = new Horloge();
  h.allerA("hiver");
  for (let i = 0; i < 2000 && h.avanceRapide; i++) h.avance(1 / 60);
  assert.equal(h.avanceRapide, false);
  assert.equal(saisonDu(h.jour), "hiver");
});

test("nuit de pleine lune : au cœur de la pleine lune, pas entre deux", () => {
  assert.equal(nuitDeLune(12), 1);
  assert.equal(nuitDeLune(12 + 14.7), 0);
  const h = new Horloge();
  h.allerAPleineLune();
  for (let i = 0; i < 2000 && h.avanceRapide; i++) h.avance(1 / 60);
  assert.ok(ecartPleineLune(h.jour) < 0.05);
});

test("lunes de sang : 1 la première année (la dernière pleine lune), puis 2, puis 4 ; le temps ralentit à la pleine lune", () => {
  for (let a = 0; a < 3; a++) {
    const n = [1, 2, 4][a];
    const ls = lunesDeSang(a);
    assert.equal(ls.length, n, `année ${a + 1}`);
    const pl = pleinesLunes(a);
    assert.equal(ls[ls.length - 1], pl[pl.length - 1]);
    for (const d of ls) assert.ok(estLuneDeSang(d + a * 360));
    assert.equal(pl.filter((d) => estLuneDeSang(d + a * 360)).length, n);
  }
  const h = new Horloge();
  h.jour = 85;
  h.avance(1);
  const loin = h.jour - 85;
  h.jour = pleinesLunes()[3];
  const j0 = h.jour;
  h.avance(1);
  assert.ok(h.jour - j0 < loin * 0.5);
});

test("3 années durent environ 20 minutes à ×1", () => {
  const h = new Horloge();
  h.jour = 0;
  let t = 0;
  while (t < 3600) {
    const avant = h.jour;
    h.avance(0.1);
    t += 0.1;
    if (h.jour < avant) break;
  }
  assert.ok(t > 18 * 60 && t < 22 * 60, `${(t / 60).toFixed(1)} min`);
});

test("chantiers : découverte en 15 jours, revendiquer en 5 jours, construction niveau 2 en 2 mois, production mensuelle", async () => {
  const { Jeu } = await import("../src/core/jeu");
  const { DUREE_DECOUVERTE, DUREE_PRISE, dureeNiveau, prixNiveau } = await import("../src/data/batiments");
  const j = new Jeu();
  // réserves larges : ce test mesure les durées, pas la famine (départ réduit le 2026-12-16)
  Object.assign(j.stocks, { or: 200, nourriture: 200, bois: 100, argile: 50 });
  assert.ok(j.lancer({ tuile: 3, type: "decouverte", debut: 0, duree: DUREE_DECOUVERTE }, {}));
  assert.ok(!j.lancer({ tuile: 3, type: "decouverte", debut: 0, duree: DUREE_DECOUVERTE }, {}));
  assert.equal(DUREE_DECOUVERTE, 15);
  assert.equal(DUREE_PRISE, 5);
  assert.equal(j.avance(14).length, 0);
  assert.equal(j.avance(15).length, 1);
  const p0 = j.peur;
  j.avance(90);
  assert.equal(j.peur, p0, "la peur ne monte pas avec le temps seul");
  j.subir("luneDeSang");
  assert.ok(j.peur > p0, "la peur monte avec les événements");
  assert.equal(dureeNiveau(2), 60);
  const or0 = j.stocks.or;
  assert.ok(!j.peutPayer({ or: or0 + 1 }));
  j.prevoir(5, "bois");
  assert.ok(j.lancer({ tuile: 5, type: "construction", debut: 90, duree: 30, batiment: "bucherons", niveau: 1 }, prixNiveau(1)));
  j.avance(120);
  assert.equal(j.batiments.get(5)?.niveau, 1);
  const b0 = j.stocks.bois;
  j.avance(150);
  assert.ok(j.stocks.bois > b0);
});

test("économie : famine, morts, peur et manque enregistré", async () => {
  const { Jeu } = await import("../src/core/jeu");
  const j = new Jeu();
  j.stocks.nourriture = 0;
  j.avance(1); // le premier passage fixe le mois de départ
  const pop = j.stocks.population, peur = j.peur;
  j.avance(31);
  const dernier = j.historique[j.historique.length - 1];
  assert.ok(dernier.nourriture.manque > 0, "manque de nourriture enregistré");
  assert.ok(j.stocks.population < pop, "des habitants meurent");
  assert.ok(j.peur > peur, "la peur monte");
  assert.ok(j.bilans.some((b) => b.morts > 0));
  assert.ok(j.stocks.bois <= j.capacite("bois"));
});

test("corruption v3 : seule une bande qui corrompt fait monter la case, une case du joueur redescend sans bande", async () => {
  const { Bataille } = await import("../src/core/combat");
  const B = new Bataille();
  const carte = { voisins: (id: number) => [id - 1, id + 1].filter((x) => x >= 0 && x < 10), possede: (id: number) => id === 2, distance: () => 1, citadelle: 0 };
  const b = B.ajouterBande("morts", 1, 5, 0);
  b.corrompt = true;
  b.repos = 0;
  for (let j = 1; j <= 50; j++) B.avance(j, [], 1, carte);
  const v = B.corruption[5] ?? 0;
  assert.ok(v > 30 && v < 50, `morts : environ 0,8 par jour (${v})`);
  assert.equal(B.corruption[4] ?? 0, 0, "pas de propagation toute seule");
  B.corruption[2] = 20;
  B.bandes = [];
  for (let j = 51; j <= 60; j++) B.avance(j, [], 1, carte);
  assert.ok((B.corruption[2] ?? 0) <= 11, "une case du joueur se nettoie de 1 par jour");
});

test("étoiles de fin : 5 pour une victoire rapide et calme, au moins 1", async () => {
  const { etoilesFin } = await import("../src/core/jeu");
  assert.equal(etoilesFin(400, 10), 5);
  assert.equal(etoilesFin(400, 55), 3);
  assert.equal(etoilesFin(1000, 90), 1);
  assert.ok(etoilesFin(700, 35) < 5);
});

test("l'escouade de niveau I bat aisément une bande de squelettes (2 crânes, même par surprise), quel que soit le hasard", async () => {
  const { Bataille, pvMaxEscouade } = await import("../src/core/combat");
  for (let graine = 1; graine <= 30; graine++) {
    const B = new Bataille();
    B.rngEtat = graine * 7919;
    const carte = { voisins: (id: number) => [id - 1, id + 1].filter((x) => x >= 0 && x < 10), possede: (id: number) => id === 2, distance: () => 1, citadelle: 0 };
    const b = B.ajouterBande("morts", 2, 2, 400);
    b.repos = 9999;
    b.surprise = 400 + 3; // même par surprise (3 jours d'avantage) (elle sort de la brume), la première attaque reste gagnable
    const pv = pvMaxEscouade(0, 0);
    const A = [{ id: 1, tuile: 2, pv, pvMax: pv, xp: 0 }];
    for (let j = 401; j <= 460; j++) B.avance(j, A, 0, carte);
    assert.ok(A[0].pv > 0 && !B.bandes.length, `graine ${graine} : l'escouade doit gagner (pv ${A[0].pv}, bandes ${B.bandes.length})`);
  }
});

test("une escouade présente purifie une case corrompue, et le bruit attire les bandes voisines", async () => {
  const { Bataille, pvMaxEscouade } = await import("../src/core/combat");
  const B = new Bataille();
  const carte = { voisins: (id: number) => [id - 1, id + 1].filter((x) => x >= 0 && x < 10), possede: () => false, distance: () => 1, citadelle: 0 };
  B.corruption[5] = 100;
  const pv = pvMaxEscouade(0, 0);
  const A = [{ id: 1, tuile: 5, pv, pvMax: pv, xp: 0 }];
  for (let j = 401; j <= 411; j++) B.avance(j, A, 0, carte);
  assert.ok((B.corruption[5] ?? 0) < 100 - 30, `corruption ${B.corruption[5]}`);
  // combat sur la case 5 : une bande au repos en 6 accourt
  const b1 = B.ajouterBande("morts", 1, 5, 412);
  b1.repos = 9999;
  const b2 = B.ajouterBande("morts", 1, 6, 412);
  b2.repos = 9999;
  B.avance(412.5, A, 0, carte);
  assert.equal(b2.vers, 5);
});
