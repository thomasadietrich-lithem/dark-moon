// Règles du mal des ardents (campagne 2, D233) : src/core/maladie.ts, et chapitres 6 à 8.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { avancerMaladie, bruler, infecter, maladieNeuve, rechuter, soigner, trouver, type ContexteMaladie, type ReglageMaladie } from "../src/core/maladie";
import { CUEILLETTE, MALADIE } from "../src/data/maladie";
import { CAMPAGNE_2, chapitreDe, MISSIONS, missionSuivante, scenarioDe } from "../src/data/missions";
import { etatSeul } from "../src/ui/etat_roue";

/** Une rangée de six régions à nous, 0 = citadelle ; la 5 est une lande. */
const ctx = (o: Partial<ContexteMaladie> = {}): ContexteMaladie => ({
  aNous: (id) => id < 5, voisins: (id) => [id - 1, id + 1].filter((x) => x >= 0 && x < 6), citadelle: 0, exclue: () => false, occupee: () => false,
  alea: () => 0.5, candidates: () => [1, 2, 3, 4], ...o,
});

test("une région infectée laisse un délai avant son premier mort, puis gagne sa voisine, jamais la citadelle", () => {
  const m = maladieNeuve({ landes: [5], infectees: [{ region: 1 }] }, 0);
  assert.equal(avancerMaladie(m, MALADIE.mortTousLes - 1, ctx()).length, 0);
  const f = avancerMaladie(m, MALADIE.contagion, ctx());
  assert.equal(f.filter((x) => x.type === "mort").length, Math.floor(MALADIE.contagion / MALADIE.mortTousLes));
  assert.deepEqual(Object.keys(m.infectees), ["1", "2"]);
  assert.equal(infecter(m, 0, 60, ctx()), false);
});

test("sans soin le mal finit par s'éteindre, sauf dans un village du chapitre ; brûler l'efface ; un rythme à 0 ne tue ni ne bouge", () => {
  const seul = ctx({ rythme: { mort: 0, contagion: 0 } });
  const m = maladieNeuve({ landes: [5], infectees: [{ region: 2 }] }, 0);
  assert.equal(avancerMaladie(m, MALADIE.finSeule - 1, seul).length, 0);
  assert.deepEqual(avancerMaladie(m, MALADIE.finSeule, seul), [{ type: "eteinte", region: 2 }]);
  const v = maladieNeuve({ landes: [5], infectees: [{ region: 2 }], villages: [{ region: 2, remedes: 3 }] }, 0);
  assert.equal(avancerMaladie(v, 400, seul).length, 0);
  assert.ok(infecter(m, 2, 200, seul));
  assert.ok(bruler(m, 2));
  assert.equal(m.sorts[2], "brulee");
  assert.deepEqual(m.infectees, {});
});

test("D314 : le mal épargne la dernière source de nourriture ou de bois, au départ de chaque chapitre aussi", () => {
  const m = maladieNeuve({ landes: [5] }, 0);
  assert.equal(infecter(m, 3, 0, ctx({ vitale: (id) => id === 3 })), false);
  // D326 : les deux premiers chapitres se jouent sans maladie
  for (const sc of CAMPAGNE_2.filter((x) => x.maladie)) {
    const r = sc.maladie as ReglageMaladie, malades = new Set((r.infectees ?? []).map((x) => x.region));
    const fiches = JSON.parse(readFileSync(`art/export/iles/${sc.ile}/regions.json`, "utf8")) as { id: number; ressource?: string }[];
    const res = (id: number) => fiches.find((f) => f.id === id)?.ressource;
    const saines = (sc.cases_depart ?? []).filter((c) => (c.niveau ?? 0) > 0 && !malades.has(c.region)).map((c) => res(c.region));
    assert.ok(saines.some((x) => x === "nourriture" || x === "elevage"), `${sc.id} : nourriture malade au départ`);
    assert.ok(saines.includes("bois"), `${sc.id} : bois malade au départ`);
    // D306 : le mal va de plus en plus vite d'un chapitre à l'autre, et laisse au moins 50 jours avant un mort
    assert.ok(!r.rythme!.mort || r.rythme!.mort >= 50, `${sc.id} : premier mort trop tôt`);
    // D315 : rien au départ que l'âge ne permette d'exploiter
    const age: Record<string, number> = { argile: 2, pierre: 3, fer: 4 };
    for (const c of sc.cases_depart ?? []) assert.ok((age[res(c.region) ?? ""] ?? 1) <= Number(sc.age_depart ?? 1), `${sc.id} : région ${c.region} (${res(c.region)}) avant son âge`);
    for (const [k, a] of Object.entries(age)) if ((sc.depart as Record<string, number>)[k]) assert.ok(a <= Number(sc.age_depart ?? 1), `${sc.id} : ${k} au départ avant son âge`);
  }
});

