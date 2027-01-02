import { test } from "node:test";
import "./rive.test";
import "./mission6.test";
import "./hiver_long.test";
import "./page_fin.test";
import "./age_ressources.test";
import "./libre.test";
import "./personnages_libres.test";
import "./morts.test";
import "./tirages.test";
import "./releves.test";
import "./orientation.test";
import "./succes.test";
import "./comparaison.test";
import "./toucher.test";
import "./lieu_evenement.test";
import "./guide.test";
import "./eclaircies.test";
import "./maladie.test";
import "./envol.test";
import "./prochain_age.test";
import "./verrous_regents.test";
import "./regents_depart.test";
import "./temps_choix.test";
import "./page_fin_b.test";
import "./campagne2.test";
import "./bord_peur.test";
import "./variateurs.test";
import "./rythme_trames.test";
import "./rangs.test";
import "./reveil.test";
import "./production.test";
import "./lignes_entieres.test";
import "./apercu.test";
import "./corrections_d460.test";
import "./fleches.test";
import "./etoiles_choix.test";
import "./delais.test";
import "./reserves_hautes.test";
import "./moralite.test";
import "./compteurs.test"; // D463
import "./place_lieu.test";
import "./entree_melee.test";
import "./chevauche.test";
import "./escouade_prix.test";
import "./brigands.test";
import "./au_choix.test";
import "./escorte.test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { S01 as S01s } from "../src/data/scenarios/s01";
import { S02 as S02s } from "../src/data/scenarios/s02";
import { S03 as S03s } from "../src/data/scenarios/s03";
import { S04 as S04s } from "../src/data/scenarios/s04";
import { S05 as S05s } from "../src/data/scenarios/s05";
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

test("lunes de sang : 1 la première année (la dernière pleine lune), puis 2, puis 4 ; le temps ne ralentit plus à la pleine lune (C299)", () => {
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
  assert.ok(Math.abs(h.jour - j0 - loin) < 1e-6);
});

test("3 années durent environ 16 minutes à ×1 (sans ralenti de pleine lune, C299)", () => {
  const h = new Horloge();
  h.jour = 0;
  let t = 0;
  while (t < 3600) {
    h.avance(0.1);
    t += 0.1;
    // C332 : l'horloge ne boucle plus ; on mesure le temps pour atteindre 3 ans
    if (h.jour >= 3 * 360) break;
  }
  assert.ok(t > 15 * 60 && t < 18 * 60, `${(t / 60).toFixed(1)} min`);
});

