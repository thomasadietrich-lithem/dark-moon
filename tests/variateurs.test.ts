/** Variateurs des parties libres (D12) : le tirage par la graine, puis l'effet de chaque règle sur la partie. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { REGLAGES, estLuneDeSang, lunesDeSang, moisHiver, poids, saisonDu, ecartPleineLune } from "../src/core/calendrier";
import { Jeu } from "../src/core/jeu";
import { etatMeteoNeuf, jourMeteo } from "../src/core/meteo";
import { BIOMES_CITADELLE, TERRAINS } from "../src/data/generation";
import { scenarioDe } from "../src/data/missions";
import { BOIS_PAR_BRASERO, DEPART_HIVER, PLUIES_MULT, PORTES_OUVERTES, TERRES_MAX, VARIATEURS, VARIATEURS_ENNEMIS, VARIATEURS_PAR_NIVEAU, type IdVariateur } from "../src/data/variateurs";
import { genererPartie, problemes } from "../src/world/generation";
import { convient } from "../src/world/variateurs";

const jeuAvec = (...ids: IdVariateur[]): Jeu => {
  const j = new Jeu();
  j.mode = "libre";
  j.variateurs = ids;
  j.debutPartie = 165;
  return j;
};

test("variateurs : une ou deux règles par partie, selon le niveau, toutes tirées au moins une fois", () => {
  const vus = new Set<string>();
  for (let g = 1; g <= 900; g++) {
    const p = genererPartie(g), v = p.scenario.variateurs!;
    assert.equal(v.length, VARIATEURS_PAR_NIVEAU[p.niveau], `graine ${g}`);
    for (const [a, b] of VARIATEURS_ENNEMIS) assert.ok(!(v.includes(a) && v.includes(b)), `graine ${g} : ${a} et ${b} ensemble`);
    assert.deepEqual(problemes(p), [], `graine ${g}`);
    assert.deepEqual(genererPartie(g).scenario.variateurs, v, "même graine, mêmes règles");
    v.forEach((x) => vus.add(x));
    // une règle tirée reste compatible avec les objectifs de la partie
    const ms = [...p.scenario.objectifs.map((o) => o.mesure as { type?: string } | undefined), p.scenario.objectif_final_mesure];
    if (v.includes("pas_impot")) assert.ok(!ms.some((m) => m?.type === "impots_leves"), `graine ${g} : taxe fermée et demandée`);
    if (v.includes("dix_terres")) assert.ok(convient("dix_terres", p.scenario, TERRAINS.find((t) => t.cle === p.terrain)!, p.citadelle), `graine ${g}`);
  }
  assert.deepEqual([...vus].sort(), VARIATEURS.map((v) => v.id).sort());
  assert.ok(BIOMES_CITADELLE.length);
});

test("variateurs : jamais dans la campagne", () => {
  for (let m = 1; m <= 5; m++) assert.ok(!scenarioDe("campagne", m).variateurs?.length, `mission ${m}`);
});

test("dix terres : la onzième est refusée, abandonner en libère une", () => {
  const j = jeuAvec("dix_terres");
  j.casesPossedees = TERRES_MAX - 1;
  assert.equal(j.terresPleines(), false);
  j.chantiers.push({ tuile: 9, type: "prise", debut: 165, duree: 5 });
  assert.equal(j.terresPleines(), true, "une revendication en cours compte");
  j.chantiers = [];
  j.casesPossedees = TERRES_MAX;
  assert.equal(j.terresPleines(), true);
  j.batiments.set(4, { id: "champs", niveau: 2, produit: "nourriture" });
  j.braseros = [4, 5];
  j.abandonner(4);
  assert.equal(j.terresPleines(), false);
  assert.ok(!j.batiments.has(4));
  assert.deepEqual(j.braseros, [5]);
  const k = jeuAvec();
  k.casesPossedees = 30;
  assert.equal(k.terresPleines(), false, "sans la règle, aucune limite");
});

test("le feu a faim : les braseros brûlent du bois, s'éteignent sans bois et se rallument", () => {
  const j = jeuAvec("feu_faim"), temoin = jeuAvec();
  j.braseros = [3, 4, 5];
  assert.equal(j.consommation().bois - temoin.consommation().bois, 3 * BOIS_PAR_BRASERO);
  j.stocks.nourriture = 500;
  j.stocks.bois = temoin.consommation().bois + BOIS_PAR_BRASERO;
  j.avance(170);
  j.avance(181);
  assert.deepEqual(j.braseros, [3], "le bois restant nourrit le plus ancien");
  assert.deepEqual(j.braserosEteints, [4, 5]);
  assert.equal(j.stocks.bois, 0);
  j.stocks.bois = 20;
  j.avance(211);
  assert.deepEqual(j.braseros, [3, 4, 5]);
  assert.deepEqual(j.braserosEteints, []);
});

const jeuEn = (mois: number): Jeu => {
  const j = jeuAvec();
  j.moisEnCours = mois;
  return j;
};

test("portes ouvertes : les familles arrivent même sans place", () => {
  const j = jeuAvec("portes_ouvertes");
  j.moisEnCours = 6;
  j.stocks.population = j.logement() + 5;
  assert.equal(j.arrivees(), PORTES_OUVERTES.pair);
  j.moisEnCours = 7;
  assert.equal(j.arrivees(), PORTES_OUVERTES.impair, "D392 : un mois sur deux, un seul habitant");
  j.moisEnCours = 0;
  assert.equal(j.arrivees(), PORTES_OUVERTES.hiver);
  assert.equal(jeuEn(0).arrivees(), 0, "sans la règle, personne en hiver");
});

test("une seule escouade, quel que soit l'âge", () => {
  const j = jeuAvec("une_escouade");
  j.age = 1;
  assert.equal(j.maxEscouades(), 0);
  j.age = 5;
  assert.equal(j.maxEscouades(), 1);
  const t = jeuAvec();
  t.age = 5;
  assert.ok(t.maxEscouades() > 1);
});

test("hiver long : mars reste en hiver, le reste de l'année ne bouge pas", () => {
  const avant = Array.from({ length: 360 }, (_, d) => saisonDu(d));
  REGLAGES.hiverLong = true;
  try {
    for (let d = 0; d < 360; d++) {
      assert.equal(saisonDu(d), d >= 60 && d < 90 ? "hiver" : avant[d], `jour ${d}`);
      const p = poids(d);
      assert.ok(Math.abs(p.printemps + p.ete + p.automne + p.hiver - 1) < 1e-9 && Object.values(p).every((x) => x >= 0), `jour ${d}`);
    }
    assert.equal(moisHiver(2), true);
  } finally { REGLAGES.hiverLong = false; }
  assert.equal(moisHiver(2), false);
  assert.equal(moisHiver(-1), true, "décembre d'avant le 1er janvier");
});

test("lunes de sang rapprochées : une de plus chaque année", () => {
  const n = [0, 1, 2].map((a) => lunesDeSang(a).length);
  REGLAGES.sangEnPlus = 1;
  try {
    [0, 1, 2].forEach((a) => {
      const l = lunesDeSang(a);
      assert.equal(l.length, n[a] + 1, `an ${a + 1}`);
      for (const d of l) assert.ok(estLuneDeSang(a * 360 + d));
    });
  } finally { REGLAGES.sangEnPlus = 0; }
});

test("saison des pluies : deux fois plus de fortes pluies", () => {
  const compter = (k: number): number => {
    let n = 0;
    for (let s = 1; s <= 200; s++) {
      const m = etatMeteoNeuf(s * 7919);
      for (let d = 120; d < 480; d++) jourMeteo(m, d, ecartPleineLune(d) > 3, k);
      n += Object.values(m.fortes).reduce((a, b) => a + b, 0);
    }
    return n;
  };
  const r = compter(PLUIES_MULT) / compter(1);
  assert.ok(r > 1.8 && r < 2.3, `rapport ${r.toFixed(2)}`);
});

test("partir en hiver et exode : le départ change, et le premier mois est bien compté", () => {
  let hiver = 0, exode = 0;
  for (let g = 1; g <= 300; g++) {
    const p = genererPartie(g), v = p.scenario.variateurs!;
    if (v.includes("partir_hiver")) { hiver++; assert.equal(p.scenario.saisons?.debut_jour, DEPART_HIVER.jour); assert.equal(saisonDu(DEPART_HIVER.jour), "hiver"); }
    if (v.includes("exode")) { exode++; assert.equal(p.scenario.depart?.population, (p.scenario as { age_depart?: number }).age_depart === 4 ? 17 : 7); }
  }
  assert.ok(hiver && exode);
  const j = jeuAvec("partir_hiver");
  j.debutPartie = DEPART_HIVER.jour;
  j.avance(DEPART_HIVER.jour);
  j.avance(-1);
  assert.equal(j.historique.length, 0);
  j.avance(0.5);
  assert.equal(j.historique.length, 1, "décembre se paie au 1er janvier");
});

test("D330 : une partie libre a sa petite bande de contact, et une longue route ne part jamais en hiver", () => {
  for (let g = 5001; g < 5600; g++) {
    const p = genererPartie(g), sc = p.scenario as { contact_des?: number; contact_jours?: number; variateurs?: string[] };
    assert.equal(sc.contact_des, 0, `graine ${g}`);
    assert.ok(sc.contact_jours! >= 45 && sc.contact_jours! <= 120, `graine ${g}`);
    if (p.trame === "deux_moities") { assert.equal(sc.contact_jours, 55); assert.ok(!sc.variateurs?.includes("partir_hiver"), `graine ${g}`); }
  }
});

test("règles en plus trop dures écartées (robot, 31/12) : hiver long s'il faut garder son or, exode sur une route à relier, ou les deux", () => {
  for (let g = 1; g <= 1500; g++) {
    const p = genererPartie(g), v = p.scenario.variateurs ?? [], ms = p.scenario.objectifs.map((o) => o.mesure as { type?: string; ressource?: string } | undefined);
    if (v.includes("hiver_long")) assert.ok(!v.includes("exode") && !ms.some((m) => m?.type === "garder" && m.ressource === "or"), `graine ${g}`);
    if (v.includes("exode")) assert.ok(!ms.some((m) => m?.type === "aucune_case_isolee"), `graine ${g}`);
  }
});