test("soigner coûte des remèdes ; avant les rechutes la région ne retombe jamais malade", () => {
  const m = maladieNeuve({ landes: [5], infectees: [{ region: 2 }], remedes: 1 }, 0);
  assert.equal(soigner(m, 2, 0), false);
  m.remedes = MALADIE.soin;
  assert.ok(soigner(m, 2, 0));
  assert.equal(m.remedes, 0);
  assert.equal(infecter(m, 2, 5000, ctx()), false);
});

test("après le jour des rechutes, un remède protège sa durée ; ensuite la région peut retomber malade, mais pas d'elle-même (D321)", () => {
  const m = maladieNeuve({ landes: [5], remedes: 9 }, 0);
  rechuter(m, [1, 2, 3], 10, 60);
  assert.ok(soigner(m, 1, 10));
  assert.equal(soigner(m, 1, 20), false, "rien à redonner");
  assert.equal(infecter(m, 1, 69, ctx()), false);
  avancerMaladie(m, 70, ctx({ rythme: { mort: 0, contagion: 0 } }));
  assert.ok(!m.infectees[1]);
  assert.ok(infecter(m, 1, 71, ctx()));
});

test("une lande vidée ne donne presque plus rien ; une seule suffit aux 10 remèdes du chapitre 2", () => {
  const m = maladieNeuve({ landes: [5] }, 0);
  m.cueillettes[5] = { prochaine: 0 };
  for (let j = 0; m.landes[5] > 0; j++) avancerMaladie(m, j, ctx());
  assert.equal(m.landes[5], 0);
  assert.equal(m.produits, CUEILLETTE.fruits / CUEILLETTE.rapide.use);
  assert.ok(m.produits >= 10);
  const avant = m.produits;
  avancerMaladie(m, 1000, ctx());
  assert.equal(m.produits, avant + 1, "une lande vidée donne encore un remède de temps en temps");
  const s = maladieNeuve({ landes: [5] }, 0);
  s.cueillettes[5] = { prochaine: 0 };
  avancerMaladie(s, 100, ctx({ occupee: () => true }));
  assert.equal(s.produits, 0, "des ennemis sur la lande arrêtent la récolte");
});

test("chapitre 4 : la maison de soins arrête les morts, pas la contagion", () => {
  const m = maladieNeuve({ landes: [5], infectees: [{ region: 2 }] }, 0);
  const f = avancerMaladie(m, MALADIE.contagion, ctx({ accueillie: () => true }));
  assert.equal(f.filter((x) => x.type === "mort").length, 0);
  assert.equal(f.filter((x) => x.type === "infection").length, 1);
});

test("chapitre 5 : la Peur cache les malades ; l'escouade ou l'enquête les trouve, et le calme rouvre les volets", () => {
  const m = maladieNeuve({ landes: [5], infectees: [{ region: 1 }, { region: 3 }], remedes: 9 }, 0);
  assert.equal(avancerMaladie(m, 1, ctx({ onSeCache: true })).filter((x) => x.type === "cachee").length, 2);
  assert.equal(soigner(m, 1, 1), false);
  avancerMaladie(m, 2, ctx({ onSeCache: true, gardee: (id) => id === 1 }));
  assert.ok(soigner(m, 1, 2), "l'escouade a trouvé les malades");
  assert.deepEqual(trouver(m, 9), [3]);
  assert.ok(soigner(m, 3, 2), "l'enquête aussi");
  infecter(m, 2, 3, ctx());
  avancerMaladie(m, 4, ctx({ onSeCache: true }));
  avancerMaladie(m, 5, ctx({ onSeCache: false }));
  assert.ok(!m.infectees[2].cachee);
});