test("chantiers : découverte en 15 jours, revendiquer en 5 jours, construction niveau 2 en 20 jours, production mensuelle", async () => {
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
  // Peur plus rapide (carte de Thomas, 2026-12-20 20 h 31) : lune de sang 8 / 10 / 11 selon l'année, pleine lune +1 dès l'année 2
  {
    const p1 = j.peur;
    j.subir("pleineLune", 0);
    assert.equal(j.peur, p1, "pas de Peur à la pleine lune la 1re année");
    j.subir("pleineLune", 1);
    assert.equal(j.peur, p1 + 1);
    j.subir("luneDeSang", 2);
    assert.equal(j.peur, p1 + 1 + 11);
  }
  // chantiers raccourcis (fiche rythme, 2026-12-18)
  assert.deepEqual([1, 2, 3, 4, 5].map(dureeNiveau), [10, 12, 20, 30, 40]);
  const or0 = j.stocks.or;
  assert.ok(!j.peutPayer({ or: or0 + 1 }));
  j.prevoir(5, "bois");
  assert.ok(j.lancer({ tuile: 5, type: "construction", debut: 90, duree: 30, batiment: "bucherons", niveau: 1 }, prixNiveau(1)));
  j.avance(120);
  assert.equal(j.batiments.get(5)?.niveau, 1);
  // D71 : au-dessus de la place, la production s'arrête ; on mesure donc sous la place
  j.stocks.bois = Math.min(j.stocks.bois, j.capacite("bois") - 10);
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
  // D412 : Peur à 40, 60, 80 ; 5 morts ; retard compté une seule fois
  assert.deepEqual([39, 40, 60, 80].map((p) => etoilesFin(400, p)), [5, 4, 3, 2]);
  assert.deepEqual([1, 4, 5, 20].map((m) => etoilesFin(400, 10, m)), [5, 5, 4, 4]);
  assert.deepEqual([1, 3].map((s) => etoilesFin(400, 10, 0, s)), [4, 4]);
  assert.equal(etoilesFin(540 * 1.5, 10, 0, 2), 3);
  assert.equal(etoilesFin(540 * 3, 10), 3);
  assert.equal(etoilesFin(1000, 90), 1);
  assert.ok(etoilesFin(700, 35) < 5);
  // audit 2026-12-23 : référence par mission ; une bonne partie de mission 5 (1 100 jours, Peur basse) garde ses 5 étoiles
  const { joursReference } = await import("../src/core/sablier");
  const ref5 = joursReference("campagne", 5, []);
  assert.equal(etoilesFin(1100, 10, 0, 0, ref5), 5);
  // D111 : jusqu'à +20 % sans perte, puis −1 étoile par tranche de 20 %
  assert.equal(etoilesFin(ref5 * 1.19, 10, 0, 0, ref5), 5);
  assert.equal(etoilesFin(ref5 * 1.3, 10, 0, 0, ref5), 4);
  assert.equal(etoilesFin(ref5 * 1.5, 10, 0, 0, ref5), 3);
  assert.equal(joursReference("libre", 1, ["pp_ferme"]), 510);
  // Peur qui s'emballe (Thomas, 2026-12-23) : pas en missions 1 et 2, +3 / +6 / +9 par mois après 1,5 × la référence
  const { seuilEmballement, peurEmballement, pasEmballement } = await import("../src/core/sablier");
  assert.equal(seuilEmballement("campagne", 2, []), null);
  assert.equal(seuilEmballement("campagne", 5, []), Math.round(ref5 * 1.5));
  assert.equal(seuilEmballement("libre", 1, ["pp_ferme"]), Math.round(510 * 1.5));
  assert.equal(pasEmballement(100, 315), 0);
  assert.equal(pasEmballement(315, 315), 1);
  assert.equal(peurEmballement(3), 3);
  assert.equal(peurEmballement(6), 9);
  assert.equal(peurEmballement(18), 63);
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

test("D152 : une escouade présente ne purifie plus seule une case corrompue (bouton « Purifier »), et les bandes voisines soutiennent (C460)", async () => {
  const { Bataille, pvMaxEscouade } = await import("../src/core/combat");
  const B = new Bataille();
  const carte = { voisins: (id: number) => [id - 1, id + 1].filter((x) => x >= 0 && x < 10), possede: () => false, distance: () => 1, citadelle: 0 };
  B.corruption[5] = 100;
  const pv = pvMaxEscouade(0, 0);
  const A = [{ id: 1, tuile: 5, pv, pvMax: pv, xp: 0 }];
  for (let j = 401; j <= 411; j++) B.avance(j, A, 0, carte);
  assert.equal(B.corruption[5], 100, "la présence seule ne purifie plus (D152)");
  // combat sur la case 5 : la bande au repos en 6 ne vient plus (une bande par case, C460) : elle soutient d'à côté
  const b1 = B.ajouterBande("morts", 1, 5, 412);
  b1.repos = 9999;
  const b2 = B.ajouterBande("morts", 1, 6, 412);
  b2.repos = 9999;
  B.avance(412.5, A, 0, carte);
  assert.notEqual(b2.vers, 5);
  assert.ok(B.soutiens.some((x) => x.combat === 5 && x.de === 6 && x.camp === "ennemi"));
});

test("rythme : départ fixe en campagne, variable en partie libre, à graine", async () => {
  const { Jeu } = await import("../src/core/jeu");
  const { DEPART_CAMPAGNE, DEPART_LIBRE } = await import("../src/data/batiments");
  const c = new Jeu();
  c.commencer("campagne", 123);
  assert.equal(c.stocks.or, DEPART_CAMPAGNE.or);
  assert.equal(c.stocks.bois, DEPART_CAMPAGNE.bois);
  const vus = new Set<string>();
  for (let g = 1; g <= 40; g++) {
    const l = new Jeu();
    l.commencer("libre", g);
    assert.ok(l.stocks.or >= DEPART_LIBRE.or[0] && l.stocks.or <= DEPART_LIBRE.or[1]);
    assert.ok(l.stocks.bois >= DEPART_LIBRE.bois[0] && l.stocks.bois <= DEPART_LIBRE.bois[1]);
    assert.ok(l.stocks.bois <= l.capacite("bois"), "le bois de départ tient dans la réserve");
    vus.add(`${l.stocks.or}/${l.stocks.bois}`);
    const l2 = new Jeu();
    l2.commencer("libre", g);
    assert.equal(l2.stocks.or, l.stocks.or, "même graine, même départ");
  }
  assert.ok(vus.size > 10, "les départs varient d'une partie libre à l'autre");
});

test("rythme : tribut des terres et caisses d'exploration (C335)", async () => {
  const { Jeu } = await import("../src/core/jeu");
  const { TRIBUT_CASE, TRIBUT_BATIMENT, CAISSES } = await import("../src/data/batiments");
  const j = new Jeu();
  const sans = j.production().or;
  j.casesPossedees = 6;
  j.casesBaties = 2;
  assert.equal(j.production().or - sans, 6 * TRIBUT_CASE + 2 * TRIBUT_BATIMENT);
  // une case de bois à l'âge I : caisse de bois ou bourse d'or ; jamais plus de 3 sur la carte ; rien d'instantané
  let poses = 0, bois = 0, or = 0;
  const k = new Jeu();
  k.commencer("libre", 12345);
  k.infoCase = () => ({ ressource: "bois", biome: "foret" });
  k.caisseExploVue = true;
  for (let i = 0; i < 400; i++) {
    k.caisses = [];
    const t = k.trouvaille(5);
    assert.equal(t.gain, 0);
    if (k.caisses.length) {
      poses++;
      const c = k.caisses[0];
      if (c.stock === "bois") { bois++; assert.ok(c.gain >= 8 && c.gain <= 12); }
      else { assert.equal(c.stock, "or"); or++; assert.ok(c.gain >= CAISSES.or[0] && c.gain <= CAISSES.or[1]); }
    }
  }
  assert.ok(poses > 100 && poses < 180, `environ 35 % (${poses} / 400)`);
  assert.ok(bois > or, `surtout la ressource de la case (${bois} / ${or})`);
  // pierre pas encore débloquée à l'âge I : bourse d'or ; lac : rien ; maximum 3
  const p = new Jeu();
  p.infoCase = (t) => ({ ressource: "pierre", biome: t === 9 ? "lac" : "montagne" });
  p.trouvaille(9);
  assert.equal(p.caisses.length, 0);
  for (let i = 0; i < 60; i++) p.trouvaille(2);
  assert.equal(p.caisses.length, 3);
  assert.ok(p.caisses.every((c) => c.stock === "or"));
  // une caisse disparaît après 3 mois et clignote le dernier
  p.avance(p.caisses[0].pose! + 70);
  assert.ok(p.caisses[0].clignote);
  p.avance(200);
  assert.equal(p.caisses.length, 0);
  // réglage de mission : aucune caisse
  const q = new Jeu();
  q.reglageCaisses = false;
  q.infoCase = () => ({ ressource: "bois" });
  for (let i = 0; i < 20; i++) q.trouvaille(1);
  assert.equal(q.caisses.length, 0);
});

test("rythme : chaque passage d'âge est payable avec les réserves pleines, et demande des cases", async () => {
  const { Jeu } = await import("../src/core/jeu");
  const { TECHNOS, CASES_AGE } = await import("../src/data/technologies");
  const { CAPACITE_BASE, CAPACITE_PAR_DEPOT, PRIX_ESCOUADE } = await import("../src/data/batiments");
  const j = new Jeu();
  for (const t of TECHNOS.filter((x) => x.ligne === "age" && x.niveau > 1)) {
    for (const [k, v] of Object.entries(t.prix)) {
      if (k === "or") continue;
      const max = CAPACITE_BASE[k] + 3 * CAPACITE_PAR_DEPOT[k];
      assert.ok((v ?? 0) <= max, `${t.id} : ${v} ${k} pour ${max} de place au plus`);
    }
    assert.ok(CASES_AGE[t.age] > 0);
  }
  assert.ok(j.capacite("bois") >= 0);
  // recruter : des hommes et des vivres, pas d'or (Thomas, 2026-12-18)
  assert.equal(PRIX_ESCOUADE.or ?? 0, 0);
  assert.ok((PRIX_ESCOUADE.population ?? 0) > 0 && (PRIX_ESCOUADE.nourriture ?? 0) > 0);
});

test("rythme : départ de mission fixe, logement, chauffage, coûts en nature", async () => {
  const { Jeu } = await import("../src/core/jeu");
  const { S01 } = await import("../src/data/scenarios/s01");
  const { PRIX_DECOUVERTE, prixBatiment, DEPOTS, LOGEMENT_BASE, LOGEMENT_PAR_MAISON } = await import("../src/data/batiments");
  // campagne : la mission fixe son départ, toujours le même
  for (const g of [1, 99, 12345]) {
    const j = new Jeu();
    j.commencer("campagne", g, S01.depart);
    assert.equal(j.stocks.or, S01.depart!.or);
    assert.equal(j.stocks.bois, S01.depart!.bois);
  }
  // logement (équilibrage 2026-12-18) : 10 par niveau de Maisons, le camp de départ = Maisons I, +2 arrivées par mois (2026-12-19)
  const j = new Jeu();
  Object.assign(j.stocks, { nourriture: 30, bois: 30 });
  assert.equal(j.base.maisons, 1);
  assert.equal(j.stocks.population, 10);
  assert.equal(j.logement(), LOGEMENT_BASE + LOGEMENT_PAR_MAISON);
  j.stocks.population = 10;
  // C459 : greniers pleins = une arrivée de plus ; ici on mesure la base
  const nourritureAvant = j.stocks.nourriture;
  j.stocks.nourriture = 0;
  assert.equal(j.production().population, 0);
  j.base.maisons = 2;
  // C363 : en hiver (janvier, mois 0), une seule arrivée ; au printemps, deux
  assert.equal(j.production().population, 1);
  j.moisEnCours = 5;
  assert.equal(j.production().population, 2);
  j.stocks.population = 19;
  assert.equal(j.production().population, 1);
  j.stocks.nourriture = nourritureAvant;
  // chauffage : 2 pour la citadelle + 1 par niveau de Maisons au-delà du camp
  assert.equal(j.consommation().bois, 3);
  // Maisons II reste à l'âge I : or et bois seulement
  assert.equal(prixBatiment({ id: "maisons" } as never, 2).argile ?? 0, 0);
  // explorer reste en or (remboursé par les trouvailles), réserves = bois
  assert.ok((PRIX_DECOUVERTE.or ?? 0) > 0);
  assert.equal(prixBatiment(DEPOTS.bois, 1).or ?? 0, 0);
  assert.ok((prixBatiment(DEPOTS.bois, 1).bois ?? 0) > 0);
});

test("chaque défaite écrite dans un scénario existe dans le jeu (fil ÉVÉNEMENTS, 2026-12-19)", async () => {
  const { MISSIONS, DEF } = await import("../src/data/missions");
  const connues = new Set(Object.values(DEF));
  for (const m of MISSIONS) for (const d of m.defaites ?? []) assert.ok(connues.has(d), `${m.id} : défaite inconnue « ${d} »`);
});

import { Jeu } from "../src/core/jeu";

test("deuxième artisan : deux chantiers à la citadelle, un seul ailleurs", () => {
  const j = new Jeu();
  j.stocks.or = 999; j.stocks.bois = 999;
  j.tuileCitadelle = 5;
  const c = (tuile: number, batiment: string) => ({ tuile, type: "construction" as const, debut: 0, duree: 10, batiment, niveau: 2 });
  assert.equal(j.lancer(c(5, "maisons"), { or: 1 }), true);
  assert.equal(j.lancer(c(5, "citadelle"), { or: 1 }), false, "un seul artisan au départ");
  j.artisans = 2;
  assert.equal(j.lancer(c(5, "citadelle"), { or: 1 }), true, "deux chantiers avec le deuxième artisan");
  assert.equal(j.lancer(c(5, "depot_bois"), { or: 1 }), false, "pas de troisième");
  assert.equal(j.lancer(c(7, "scierie"), { or: 1 }), true);
  assert.equal(j.lancer(c(7, "scierie"), { or: 1 }), false, "une case ordinaire : un chantier");
});

test("enceintes : une rangée de murailles offerte avec l'âge", () => {
  const j = new Jeu();
  j.avance(1);
  assert.equal(j.base.citadelle, 1);
  j.age = 2; j.avance(2);
  assert.equal(j.base.citadelle, 2);
  j.age = 3; j.avance(3);
  assert.equal(j.base.citadelle, 3);
  j.age = 5; j.avance(4);
  assert.equal(j.base.citadelle, 5); // C320 : un niveau par âge
});

import { Telemetry, playerCode, clean } from "../src/telemetry/telemetry";

/** Petit stockage en mémoire, à la place de celui du navigateur. */
function memoire(): { getItem(k: string): string | null; setItem(k: string, v: string): void; m: Map<string, string> } {
  const m = new Map<string, string>();
  return { m, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) };
}

test("statistiques : rien ne part sans adresse ni sans accord", async () => {
  const envois: string[] = [];
  const post = async (_u: string, b: string) => (envois.push(b), true);
  const ctx = { version: "0.0.1", platform: "web", build: "public" as const, lang: "fr" };
  const sansAdresse = new Telemetry(ctx, memoire(), post, () => "");
  sansAdresse.setConsent("yes");
  sansAdresse.track("partie_debut", { mission: 1 });
  assert.equal(sansAdresse.pending(), 0, "adresse vide : rien n'est noté");
  const sansAccord = new Telemetry(ctx, memoire(), post, () => "https://exemple.invalid/api/events");
  assert.equal(sansAccord.consent(), "unset");
  sansAccord.track("partie_debut", { mission: 1 });
  assert.equal(sansAccord.pending(), 0, "pas encore d'accord : rien n'est noté");
  await sansAccord.flush();
  assert.equal(envois.length, 0);
});

test("statistiques : accord, envoi par lots, refus qui vide la file", async () => {
  const envois: { url: string; corps: { device: string; events: { e: string; run: string; mission?: number; test?: boolean }[] } }[] = [];
  let enLigne = false;
  const post = async (url: string, b: string) => (enLigne ? (envois.push({ url, corps: JSON.parse(b) }), true) : false);
  const st = memoire();
  const ctx = { version: "0.0.1", platform: "web", build: "public" as const, lang: "fr" };
  const t = new Telemetry(ctx, st, post, () => "https://exemple.invalid/api/events");
  t.setConsent("yes");
  t.newRun();
  t.track("partie_debut", { mission: 2, objet: { gros: true } });
  t.track("partie_fin", { issue: "defaite", cause: "peur" });
  await t.flush();
  assert.equal(t.pending(), 2, "sans réseau : les événements attendent");
  enLigne = true;
  await t.flush();
  assert.equal(t.pending(), 0);
  assert.equal(envois.length, 1);
  const ev = envois[0].corps.events;
  assert.deepEqual(ev.map((e) => e.e), ["partie_debut", "partie_fin"]);
  assert.equal(ev[0].mission, 2);
  assert.ok(!("objet" in ev[0]), "jamais d'objet entier du jeu");
  assert.equal(ev[0].run, ev[1].run, "même partie");
  assert.equal(envois[0].corps.device.length > 8, true);
  // une partie reprise (page rechargée) garde son numéro
  const t2 = new Telemetry(ctx, st, post, () => "https://exemple.invalid/api/events");
  t2.track("releve", {});
  await t2.flush();
  assert.equal(envois[1].corps.events[0].run, ev[0].run, "partie reprise : même numéro");
  assert.equal(t2.code(), t.code(), "même appareil : même code joueur");
  // partie d'essai (atelier) : marquée
  t2.newRun(true);
  t2.track("partie_debut", {});
  await t2.flush();
  assert.equal(envois[2].corps.events[0].test, true);
  // refus : on jette ce qui attendait
  enLigne = false;
  t2.track("releve", {});
  t2.setConsent("no");
  assert.equal(t2.pending(), 0);
  t2.track("releve", {});
  assert.equal(t2.pending(), 0);
});

test("statistiques : code joueur et nettoyage", () => {
  assert.equal(playerCode("appareil-a"), "KFJC7", "même calcul que Cave Roller et que la fonction du tableau de bord");
  assert.match(playerCode("x"), /^[A-HJ-NP-Z2-9]{5}$/);
  assert.deepEqual(clean({ a: 1.234, b: "x".repeat(100), c: () => 1, "d-e": 2, f: NaN, g: true }), { a: 1.23, b: "x".repeat(80), g: true });
});

test("statistiques : un bug ou un avis part même sans accord, et attend le réseau", async () => {
  const envois: { events: { e: string; texte?: string; note?: number }[] }[] = [];
  let enLigne = false;
  const post = async (_url: string, b: string) => (enLigne ? (envois.push(JSON.parse(b)), true) : false);
  const st = memoire();
  const ctx = { version: "0.0.1", platform: "web", build: "public" as const, lang: "fr" };
  const t = new Telemetry(ctx, st, post, () => "https://exemple.invalid/api/events");
  t.setConsent("no");
  t.track("partie_debut", { mission: 1 });
  t.message("bug", { texte: "x".repeat(1500), mission: 2 });
  await t.flush();
  assert.equal(t.messagesEnAttente(), 1, "hors ligne : le message attend");
  const t2 = new Telemetry(ctx, st, post, () => "https://exemple.invalid/api/events");
  assert.equal(t2.messagesEnAttente(), 1, "gardé sur l'appareil");
  enLigne = true;
  t2.message("avis", { note: 4, texte: "Bien" });
  await t2.flush();
  await t2.flush();
  assert.equal(t2.messagesEnAttente(), 0);
  const evs = envois.flatMap((e) => e.events);
  assert.deepEqual(evs.map((e) => e.e), ["bug", "avis"], "les statistiques refusées ne partent pas");
  assert.equal(evs[0].texte?.length, 1000, "texte du joueur : 1000 signes au plus");
  const sansAdresse = new Telemetry(ctx, memoire(), post, () => "");
  sansAdresse.message("bug", { texte: "a" });
  assert.equal(sansAdresse.messagesEnAttente(), 0, "sans adresse : rien n'est gardé");
});

import { genererPartie, controler, regleTenue, anneauxDepuis, normaliserGraine } from "../src/world/generation";
import { TERRAINS, EXIGENCES } from "../src/data/generation";
import { BATIMENT_RESSOURCE as BAT_GEN } from "../src/data/batiments";

test("mode libre : même graine, même partie", () => {
  for (const g of [1, 42, 123456, 999999]) assert.deepEqual(genererPartie(g), genererPartie(g));
  assert.notDeepEqual(genererPartie(5).scenario.objectifs.map((o) => o.id).join() + genererPartie(5).citadelle, "");
  assert.equal(normaliserGraine(0), 1);
  assert.equal(normaliserGraine(1000000), normaliserGraine(1000000));
});

test("mode libre : 300 graines respectent la règle des anneaux", () => {
  const ages = new Set<number>(), terrains = new Set<string>(), departs = new Set<string>();
  for (let g = 1; g <= 300; g++) {
    const p = genererPartie(g * 7919);
    const t = TERRAINS.find((x) => x.cle === p.terrain)!;
    assert.ok(regleTenue(controler(t, p.citadelle, p.exigences), p.citadelle, t), `graine ${p.graine} : règle non tenue`);
    const an = anneauxDepuis(t, p.citadelle);
    // une case de rôle d'une trame peut être plus loin (deux_moities : Hautecombe à 3 ou 4 pas)
    const roles = new Set(Object.values(p.roles ?? {}));
    for (const c of p.cases) {
      if (roles.has(c.region)) continue;
      assert.ok(an[c.region] >= 1 && an[c.region] <= 2, `graine ${p.graine} : case de départ ${c.region} trop loin`);
      assert.equal(t.cases[c.region].r ?? "", c.ressource);
      if (c.niveau !== 0) assert.equal(BAT_GEN[c.ressource].id, c.batiment); // D241 : une région de liaison n'a pas de bâtiment
    }
    assert.ok(p.scenario.objectifs.length >= 2, `graine ${p.graine} : trop peu d'objectifs`);
    assert.equal(new Set(p.scenario.objectifs.map((o) => o.id)).size, p.scenario.objectifs.length);
    assert.ok(EXIGENCES[p.age]);
    ages.add(p.age); terrains.add(p.terrain); departs.add(`${p.terrain}:${p.citadelle}`);
  }
  // citadelle sur friche ou pré seulement (2026-12-20) : les cartes peintes ne permettent plus que les âges I et II
  assert.ok(ages.size >= 2, `âges tirés : ${[...ages]}`);
  assert.ok(terrains.size >= 3, `cartes tirées : ${[...terrains]}`);
  assert.ok(departs.size >= 15, `départs différents : ${departs.size}`);
});

test("mode libre : src/data/terrains.json suit les cartes peintes (sinon : python3 scripts/terrains.py)", async () => {
  const fs = await import("node:fs");
  for (const t of TERRAINS) {
    const f = t.cle === "avalune_0" ? "art/export/regions.json" : `art/export/${t.ile ? "iles" : "cartes"}/${t.cle}/regions.json`;
    const r = JSON.parse(fs.readFileSync(f, "utf8")) as { biome: string; ressource: string | null }[];
    assert.deepEqual(t.cases.map((c) => [c.b, c.r]), r.map((c) => [c.biome, c.ressource]), `${t.cle} : relancer scripts/terrains.py`);
  }
});

test("état de départ : recherches connues, cases annexées valides, Brasero dès la mission 4", async () => {
  const { MISSIONS, recherchesDepart } = await import("../src/data/missions");
  const { TECHNOS } = await import("../src/data/technologies");
  const ids = new Set(TECHNOS.map((t) => t.id));
  for (const m of MISSIONS) {
    for (const r of recherchesDepart(m, "campagne", m.mission)) assert.ok(ids.has(r), `${m.id} : recherche inconnue « ${r} »`);
    const fermees = new Set(m.regions_fermees ?? []);
    for (const c of m.cases_depart ?? []) {
      assert.ok(Number.isInteger(c.region) && c.region >= 0 && c.region < 47, `${m.id} : case ${c.region} hors carte`);
      assert.ok(!fermees.has(c.region), `${m.id} : case ${c.region} annexée mais fermée`);
      assert.ok((c.niveau ?? 1) >= 0 && (c.niveau ?? 1) <= 3, `${m.id} : niveau de la case ${c.region}`);
    }
  }
  assert.ok(recherchesDepart(MISSIONS[3], "campagne", 4).includes("lumiere1"));
  assert.ok(!recherchesDepart(MISSIONS[2], "campagne", 3).includes("lumiere1"));
  assert.ok(recherchesDepart(MISSIONS[2], "campagne", 3).includes("age2"));
});

test("C1 : la nourriture se gâte quand la réserve est pleine, ou après une forte pluie, et seulement si c'est activé", async () => {
  const { Jeu } = await import("../src/core/jeu");
  const { GATEE_SEUIL } = await import("../src/data/nourriture_gatee");
  const j = new Jeu();
  const cap = j.capacite("nourriture");
  j.stocks.nourriture = cap;
  assert.equal(j.nourritureGatee(), 0, "missions 1 et 2 : rien ne se gâte");
  j.gateeActive = true;
  assert.ok(j.nourritureGatee() > 0, "réserve pleine : une part se gâte");
  j.stocks.nourriture = Math.floor(GATEE_SEUIL * cap) - 1;
  assert.equal(j.nourritureGatee(), 0, "sous le seuil, sans pluie : rien");
  j.pluieForteMois = true;
  assert.ok(j.nourritureGatee() > 0, "forte pluie : une part se gâte même sous le seuil");
  // un mois entier : la part gâtée sort de la réserve, est notée, et la pluie du mois est oubliée
  j.pluieForteMois = false;
  j.stocks.nourriture = 9999;
  j.avance(1);
  j.avance(31);
  assert.ok(j.gateeMois > 0 && j.gateeTotal === j.gateeMois);
  assert.ok(j.stocks.nourriture < 9999, "D71 : au-dessus de la place, la réserve redescend (gâtée et mangée), sans production");
  assert.equal(j.bilans.at(-1)?.gatee, j.gateeMois);
});

test("le bois pourrit aussi, plus lentement que la nourriture", async () => {
  const { Jeu } = await import("../src/core/jeu");
  const j = new Jeu();
  j.stocks.bois = j.capacite("bois");
  assert.equal(j.boisPourri(), 0, "missions 1 et 2 : rien ne pourrit");
  j.gateeActive = true;
  const capB = j.capacite("bois"), capN = j.capacite("nourriture");
  j.stocks.bois = capB; j.stocks.nourriture = capN;
  assert.ok(j.boisPourri() > 0);
  if (capB === capN) assert.ok(j.boisPourri() <= j.nourritureGatee());
  j.avance(1);
  j.stocks.bois = 9999;
  j.avance(31);
  assert.ok((j.bilans.at(-1)?.pourri ?? 0) > 0, "un mois avec la réserve pleine : du bois pourrit");
  assert.ok(j.stocks.bois < 9999, "D71 : au-dessus de la place, le bois redescend sans production");
});

import { S01 } from "../src/data/scenarios/s01";
import { S02 } from "../src/data/scenarios/s02";
import { S03 } from "../src/data/scenarios/s03";
import { S04 } from "../src/data/scenarios/s04";
import { S05 } from "../src/data/scenarios/s05";
import { ACQUIS_DEPART, LIGNE_BATIMENT, TECHNOS } from "../src/data/technologies";

// Ce qu'on possède au départ d'une mission doit être cohérent (CHARTE_SCENARIOS.md, dernière section ; Thomas,
// 2026-12-20 21 h 17) : chaque bâtiment posé au départ a sa recherche, et rien ne dépasse l'âge de départ.
test("scénarios : bâtiments, recherches et âge de départ cohérents", () => {
  const scenarios = [S01, S02, S03, S04, S05];
  scenarios.forEach((sc, i) => {
    const s = sc as unknown as { id: string; cases_depart?: { batiment?: string }[]; recherches_depart?: string[]; age_depart?: number; base_depart?: Record<string, unknown> };
    const mission = i + 1;
    const age = s.age_depart ?? (mission >= 3 ? 2 : 1);
    const acquis = new Set([...ACQUIS_DEPART, ...(s.recherches_depart ?? [])]);
    for (const r of s.recherches_depart ?? []) {
      const t = TECHNOS.find((x) => x.id === r);
      assert.ok(t, `${s.id} : recherche de départ inconnue « ${r} »`);
      const ageR = t!.age;
      assert.ok(ageR <= age, `${s.id} : « ${r} » demande l'âge ${ageR}, départ à l'âge ${age}`);
    }
    for (const c of s.cases_depart ?? []) {
      if (!c.batiment) continue;
      const ligne = LIGNE_BATIMENT[c.batiment];
      assert.ok(ligne, `${s.id} : bâtiment de départ inconnu « ${c.batiment} »`);
      assert.ok(acquis.has(`${ligne}1`), `${s.id} : ${c.batiment} posé au départ sans la recherche ${ligne}1`);
      const t = TECHNOS.find((x) => x.id === `${ligne}1`);
      assert.ok(t && t.age <= age, `${s.id} : ${c.batiment} demande l'âge ${t?.age}, départ à l'âge ${age}`);
    }
    for (const [k, v] of Object.entries(s.base_depart ?? {})) {
      if (typeof v !== "number") continue;
      assert.ok(v <= age, `${s.id} : ${k} niveau ${v} au départ, au-delà de l'âge ${age}`);
    }
  });
});

test("C445 : une bande qui commence une annexion la finit, une annexion interrompue redescend", async () => {
  const { Bataille } = await import("../src/core/combat");
  // grille 6×6, le joueur tient le coin (0, 1, 6, 7), citadelle en 0
  const N = 6;
  const voisins = (id: number): number[] => {
    const x = id % N, y = Math.floor(id / N), v: number[] = [];
    if (x > 0) v.push(id - 1);
    if (x < N - 1) v.push(id + 1);
    if (y > 0) v.push(id - N);
    if (y < N - 1) v.push(id + N);
    return v;
  };
  const miens = new Set([0, 1, 6, 7]);
  const carte = {
    voisins,
    possede: (id: number) => miens.has(id),
    distance: (a: number, b: number) => Math.abs((a % N) - (b % N)) + Math.abs(Math.floor(a / N) - Math.floor(b / N)),
    citadelle: 0,
  };
  for (const graine of [1, 2, 3, 4, 5]) {
    const B = new Bataille();
    B.rngEtat = 1000 + graine;
    const buts = ["citadelle", "territoire", "errance", "cible", undefined] as const;
    for (let i = 0; i < 8; i++) {
      const b = B.ajouterBande(i % 3 === 0 ? "engeance" : "morts", 1 + (i % 3), 20 + (i % 16), 0);
      const but = buts[i % buts.length];
      if (but) { b.butFixe = true; b.corrompt = false; b.but = but; if (but === "cible") b.cible = 7; }
    }
    for (let jour = 1; jour <= 600; jour++) {
      const avant = { ...B.corruption };
      const occupe = B.bandes.filter((b) => b.vers === undefined && b.corrompt).map((b) => ({ id: b.id, tuile: b.tuile }));
      B.avance(jour, [], 1, carte);
      // aucune bande qui annexait une case (entre 0 et 100) ne la quitte avant d'avoir fini
      for (const o of occupe) {
        const b = B.bandes.find((x) => x.id === o.id);
        const v = B.corruption[o.tuile] ?? 0;
        if (b && b.vers !== undefined && v > 0 && v < 100) assert.fail(`graine ${graine}, jour ${jour} : la bande ${b.id} quitte la case ${o.tuile} annexée à ${Math.round(v)}`);
      }
      // une case à moitié annexée, sans bande qui l'annexe, ne monte jamais
      const sous = new Set(B.bandes.filter((b) => b.vers === undefined && b.corrompt).map((b) => b.tuile));
      for (const [k, v] of Object.entries(B.corruption)) {
        const id = Number(k);
        if (!sous.has(id) && v < 100 && v > (avant[id] ?? 0) + 1e-9) assert.fail(`graine ${graine}, jour ${jour} : la case ${id} monte sans bande`);
      }
    }
  }
  // une annexion abandonnée (la bande disparaît) redescend jusqu'à 0, même hors des terres du joueur
  const B = new Bataille();
  B.corruption[30] = 40;
  for (let jour = 1; jour <= 60; jour++) B.avance(jour, [], 1, carte);
  assert.equal(B.corruption[30] ?? 0, 0);
});

test("C504 : les bandes ne bougent qu'après annonce, une case voisine à la fois, sans changer de cap en route", async () => {
  const { Bataille, ANNONCE_DEPART } = await import("../src/core/combat");
  const N = 6;
  const voisins = (id: number): number[] => {
    const x = id % N, y = Math.floor(id / N), v: number[] = [];
    if (x > 0) v.push(id - 1);
    if (x < N - 1) v.push(id + 1);
    if (y > 0) v.push(id - N);
    if (y < N - 1) v.push(id + N);
    return v;
  };
  const miens = new Set([0, 1, 2, 6, 7, 8, 12, 13]);
  const carte = {
    voisins,
    possede: (id: number) => miens.has(id),
    distance: (a: number, b: number) => Math.abs((a % N) - (b % N)) + Math.abs(Math.floor(a / N) - Math.floor(b / N)),
    citadelle: 0,
  };
  for (const graine of [11, 12, 13, 14, 15, 16]) {
    const B = new Bataille();
    B.rngEtat = 5000 + graine;
    let r = graine * 7919;
    const hasard = () => ((r = (r * 1103515245 + 12345) % 2147483648) / 2147483648);
    const buts = ["citadelle", undefined, "errance", undefined, "cible", undefined, "annexer", undefined] as const;
    for (let i = 0; i < 12; i++) {
      const b = B.ajouterBande(i % 3 === 0 ? "engeance" : "morts", 1 + (i % 2), 18 + (i % 18), 0);
      const but = buts[i % buts.length];
      if (but) { b.butFixe = true; b.corrompt = false; b.but = but; if (but === "cible" || but === "annexer") b.cible = 13; }
    }
    // des escouades qui se promènent et vont provoquer les bandes
    const esc: { id: number; tuile: number; vers?: number; depart?: number; arrivee?: number; pv?: number; pvMax?: number }[] =
      [7, 13, 21, 28].map((tuile, i) => ({ id: i + 1, tuile, pv: 40, pvMax: 40 }));
    const prec = new Map<number, { tuile: number; vers?: number }>();
    for (let k = 1; k <= 1200; k++) {
      const jour = k / 2;
      for (const e of esc) {
        if (e.vers !== undefined && jour >= (e.arrivee ?? 0)) { e.tuile = e.vers; e.vers = e.depart = e.arrivee = undefined; }
        else if (e.vers === undefined && hasard() < 0.08) { const v = voisins(e.tuile); e.vers = v[Math.floor(hasard() * v.length)]; e.depart = jour; e.arrivee = jour + 2; }
      }
      // une nouvelle bande libre tous les 10 jours, pour que les escouades en croisent toujours
      if (k % 20 === 0 && B.bandes.length < 14) B.ajouterBande("morts", 2, 18 + Math.floor(hasard() * 18), jour);
      B.avance(jour, esc as never, 1, carte);
      for (const b of B.bandes) {
        const p = prec.get(b.id);
        const ctx = `graine ${graine}, jour ${jour}, bande ${b.id}`;
        if (p) {
          if (b.tuile !== p.tuile) {
            assert.ok(voisins(p.tuile).includes(b.tuile), `${ctx} : saut de ${p.tuile} à ${b.tuile}`);
            assert.equal(p.vers, b.tuile, `${ctx} : arrive sur ${b.tuile} sans y marcher`);
          }
          if (p.vers === undefined && b.vers !== undefined) {
            assert.ok(voisins(b.tuile).includes(b.vers), `${ctx} : destination ${b.vers} non voisine de ${b.tuile}`);
            assert.ok((b.depart ?? 0) >= jour + ANNONCE_DEPART - 1e-9, `${ctx} : départ sans annonce complète`);
          }
          if (p.vers !== undefined && b.vers !== undefined && b.tuile === p.tuile) assert.equal(b.vers, p.vers, `${ctx} : change de cap en route`);
        } else if (b.vers !== undefined) assert.ok(voisins(b.tuile).includes(b.vers), `${ctx} : destination non voisine dès l'apparition`);
        prec.set(b.id, { tuile: b.tuile, vers: b.vers });
      }
    }
  }
});

import { MesurePerf } from "../src/telemetry/perf";

test("fluidité : résumé des images de la carte, puis remise à zéro", () => {
  const m = new MesurePerf();
  for (let i = 0; i < 30; i++) m.image(1 / 60);
  assert.equal(m.resume(), null, "trop peu d'images : rien");
  for (let i = 0; i < 60; i++) m.image(1 / 60); // 16,7 ms (avec les 30 premières : 90)
  for (let i = 0; i < 8; i++) m.image(0.045); // 45 ms
  m.image(0.15); // saccade
  m.image(1 / 30); // mode Économique : pas « lent »
  m.image(5); // onglet caché : ignoré
  for (let i = 0; i < 100; i++) m.dessin(i < 90 ? 4 : 20);
  const r = m.resume()!;
  assert.equal(r.images, 100);
  assert.equal(r.ips, 61);
  assert.equal(r.lent, 9, "8 images à 45 ms + 1 saccade sur 100");
  assert.equal(r.lent50, 1, "seule la saccade dépasse 50 ms");
  assert.equal(r.dessin, 4.3);
  assert.equal(r.dessin95, 20.3);
  assert.equal(r.sacc, 1);
  assert.equal(r.pire, 150);
  assert.ok(r.ms95 >= 45 && r.ms95 <= 46);
  assert.equal(m.resume(), null, "remis à zéro");
});

test("C459 : la croissance de la population suit l'état du royaume", async () => {
  const { Jeu } = await import("../src/core/jeu");
  const { CROISSANCE, ARRIVEES_PAR_MOIS } = await import("../src/data/batiments");
  const j = new Jeu();
  j.commencer("campagne", 7, { population: 10, nourriture: 20 } as never);
  j.mission = 1;
  j.sansHiver = true;
  j.base.maisons = 3;
  const libre = j.logement() - j.stocks.population;
  assert.ok(libre >= 3);
  j.peur = 20;
  j.stocks.nourriture = 0;
  assert.equal(j.arrivees(), ARRIVEES_PAR_MOIS, "base : 2 arrivées");
  j.stocks.nourriture = j.capacite("nourriture");
  assert.equal(j.arrivees(), ARRIVEES_PAR_MOIS + CROISSANCE.arriveeGreniers, "greniers pleins : une de plus");
  j.famineMoisPrec = true;
  assert.equal(j.arrivees(), 0, "après une famine : personne");
  j.famineMoisPrec = false;
  j.peur = CROISSANCE.terreur;
  assert.equal(j.arrivees(), 0, "en Terreur : personne");
  assert.equal(j.departs(), CROISSANCE.departsTerreur, "en Terreur : des départs");
  j.stocks.population = 1;
  assert.equal(j.departs(), 0, "jamais sous 1 habitant");
  // D41 : hors mission 1, on arrive même sans place, plus lentement, personne en hiver
  const { ARRIVEES_SANS_PLACE } = await import("../src/data/batiments");
  j.peur = 20;
  j.stocks.nourriture = 0;
  j.stocks.population = j.logement();
  assert.equal(j.arrivees(), 0, "mission 1 : personne sans place");
  j.mission = 3;
  assert.equal(j.arrivees(), ARRIVEES_SANS_PLACE, "mission 3 : on arrive même sans place");
  j.stocks.nourriture = j.capacite("nourriture");
  assert.equal(j.arrivees(), ARRIVEES_SANS_PLACE, "mission 3 : pas de bonus des greniers");
  j.famineMoisPrec = true;
  j.peur = CROISSANCE.terreur;
  assert.equal(j.arrivees(), ARRIVEES_SANS_PLACE, "mission 3 : ni famine ni Terreur ne coupent les arrivées");
  j.famineMoisPrec = false;
  j.peur = 20;
  j.sansHiver = false;
  j.moisEnCours = 12;
  assert.equal(j.arrivees(), 0, "personne en hiver");
});

// C453 / C460 (Thomas, 2026-12-21) : bandes endormies, provocation, soutien des cases voisines
function grille6() {
  const N = 6;
  const voisins = (id: number): number[] => {
    const x = id % N, y = Math.floor(id / N), v: number[] = [];
    if (x > 0) v.push(id - 1);
    if (x < N - 1) v.push(id + 1);
    if (y > 0) v.push(id - N);
    if (y < N - 1) v.push(id + N);
    return v;
  };
  const miens = new Set([0, 1, 6, 7]);
  return { voisins, possede: (id: number) => miens.has(id), distance: (a: number, b: number) => Math.abs((a % N) - (b % N)) + Math.abs(Math.floor(a / N) - Math.floor(b / N)), citadelle: 0 };
}

test("C453 : une escouade qui passe à côté d'une bande endormie ne la réveille pas", async () => {
  const { Bataille } = await import("../src/core/combat");
  const carte = grille6();
  const B = new Bataille();
  B.rngEtat = 7;
  const b = B.ajouterBande("morts", 2, 15, 0);
  B.corruption[15] = 100;
  b.dort = true;
  b.ne = -10;
  // escouade sur la case 14, voisine, neutre
  const allies = [{ id: 1, tuile: 14 }];
  for (let j = 1; j <= 60; j++) B.avance(j, allies, 1, carte);
  assert.equal(b.dort, true);
  assert.equal(b.tuile, 15);
  assert.equal(b.vers, undefined);
});

test("C453 : une escouade qui entre sur une case ennemie réveille les bandes voisines, qui viennent à elle", async () => {
  const { Bataille } = await import("../src/core/combat");
  const carte = grille6();
  const B = new Bataille();
  B.rngEtat = 9;
  const b = B.ajouterBande("morts", 2, 15, 0);
  B.corruption[15] = 100;
  B.corruption[14] = 100; // case ennemie sans bande
  b.dort = true;
  const allies = [{ id: 1, tuile: 14 }];
  B.avance(1, allies, 1, carte);
  assert.equal(b.dort, false);
  assert.equal(b.vers, 14);
  for (let j = 2; j <= 40; j++) B.avance(j, allies, 1, carte);
  // elle est arrivée et le combat a eu lieu (ou a lieu)
  assert.ok(B.bandes.indexOf(b) < 0 || b.tuile === 14);
});

test("D14 : provoquer une bande endormie voisine l'attire sur la case de l'escouade, où le combat a lieu", async () => {
  const { Bataille, PROVOCATION_ATTENTE } = await import("../src/core/combat");
  const carte = grille6();
  const B = new Bataille();
  B.rngEtat = 7;
  const b = B.ajouterBande("morts", 2, 15, 0);
  B.corruption[15] = 100;
  b.dort = true;
  b.ne = -10;
  const allies = [{ id: 1, tuile: 14, pv: 30 }];
  B.avance(1, allies, 1, carte);
  assert.equal(b.dort, true);
  // pas de provocation vers une case qui n'est pas voisine
  assert.ok(B.refusProvocation(b, 2, 2, carte));
  assert.equal(B.provoquer(b, 14, 2, carte), true);
  assert.equal(b.dort, false);
  assert.equal(b.vers, 14);
  // D399 : provoquée de nouveau alors qu'elle vient déjà, elle accourt (une fois) : départ tout de suite, marche raccourcie
  void PROVOCATION_ATTENTE;
  const avant = b.arrivee!;
  assert.equal(B.refusProvocation(b, 14, 2.2, carte), null, "elle peut accourir");
  assert.equal(B.provoquer(b, 14, 2.2, carte), true);
  assert.ok(b.arrivee! < avant && b.depart! <= 2.2, `elle accourt (arrivée ${b.arrivee} au lieu de ${avant})`);
  assert.equal(B.refusProvocation(b, 14, 2.3, carte), "Cette bande accourt déjà");
  let combat = false;
  for (let j = 3; j <= 40 && !combat; j++) {
    B.avance(j, allies, 1, carte);
    combat = B.combats.some((c) => c.tuile === 14) || !B.bandes.includes(b);
  }
  assert.ok(combat, "le combat a lieu sur la case de l'escouade");
  assert.equal(B.combats.some((c) => c.tuile === 15), false);
});

test("C453 : une bande qui a fini d'annexer s'endort, et se rendort 10 jours après la provocation", async () => {
  const { Bataille, EVEIL_JOURS } = await import("../src/core/combat");
  const carte = grille6();
  const B = new Bataille();
  B.rngEtat = 11;
  const b = B.ajouterBande("morts", 1, 28, 0);
  b.corrompt = true;
  b.repos = 0;
  let j = 1;
  for (; j < 400 && !b.dort; j++) B.avance(j, [], 1, carte);
  assert.equal(b.dort, true, "endormie après l'annexion");
  assert.equal(B.corruption[b.tuile], 100);
  b.dort = false; b.eveilJusqu = j + EVEIL_JOURS;
  B.avance(j + 1, [], 1, carte);
  assert.equal(b.dort, false, "encore éveillée pendant 10 jours");
  for (let k = j + 2; k <= j + EVEIL_JOURS + 3; k++) B.avance(k, [], 1, carte);
  assert.equal(b.dort, true, "rendormie");
});

test("C460 : une escouade et la citadelle voisines soutiennent un combat (+25 % chacune, 2 au plus)", async () => {
  const { Bataille, SOUTIEN } = await import("../src/core/combat");
  const carte = grille6();
  const B = new Bataille();
  B.rngEtat = 5;
  const b = B.ajouterBande("morts", 3, 1, 0);
  b.ne = -10;
  // combat en 1 (voisine de la citadelle 0) ; escouades au repos en 7 et 2, voisines
  const allies = [{ id: 1, tuile: 1 }, { id: 2, tuile: 7 }, { id: 3, tuile: 2 }];
  B.avance(1, allies, 1, carte);
  B.avance(1.5, allies, 1, carte);
  const s = B.soutiens.filter((x) => x.combat === 1 && x.camp === "allie");
  assert.equal(s.length, SOUTIEN.max);
  assert.ok(s.some((x) => x.citadelle), "la citadelle soutient");
});

test("C483 : un combat réveille les bandes endormies des cases voisines, attaque surprise si elles sont dans la brume", async () => {
  const { Bataille } = await import("../src/core/combat");
  const carte = { ...grille6(), cachee: (id: number) => id === 16 };
  const B = new Bataille();
  B.rngEtat = 11;
  // combat en 15 : une bande éveillée face à une escouade ; une bande endormie dans la brume en 16
  const a = B.ajouterBande("morts", 2, 15, 0);
  a.butFixe = true;
  a.but = "cible";
  a.cible = 15;
  const d = B.ajouterBande("morts", 2, 16, 0);
  d.dort = true;
  d.butFixe = true;
  d.but = "cible";
  d.cible = 16;
  B.corruption[16] = 100;
  const allies = [{ id: 1, tuile: 15 }];
  for (let j = 1; j <= 3 && !B.combats.length; j++) B.avance(j, allies, 1, carte);
  assert.ok(B.combats.length > 0);
  B.avance(4, allies, 1, carte);
  assert.equal(d.dort, false);
  assert.ok(B.surprises.includes(15));
});

test("C507 : metteur en scène : calendrier fixé par la graine, écarts, priorités et aides", async () => {
  const { batirCalendrier, prochaine } = await import("../src/sim/metteur");
  const { METTEUR } = await import("../src/data/metteur");
  const m = {
    evenements: [
      { id: "ouv_b", reserve: "ouverture" as const, objectif: "b" },
      { id: "h1", reserve: "histoire" as const },
      { id: "h2", reserve: "histoire" as const, objectif: "b" },
      { id: "s1", reserve: "suite" as const, apres: "h1", options: [0] },
      { id: "aide1", reserve: "aide" as const, seuil: { peur_au_dessus: 34, mois_min: 3 } },
      { id: "aide2", reserve: "aide" as const, seuil: { peur_au_dessus: 34 } },
      { id: "aide3", reserve: "aide" as const, seuil: { peur_au_dessus: 34 } },
      { id: "f1", reserve: "fond" as const }, { id: "f2", reserve: "fond" as const }, { id: "f3", reserve: "fond" as const, saison: "hiver" as const },
    ],
    attaques: [{ id: "horde", entre_jours: [200, 260] as [number, number] }],
    lunes: [{ entre_jours: [100, 140] as [number, number] }],
  };
  // même graine, même calendrier ; autre graine, autre calendrier
  assert.deepEqual(batirCalendrier(42, m), batirCalendrier(42, m));
  assert.notDeepEqual(batirCalendrier(42, m).creneaux, batirCalendrier(43, m).creneaux);
  const cal = batirCalendrier(42, m);
  for (let i = 1; i < cal.creneaux.length; i++) {
    const d = cal.creneaux[i] - cal.creneaux[i - 1];
    assert.ok(d >= METTEUR.ecart[0] && d <= METTEUR.ecart[1], `écart de créneaux ${d}`);
  }
  assert.ok(cal.attaques.horde >= 200 && cal.attaques.horde <= 260);
  assert.ok(cal.delaisSuite.s1 >= 20 && cal.delaisSuite.s1 <= 40);
  // partie simulée : la Peur reste haute, l'objectif b s'ouvre au jour 150, le joueur prend l'option 0 partout
  for (const graine of [1, 2, 3, 4, 5, 6, 7, 8]) {
    const c = batirCalendrier(graine, m);
    const e = { jour: 0, saison: "ete" as const, faits: new Set<string>(), jourFait: {} as Record<string, number>, options: {} as Record<string, number>, objectif: "a", objectifFinal: false, peur: 50, aides: [] as string[], classee: false, difficulte: "normale" as const, derniere: undefined as number | undefined, derniereReserve: undefined as string | undefined };
    const ouverts: { jour: number; id: string; reserve: string }[] = [];
    for (let j = 0; j <= 600; j++) {
      e.jour = j;
      if (j === 150) e.objectif = "b";
      if (j === 500) e.objectifFinal = true;
      const p = prochaine(c, m, e as never);
      if (!p) continue;
      ouverts.push({ jour: j, ...p });
      e.faits.add(p.id); e.jourFait[p.id] = j; e.options[p.id] = 0; e.derniere = j; e.derniereReserve = p.reserve;
      if (p.reserve === "aide") e.aides.push(p.id);
    }
    const ctx = `graine ${graine} : ${ouverts.map((o) => `${o.jour}:${o.id}`).join(" ")}`;
    for (let i = 1; i < ouverts.length; i++) assert.ok(ouverts[i].jour - ouverts[i - 1].jour >= METTEUR.ecartMin, `écart < 15 (${ctx})`);
    const ouv = ouverts.find((o) => o.id === "ouv_b")!;
    assert.ok(ouv && ouv.jour >= 150 && ouv.jour <= 150 + METTEUR.ecartMin, `ouverture en retard (${ctx})`);
    assert.ok(ouverts.findIndex((o) => o.id === "h1") < ouverts.findIndex((o) => o.id === "h2"), `histoire dans l'ordre (${ctx})`);
    assert.ok(ouverts.find((o) => o.id === "h2")!.jour >= 150, `h2 attend son objectif (${ctx})`);
    const s1 = ouverts.find((o) => o.id === "s1")!, h1 = ouverts.find((o) => o.id === "h1")!;
    assert.ok(s1.jour - h1.jour >= c.delaisSuite.s1, `suite trop tôt (${ctx})`);
    const aides = ouverts.filter((o) => o.reserve === "aide");
    assert.ok(aides.length <= METTEUR.aidesMax, `trop d'aides (${ctx})`);
    assert.ok(aides.every((a) => a.jour < 500), `aide pendant l'objectif final (${ctx})`);
    assert.ok(aides.every((a) => a.id !== "aide1" || a.jour >= 60), `aide avant son mois (${ctx})`);
    for (let i = 1; i < ouverts.length; i++) assert.ok(!(ouverts[i].reserve === "aide" && ouverts[i - 1].reserve === "aide"), `deux aides de suite (${ctx})`);
    assert.ok(!ouverts.some((o) => o.id === "f3"), `fond d'hiver en été (${ctx})`);
    for (const f of ouverts.filter((o) => o.reserve === "fond")) {
      const i = ouverts.indexOf(f);
      assert.ok(i === 0 || f.jour - ouverts[i - 1].jour >= METTEUR.fondApres, `fond trop tôt (${ctx})`);
    }
  }
  // audit 2026-12-23, constat 12 : une histoire manquée (objectif déjà terminé) ne bloque pas les suivantes
  const mh = { evenements: [{ id: "ha", reserve: "histoire" as const, objectif: "a" }, { id: "hb", reserve: "histoire" as const, objectif: "b" }] };
  const eh = { jour: 400, saison: "ete" as const, faits: new Set<string>(), jourFait: {}, options: {}, objectif: "b", objectifsPasses: new Set(["a"]), objectifFinal: false, peur: 0, aides: [], classee: false, difficulte: "normale" as const };
  assert.equal(prochaine(batirCalendrier(42, mh), mh, eh)?.id, "hb");
  // partie classée : aucune aide
  const e2 = { jour: 0, saison: "ete" as const, faits: new Set<string>(), jourFait: {}, options: {}, objectif: "a", objectifFinal: false, peur: 90, aides: [], classee: true, difficulte: "normale" as const };
  for (let j = 0; j <= 400; j++) { e2.jour = j; const p = prochaine(cal, m, e2 as never); if (p) { assert.notEqual(p.reserve, "aide"); e2.faits.add(p.id); (e2 as { derniere?: number }).derniere = j; } }
});

test("C514 : cases fermées jusqu'à un objectif, jamais au prix d'une route nécessaire", async () => {
  const { fermeturesActives } = await import("../src/sim/fermetures");
  // ligne 0-1-2-3-4, citadelle 0 ; l'objectif « a » a besoin de la case 4
  const voisins = (id: number) => [id - 1, id + 1].filter((x) => x >= 0 && x <= 4);
  const carte = { voisins, citadelle: 0 };
  const ordre = ["a", "b", "c"];
  const req = (i: number) => (i === 0 ? [4] : []);
  // fermer 2 jusqu'à « b » couperait la route vers 4 dont « a » a besoin : refusé
  let r = fermeturesActives([], [{ regions: [2], objectif: "b" }], ordre, () => false, req, () => false, carte);
  assert.deepEqual(r.fermees, []);
  assert.equal(r.refusees.length, 1);
  // fermer 4 jusqu'à « a » : la case 4 est la cible de « a » lui-même, pas d'un objectif d'avant : accepté
  r = fermeturesActives([], [{ regions: [4], objectif: "a" }], ordre, () => false, req, () => false, carte);
  assert.deepEqual(r.fermees, [4]);
  // une fois l'objectif commencé, la case s'ouvre ; une case déjà au joueur n'est jamais refermée
  r = fermeturesActives([], [{ regions: [4], objectif: "a" }], ordre, (id) => id === "a", req, () => false, carte);
  assert.deepEqual(r.fermees, []);
  r = fermeturesActives([], [{ regions: [3], objectif: "c" }], ordre, () => false, () => [], (id) => id === 3, carte);
  assert.deepEqual(r.fermees, []);
  // les fermetures de toute la mission (regions_fermees) restent
  r = fermeturesActives([1], [], ordre, () => false, req, () => false, carte);
  assert.deepEqual(r.fermees, [1]);
});

test("C532 : une escouade en combat qui reçoit un ordre de marche quitte le combat et arrive", async () => {
  const { Bataille } = await import("../src/core/combat");
  const N = 6;
  const voisins = (id: number): number[] => {
    const x = id % N, y = Math.floor(id / N), v: number[] = [];
    if (x > 0) v.push(id - 1);
    if (x < N - 1) v.push(id + 1);
    if (y > 0) v.push(id - N);
    if (y < N - 1) v.push(id + N);
    return v;
  };
  const carte = { voisins, possede: (id: number) => id < 12, distance: (a: number, b: number) => Math.abs((a % N) - (b % N)) + Math.abs(Math.floor(a / N) - Math.floor(b / N)), citadelle: 0 };
  const B = new Bataille();
  B.rngEtat = 4242;
  const b = B.ajouterBande("morts", 3, 8, 0);
  b.butFixe = true; b.corrompt = false; b.but = "annexer"; b.cible = 8; b.dort = false;
  const e: { id: number; tuile: number; vers?: number; depart?: number; arrivee?: number; pv?: number; pvMax?: number } = { id: 1, tuile: 8, pv: 400, pvMax: 400 };
  let jour = 0;
  for (; jour < 3; jour += 0.25) B.avance(jour, [e] as never, 1, carte);
  assert.ok(B.combatSur(8), "le combat s'est ouvert sur la case 8");
  e.vers = 7; e.depart = jour; e.arrivee = jour + 2;
  for (; jour < 6; jour += 0.25) {
    B.avance(jour, [e] as never, 1, carte);
    if (e.vers !== undefined && jour >= (e.arrivee ?? 0)) { e.tuile = e.vers; e.vers = e.depart = e.arrivee = undefined; }
  }
  assert.equal(e.tuile, 7, "l'escouade a quitté le combat et atteint la case 7");
});

test("audit 0.0.345 : le repli tient aussi face à une bande qui marche vers la citadelle sur une case neutre", async () => {
  const { Bataille } = await import("../src/core/combat");
  const N = 6;
  const voisins = (id: number): number[] => {
    const x = id % N, y = Math.floor(id / N), v: number[] = [];
    if (x > 0) v.push(id - 1);
    if (x < N - 1) v.push(id + 1);
    if (y > 0) v.push(id - N);
    if (y < N - 1) v.push(id + N);
    return v;
  };
  const carte = { voisins, possede: (id: number) => id < 12, distance: (a: number, b: number) => Math.abs((a % N) - (b % N)) + Math.abs(Math.floor(a / N) - Math.floor(b / N)), citadelle: 0 };
  let replisAnnules = 0;
  for (const graine of [11, 4242, 777, 90210, 31337]) {
    const B = new Bataille();
    B.rngEtat = graine;
    const b = B.ajouterBande("morts", 3, 20, 0);
    b.butFixe = true; b.corrompt = false; b.but = "citadelle"; b.dort = false;
    const e: { id: number; tuile: number; vers?: number; depart?: number; arrivee?: number; pv?: number; pvMax?: number } = { id: 1, tuile: 20, pv: 400, pvMax: 400 };
    let jour = 0;
    for (; jour < 1; jour += 0.25) B.avance(jour, [e] as never, 1, carte);
    e.vers = 21; e.depart = jour; e.arrivee = jour + 2;
    for (; jour < 4; jour += 0.25) {
      B.avance(jour, [e] as never, 1, carte);
      if (e.vers !== undefined && jour >= (e.arrivee ?? 0)) { e.tuile = e.vers; e.vers = e.depart = e.arrivee = undefined; }
    }
    if (e.tuile !== 21) replisAnnules++;
  }
  assert.equal(replisAnnules, 0, "aucun repli annulé");
});

test("C543 : un lac ne se corrompt, ne s'annexe ni ne retient une bande", async () => {
  const { Bataille } = await import("../src/core/combat");
  const N = 6;
  const voisins = (id: number): number[] => {
    const x = id % N, y = Math.floor(id / N), v: number[] = [];
    if (x > 0) v.push(id - 1);
    if (x < N - 1) v.push(id + 1);
    if (y > 0) v.push(id - N);
    if (y < N - 1) v.push(id + N);
    return v;
  };
  const lacs = new Set([8, 9]);
  const carte = { voisins, possede: (id: number) => id < 12, distance: (a: number, b: number) => Math.abs((a % N) - (b % N)) + Math.abs(Math.floor(a / N) - Math.floor(b / N)), citadelle: 0, eau: (id: number) => lacs.has(id) };
  for (const but of ["territoire", "annexer", "errance"] as const) {
    const B = new Bataille();
    B.rngEtat = 99;
    B.corruption[9] = 40;
    const b = B.ajouterBande("morts", 2, 9, 0);
    b.butFixe = but !== "errance"; b.but = but; b.cible = but === "annexer" ? 9 : undefined; b.dort = false;
    let surLac = 0;
    for (let jour = 0; jour < 30; jour += 0.25) {
      B.avance(jour, [], 1, carte);
      if (lacs.has(b.tuile) && b.vers === undefined) surLac += 0.25;
      for (const l of lacs) assert.ok(!(B.corruption[l] > 0), `lac ${l} corrompu (${but})`);
    }
    assert.ok(surLac < 6, `la bande (${but}) est restée ${surLac} jours sur un lac`);
  }
});

test("C540 : foyers qui montent, s'éteignent, et fronts qui tournent", async () => {
  const { majFoyers, choisirFront, tirerFoyer, FOYER_MONTEE } = await import("../src/sim/foyers");
  const nos = new Set<number>(), vivantes = new Set<number>();
  const ctx = { sources: [10, 11, 12], possede: (id: number) => nos.has(id), vivante: (id: number) => vivantes.has(id), touche: () => false };
  let f = majFoyers([], ctx, 0);
  assert.deepEqual(f.map((x) => x.tuile), [10, 11, 12]);
  f = majFoyers(f, ctx, FOYER_MONTEE * 2 + 1);
  assert.equal(f[0].force, 3);
  nos.add(10);
  f = majFoyers(f, ctx, FOYER_MONTEE * 3);
  assert.ok(!f[0].eteint, "reprise : en sommeil, pas éteint");
  nos.delete(10);
  // C547 : purification : gardiens vivants, le foyer tient ; tous tués, il s'éteint
  f[0].gardiens = [501, 502];
  vivantes.add(501); vivantes.add(502);
  f = majFoyers(f, ctx, FOYER_MONTEE * 3);
  assert.ok(!f[0].eteint, "gardiens en vie");
  vivantes.delete(501);
  f = majFoyers(f, ctx, FOYER_MONTEE * 3);
  assert.ok(!f[0].eteint, "un gardien en vie");
  vivantes.delete(502);
  f = majFoyers(f, ctx, FOYER_MONTEE * 3);
  assert.ok(f[0].eteint, "gardiens tués : foyer éteint");
  assert.equal(tirerFoyer(f.filter((x) => !x.eteint), 0.01)?.tuile, 11);
  // fronts : 600 jours d'attaques, jamais deux fois de suite le même secteur, au moins 3 secteurs touchés
  const cases = [0, 1, 2, 3].flatMap((s) => [{ id: s * 10, secteur: s, pas: s === 0 ? 1 : 3, sansEscouade: true, batiment: s === 0 }]);
  let graine = 7;
  const alea = () => ((graine = (graine * 16807) % 2147483647) / 2147483647);
  let avant: number | undefined;
  const vus = new Set<number>();
  for (let i = 0; i < 20; i++) {
    const c = choisirFront(cases, avant !== undefined ? [avant] : [], alea)!;
    assert.notEqual(c.secteur, avant);
    avant = c.secteur;
    vus.add(c.secteur);
  }
  assert.ok(vus.size >= 3, `secteurs touchés : ${[...vus]}`);
});

test("C544 : crânes des bandes selon l'année, le foyer et la lune", async () => {
  const { cranesBande } = await import("../src/data/seuils");
  const plage = (an: number, force: number, lune: boolean) => {
    const v = new Set<number>();
    for (let t = 0; t < 1; t += 0.01) v.add(cranesBande(an, force, lune, t));
    return [Math.min(...v), Math.max(...v)];
  };
  assert.deepEqual(plage(1, 1, false), [1, 1]);
  assert.deepEqual(plage(2, 1, false), [1, 2]);
  assert.deepEqual(plage(3, 2, false), [2, 3]);
  assert.deepEqual(plage(4, 1, false), [3, 4]);
  assert.deepEqual(plage(7, 1, false), [3, 4]);
  assert.deepEqual(plage(2, 3, false), [2, 3]);
  assert.deepEqual(plage(1, 1, true), [2, 2]);
  assert.deepEqual(plage(4, 3, true), [5, 5]);
});

test("C549 : une bande bloquée par une autre fait un détour, sinon la rejoint", async () => {
  const { Bataille } = await import("../src/core/combat");
  // en file : 0 (citadelle) - 1 - 2 - 3 - 4, la 2 tenue par une bande posée sur sa cible
  const ligne = (id: number): number[] => [id - 1, id + 1].filter((x) => x >= 0 && x <= 4);
  const carteL = { voisins: ligne, possede: (id: number) => id === 0, distance: (a: number, b: number) => Math.abs(a - b), citadelle: 0 };
  const B = new Bataille();
  B.rngEtat = 7;
  const tient = B.ajouterBande("morts", 2, 2, 0);
  tient.butFixe = true; tient.but = "cible"; tient.cible = 2; tient.dort = false;
  const vient = B.ajouterBande("morts", 2, 4, 0);
  vient.butFixe = true; vient.but = "citadelle"; vient.dort = false;
  const ecrites: Record<string, number> = { finale: vient.id, autre: tient.id };
  let jourFusion = -1, bloquee = -1;
  for (let jour = 0; jour < 120 && jourFusion < 0; jour += 0.25) {
    B.avance(jour, [], 1, carteL);
    if (bloquee < 0 && vient.bloqueDepuis !== undefined) bloquee = jour;
    for (const [de, vers] of B.fusions.splice(0)) {
      for (const k of Object.keys(ecrites)) if (ecrites[k] === de) ecrites[k] = vers;
      jourFusion = jour;
    }
  }
  assert.ok(jourFusion >= 0, "jamais rejointe");
  assert.ok(bloquee >= 0 && jourFusion - bloquee < 10, `bloquée au jour ${bloquee}, rejointe au jour ${jourFusion}`);
  assert.equal(B.bandes.length, 1);
  assert.equal(B.bandes[0].id, tient.id);
  assert.equal(B.bandes[0].cranes, 4);
  assert.equal(B.bandes[0].but, "citadelle", "le but le plus important reste");
  assert.equal(ecrites.finale, tient.id, "l'attaque écrite suit la bande qui reste");
  // l'attaque n'est pas « détruite » tant que la bande réunie vit
  assert.ok(B.bandes.some((b) => b.id === ecrites.finale));
  const detruite = () => !B.bandes.some((b) => b.id === ecrites.finale);
  assert.equal(detruite(), false, "objectif à 0 après la fusion");
  B.bandes = B.bandes.filter((b) => b.id !== tient.id); // la bande réunie tombe
  assert.equal(detruite(), true, "objectif à 1 quand la bande réunie tombe");
  // gardiens et dormeuses ne se font pas rejoindre
  const G = new Bataille();
  const g = G.ajouterBande("morts", 2, 2, 0); g.butFixe = true; g.but = "cible"; g.cible = 2; g.gardien = true; g.dort = false;
  const w = G.ajouterBande("morts", 2, 4, 0); w.butFixe = true; w.but = "citadelle"; w.dort = false;
  for (let jour = 0; jour < 80; jour += 0.25) G.avance(jour, [], 1, carteL);
  assert.equal(G.bandes.length, 2, "un gardien ne fusionne pas");
  // détour : grille 3 × 3, citadelle 0, la 1 tenue ; la bande partie de la 2 passe par 5, 4, 3
  const N = 3;
  const grille = (id: number): number[] => {
    const x = id % N, y = Math.floor(id / N), v: number[] = [];
    if (x > 0) v.push(id - 1);
    if (x < N - 1) v.push(id + 1);
    if (y > 0) v.push(id - N);
    if (y < N - 1) v.push(id + N);
    return v;
  };
  const carteG = { voisins: grille, possede: (id: number) => id === 0, distance: () => 1, citadelle: 0 };
  const D = new Bataille();
  const t2 = D.ajouterBande("morts", 2, 1, 0); t2.butFixe = true; t2.but = "cible"; t2.cible = 1; t2.dort = false;
  const v2 = D.ajouterBande("morts", 2, 2, 0); v2.butFixe = true; v2.but = "citadelle"; v2.dort = false;
  let arrive = -1;
  for (let jour = 0; jour < 200 && arrive < 0; jour += 0.25) {
    D.avance(jour, [], 1, carteG);
    if (v2.tuile === 0) arrive = jour;
  }
  assert.ok(arrive >= 0, `pas arrivée par le détour (case ${v2.tuile})`);
  assert.equal(D.bandes.length, 2, "détour, pas de fusion");
});

test("C551 : attaque surprise après une longue marche, avec ou sans escouade", async () => {
  const { Bataille, SURPRISE } = await import("../src/core/combat");
  const ligne = (id: number): number[] => [id - 1, id + 1].filter((x) => x >= 0 && x <= 3);
  for (const avecEscouade of [true, false]) {
    const carte = { voisins: ligne, possede: (id: number) => id <= 1, distance: (a: number, b: number) => Math.abs(a - b), citadelle: 0, cachee: (id: number) => id >= 2 };
    const B = new Bataille();
    B.rngEtat = 3;
    const b = B.ajouterBande("morts", 2, 2, 0);
    b.butFixe = true; b.but = "cible"; b.cible = 1; b.dort = false;
    const esc = avecEscouade ? [{ id: 1, tuile: 1, pv: 400, pvMax: 400 }] : [];
    let vue = -1, combat: { debut: number; surprise?: number } | undefined;
    for (let jour = 0; jour < 80 && !combat; jour += 0.25) {
      B.avance(jour, esc as never, 1, carte);
      if (vue < 0 && B.surprises.includes(1)) vue = jour;
      B.surprises.splice(0);
      combat = B.combatSur(1) as never;
      if (!avecEscouade && vue >= 0) break;
    }
    assert.ok(vue >= 0, `surprise jamais signalée (escouade : ${avecEscouade})`);
    if (avecEscouade) {
      assert.ok(combat, "pas de combat");
      assert.ok((combat!.surprise ?? -1) >= combat!.debut + SURPRISE.jours - 0.01, "l'avantage compte depuis le premier coup");
    }
  }
});

test("C553 : une escouade recrutée à la citadelle soutient aussitôt le combat voisin", async () => {
  const { Bataille, pvMaxEscouade } = await import("../src/core/combat");
  const B = new Bataille();
  const carte = { voisins: (id: number) => [id - 1, id + 1].filter((x) => x >= 0 && x < 10), possede: (id: number) => id <= 1, distance: () => 1, citadelle: 0 };
  const b = B.ajouterBande("morts", 1, 1, 400);
  b.repos = 9999;
  const pv = pvMaxEscouade(0, 0);
  const A = [{ id: 1, tuile: 1, pv, pvMax: pv, xp: 0 }, { id: 2, tuile: 0, pv, pvMax: pv, xp: 0 }];
  B.avance(400.5, A, 0, carte);
  assert.ok(B.combatSur(1), "combat sur la case 1");
  assert.ok(B.soutiens.some((x) => x.combat === 1 && x.de === 0 && x.camp === "allie" && x.citadelle), "la citadelle soutient");
  assert.ok(B.soutiens.some((x) => x.combat === 1 && x.de === 0 && x.camp === "allie" && !x.citadelle), "l'escouade de la citadelle soutient aussi");
});

test("s05 rév. 78 (D178, D219) : survivre à la Lune Noire demande les 90 jours ET des terres libres", async () => {
  const { chargerObjectifs, OBJECTIFS } = await import("../src/data/objectifs");
  const { S05 } = await import("../src/data/scenarios/s05");
  chargerObjectifs(S05 as never);
  const fin = OBJECTIFS.find((o) => o.id === "final")!, prep = OBJECTIFS.find((o) => o.id === "tenir")!;
  const m = (e: object): number => fin.mesure(e as never);
  assert.equal(m({}), 0);
  assert.ok(m({ joursNoire: 89.5 }) < fin.but);
  // joueur passif : le temps seul ne suffit pas, une bande tient encore une région
  assert.ok(m({ joursNoire: 300, terresOccupees: true }) < fin.but);
  assert.equal(m({ joursNoire: 91, terresOccupees: false }), fin.but);
  // la préparation : les épées, jamais l'attente
  assert.ok(prep.mesure({ niveauRecherche: () => 1 } as never) < prep.but);
  assert.equal(prep.mesure({ niveauRecherche: () => 2 } as never), prep.but);
});

test("sablier : chaque objectif de campagne et de trame a ses temps (sauf attente, délai et objectifs à raccourcir)", async () => {
  const { tempsObjectif, etatSable } = await import("../src/core/sablier");
  const { SANS_SABLIER, TRAMES_A_MESURER } = await import("../src/data/temps");
  const manquants: string[] = [];
  for (let m = 1; m <= 5; m++) {
    const sc = [S01s, S02s, S03s, S04s, S05s][m - 1] as unknown as { objectifs: { id: string; delai_jours?: number }[] };
    const ids = sc.objectifs.map((o) => o.id);
    for (const o of sc.objectifs) {
      if (SANS_SABLIER.has(`m${m}:${o.id}`) || o.delai_jours) continue;
      const t = tempsObjectif("campagne", m, o.id, ids);
      if (!t) manquants.push(`m${m}:${o.id}`);
      else assert.ok(t[0] < t[1] && t[1] < t[2], `m${m}:${o.id} temps croissants`);
    }
  }
  const fs = await import("node:fs");
  for (const f of fs.readdirSync("src/data/trames").filter((x: string) => x.endsWith(".json") && x !== "communs.json")) {
    const tr = JSON.parse(fs.readFileSync(`src/data/trames/${f}`, "utf8")) as { id: string; objectifs: { id: string }[] };
    if (TRAMES_A_MESURER.has(tr.id)) continue;
    const ids = [...tr.objectifs.map((o) => o.id), "final"];
    for (const id of ids) if (!tempsObjectif("libre", 0, id, ids)) manquants.push(`${tr.id}:${id}`);
  }
  assert.deepEqual(manquants, [], "objectifs sans temps");
  assert.deepEqual(etatSable([25, 45, 75], 10).etat, 1);
  assert.deepEqual(etatSable([25, 45, 75], 30).etat, 1);
  assert.deepEqual(etatSable([25, 45, 75], 40).etat, 2);
  assert.deepEqual(etatSable([25, 45, 75], 62).etat, 3);
  assert.deepEqual(etatSable([25, 45, 75], 74.9).etat, 3);
  assert.deepEqual(etatSable([25, 45, 75], 80), { etat: 4, r: 0 });
});

test("D418 : même sable, même couleur ; vide seulement à la fin ; « avant décembre » finit le 1er décembre", async () => {
  const { couleurSable, etatSable, sableDessine } = await import("../src/core/sablier");
  const { TEMPS_CAMPAGNE, TEMPS_LIBRE } = await import("../src/data/temps");
  for (const t of [...Object.values(TEMPS_CAMPAGNE), ...Object.values(TEMPS_LIBRE)]) {
    for (const p of [0.1, 0.45, 0.6, 0.75, 0.85, 0.99]) assert.equal(etatSable(t, t[2] * p).etat, couleurSable(1 - p));
    assert.equal(etatSable(t, t[2] - 0.5).etat, 3);
    assert.equal(etatSable(t, t[2]).etat, 4); // la Peur et l'étoile perdue ne dépendent que de ce seuil, inchangé
  }
  assert.equal(sableDessine(0), 0);
  assert.ok(sableDessine(0.001) > 0);
  const o = (S05s as unknown as { objectifs: { id: string; delai_jours?: number; date_limite?: { mois: number; jour: number } }[] }).objectifs[0];
  assert.deepEqual([o.id, (168 + o.delai_jours!) % 360], ["peur30", (o.date_limite!.mois - 1) * 30 + o.date_limite!.jour - 1]);
});

test("Pisteurs : deux explorations en même temps, la troisième attend", () => {
  const j = new Jeu();
  j.stocks.or = 999;
  j.pisteurs = 2;
  const ch = (t: number) => ({ type: "decouverte" as const, tuile: t, debut: 100, duree: 10 });
  const a = ch(1), b = ch(2), c = ch(3);
  assert.ok(j.lancer(a as never, { or: 1 }) && j.lancer(b as never, { or: 1 }) && j.lancer(c as never, { or: 1 }));
  assert.equal(a.debut, 100);
  assert.equal(b.debut, 100, "la deuxième part tout de suite");
  assert.equal(c.debut, 110, "la troisième attend une place");
  j.annuler(a as never, 101);
  assert.equal(c.debut, 101, "après annulation, la troisième prend la place libérée");
  const k = new Jeu();
  k.stocks.or = 999;
  const d = ch(4), e = ch(5);
  k.lancer(d as never, { or: 1 }); k.lancer(e as never, { or: 1 });
  assert.equal(e.debut, 110, "sans la recherche, une seule à la fois");
});

test("audit 23/12 : une fermeture refusée au départ ne se ferme jamais en cours de partie (M1, case 36)", async () => {
  const { fermeturesActives } = await import("../src/sim/fermetures");
  // 0 citadelle ; 1 ; 2 = relais (27) ; 3 = case utile (38) ; 4 = campement (36) ; 5 = case derrière (17)
  const V: Record<number, number[]> = { 0: [1, 4], 1: [0, 2], 2: [1, 3], 3: [2, 4], 4: [0, 3, 5], 5: [4] };
  const carte = { voisins: (id: number) => V[id] ?? [], citadelle: 0 };
  const ordre = ["o0", "relais", "camp"];
  const req = (i: number) => (i === 0 ? [3] : []);
  const jusqua = [{ regions: [2], objectif: "relais" }, { regions: [4], objectif: "camp" }];
  const debut = fermeturesActives([], jusqua, ordre, () => false, req, () => false, carte);
  assert.deepEqual(debut.fermees, [2], "au départ : le relais fermé, le campement refusé");
  const apres = fermeturesActives([], jusqua, ordre, (id) => id === "relais", req, () => false, carte);
  assert.deepEqual(apres.fermees, [], "relais commencé : le campement ne se ferme pas pour autant");
});

test("rencontres : une escouade en marche qui touche une bande se bat, sauf repli d'un combat engagé (Thomas, 2026-12-23)", async () => {
  const { Bataille } = await import("../src/core/combat");
  const carte = (touche: boolean) => ({ voisins: (id: number) => [id - 1, id + 1].filter((v) => v >= 0 && v < 6), possede: () => false, distance: (a: number, b: number) => Math.abs(a - b), citadelle: 0, contact: () => (touche ? 2 : null) });
  const monter = (tuile: number, vers: number) => {
    const B = new Bataille(), b = B.ajouterBande("morts", 1, 2, 0);
    b.butFixe = true; b.but = "cible"; b.cible = 2; b.corrompt = false;
    const e: { id: number; tuile: number; vers?: number; depart?: number; arrivee?: number; pv: number; pvMax: number } = { id: 1, tuile, vers, depart: 0, arrivee: 9, pv: 40, pvMax: 40 };
    return { B, e };
  };
  const traverse = monter(1, 3);
  traverse.B.avance(1, [traverse.e], 1, carte(true));
  assert.equal(traverse.B.combats.length, 1, "case traversée : combat");
  assert.deepEqual([traverse.e.tuile, traverse.e.vers], [2, undefined]);
  const loin = monter(1, 3);
  loin.B.avance(1, [loin.e], 1, carte(false));
  assert.equal(loin.B.combats.length, 0, "sans contact : elle passe");
  const repli = monter(2, 2);
  repli.e.vers = undefined;
  repli.B.avance(0.1, [repli.e], 1, carte(true));
  assert.equal(repli.B.combats.length, 1);
  Object.assign(repli.e, { vers: 3, depart: 0.1, arrivee: 5 });
  for (const j of [0.2, 0.3, 0.4]) repli.B.avance(j, [repli.e], 1, carte(true));
  assert.equal(repli.e.vers, 3, "le repli n'est pas arrêté");
});

test("surprises_max : une seule attaque surprise quand le scénario le demande (Thomas, 2026-12-23)", async () => {
  const { Bataille } = await import("../src/core/combat");
  const compter = (max?: number) => {
    const B = new Bataille();
    B.surprisesMax = max;
    const carte = { voisins: (id: number) => (id === 0 ? [1, 2, 3] : [0]), possede: (id: number) => id === 0, distance: () => 1, citadelle: 9, cachee: (id: number) => id !== 0 };
    let n = 0;
    for (const t of [1, 2, 3]) {
      B.bandes = []; B.combats = [];
      const b = B.ajouterBande("morts", 1, t, t * 50);
      b.vers = 0; b.depart = t * 50; b.arrivee = t * 50 + 1;
      B.avance(t * 50 + 2, [{ id: 1, tuile: 0, pv: 40, pvMax: 40 }], 1, carte);
      n += B.surprises.splice(0).length;
    }
    return n;
  };
  assert.equal(compter(), 3, "sans limite : une par bande, annoncée une seule fois");
  assert.equal(compter(1), 1);
});
import "./lunes_ordre.test";

test("audit D42 : une escouade se forme à la citadelle pendant un chantier, sans prendre sa place", async () => {
  const { Jeu } = await import("../src/core/jeu");
  const j = new Jeu();
  j.tuileCitadelle = 5;
  Object.assign(j.stocks, { or: 200, nourriture: 200, bois: 100, population: 30 });
  assert.ok(j.lancer({ tuile: 5, type: "construction", debut: 0, duree: 20 }, {}));
  assert.equal(j.placesLibres(5), 0, "le chantier prend la seule place");
  assert.ok(j.lancer({ tuile: 5, type: "escouade", debut: 0, duree: 10 }, {}), "l'escouade se lève quand même");
  assert.equal(j.placesLibres(5), 0, "l'escouade ne libère ni ne prend de place");
  assert.ok(!j.lancer({ tuile: 5, type: "construction", debut: 0, duree: 20 }, {}), "un second chantier reste refusé");
});

// ligne de cases 0-1-2-3 : 0 est à nous, 1 vide (l'escouade y est), 2 sous la brume, 3 fermée
function mondePatrouille(fermees = new Set<number>([3])) {
  const m = {
    combat: false,
    voisins: (id: number) => [id - 1, id + 1].filter((x) => x >= 0 && x <= 3),
    explorable: (id: number) => id >= 2 && !fermees.has(id),
    produit: (id: number) => id === 0,
    engagee: () => m.combat,
    distance: (a: number, b: number) => Math.abs(a - b),
  };
  return m;
}

test("D11 : une escouade au repos fait baisser de 20 % le prix d'exploration de la case voisine, 3 fois au plus", async () => {
  const { avancerPatrouilles, prixRemise, PATROUILLE } = await import("../src/sim/patrouille");
  const P: Record<number, { cible: number; jours: number }> = {}, R: Record<number, number> = {};
  const e = { id: 1, tuile: 1 };
  const m = mondePatrouille();
  for (let j = 0; j < 9; j++) avancerPatrouilles(P, R, [e], 1, m);
  assert.equal(R[2] ?? 0, 0);
  assert.equal(P[1].cible, 2);
  assert.deepEqual(avancerPatrouilles(P, R, [e], 1, m), [2]);
  assert.equal(R[2], 1);
  assert.equal(prixRemise(15, R[2]), 12);
  for (let j = 0; j < 60; j++) avancerPatrouilles(P, R, [e], 1, m);
  assert.equal(R[2], PATROUILLE.max);
  assert.equal(prixRemise(15, R[2]), 6);
  // remises épuisées : la patrouille rentre
  assert.equal(P[1], undefined);
});

test("D11 : aucune remise sur une case fermée, ni depuis une case qui produit", async () => {
  const { avancerPatrouilles } = await import("../src/sim/patrouille");
  const P: Record<number, { cible: number; jours: number }> = {}, R: Record<number, number> = {};
  const m = mondePatrouille(new Set([2, 3]));
  for (let j = 0; j < 40; j++) avancerPatrouilles(P, R, [{ id: 1, tuile: 1 }, { id: 2, tuile: 0 }], 1, m);
  assert.deepEqual(R, {});
  assert.deepEqual(P, {});
});

test("D11 : la patrouille rentre sur un ordre de marche ou au début d'un combat, et repart de zéro", async () => {
  const { avancerPatrouilles } = await import("../src/sim/patrouille");
  const P: Record<number, { cible: number; jours: number }> = {}, R: Record<number, number> = {};
  const m = mondePatrouille();
  const e: { id: number; tuile: number; vers?: number } = { id: 1, tuile: 1 };
  for (let j = 0; j < 8; j++) avancerPatrouilles(P, R, [e], 1, m);
  e.vers = 0;
  avancerPatrouilles(P, R, [e], 1, m);
  assert.equal(P[1], undefined);
  e.vers = undefined;
  for (let j = 0; j < 8; j++) avancerPatrouilles(P, R, [e], 1, m);
  m.combat = true;
  avancerPatrouilles(P, R, [e], 1, m);
  assert.equal(P[1], undefined);
  assert.equal(R[2] ?? 0, 0);
});

test("D71 : une caisse peut remplir la nourriture au-delà de sa place ; la production s'arrête tant qu'on est au-dessus", async () => {
  const { Jeu } = await import("../src/core/jeu");
  const j = new Jeu();
  const cap = j.capacite("nourriture");
  j.stocks.nourriture = cap;
  j.caisses.push({ tuile: 0, stock: "nourriture", gain: 8 } as never);
  const r = j.ramasser(j.caisses.length - 1);
  assert.equal(r?.gain, 8, "le gain entier est reçu");
  assert.equal(j.stocks.nourriture, cap + 8);
  const prod = j.production().nourriture, conso = j.consommation().nourriture;
  (j as unknown as { unMois(): void }).unMois();
  assert.ok(j.stocks.nourriture <= cap + 8 - conso + 1e-9, "pas de production au-dessus de la place");
  assert.ok(j.stocks.nourriture >= Math.min(cap, cap + 8 + prod - conso) - 1e-9, "rien n'est rogné d'un coup");
});

test("D77 : une escouade ne regagne de la vie que dans nos frontières (ni par les soins, ni en montant en grade)", async () => {
  const { Bataille, pvMaxEscouade } = await import("../src/core/combat");
  const B = new Bataille();
  const carte = { voisins: (id: number) => [id - 1, id + 1].filter((x) => x >= 0 && x < 10), possede: (id: number) => id === 2, distance: () => 1, citadelle: 0 };
  const max = pvMaxEscouade(0, 0);
  const dehors = { id: 1, tuile: 6, pv: max / 2, pvMax: max, xp: 0 };
  const dedans = { id: 2, tuile: 2, pv: max / 2, pvMax: max, xp: 0 };
  for (let j = 1; j <= 20; j++) B.avance(j, [dehors, dedans], 0, carte);
  assert.equal(dehors.pv, max / 2, "hors des frontières : aucun soin");
  assert.equal(dedans.pv, max, "dans nos frontières : soignée");
  dehors.xp = 999;
  B.avance(21, [dehors], 0, carte);
  assert.ok(dehors.pvMax > max, "le grade allonge la jauge");
  assert.equal(dehors.pv, max / 2, "mais ne rend pas de vie hors des frontières");
});

test("D84 : une bande provoquée vient vite combattre l'escouade, même endormie ou à but écrit, hors et dans nos frontières", async () => {
  const { Bataille } = await import("../src/core/combat");
  for (const possede of [false, true]) for (const fixe of [false, true]) {
    const B = new Bataille();
    const carte = { voisins: (id: number) => [id - 1, id + 1].filter((x) => x >= 0 && x < 10), possede: (id: number) => (possede ? id <= 4 : id === 0), distance: () => 1, citadelle: 0 };
    const b = B.ajouterBande("morts", 1, 5, 0);
    B.reveilProchain = Infinity; // D254 : ici on mesure la provocation seule, sans le réveil des bandes contre nos terres
    b.dort = true;
    b.repos = 999;
    if (fixe) b.butFixe = true;
    const e = { id: 1, tuile: 4, pv: 50, pvMax: 50, xp: 0 };
    B.avance(1, [e], 0, carte);
    assert.equal(B.refusProvocation(b, 4, 1, carte), null);
    assert.ok(B.provoquer(b, 4, 1, carte));
    let j = 1;
    while (j < 40 && !B.combatSur(4)) { j += 0.25; B.avance(j, [e], 0, carte); }
    assert.ok(B.combatSur(4), "le combat s'ouvre sur la case de l'escouade");
    assert.ok(j <= 15, `en moins de deux semaines (${j} j)`);
  }
});

test("D86 / D415 : chapitre 5, le départ paie assez de braseros (10 bois + 5 or) pour le premier objectif (Peur sous le seuil)", async () => {
  const { S05: S5 } = await import("../src/data/scenarios/s05");
  const sc = S5 as unknown as { depart: Record<string, number>; peur_depart: number; objectifs: { mesure?: { type?: string; seuil?: number } }[] };
  const m = sc.objectifs[0].mesure!;
  assert.equal(m.type, "peur_sous");
  // objectif atteint à Peur <= seuil (src/data/objectifs.ts), -3 par brasero
  const braseros = Math.ceil((sc.peur_depart - m.seuil!) / 3);
  // D415 : la réserve de bois (30) ne tient pas les 5 braseros d'un coup ; le départ en paie au moins 2, la Scierie le reste
  // (robot, 31/12 : objectif atteint entre le jour 36 et le jour 131)
  assert.ok(braseros > 0 && (sc.depart.bois ?? 0) >= 2 * 10 && (sc.depart.or ?? 0) >= braseros * 5, `le départ donne ${sc.depart.bois} bois et ${sc.depart.or} or`);
});

test("D85 / D90 : un gardien de foyer reste sur sa région, puis rôde et ne garde plus le foyer (qui peut s'éteindre)", async () => {
  const { Bataille } = await import("../src/core/combat");
  const { majFoyers } = await import("../src/sim/foyers");
  const B = new Bataille();
  const carte = { voisins: (id: number) => [id - 1, id + 1].filter((x) => x >= 0 && x < 10), possede: (id: number) => id === 0, distance: () => 1, citadelle: 0 };
  const b = B.ajouterBande("morts", 1, 6, 0);
  Object.assign(b, { gardien: true, gardienJusqu: 30, butFixe: true, but: "cible", cible: 6, dort: false, corrompt: false });
  for (let j = 1; j < 30; j += 0.5) B.avance(j, [], 0, carte);
  assert.equal(b.tuile, 6, "garde sa région pendant 30 jours");
  for (let j = 30; j < 34; j += 0.5) B.avance(j, [], 0, carte);
  assert.equal(!!b.gardien, false, "puis ne garde plus");
  // majFoyers avec la règle du jeu (gardien encore de garde) : le foyer s'éteint
  const f = { tuile: 6, force: 1, depuis: 0, gardiens: [b.id] };
  const actif = (id: number) => B.bandes.some((x) => x.id === id && x.pv > 0 && !!x.gardien);
  const res = majFoyers([f], { vivante: actif, possede: () => false, touche: () => false, sources: [] } as never, 40);
  assert.equal(res[0].eteint, true, "le foyer s'éteint quand ses gardiens sont partis");
});

test("D99 : un mort qu'aucun choix n'évite ne coûte pas d'étoile, et les données ne tuent que par un choix", async () => {
  const { mortsInevitables: mi } = await import("../src/core/jeu");
  const { EV_GENERIQUES } = await import("../src/data/scenarios/generiques");
  const { EV_PRODUCTION } = await import("../src/data/scenarios/production");
  const { EV_INFLUENCE } = await import("../src/data/scenarios/influence");
  const { TRAMES } = await import("../src/data/trames/index");
  const sc = [S01s, S02s, S03s, S04s, S05s] as unknown as Record<string, unknown>[];
  // règle : le plus petit nombre de morts parmi les options est imposé ; une option sans mort rend tout évitable
  assert.equal(mi([["a", {}, {}, { morts: 2 }], ["b", {}, {}, {}]], 0, 2), 0);
  assert.equal(mi([["a", {}, {}, { morts: 3 }], ["b", {}, {}, { morts: 1 }]], 0, 3), 1);
  assert.equal(mi([["a", {}, {}, { morts: 2, morts_imposes: true }], ["b", {}, {}, {}]], 0, 2), 2);
  // contrôle des données (campagne, parties libres, banques communes) : un « morts » ne se trouve que dans la suite
  // d'une option d'événement (o[i][3]) ; un mort écrit ailleurs échapperait à la règle et ferait perdre une étoile
  const fautes: string[] = [];
  const fouiller = (x: unknown, chemin: string): void => {
    if (Array.isArray(x)) { x.forEach((v, i) => fouiller(v, `${chemin}/${i}`)); return; }
    if (!x || typeof x !== "object") return;
    for (const [k, v] of Object.entries(x)) {
      if (k === "morts" && !/\/o\/\d+\/3$/.test(chemin)) fautes.push(`${chemin}/${k}`);
      fouiller(v, `${chemin}/${k}`);
    }
  };
  sc.forEach((s, i) => fouiller(s, `s0${i + 1}`));
  fouiller(EV_GENERIQUES, "generiques");
  fouiller(EV_PRODUCTION, "production");
  fouiller((await import("../src/data/scenarios/reserves_hautes")).EV_RESERVES, "reserves");
  fouiller(EV_INFLUENCE, "influence");
  for (const t of TRAMES) fouiller(t, (t as { id?: string }).id ?? "trame");
  assert.deepEqual(fautes, []);
  // et le choix le moins meurtrier de chaque événement ne coûte jamais d'étoile
  const evs: { id: string; o: unknown[][] }[] = [];
  const ramasser = (x: unknown): void => {
    if (Array.isArray(x)) { x.forEach(ramasser); return; }
    if (!x || typeof x !== "object") return;
    const e = x as { id?: string; o?: unknown };
    if (typeof e.id === "string" && Array.isArray(e.o) && e.o.every(Array.isArray)) evs.push(e as { id: string; o: unknown[][] });
    Object.values(x).forEach(ramasser);
  };
  [...sc, EV_GENERIQUES, EV_PRODUCTION, EV_INFLUENCE, ...TRAMES].forEach(ramasser);
  let tueurs = 0;
  for (const e of evs) {
    const m = e.o.map((o) => (o[3] as { morts?: number } | undefined)?.morts ?? 0);
    if (!m.some((x) => x > 0)) continue;
    tueurs++;
    const i = m.indexOf(Math.min(...m));
    assert.equal(m[i] - mi(e.o, i, m[i]), 0, e.id);
  }
  assert.ok(tueurs >= 20, `événements qui peuvent tuer : ${tueurs}`);
});

test("D116 : chaque bâtiment peint d'une carte a sa position, sinon il est invisible en jeu", () => {
  const fs = require("node:fs") as typeof import("node:fs");
  const dossiers = ["art/export/batiments", ...fs.readdirSync("art/export/cartes").map((c: string) => `art/export/cartes/${c}/batiments`)];
  for (const d of dossiers) {
    if (!fs.existsSync(`${d}/batiments.json`)) continue;
    const images = (JSON.parse(fs.readFileSync(`${d}/batiments.json`, "utf8")) as { images: Record<string, unknown> }).images;
    const peintes = fs.readdirSync(d).filter((f: string) => /^case\d+_\d\.webp$/.test(f)).map((f: string) => f.slice(0, -5));
    const sans = peintes.filter((n: string) => !(n in images));
    assert.deepEqual(sans, [], `${d} : image sans position`);
  }
});

test("D141 : un champ en hiver, une région en pause ou la Lune Noire ne produisent pas : pas de « + » d'escouade", () => {
  const j = new Jeu();
  j.batiments.set(4, { id: "champs", niveau: 1, produit: "nourriture" });
  j.batiments.set(5, { id: "scierie", niveau: 1, produit: "bois" });
  j.moisEnCours = 6;
  assert.equal(j.caseArretee(4), false);
  j.moisEnCours = 0;
  assert.equal(j.caseArretee(4), true, "champ en hiver");
  assert.equal(j.caseArretee(5), false, "le bois se coupe l'hiver");
  j.sansHiver = true;
  assert.equal(j.caseArretee(4), false, "chapitre sans saisons");
  j.sansBle = true;
  assert.equal(j.caseArretee(4), true, "Lune Noire");
  j.sansProduction = true;
  assert.equal(j.caseArretee(5), true, "D150 : le bois aussi");
  assert.equal(j.production().bois, 0, "D150 : plus aucune production");
  j.sansBle = j.sansProduction = false;
  j.contestees = [5];
  assert.equal(j.caseArretee(5), true, "région tenue par une bande");
  assert.equal(j.caseArretee(9), true, "aucun bâtiment");
});

test("D154 : une bande en marche (annonce ou déjà en chemin) se laisse provoquer et vient combattre l'escouade", async () => {
  const { Bataille } = await import("../src/core/combat");
  for (const enChemin of [false, true]) {
    const B = new Bataille();
    const carte = { voisins: (id: number) => [id - 1, id + 1].filter((x) => x >= 0 && x < 12), possede: (id: number) => id <= 3, distance: (a: number, b: number) => Math.abs(a - b), citadelle: 0 };
    const b = B.ajouterBande("morts", 1, 5, 0);
    b.butFixe = true;
    // la bande marche de 5 vers 6, loin de l'escouade postée en 4
    b.vers = 6; b.depart = enChemin ? 0 : 3; b.arrivee = b.depart + 4;
    const e = { id: 1, tuile: 4, pv: 50, pvMax: 50, xp: 0 };
    assert.equal(B.refusProvocation(b, 4, 1, carte), null, "une bande en marche n'est pas refusée");
    assert.ok(B.provoquer(b, 4, 1, carte));
    let j = 1;
    while (j < 40 && !B.combatSur(4)) { j += 0.25; B.avance(j, [e], 0, carte); }
    assert.ok(B.combatSur(4), `le combat s'ouvre sur la case de l'escouade (${enChemin ? "en chemin" : "en annonce"})`);
    assert.ok(j <= 20, `en moins de 20 jours (${j} j)`);
  }
});

test("grand contrôle du 27/12 : une bande qui annonce un pas vers la voisine de l'escouade garde ce pas et vient combattre", async () => {
  const { Bataille } = await import("../src/core/combat");
  const B = new Bataille();
  const carte = { voisins: (id: number) => [id - 1, id + 1].filter((x) => x >= 0 && x < 12), possede: (id: number) => id <= 3, distance: (a: number, b: number) => Math.abs(a - b), citadelle: 0 };
  const b = B.ajouterBande("morts", 1, 6, 0);
  b.butFixe = true;
  // la bande, en 6, annonce un pas vers 5 ; l'escouade est en 4 : voisine de 5, pas de 6
  b.vers = 5; b.depart = 3; b.arrivee = 7;
  const e = { id: 1, tuile: 4, pv: 50, pvMax: 50, xp: 0 };
  assert.equal(B.refusProvocation(b, 4, 1, carte), null);
  assert.ok(B.provoquer(b, 4, 1, carte));
  let j = 1;
  while (j < 40 && !B.combatSur(4)) { j += 0.25; B.avance(j, [e], 0, carte); }
  assert.ok(B.combatSur(4), "le combat s'ouvre sur la case de l'escouade");
  assert.ok(j <= 30, `en moins de 30 jours, deux pas de marche (${j} j)`);
});

test("D173 : les troupes gardent leur vitesse à l'écran la nuit de lune de sang", () => {
  const code = readFileSync("src/main.ts", "utf8");
  assert.ok(code.includes("horloge.rattrape > 0"), "les marches rattrapent le ralenti de la nuit de sang");
});

test("D173 : l'horloge dit combien de jours le ralenti a retenus", () => {
  const h = new Horloge();
  h.ralenti = 0.4;
  h.avance(0.1);
  assert.ok(Math.abs(h.rattrape - h.vitesse * 0.6 * 0.1) < 1e-9);
  h.ralenti = 1;
  h.avance(0.1);
  assert.equal(h.rattrape, 0);
});

test("D239 : garder une réserve, le compte attend sous le seuil et ne repart jamais de zéro", async () => {
  const { chargerObjectifs, OBJECTIFS } = await import("../src/data/objectifs");
  chargerObjectifs(S04 as never);
  const o = OBJECTIFS.find((x) => x.id === "garder")!;
  const e = (jours: number, nourriture: number): never => ({ joursGardes: { garder: jours }, stock: () => nourriture }) as never;
  assert.equal(o.but, 60);
  assert.equal(o.mesure(e(12.7, 3)), 12);
  assert.ok(o.encore!(e(12.7, 3)) && !o.encore!(e(12.7, 15)) && !o.encore!(e(0, 3)));
  assert.ok(o.mesure(e(59.9, 30)) < o.but && o.mesure(e(60, 15)) >= o.but);
});

test("D261 : au début d'un combat, chaque escouade prend une arme et frappe plus fort", async () => {
  const { Bataille } = await import("../src/core/combat");
  const carte = { voisins: (id: number) => [id - 1, id + 1].filter((x) => x >= 0 && x < 10), possede: () => true, distance: () => 1, citadelle: 0 };
  let reserve = 3;
  const B = new Bataille();
  B.prendreArmes = (n) => { const k = Math.min(reserve, n); reserve -= k; return k; };
  B.renfortArmes = 1.2;
  B.ajouterBande("morts", 1, 4, 0);
  const e = { id: 1, tuile: 4, pv: 100, pvMax: 100 };
  let j = 1;
  while (j < 10 && !B.combatSur(4)) { j += 0.25; B.avance(j, [e], 0, carte); }
  assert.ok(B.combatSur(4), "le combat s'ouvre");
  assert.equal(B.combatSur(4)!.armes, 1, "une arme prise");
  assert.equal(reserve, 2);
});

test("D262 : une escouade hors des frontières mange 1 nourriture de plus chaque mois, en toute saison", async () => {
  const { Jeu } = await import("../src/core/jeu");
  const j = new Jeu();
  j.escouades.push({ id: 1, tuile: 0 });
  const dedans = j.entretien().nourriture ?? 0;
  const avant = Jeu.horsFrontieres;
  Jeu.horsFrontieres = () => true;
  try {
    j.sansHiver = true;
    assert.equal((j.entretien().nourriture ?? 0) - dedans, 1);
  } finally { Jeu.horsFrontieres = avant; }
});

test("D263 : purifier les régions infestées, une région faite reste comptée", async () => {
  const { chargerObjectifs, OBJECTIFS } = await import("../src/data/objectifs");
  const { S03 } = await import("../src/data/scenarios/s03");
  chargerObjectifs(S03 as never);
  const o = OBJECTIFS.find((x) => x.id === "purifier")!;
  const e = (l: number[]): never => ({ purifiee: (r: number) => l.includes(r) }) as never;
  assert.equal(o.but, 3);
  assert.deepEqual([o.mesure(e([])), o.mesure(e([24, 99])), o.mesure(e([42, 7, 24]))], [0, 1, 3]);
});

test("D273 : l'Élevage donne 4 nourriture par niveau, les Champs 6", async () => {
  const { productionNiveau, BATIMENT_RESSOURCE } = await import("../src/data/batiments");
  const el = Object.values(BATIMENT_RESSOURCE).find((b) => b.id === "elevage")!;
  const ch = Object.values(BATIMENT_RESSOURCE).find((b) => b.id === "champs")!;
  assert.equal(productionNiveau(el, 2), 8);
  assert.equal(productionNiveau(ch, 2), 12);
});

test("D283 : Maîtres artisans, âge IV, 60 or + 20 briques, 45 jours", async () => {
  const { TECHNOS } = await import("../src/data/technologies");
  const { dureeRecherche } = await import("../src/ui/arbre");
  const t = TECHNOS.find((x) => x.id === "artisans2")!;
  assert.equal(t.age, 4);
  assert.deepEqual(t.prix, { or: 60, argile: 20 });
  assert.equal(dureeRecherche(t), 45);
});

test("D285 : une bande attirée en marche tourne aussitôt vers l'escouade, à tout moment de son pas", async () => {
  const { Bataille } = await import("../src/core/combat");
  const carte = { voisins: (id: number) => [id - 1, id + 1].filter((x) => x >= 0 && x < 12), possede: (id: number) => id <= 2, distance: (a: number, b: number) => Math.abs(a - b), citadelle: 0 };
  // premier tiers : elle quitte 6 vers 7, l'escouade est en 5 (voisine de 6) : elle repart de 6 vers 5 tout de suite
  const B = new Bataille();
  const b = B.ajouterBande("morts", 1, 6, 0);
  b.dort = false; b.vers = 7; b.depart = 0; b.arrivee = 6;
  assert.ok(B.provoquer(b, 5, 1, carte));
  assert.equal(b.tuile, 6); assert.equal(b.vers, 5); assert.equal(b.depart, 1, "sans annonce"); assert.ok(b.attiree, "œil rouge");
  // plus loin : elle quitte 6 vers 5, déjà à mi-chemin, l'escouade est en 4 (voisine de 5) : elle va de 5 à 4 tout de suite
  const B2 = new Bataille();
  const c = B2.ajouterBande("morts", 1, 6, 0);
  c.dort = false; c.vers = 5; c.depart = 0; c.arrivee = 6;
  assert.ok(B2.provoquer(c, 4, 3, carte));
  assert.equal(c.tuile, 5); assert.equal(c.vers, 4); assert.equal(c.depart, 3);
  const e = { id: 1, tuile: 4, pv: 50, pvMax: 50, xp: 0 };
  let j = 3;
  while (j < 30 && !B2.combatSur(4)) { j += 0.25; B2.avance(j, [e], 0, carte); }
  assert.ok(B2.combatSur(4), "le combat s'ouvre sur la case de l'escouade");
  assert.equal(c.attiree, undefined, "l'œil s'éteint au combat");
  // aux deux tiers : elle quitte 6 vers 5, l'escouade est en 4 : elle va de 5 à 4 tout de suite
  const B3 = new Bataille();
  const d = B3.ajouterBande("morts", 1, 6, 0);
  d.dort = false; d.vers = 5; d.depart = 0; d.arrivee = 6;
  assert.ok(B3.provoquer(d, 4, 4, carte));
  assert.equal(d.tuile, 5); assert.equal(d.vers, 4); assert.equal(d.depart, 4, "aussitôt, sans attendre l'arrivée");
  // aux deux tiers, mais l'escouade n'est voisine que du départ (de l'eau entre l'arrivée et elle) : elle repart du départ
  const eauCarte = { ...carte, voisins: (id: number) => ({ 5: [6], 6: [5, 7, 9], 7: [6], 9: [6] } as Record<number, number[]>)[id] ?? [] };
  const B4 = new Bataille();
  const f = B4.ajouterBande("morts", 1, 6, 0);
  f.dort = false; f.vers = 7; f.depart = 0; f.arrivee = 6;
  assert.ok(B4.provoquer(f, 9, 4, eauCarte));
  assert.equal(f.tuile, 6); assert.equal(f.vers, 9, "pas de raccourci par l'eau");
});

test("D285 : attirée après la mi-chemin vers une de nos régions, elle ne saute pas l'arrivée (pas de case tenue traversée)", async () => {
  const { Bataille } = await import("../src/core/combat");
  // ligne 0-11, nos régions 0 à 5 ; la bande va de 6 vers 5 (à nous), aux deux tiers ; l'escouade est en 4
  const carte = { voisins: (id: number) => [id - 1, id + 1].filter((x) => x >= 0 && x < 12), possede: (id: number) => id <= 5, distance: (a: number, b: number) => Math.abs(a - b), citadelle: 0 };
  const B = new Bataille();
  const b = B.ajouterBande("morts", 1, 6, 0);
  b.dort = false; b.vers = 5; b.depart = 0; b.arrivee = 6;
  const e = { id: 1, tuile: 4, pv: 50, pvMax: 50, xp: 0 };
  B.provoquer(b, 4, 4, carte, [e]);
  assert.notEqual(b.tuile, 5, "elle n'est pas posée d'un coup sur notre région 5");
  // une escouade va vers la région d'arrivée (libre, pas à nous) : même chose
  const carte2 = { ...carte, possede: (id: number) => id <= 3 };
  const B2 = new Bataille();
  const c = B2.ajouterBande("morts", 1, 6, 0);
  c.dort = false; c.vers = 5; c.depart = 0; c.arrivee = 6;
  B2.provoquer(c, 4, 4, carte2, [{ id: 1, tuile: 4, pv: 50, pvMax: 50, xp: 0 }, { id: 2, tuile: 3, vers: 5, pv: 50, pvMax: 50, xp: 0 }]);
  assert.notEqual(c.tuile, 5, "la rencontre avec l'escouade qui va en 5 reste possible");
  // arrivée libre : elle repart bien de l'arrivée, aussitôt
  const B3 = new Bataille();
  const d = B3.ajouterBande("morts", 1, 6, 0);
  d.dort = false; d.vers = 5; d.depart = 0; d.arrivee = 6;
  assert.ok(B3.provoquer(d, 4, 4, carte2, [{ id: 1, tuile: 4, pv: 50, pvMax: 50, xp: 0 }]));
  assert.equal(d.tuile, 5); assert.equal(d.vers, 4); assert.equal(d.depart, 4);
});

test("D285 : on peut attirer une deuxième bande vers la même escouade", async () => {
  const { Bataille } = await import("../src/core/combat");
  const carte = { voisins: (id: number) => [id - 1, id + 1].filter((x) => x >= 0 && x < 12), possede: (id: number) => id <= 2, distance: (a: number, b: number) => Math.abs(a - b), citadelle: 0 };
  const B = new Bataille();
  const a = B.ajouterBande("morts", 1, 5, 0), b = B.ajouterBande("brigands", 1, 7, 0);
  a.dort = b.dort = false;
  assert.ok(B.provoquer(a, 6, 1, carte));
  assert.equal(B.refusProvocation(b, 6, 1, carte), null, "pas de refus « Une autre bande vient déjà »");
  assert.ok(B.provoquer(b, 6, 1, carte));
});

test("D344 : une bande réveillée par un combat voisin le soutient, puis le rejoint, sans aller prendre une autre région", async () => {
  const { Bataille } = await import("../src/core/combat");
  // 3 = combat (escouade contre une bande) ; 5 voisine de 3 et de 7 ; 7 est à nous, sans escouade
  const V: Record<number, number[]> = { 0: [1], 1: [0, 2], 2: [1, 3], 3: [2, 5], 5: [3, 6, 7], 6: [5], 7: [5, 8], 8: [7] };
  const carte = { voisins: (id: number) => V[id] ?? [], possede: (id: number) => id <= 3 || id === 7 || id === 8, distance: (a: number, b: number) => Math.abs(a - b), citadelle: 0 };
  const B = new Bataille();
  const a = B.ajouterBande("morts", 2, 3, 0);
  a.dort = false;
  const b = B.ajouterBande("morts", 1, 5, 0);
  b.dort = true; b.corrompt = false; B.corruption[5] = 100; b.dortSur = 5;
  const e = { id: 1, tuile: 3, pv: 400, pvMax: 400, xp: 0 };
  let j = 0, ailleurs = false, vuOeil = false;
  while (j < 10 && !B.combatSur(3)) { j += 0.25; B.avance(j, [e], 0, carte); }
  assert.ok(B.combatSur(3), "combat ouvert en 3");
  while (j < 200 && B.combatSur(3)) {
    j += 0.25; B.avance(j, [e], 0, carte);
    if ((b.vers ?? b.tuile) === 7 || b.tuile === 7) ailleurs = true;
    if (B.combatSur(3) && b.attiree) vuOeil = true;
  }
  assert.ok(!ailleurs, "elle ne part pas prendre la région 7");
  assert.ok(vuOeil, "œil rouge pendant qu'elle soutient");
  // le combat fini, notre escouade tient toujours la région : la bande y entre
  for (let k = 0; k < 120 && !B.combatSur(3) && b.pv > 0; k++) { j += 0.25; B.avance(j, [e], 0, carte); }
  assert.ok(B.combatSur(3) || b.tuile === 3 || b.vers === 3, "elle rejoint le combat");
});

test("D378 : Deuxième pisteur 20 or, Deuxième artisan 30 or + 10 briques, Soldats 40 or + 34 bois", async () => {
  const { TECHNOS } = await import("../src/data/technologies");
  const prix = (id: string) => TECHNOS.find((x) => x.id === id)!.prix;
  assert.deepEqual(prix("pisteurs1"), { or: 20 });
  assert.deepEqual(prix("artisans1"), { or: 30, argile: 10 });
  assert.deepEqual(prix("troupes2"), { or: 40, bois: 34 });
});
import "./population.test";
import "./manque.test";
import "./durees_menus.test";
import "./durees_chapitres.test";
import "./regles_thomas.test";
import "./frustration_seuils.test";
import "./missions8_10.test";
import "./visions_marche.test";
import "./feux_malade.test";
import "./racine4.test";
import "./seigle.test";
import "./village.test";
import "./assauts_noire.test";
import "./lepreux.test";