test("les chapitres de la campagne 2 suivent la campagne 1 sans s'y mêler", () => {
  assert.deepEqual(chapitreDe(MISSIONS.length), { campagne: 1, chapitre: 5 });
  assert.deepEqual(chapitreDe(6), { campagne: 2, chapitre: 3 });
  assert.equal(missionSuivante(MISSIONS.length), 0);
  assert.equal(missionSuivante(6), 7);
  assert.equal(missionSuivante(10), 0);
  assert.equal(scenarioDe("campagne", 8).id, "s08");
});

test("campagne 2 : un choix gratuit reste possible, et chaque événement prévu existe", () => {
  for (const sc of CAMPAGNE_2) {
    const ids = new Set([...sc.evenements, ...(sc.lunes_sang ?? [])].map((e) => e.id));
    for (const k of sc.evenements_cles) assert.ok(ids.has(k.id), `${sc.id} : ${k.id}`);
    for (const a of sc.attaques ?? []) if (a.evenement) assert.ok(ids.has(a.evenement), `${sc.id} : ${a.id}`);
    for (const e of sc.evenements) assert.ok(e.o.some((o) => !Object.keys(o[1]).length), `${sc.id} : ${e.id} n'a pas de choix gratuit`);
    // D233 : au moins deux événements par chapitre cachent leurs conséquences
    assert.ok(sc.evenements.filter((e) => e.o.some((o) => o[3]?.mystere)).length >= 2, `${sc.id} : conséquences cachées`);
  }
});

test("roue : une pastille qui dit seulement pourquoi rien n'est possible n'a ni prix ni bouton (D334)", () => {
  assert.ok(etatSeul({ bloque: "Volets fermés", prix: {}, sansDuree: true }));
  assert.ok(!etatSeul({ bloque: "Le village n'ouvre pas encore", action: "Soigner", prix: {}, sansDuree: true }));
  assert.ok(!etatSeul({ prix: {}, sansDuree: true }));
});

test("campagne 2 : soigner coûte 2 remèdes partout (D347), et l'Âge III n'est jamais fermé (D338)", () => {
  for (const sc of CAMPAGNE_2) {
    const m = (sc as { maladie?: ReglageMaladie }).maladie;
    for (const v of m?.villages ?? []) assert.equal(v.remedes, MALADIE.soin, sc.id);
    assert.ok(!(sc.recherches_bloquees?.ids ?? []).includes("age3"), sc.id);
  }
});

test("campagne 2 : aucun choix ne ferme la production de remèdes ni ne bloque un objectif (D350)", () => {
  // effets qui se rattrapent toujours ; tout nouvel effet se pèse ici avant d'entrer dans un choix
  const RATTRAPABLES = ["remedes", "infecter", "regions", "guerir", "lande_attente", "cueillette", "reveil", "rechute", "trouver", "maison_abimee", "montrer", "rejoindre"];
  for (const sc of CAMPAGNE_2) {
    const vus: Record<string, unknown>[] = [];
    const lire = (x: unknown): void => {
      if (!x || typeof x !== "object") return;
      for (const [k, v] of Object.entries(x)) { if (k === "maladie") vus.push(v as Record<string, unknown>); lire(v); }
    };
    lire([sc.evenements, sc.lunes_sang]);
    for (const e of vus) {
      for (const k of Object.keys(e)) assert.ok(RATTRAPABLES.includes(k), `${sc.id} : l'effet « ${k} » n'est pas dans la liste des effets rattrapables`);
      const a = e.lande_attente as { jours: number } | undefined;
      if (a) assert.ok(a.jours <= 60, `${sc.id} : lande fermée plus de deux mois`);
    }
  }
});

test("une Herboristerie occupée par l'ennemi ne produit rien, puis reprend (D358)", () => {
  const m = maladieNeuve({ landes: [5], cueillettes: [5] }, 0);
  assert.equal(avancerMaladie(m, 100, ctx({ occupee: () => true })).length, 0);
  assert.equal(m.produits, 0);
  avancerMaladie(m, 102, ctx());
  assert.equal(m.produits, 1);
});
